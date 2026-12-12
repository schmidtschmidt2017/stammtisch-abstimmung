

import {
  HELP_MAX_QUESTION_LENGTH,
  validateHelpQuestion,
  type HelpError,
} from "@/lib/help/messages";
import { getMessages } from "@/lib/i18n/messages";

const de = getMessages("de");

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
    expect(de.help.refusal).toBe(
      "Dazu steht nichts in der Hilfe der Stammtisch-Abstimmung. Bitte formuliere die Frage anders oder schau ins Impressum bzw. in die Datenschutzerklärung.",
    );
    expect(de.help.aiLabel).toBe("Von einer KI erstellt – kann Fehler enthalten.");
    expect(de.help.privacyNotice).toBe(
      "Deine Frage wird mit deinem OpenAI-Schlüssel an OpenAI übermittelt und kostet dich einen Bruchteil eines Cents. Bitte keine persönlichen Daten eingeben.",
    );
    expect(de.help.errors.NO_KEY).toBe("Hinterlege oben deinen OpenAI-Schlüssel, um die Hilfe zu nutzen.");
    expect(de.help.errors.UNAVAILABLE).toBe("Die Hilfe ist gerade nicht verfügbar. Bitte versuche es später noch einmal.");
    expect(de.help.errors.EMBEDDING_MODEL_MISSING).toContain("text-embedding-3-small");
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
    expect(Object.keys(de.help.errors).sort()).toEqual([...errors].sort());
    expect(de.help.errors.AI_KEY_INVALID).toBe(de.aiSummary.errors.AI_KEY_INVALID);
    expect(de.help.errors.AI_KEY_NO_QUOTA).toBe(de.aiSummary.errors.AI_KEY_NO_QUOTA);
    expect(de.help.errors.AI_KEY_MODEL_MISSING).toBe(de.aiSummary.errors.AI_KEY_MODEL_MISSING);
    expect(de.help.errors.RATE_LIMITED).toBe(de.rateLimit.help_question);
    expect(de.help.errors.POLL_LIMIT).toBe(de.rateLimit.help_question_poll);
    expect(de.help.errors.NOT_FOUND).toBe(de.common.pollGone);
  });
});
