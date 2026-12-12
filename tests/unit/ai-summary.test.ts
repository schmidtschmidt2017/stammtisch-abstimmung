import {
  buildSummaryRequest,
  MAX_SUMMARY_LENGTH,
  parseSummaryResponse,
} from "@/lib/ai-summary";
import { RATE_LIMITS } from "@/lib/limits";
import { getMessages } from "@/lib/i18n/messages";

const de = getMessages("de");

const argument = (side: "pro" | "contra", text: string, author: string, agrees: number) => ({
  side,
  text,
  createdByName: author,
  agreementCount: agrees,
});

describe("buildSummaryRequest", () => {
  const request = buildSummaryRequest({
    title: "Wohin zum Stammtisch?",
    ended: false,
    options: [
      {
        text: "Pizzeria Roma",
        createdByName: "Bea",
        voteCount: 5,
        arguments: [
          argument("contra", "Zu teuer", "Max", 1),
          argument("pro", "Vegane Auswahl", "Bea", 4),
        ],
      },
      { text: "Thai-Imbiss", createdByName: "Lena", voteCount: 1, arguments: [] },
    ],
  });

  it("schickt Titel, Status und Stimmen gesamt", () => {
    expect(request.poll).toEqual({ title: "Wohin zum Stammtisch?", ended: false, totalVotes: 6 });
  });

  it("schickt jeden Vorschlag mit Verfasser, Stimmen und getrennten Contra-/Pro-Argumenten", () => {
    expect(request.options[0]).toEqual({
      text: "Pizzeria Roma",
      author: "Bea",
      votes: 5,
      contra: [{ text: "Zu teuer", author: "Max", agrees: 1 }],
      pro: [{ text: "Vegane Auswahl", author: "Bea", agrees: 4 }],
    });
    expect(request.options[1]).toEqual({ text: "Thai-Imbiss", author: "Lena", votes: 1, contra: [], pro: [] });
  });

  it("schickt keine internen Kennungen (nur Texte, Namen, Zahlen)", () => {
    expect(JSON.stringify(request)).not.toMatch(/"id"|clientId|isMine/);
  });
});

describe("parseSummaryResponse", () => {
  it("nimmt eine gueltige Antwort von n8n an", () => {
    expect(parseSummaryResponse({ category: "close_race", summary: "  Knapp.  " })).toEqual({
      category: "close_race",
      summary: "Knapp.",
    });
  });

  it("unbekannte Kategorie wird zu unknown, der Text bleibt", () => {
    expect(parseSummaryResponse({ category: "weird", summary: "Text" })).toEqual({ category: "unknown", summary: "Text" });
  });

  it("lehnt kaputte oder leere Antworten ab", () => {
    expect(parseSummaryResponse(null)).toBeNull();
    expect(parseSummaryResponse("Fehler")).toBeNull();
    expect(parseSummaryResponse({ category: "clear_favorite", summary: "   " })).toBeNull();
    expect(parseSummaryResponse({ category: "clear_favorite" })).toBeNull();
  });

  it("kuerzt ueberlange Texte", () => {
    const result = parseSummaryResponse({ category: "clear_favorite", summary: "x".repeat(MAX_SUMMARY_LENGTH + 500) });
    expect(result?.summary.length).toBe(MAX_SUMMARY_LENGTH);
  });
});

describe("Bremse fuer KI-Zusammenfassungen", () => {
  it("hoechstens 3 je 10 Minuten", () => {
    expect(RATE_LIMITS.ai_summary).toEqual({ limit: 3, windowSeconds: 600 });
  });
});

describe("014: Teilnehmer sehen keinen Anbieter (FR-033)", () => {
  it("Meldungen fuer Teilnehmer, Kennzeichnung und Wartehinweis nennen weder n8n noch Claude noch OpenAI", () => {
    const participantTexts = [
      de.aiSummary.errors.NOT_FOUND,
      de.aiSummary.errors.RATE_LIMITED,
      de.aiSummary.errors.POLL_LIMIT,
      de.aiSummary.errors.UNAVAILABLE,
      de.aiSummary.disclaimer,
      de.aiSummary.wait,
    ];
    for (const text of participantTexts) {
      expect(text).not.toMatch(/n8n|Claude|OpenAI/i);
    }
  });

  it("Hinweise nur fuer den Organisator nennen sein OpenAI-Konto", () => {
    expect(de.aiSummary.errors.AI_KEY_INVALID).toContain("OpenAI-Schlüssel");
    expect(de.aiSummary.errors.AI_KEY_NO_QUOTA).toContain("„Testen“");
    expect(de.aiSummary.errors.AI_KEY_MODEL_MISSING).toContain("OpenAI-Konto");
  });
});
