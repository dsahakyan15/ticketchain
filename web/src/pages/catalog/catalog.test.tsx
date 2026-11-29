import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PriceLines, saleNotice } from "./shared";
import SeatMap from "@/components/SeatMap";
import type { Event, SeatAvailability } from "@/store/types";

describe("participant purchase presentation", () => {
  it("explains sale closure at the exact event boundaries before considering sold-out seats", () => {
    const event = {
      salesStart: 10,
      startsAt: 100,
      endsAt: 200,
      cancelled: false,
    } as Event;
    expect(saleNotice(event, 9)?.title).toBe("Վաճառքը դեռ չի սկսվել");
    expect(saleNotice(event, 10)).toBeNull();
    expect(saleNotice(event, 99, true)?.title).toBe("Բոլոր տոմսերը սպառված են");
    expect(saleNotice(event, 100, true)?.title).toBe(
      "Միջոցառումն արդեն սկսվել է",
    );
    expect(saleNotice(event, 200, true)?.title).toBe("Միջոցառումն ավարտվել է");
    expect(saleNotice({ ...event, cancelled: true }, 200)?.title).toBe(
      "Միջոցառումը չեղարկված է",
    );
  });
  it("shows the final price and applied discount without exposing internal money", () => {
    const html = renderToStaticMarkup(
      <PriceLines
        value={{
          face: 14000,
          platform: 1400,
          fee: 1600,
          final: 17000,
          discount: 1000,
        }}
      />,
    );
    expect(html).toContain("Վերջնական գին");
    expect(html).toContain("Կիրառված զեղչ");
    for (const hidden of [
      "Անվանական",
      "Հարթակի",
      "Սպասարկման",
      "14000",
      "1400",
      "1600",
      "USDC",
      "%",
    ])
      expect(html).not.toContain(hidden);
    expect(html.replace(/\s/g, "")).toContain("17000");
  });
  it("names each unavailable seat and preserves deselection when the limit is reached", () => {
    const event = {
      groups: [{ id: "vip", name: "VIP", rows: 1, seats: 5 }],
    } as Event;
    const seats: SeatAvailability[] = (
      ["free", "free", "sold", "held", "heldByMe"] as const
    ).map((status, i) => ({ groupId: "vip", row: 1, seat: i + 1, status }));
    const html = renderToStaticMarkup(
      <SeatMap
        event={event}
        seats={seats}
        selected={[seats[0]]}
        limit={1}
        onToggle={() => {}}
      />,
    );
    expect(html).toContain("VIP, 1 շարք, 1 տեղ · Ձեր ընտրածը");
    expect(html).toContain("VIP, 1 շարք, 3 տեղ · Վաճառված");
    expect(html).toContain("VIP, 1 շարք, 4 տեղ · Ամրագրված");
    expect(html).toContain("VIP, 1 շարք, 5 տեղ · Իմ ամրագրումը");
    expect(html).toMatch(/aria-pressed="true"(?![^>]*disabled)[^>]*>/);
    expect(html).toContain('role="region"');
  });
});
