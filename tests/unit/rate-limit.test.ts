jest.mock("next/headers", () => ({ headers: jest.fn(), cookies: jest.fn() }));

import { RATE_LIMITS, RATE_LIMIT_MESSAGES } from "@/lib/limits";
import { clientIp, clientSubject } from "@/lib/rate-limit";

function source(values: Record<string, string>) {
  return { get: (name: string) => values[name] ?? null };
}

describe("clientIp (005)", () => {
  it("nimmt zuerst x-real-ip", () => {
    expect(clientIp(source({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" }))).toBe(
      "203.0.113.7",
    );
  });

  it("nimmt sonst den ersten Eintrag von x-forwarded-for, ohne Leerzeichen", () => {
    expect(clientIp(source({ "x-forwarded-for": " 198.51.100.1 , 10.0.0.1" }))).toBe("198.51.100.1");
  });

  it("faellt ohne Angaben auf 'unbekannt' zurueck", () => {
    expect(clientIp(source({}))).toBe("unbekannt");
    expect(clientIp(source({ "x-real-ip": "  ", "x-forwarded-for": "" }))).toBe("unbekannt");
  });
});

describe("clientSubject (005/FR-012)", () => {
  it("liefert 64 Hex-Zeichen, immer gleich fuer dieselbe IP", () => {
    const subject = clientSubject("203.0.113.7", "geheim");
    expect(subject).toMatch(/^[0-9a-f]{64}$/);
    expect(clientSubject("203.0.113.7", "geheim")).toBe(subject);
  });

  it("haengt vom Schluessel ab und enthaelt die IP nicht", () => {
    const subject = clientSubject("203.0.113.7", "geheim");
    expect(clientSubject("203.0.113.7", "anders")).not.toBe(subject);
    expect(subject).not.toContain("203");
  });

  it("unterscheidet verschiedene IPs", () => {
    expect(clientSubject("203.0.113.7", "k")).not.toBe(clientSubject("203.0.113.8", "k"));
  });
});

describe("RATE_LIMITS (005/FR-005, FR-006)", () => {
  it("erlaubt 5 Abstimmungen pro Stunde und 30 Eintraege pro Minute", () => {
    expect(RATE_LIMITS.poll_create).toEqual({ limit: 5, windowSeconds: 3600 });
    expect(RATE_LIMITS.write).toEqual({ limit: 30, windowSeconds: 60 });
  });

  it("hat eine Meldung je Bremse", () => {
    expect(RATE_LIMIT_MESSAGES.poll_create).toContain("5 Abstimmungen");
    expect(RATE_LIMIT_MESSAGES.write).toContain("Zu viele Aktionen");
  });
});
