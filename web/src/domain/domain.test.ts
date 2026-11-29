import { describe, it, expect } from "vitest";
import {
  applyDiscount,
  breakdown,
  discounted,
  finalFromFace,
  faceFromFinal,
  resale,
  resaleRange,
  validResalePrice,
  amdToUsdc,
  usdcToAmd,
  remainingLimit,
} from "./money";
import {
  canTransition,
  eventStatus,
  scanningOpen,
  salesOpen,
} from "./lifecycle";
import { hashPin, parseQr, signQr, windowIndex } from "./qr";
import { seed } from "@/store/seed";
describe("pure domain", () => {
  it("matches the thesis money examples", () => {
    expect(breakdown(17000)).toEqual({
      face: 15450,
      platform: 1545,
      fee: 5,
      final: 17000,
    });
    expect(finalFromFace(15450)).toBe(17000);
    expect(faceFromFinal(17000)).toBe(15450);
    expect(discounted(17000, 0.15)).toBe(14500);
    expect(resale(20000)).toEqual({ seller: 18600, fee: 1400 });
    expect(applyDiscount(17000, 0.15)).toEqual({
      face: 12950,
      platform: 1545,
      fee: 5,
      final: 14500,
      discount: 2500,
    });
    expect(() => applyDiscount(17000, 0.1, 0.15)).toThrow("DISCOUNT_STACK");
    expect(resaleRange({ price: 17000, resaleMin: 3000 })).toEqual({
      min: 3000,
      max: 27000,
    });
    expect(validResalePrice(27001, { price: 17000 })).toBe(false);
    expect(amdToUsdc(390)).toBe(1);
    expect(usdcToAmd(1)).toBe(390);
    expect(remainingLimit(4, 2, 1)).toBe(1);
  });
  it("applies exact event boundaries and ticket transitions", () => {
    const e = seed().events[0];
    expect(salesOpen(e, e.salesStart - 1)).toBe(false);
    expect(salesOpen(e, e.salesStart)).toBe(true);
    expect(salesOpen(e, e.startsAt)).toBe(false);
    expect(scanningOpen(e, e.startsAt - 10800000)).toBe(true);
    expect(scanningOpen(e, e.endsAt)).toBe(false);
    expect(eventStatus(e, e.endsAt)).toBe("Անցած");
    expect(eventStatus({ ...e, cancelled: true }, 0)).toBe("Չեղարկված");
    expect(canTransition("Active", "Listed")).toBe(true);
    expect(canTransition("Active", "Listed", true)).toBe(false);
    expect(canTransition("Burned", "Active")).toBe(false);
  });
  it("signs both QR formats and rejects tampering", () => {
    const d = { t: "ticket", o: "owner", e: "event", w: windowIndex(30000) },
      qr = signQr("TC1", d);
    expect(parseQr(qr)).toEqual({ prefix: "TC1", payload: d, valid: true });
    expect(
      parseQr(signQr("TCP1", { t: "t", g: "Անի", n: 1, e: "e" })).valid,
    ).toBe(true);
    const parts = qr.split(".");
    parts[1] = btoa(JSON.stringify({ ...d, t: "another" }));
    expect(parseQr(parts.join(".")).valid).toBe(false);
    expect(() => parseQr("garbage")).toThrow();
    expect(hashPin("1234", "salt")).not.toBe(hashPin("1234", "salt2"));
  });
});
