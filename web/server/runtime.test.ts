import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { SMTPServer } from "smtp-server";
import { expect, it } from "vitest";
import { createStudioRuntime } from "./runtime";
import type { Store } from "../src/store/types";

async function start(env: Record<string, string>) {
  const runtime = createStudioRuntime(env);
  const server = createServer((req, res) =>
    runtime.middleware(req, res, () => res.end()),
  );
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    origin: "http://127.0.0.1:" + (server.address() as AddressInfo).port,
    stop: async () => {
      await new Promise<void>((done) => server.close(() => done()));
      await runtime.close();
    },
  };
}
async function call(origin: string, path: string, body: unknown, token = "") {
  const response = await fetch(origin + "/api/studio/" + path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer " + token,
    },
    body: JSON.stringify(body),
  });
  const reply = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(reply.code + " · " + reply.message), {
      code: reply.code,
    });
  return reply;
}
async function client(origin: string) {
  const { token } = await call(origin, "session", {});
  return async function rpc<K extends Exclude<keyof Store, "subscribe">>(
    method: K,
    ...args: Parameters<Store[K]>
  ): Promise<Awaited<ReturnType<Store[K]>>> {
    return (await call(origin, "rpc", { method, args }, token)).value;
  };
}

it("delivers the invite through SMTP and transfers a purchased ticket between independent sessions after a restart", async () => {
  const dir = await mkdtemp(join(tmpdir(), "ticketchain-runtime-"));
  let recipient = "",
    mail = "";
  let refuseMail = false;
  const smtp = new SMTPServer({
    disabledCommands: ["STARTTLS", "AUTH"],
    onData(stream, session, done) {
      recipient = session.envelope.rcptTo[0].address;
      stream.setEncoding("utf8");
      stream.on("data", (chunk) => {
        mail += chunk;
      });
      stream.once("end", () =>
        done(refuseMail ? new Error("Mailbox unavailable") : undefined),
      );
      stream.once("error", done);
    },
  });
  await new Promise<void>((resolve) => smtp.listen(0, "127.0.0.1", resolve));
  const port = (smtp.server.address() as AddressInfo).port;
  const env = {
    TC_DATA_DIR: dir,
    TC_SMTP_HOST: "127.0.0.1",
    TC_SMTP_PORT: String(port),
    TC_SMTP_REQUIRE_TLS: "false",
    TC_MAIL_FROM: "tickets@example.test",
  };
  let app = await start(env);
  try {
    const sender = await client(app.origin),
      organizer = await client(app.origin);
    await organizer("signInAsDemo", "yl");
    const now = Date.now();
    const event = await organizer("createEvent", {
      title: "Interstellar",
      city: "Երևան",
      type: "Կինո",
      venue: "Cinema Moscow",
      description: "Կինոդիտում",
      tone: "#245342",
      kind: "ga",
      startsAt: now + 86400000,
      endsAt: now + 90000000,
      salesStart: now - 1000,
      limit: 4,
      souvenirDiscount: 0,
      groups: [
        { id: "ga", name: "Մուտք", supply: 4, price: 5000, resaleMin: 1100 },
      ],
    });
    await sender("signInAsDemo", "aram");
    const hold = await sender("createHold", {
      eventId: event.id,
      gaQty: { groupId: "ga", qty: 1 },
    });
    const payment = await sender("pay", hold.id);
    await wait(Math.max(0, payment.settlesAt - Date.now() + 25));
    const [ticket] = await sender("myTickets");
    const invite = await sender(
      "inviteTransfer",
      ticket.id,
      "guest@example.test",
    );
    expect(invite.delivery).toBe("email");
    expect(recipient).toBe("guest@example.test");
    const body = mail
      .split(/\r?\n\r?\n/)
      .slice(1)
      .join("\r\n\r\n");
    const text = mail.match(/Content-Transfer-Encoding: base64/i)
      ? Buffer.from(body, "base64").toString()
      : body.replace(/=\r?\n/g, "");
    expect(text).toContain(app.origin + "/transfer/" + invite.id);
    const buyer = await client(app.origin);
    expect(await buyer("getSession")).toBeNull();
    await expect(buyer("acceptTransfer", invite.id)).rejects.toMatchObject({
      code: "AUTH",
    });
    await app.stop();
    app = await start(env);
    const recipientClient = await client(app.origin);
    const user = await recipientClient("signInWithGoogle", {
      name: "Հյուր",
      email: recipient,
    });
    expect(await recipientClient("listTransfers")).toMatchObject([
      { id: invite.id, delivery: "email" },
    ]);
    await recipientClient("acceptTransfer", invite.id);
    expect(await recipientClient("myTickets")).toMatchObject([
      { id: ticket.id, ownerId: user.id },
    ]);
    await expect(
      recipientClient("getTicketViewByEmailToken", ticket.emailToken),
    ).rejects.toMatchObject({ code: "EMAIL_TOKEN" });
    const seller = await client(app.origin);
    await seller("signInAsDemo", "aram");
    expect(await seller("myTickets")).toEqual([]);
    const listing = await recipientClient("listTicket", ticket.id, 5000);
    const resale = await seller("holdListing", listing.id);
    const paid = await seller("payListing", resale.id);
    await wait(Math.max(0, paid.settlesAt - Date.now() + 25));
    expect(await seller("myTickets")).toMatchObject([
      { id: ticket.id, ownerId: "aram", admissionVersion: 2 },
    ]);
    expect(await recipientClient("getSoldTicket", ticket.id)).toMatchObject({
      price: 5000,
    });
    refuseMail = true;
    const failed = await seller(
      "inviteTransfer",
      ticket.id,
      "missing@example.test",
    );
    expect(await seller("getTransfer", failed.id)).toMatchObject({
      status: "pending",
      delivery: "failed",
    });
    await seller("revokeTransfer", failed.id);
  } finally {
    await app.stop();
    await new Promise<void>((resolve) => smtp.close(resolve));
    await rm(dir, { recursive: true, force: true });
  }
}, 45000);

it("requires proof and disables demo role switching on the hosted runtime", async () => {
  const dir = await mkdtemp(join(tmpdir(), "ticketchain-hosted-"));
  const app = await start({
    TC_DATA_DIR: dir,
    TC_PUBLIC_ORIGIN: "https://tickets.example.test",
  });
  try {
    const rpc = await client(app.origin);
    expect(await rpc("listDemoAccounts")).toEqual([]);
    await expect(rpc("signInAsDemo", "admin")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(
      rpc("signInWithGoogle", { name: "Sender", email: "owner@example.test" }),
    ).rejects.toMatchObject({ code: "IDENTITY_PROOF" });
  } finally {
    await app.stop();
    await rm(dir, { recursive: true, force: true });
  }
});
