jest.mock("next/headers", () => ({ headers: jest.fn(), cookies: jest.fn() }));
jest.mock("@/lib/supabase/server", () => ({ createClient: jest.fn() }));

import { RATE_LIMITS, STRICT_RATE_LIMITS, strictLimitFromEnv } from "@/lib/limits";
import { clientIp, clientSubject, consumeStrictRateLimit, pollSubject } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { getMessages } from "@/lib/i18n/messages";

const de = getMessages("de");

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
    expect(de.rateLimit.poll_create).toContain("5 Abstimmungen");
    expect(de.rateLimit.write).toContain("Zu viele Aktionen");
  });
});

describe("Bremsen der Hilfe (015/FR-028)", () => {
  it("5 Fragen je IP in 10 Minuten, 20 je Abstimmung in 24 h (fail-closed)", () => {
    expect(RATE_LIMITS.help_question).toEqual({ limit: 5, windowSeconds: 600 });
    expect(STRICT_RATE_LIMITS.help_question_poll).toEqual({ bucket: "help_question_poll", limit: 20, windowSeconds: 86400 });
  });

  it("hat die Meldungen aus contracts/help-action.md", () => {
    expect(de.rateLimit.help_question).toBe("Du hast gerade schon mehrere Fragen gestellt. Bitte warte ein paar Minuten.");
    expect(de.rateLimit.help_question_poll).toBe(
      "Für diese Abstimmung ist die Zahl der Hilfe-Fragen für heute erreicht. Bitte versuche es in einigen Stunden noch einmal.",
    );
  });
});

describe("Strenge Bremsen fuer den OpenAI-Fallback (014)", () => {
  it("20 Zusammenfassungen je Abstimmung in 24 h, Key-Pruefungen 5 je IP/Stunde und 5 je Abstimmung/Tag", () => {
    expect(STRICT_RATE_LIMITS.ai_summary_poll).toEqual({ bucket: "ai_summary_poll", limit: 20, windowSeconds: 86400 });
    expect(STRICT_RATE_LIMITS.ai_key_check_ip).toEqual({ bucket: "ai_key_check_ip", limit: 5, windowSeconds: 3600 });
    expect(STRICT_RATE_LIMITS.ai_key_check_poll).toEqual({ bucket: "ai_key_check", limit: 5, windowSeconds: 86400 });
  });

  it("IP-Fingerabdruecke liegen nie in einem 24-h-Bucket (005/FR-012: nach spaetestens 2 h geloescht)", () => {
    const dayBuckets = ["ai_summary_poll", "ai_key_check"];
    expect(dayBuckets).not.toContain(STRICT_RATE_LIMITS.ai_key_check_ip.bucket);
    expect(STRICT_RATE_LIMITS.ai_key_check_ip.bucket).not.toBe(STRICT_RATE_LIMITS.ai_key_check_poll.bucket);
  });

  it("Override nur ausserhalb von Production und hoechstens 20", () => {
    expect(strictLimitFromEnv("2", "development")).toBe(2);
    expect(strictLimitFromEnv("500", "development")).toBe(20);
    expect(strictLimitFromEnv("2", "production")).toBe(20);
    expect(strictLimitFromEnv(undefined, "development")).toBe(20);
  });

  it("pollSubject: 64 Hex, haengt nicht von der IP ab, anders als clientSubject", () => {
    const subject = pollSubject("11111111-2222-4333-8444-555555555555", "k");
    expect(subject).toMatch(/^[0-9a-f]{64}$/);
    expect(subject).not.toBe(clientSubject("11111111-2222-4333-8444-555555555555", "k"));
    expect(pollSubject("11111111-2222-4333-8444-555555555555", "k")).toBe(subject);
  });

  describe("consumeStrictRateLimit ist fail-closed", () => {
    const original = process.env.APP_DB_KEY;
    afterEach(() => {
      process.env.APP_DB_KEY = original;
      jest.mocked(createClient).mockReset();
    });

    it("ohne APP_DB_KEY: error, ohne Datenbankaufruf", async () => {
      delete process.env.APP_DB_KEY;
      const spy = jest.spyOn(console, "error").mockImplementation(() => {});
      await expect(consumeStrictRateLimit("ai_summary_poll", { pollId: "p" })).resolves.toBe("error");
      expect(createClient).not.toHaveBeenCalled();
      spy.mockRestore();
    });

    it("Datenbankfehler: error; true/false: allowed/limited", async () => {
      process.env.APP_DB_KEY = "k";
      const rpc = jest.fn();
      jest.mocked(createClient).mockResolvedValue({ rpc } as never);
      const spy = jest.spyOn(console, "error").mockImplementation(() => {});
      rpc.mockResolvedValueOnce({ data: null, error: { code: "23514" } });
      await expect(consumeStrictRateLimit("ai_summary_poll", { pollId: "p" })).resolves.toBe("error");
      rpc.mockResolvedValueOnce({ data: true, error: null });
      await expect(consumeStrictRateLimit("ai_summary_poll", { pollId: "p" })).resolves.toBe("allowed");
      rpc.mockResolvedValueOnce({ data: false, error: null });
      await expect(consumeStrictRateLimit("ai_summary_poll", { pollId: "p" })).resolves.toBe("limited");
      expect(rpc).toHaveBeenLastCalledWith("consume_rate_limit", {
        p_bucket: "ai_summary_poll",
        p_subject: pollSubject("p", "k"),
        p_limit: 20,
        p_window_seconds: 86400,
      });
      spy.mockRestore();
    });
  });
});
