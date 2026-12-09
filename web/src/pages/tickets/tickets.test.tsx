import { describe, it, expect } from "vitest";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { signQr } from "@/domain";
import { secondsRemaining } from "@/components/Countdown";
import { ticketState, ticketCode } from "./shared";
import type { Ticket, Event, OfflinePass } from "@/store/types";
describe("ticket entry presentation", () => {
  it("shows only a short uppercase ticket code", () => {
    expect(ticketCode("TC-5e35e6fe-a97d-4321-abcd-123456789abc")).toBe(
      "TC-5E35E6",
    );
  });
  const ticket = { status: "Active" } as Ticket,
    event = { endsAt: 20000, cancelled: false } as Event;
  it("prioritizes refunds, used tickets, event closure and pass locks", () => {
    expect(ticketState(ticket, event, null, 0)).toBe("Հաստատված է");
    expect(ticketState(ticket, event, null, 0, true)).toBe("Փոխանցման հրավերն ուղարկված է");
    expect(ticketState({ ...ticket, status: "Burned" }, event, null, 0)).toBe(
      "Օգտագործված",
    );
    expect(ticketState(ticket, event, null, 20000)).toBe("Մուտքը փակ է");
    expect(ticketState({ ...ticket, status: "Listed" }, event, null, 0)).toBe(
      "Վաճառքում է",
    );
    expect(
      ticketState(
        ticket,
        event,
        { active: true, blocked: true } as OfflinePass,
        0,
      ),
    ).toContain("արգելափակված");
    expect(
      ticketState(
        ticket,
        event,
        { active: true, blocked: false } as OfflinePass,
        0,
      ),
    ).toContain("ակտիվ");
    expect(ticketState({ ...ticket, refunded: true }, event, null, 0)).toBe(
      "Գումարը վերադարձված է",
    );
    expect(
      ticketState(ticket, { ...event, cancelled: true }, null, 0),
    ).toContain("չեղարկված");
  });
  it("drains to zero before resetting at the UTC window boundary", () => {
    expect(secondsRemaining(0)).toBe(15);
    expect(secondsRemaining(14999)).toBeCloseTo(0.001);
    expect(secondsRemaining(15000)).toBe(15);
  });
  for (const prefix of ["TC1", "TCP1"] as const)
    it("decodes " + prefix + " at phone QR dimensions", () => {
      const payload =
        prefix === "TC1"
          ? {
              t: "TC-example-123456789",
              o: "4fJp9QmZxRk2Lw8vTn3HcYd6sBaE1uGq7VjN5oKr2Wm",
              w: 119000000,
              e: "khach123",
            }
          : {
              t: "TC-example-123456789",
              g: "Աննա Հովհաննիսյան",
              n: 1,
              e: "khach123",
            };
      const value = signQr(prefix, payload),
        qr = QRCode.create(value, { errorCorrectionLevel: "M" }),
        size = qr.modules.size;
      for (const width of [190, 214, 260, 320, 640]) {
        const pixels = new Uint8ClampedArray(width * width * 4);
        for (let y = 0; y < width; y++)
          for (let x = 0; x < width; x++) {
            const mx = Math.floor((x * (size + 8)) / width) - 4,
              my = Math.floor((y * (size + 8)) / width) - 4;
            const color =
              mx >= 0 &&
              my >= 0 &&
              mx < size &&
              my < size &&
              qr.modules.get(my, mx)
                ? 0
                : 255;
            const i = (y * width + x) * 4;
            pixels[i] = pixels[i + 1] = pixels[i + 2] = color;
            pixels[i + 3] = 255;
          }
        expect(jsQR(pixels, width, width)?.data).toBe(value);
      }
    });
});
