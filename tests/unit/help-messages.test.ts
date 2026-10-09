import { POLL_NOT_FOUND_MESSAGE } from "@/lib/access-rules";
import { AI_SUMMARY_MESSAGES } from "@/lib/ai-summary";
import {
  HELP_AI_LABEL,
  HELP_MAX_QUESTION_LENGTH,
  HELP_MESSAGES,
  HELP_PRIVACY_NOTICE,
  HELP_REFUSAL_TEXT,
  validateHelpQuestion,
  type HelpError,
} from "@/lib/help/messages";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";

/*
 * 015: Texte und Eingabepruefung (contracts/help-action.md).
 */

describe("validateHelpQuestion", () => {
  it("trimmt und laesst 500 Zeichen zu", () => {
    expect(validateHelpQuestion("  Wie beende ich?  ")).toEqual({ ok: true, question: "Wie beende ich?" });
    expect(validateHelpQuestion("a".repeat(500))).toEqual({ ok: true, question: "a".repeat(500) });
    expect(HELP_MAX_QUESTION_LENGTH).toBe(500);
  });

  it.each([[""], ["   "], ["?!… --"], [null], [123]])("leer bzw. nur Sonderzeichen: %j", (value) => {
    expect(validateHelpQuestion(value)).toEqual({ ok: false, error: "QUESTION_EMPTY" });
  });

  it("501 Zeichen sind zu lang", () => {
    expect(validateHelpQuestion("a".repeat(501))).toEqual({ ok: false, error: "QUESTION_TOO_LONG" });
  });
});

describe("Texte", () => {
  it("wortgleich mit contracts/help-action.md", () => {
    expect(HELP_REFUSAL_TEXT).toBe(
      "Dazu steht nichts in der Hilfe der Stammtisch-Abstimmung. Bitte formuliere die Frage anders oder schau ins Impressum bzw. in die Datenschutzerklärung.",
    );
    expect(HELP_AI_LABEL).toBe("Von einer KI erstellt – kann Fehler enthalten.");
    expect(HELP_PRIVACY_NOTICE).toBe(
      "Deine Frage wird mit deinem OpenAI-Schlüssel an OpenAI übermittelt und kostet dich einen Bruchteil eines Cents. Bitte keine persönlichen Daten eingeben.",
    );
    expect(HELP_MESSAGES.NO_KEY).toBe("Hinterlege oben deinen OpenAI-Schlüssel, um die Hilfe zu nutzen.");
    expect(HELP_MESSAGES.UNAVAILABLE).toBe("Die Hilfe ist gerade nicht verfügbar. Bitte versuche es später noch einmal.");
    expect(HELP_MESSAGES.EMBEDDING_MODEL_MISSING).toContain("text-embedding-3-small");
  });

  it("deckt jeden Fehler ab und nutzt die Texte aus 014 und den Bremsen", () => {
    const errors: HelpError[] = [
      "FORBIDDEN",
      "NOT_FOUND",
      "QUESTION_EMPTY",
      "QUESTION_TOO_LONG",
      "RATE_LIMITED",
      "NO_KEY",
      "AI_KEY_INVALID",
      "AI_KEY_NO_QUOTA",
      "AI_KEY_MODEL_MISSING",
      "EMBEDDING_MODEL_MISSING",
      "POLL_LIMIT",
      "UNAVAILABLE",
    ];
    expect(Object.keys(HELP_MESSAGES).sort()).toEqual([...errors].sort());
    expect(HELP_MESSAGES.AI_KEY_INVALID).toBe(AI_SUMMARY_MESSAGES.AI_KEY_INVALID);
    expect(HELP_MESSAGES.AI_KEY_NO_QUOTA).toBe(AI_SUMMARY_MESSAGES.AI_KEY_NO_QUOTA);
    expect(HELP_MESSAGES.AI_KEY_MODEL_MISSING).toBe(AI_SUMMARY_MESSAGES.AI_KEY_MODEL_MISSING);
    expect(HELP_MESSAGES.RATE_LIMITED).toBe(RATE_LIMIT_MESSAGES.help_question);
    expect(HELP_MESSAGES.POLL_LIMIT).toBe(RATE_LIMIT_MESSAGES.help_question_poll);
    expect(HELP_MESSAGES.NOT_FOUND).toBe(POLL_NOT_FOUND_MESSAGE);
  });
});
