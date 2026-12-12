import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { CreatePollState } from "@/app/actions";
import { DEFAULT_SITE_TITLE } from "@/lib/branding";
import { getMessages } from "@/lib/i18n/messages";
import { berlinLocalToUtc, validateEnd } from "@/lib/poll-end";
import {
  canGoTo,
  canRemoveOption,
  endPresets,
  enterGoesForward,
  filledOptions,
  findDuplicateOptions,
  firstInvalidStep,
  forwardAction,
  historyDirection,
  historyMove,
  INITIAL_WIZARD_VALUES,
  laterStep,
  navigate,
  nextStep,
  optionCountLabel,
  optionFieldsToFill,
  previousStep,
  progressPercent,
  removeOptionAt,
  stepForError,
  stepFromHistory,
  stepIndex,
  stepStatuses,
  stepName,
  summarizePoll,
  validateStep,
  wizardErrorMessage,
  WIZARD_HISTORY_KEY,
  WIZARD_STEPS,
  withWizardHistory,
  type WizardChecks,
  type WizardError,
  type WizardStepId,
  type WizardValues,
} from "@/lib/poll-wizard";
import { MAX_DISPLAY_NAME_LENGTH } from "@/lib/validation";

/*
 * 017: Abstimmung in Schritten erstellen - reine Regeln des Assistenten
 * (Schritte, Pruefung, Navigation, Fehler -> Schritt, Schnellwahl) und die
 * Verdrahtung im Erstell-Formular.
 */

// Heute ist Di., 20.10.2026, 12:00 Uhr deutscher Zeit (Sommerzeit, UTC+2).
const NOW = new Date("2026-10-20T10:00:00Z");

const VALID: WizardValues = {
  title: "Wohin geht der nächste Ausflug?",
  displayName: "Jürgen",
  options: ["Biergarten", "Pizzeria", ""],
  endsAt: "2026-10-27T20:00",
  voteVisibility: "open",
  siteTitle: "Veganer Stammtisch",
};

function withValues(patch: Partial<WizardValues>): WizardValues {
  return { ...VALID, ...patch };
}

describe("Schritte (017/FR-001)", () => {
  it("hat fuenf Schritte in fester Reihenfolge", () => {
    expect(WIZARD_STEPS.map((step) => step.id)).toEqual(["topic", "options", "rules", "look", "review"]);
    expect(WIZARD_STEPS.map((step) => stepName(step.id))).toEqual(["Thema", "Vorschläge", "Regeln", "Aussehen", "Prüfen"]);
    expect(WIZARD_STEPS.map((step) => stepName(step.id, "en"))).toEqual(["Topic", "Suggestions", "Rules", "Look", "Review"]);
  });

  it("kennt Position, naechsten und vorherigen Schritt", () => {
    expect(stepIndex("topic")).toBe(0);
    expect(stepIndex("review")).toBe(4);
    expect(nextStep("topic")).toBe("options");
    expect(nextStep("look")).toBe("review");
    expect(nextStep("review")).toBeNull();
    expect(previousStep("options")).toBe("topic");
    expect(previousStep("topic")).toBeNull();
  });

  it("startet leer mit zwei Vorschlagsfeldern und offen", () => {
    expect(INITIAL_WIZARD_VALUES).toEqual({
      title: "",
      displayName: "",
      options: ["", ""],
      endsAt: "",
      voteVisibility: "open",
      siteTitle: "",
    });
  });
});

describe("validateStep (017/FR-005)", () => {
  it("laesst gueltige Eingaben in jedem Schritt durch", () => {
    for (const step of WIZARD_STEPS) {
      expect(validateStep(step.id, VALID, NOW)).toBeNull();
    }
  });

  it("Thema: Titel 3-120 Zeichen, getrimmt; Name ist optional", () => {
    expect(validateStep("topic", withValues({ title: "" }), NOW)).toBe("TITLE_REQUIRED");
    expect(validateStep("topic", withValues({ title: "  ab  " }), NOW)).toBe("TITLE_REQUIRED");
    expect(validateStep("topic", withValues({ title: "x".repeat(121) }), NOW)).toBe("TITLE_REQUIRED");
    expect(validateStep("topic", withValues({ title: "abc" }), NOW)).toBeNull();
    expect(validateStep("topic", withValues({ displayName: "" }), NOW)).toBeNull();
  });

  it("Vorschläge: mindestens 2 nicht-leere", () => {
    expect(validateStep("options", withValues({ options: ["", ""] }), NOW)).toBe("OPTIONS_REQUIRED");
    expect(validateStep("options", withValues({ options: ["Pizza", "   "] }), NOW)).toBe("OPTIONS_REQUIRED");
    expect(validateStep("options", withValues({ options: ["", "Pizza", "", "Sushi"] }), NOW)).toBeNull();
  });

  it("Vorschläge: doppelte sind ein Fehler", () => {
    expect(validateStep("options", withValues({ options: ["Pizza", " pizza "] }), NOW)).toBe("OPTIONS_DUPLICATE");
    // Zu wenige zaehlt zuerst.
    expect(validateStep("options", withValues({ options: ["Pizza", "", ""] }), NOW)).toBe("OPTIONS_REQUIRED");
  });

  it("Regeln: Ende leer = kein Ende, sonst gueltig, in der Zukunft, hoechstens 6 Monate", () => {
    expect(validateStep("rules", withValues({ endsAt: "" }), NOW)).toBeNull();
    expect(validateStep("rules", withValues({ endsAt: "   " }), NOW)).toBeNull();
    expect(validateStep("rules", withValues({ endsAt: "kaputt" }), NOW)).toBe("END_INVALID");
    expect(validateStep("rules", withValues({ endsAt: "2026-10-20T11:59" }), NOW)).toBe("END_IN_PAST");
    expect(validateStep("rules", withValues({ endsAt: "2027-06-01T20:00" }), NOW)).toBe("END_TOO_FAR");
    expect(validateStep("rules", withValues({ endsAt: "2026-10-20T12:01", voteVisibility: "secret" }), NOW)).toBeNull();
  });

  it("Aussehen: Ueberschrift hoechstens 60 Zeichen, leer erlaubt", () => {
    expect(validateStep("look", withValues({ siteTitle: "" }), NOW)).toBeNull();
    expect(validateStep("look", withValues({ siteTitle: "x".repeat(60) }), NOW)).toBeNull();
    expect(validateStep("look", withValues({ siteTitle: "x".repeat(61) }), NOW)).toBe("SITE_TITLE_TOO_LONG");
  });

  it("Prüfen hat keine eigenen Eingaben", () => {
    expect(validateStep("review", INITIAL_WIZARD_VALUES, NOW)).toBeNull();
  });
});

describe("Navigation (017/FR-004)", () => {
  const empty = INITIAL_WIZARD_VALUES;

  it("findet den ersten ungueltigen Schritt", () => {
    expect(firstInvalidStep(VALID, NOW)).toBeNull();
    expect(firstInvalidStep(empty, NOW)).toEqual({ step: "topic", error: "TITLE_REQUIRED" });
    expect(firstInvalidStep(withValues({ options: ["A", "a"], siteTitle: "x".repeat(61) }), NOW)).toEqual({
      step: "options",
      error: "OPTIONS_DUPLICATE",
    });
  });

  it("prueft nur die Schritte vor dem Ziel", () => {
    const badLook = withValues({ siteTitle: "x".repeat(61) });
    expect(firstInvalidStep(badLook, NOW, "look")).toBeNull();
    expect(firstInvalidStep(badLook, NOW, "review")).toEqual({ step: "look", error: "SITE_TITLE_TOO_LONG" });
  });

  it("canGoTo: nach vorne nur, wenn alle Schritte davor gueltig sind", () => {
    expect(canGoTo("topic", empty, NOW)).toBe(true);
    expect(canGoTo("options", empty, NOW)).toBe(false);
    expect(canGoTo("review", empty, NOW)).toBe(false);
    const topicOnly = withValues({ options: ["", ""] });
    expect(canGoTo("options", topicOnly, NOW)).toBe(true);
    expect(canGoTo("rules", topicOnly, NOW)).toBe(false);
    expect(canGoTo("review", VALID, NOW)).toBe(true);
  });

  it("Weiter mit gueltigen Eingaben fuehrt zum Ziel", () => {
    expect(navigate("topic", "options", VALID, NOW)).toEqual({ step: "options", error: null });
    expect(navigate("options", "review", VALID, NOW)).toEqual({ step: "review", error: null });
  });

  it("nach vorne mit Fehler landet beim ersten ungueltigen Schritt", () => {
    expect(navigate("topic", "review", empty, NOW)).toEqual({ step: "topic", error: "TITLE_REQUIRED" });
    const badOptions = withValues({ options: ["Pizza", ""] });
    expect(navigate("look", "review", badOptions, NOW)).toEqual({ step: "options", error: "OPTIONS_REQUIRED" });
    expect(navigate("topic", "options", withValues({ title: "a" }), NOW)).toEqual({
      step: "topic",
      error: "TITLE_REQUIRED",
    });
  });

  it("Zurueck ist immer erlaubt, auch mit ungueltigen Eingaben", () => {
    expect(navigate("review", "topic", empty, NOW)).toEqual({ step: "topic", error: null });
    expect(navigate("look", "options", empty, NOW)).toEqual({ step: "options", error: null });
    expect(navigate("rules", "rules", empty, NOW)).toEqual({ step: "rules", error: null });
  });
});

describe("Halb ausgefuelltes Ende (017/FR-016)", () => {
  // Datum ohne Uhrzeit: Der Browser liefert "" und validity.badInput.
  const noEnd = withValues({ endsAt: "" });
  const incomplete = { endIncomplete: true };

  it("gilt nicht als 'kein Ende', sondern als ungueltiges Datum", () => {
    expect(validateStep("rules", noEnd, NOW)).toBeNull();
    expect(validateStep("rules", noEnd, NOW, incomplete)).toBe("END_INVALID");
    expect(wizardErrorMessage("END_INVALID")).toMatch(/Datum mit Uhrzeit/);
  });

  it("sperrt den Weg hinter 'Regeln' und das Absenden", () => {
    expect(canGoTo("rules", noEnd, NOW, incomplete)).toBe(true);
    expect(canGoTo("look", noEnd, NOW, incomplete)).toBe(false);
    expect(navigate("options", "review", noEnd, NOW, incomplete)).toEqual({ step: "rules", error: "END_INVALID" });
    expect(firstInvalidStep(noEnd, NOW, undefined, incomplete)).toEqual({ step: "rules", error: "END_INVALID" });
    // Zurueck bleibt frei.
    expect(navigate("look", "topic", noEnd, NOW, incomplete)).toEqual({ step: "topic", error: null });
  });

  it("betrifft nur den Schritt 'Regeln'", () => {
    for (const step of ["topic", "options", "look", "review"] as const) {
      expect(validateStep(step, noEnd, NOW, incomplete)).toBeNull();
    }
  });
});

describe("Hauptknopf und Enter (017/FR-003, FR-012)", () => {
  it("Weiter fuehrt zum naechsten Schritt, auf 'Prüfen' gibt es stattdessen Erstellen", () => {
    expect(forwardAction("topic", false)).toEqual({ target: "options", label: "Weiter" });
    expect(forwardAction("options", false)).toEqual({ target: "rules", label: "Weiter" });
    expect(forwardAction("rules", false)).toEqual({ target: "look", label: "Weiter" });
    expect(forwardAction("look", false)).toEqual({ target: "review", label: "Weiter" });
    expect(forwardAction("review", false)).toBeNull();
  });

  it("nach 'Ändern' fuehrt 'Zur Prüfung' direkt zurueck", () => {
    expect(forwardAction("topic", true)).toEqual({ target: "review", label: "Zur Prüfung" });
    expect(forwardAction("rules", true)).toEqual({ target: "review", label: "Zur Prüfung" });
    expect(forwardAction("review", true)).toBeNull();
  });

  it("Enter in einem Eingabefeld der Schritte 1-4 fuehrt weiter, sonst nicht", () => {
    for (const step of ["topic", "options", "rules", "look"] as const) {
      expect(enterGoesForward(step, true)).toBe(true);
      expect(enterGoesForward(step, false)).toBe(false);
    }
    expect(enterGoesForward("review", true)).toBe(false);
    expect(enterGoesForward("review", false)).toBe(false);
  });
});

describe("Schrittanzeige (017/FR-002)", () => {
  it("kennt den spaeteren von zwei Schritten", () => {
    expect(laterStep("topic", "rules")).toBe("rules");
    expect(laterStep("review", "options")).toBe("review");
    expect(laterStep("look", "look")).toBe("look");
  });

  it("zeigt erledigt, aktuell und offen", () => {
    expect(stepStatuses("topic", "topic")).toEqual(["current", "open", "open", "open", "open"]);
    expect(stepStatuses("rules", "rules")).toEqual(["done", "done", "current", "open", "open"]);
    expect(stepStatuses("review", "review")).toEqual(["done", "done", "done", "done", "current"]);
  });

  it("behaelt die Haken nach einem Sprung zurueck (z. B. mit 'Ändern')", () => {
    expect(stepStatuses("topic", "review")).toEqual(["current", "done", "done", "done", "open"]);
    expect(stepStatuses("options", "look")).toEqual(["done", "current", "done", "open", "open"]);
  });

  it("fuellt den Balken bis zum weitesten erreichten Schritt", () => {
    expect(progressPercent("topic", "topic")).toBe(20);
    expect(progressPercent("rules", "rules")).toBe(60);
    expect(progressPercent("topic", "review")).toBe(100);
    expect(progressPercent("look", "options")).toBe(80);
  });
});

describe("Browser-Verlauf (017/FR-015)", () => {
  it("legt den Schritt neben die Angaben von Next.js", () => {
    const nextState = { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: { tree: [] } };
    expect(withWizardHistory(nextState, "form-1", "rules")).toEqual({
      ...nextState,
      [WIZARD_HISTORY_KEY]: { formId: "form-1", step: "rules" },
    });
    expect(withWizardHistory(null, "form-1", "topic")).toEqual({
      [WIZARD_HISTORY_KEY]: { formId: "form-1", step: "topic" },
    });
    // Eigener Schluessel, kein interner von Next.js (__NA, __PRIVATE_...).
    expect(WIZARD_HISTORY_KEY).not.toMatch(/^_/);
  });

  it("liest nur Eintraege dieses Formulars", () => {
    const state = withWizardHistory({ __NA: true }, "form-1", "look");
    expect(stepFromHistory(state, "form-1")).toBe("look");
    // Eintrag von frueher, z. B. vor dem Neuladen der Seite
    expect(stepFromHistory(state, "form-2")).toBeNull();
    expect(stepFromHistory(state, null)).toBeNull();
    expect(stepFromHistory(null, "form-1")).toBeNull();
    expect(stepFromHistory({ __NA: true }, "form-1")).toBeNull();
    expect(stepFromHistory({ [WIZARD_HISTORY_KEY]: { formId: "form-1", step: "kaputt" } }, "form-1")).toBeNull();
    expect(stepFromHistory({ [WIZARD_HISTORY_KEY]: "rules" }, "form-1")).toBeNull();
  });

  it("erkennt die Richtung, wo der Browser die Position kennt", () => {
    expect(historyDirection(5, 4)).toBe("back");
    expect(historyDirection(4, 6)).toBe("forward");
    expect(historyDirection(4, 4)).toBeNull();
    expect(historyDirection(null, 4)).toBeNull();
    expect(historyDirection(4, null)).toBeNull();
  });

  describe("Zurueck-/Vor-Taste (historyMove)", () => {
    const entry = (step: WizardStepId, formId = "form-1") => withWizardHistory({ __NA: true }, formId, step);
    const move = (
      state: unknown,
      current: WizardStepId,
      direction: "back" | "forward" | null,
      values: WizardValues = VALID,
      checks: WizardChecks = {},
    ) => historyMove({ state, formId: "form-1", current, direction, values, now: NOW, checks });

    it("zurueck zum Schritt des Eintrags - auch mit ungueltigen Eingaben", () => {
      expect(move(entry("options"), "rules", "back")).toEqual({ action: "show", step: "options", error: null, relabel: false });
      expect(move(entry("topic"), "review", null, INITIAL_WIZARD_VALUES)).toEqual({
        action: "show",
        step: "topic",
        error: null,
        relabel: false,
      });
    });

    it("zurueck zu einem spaeteren Schritt (nach 'Ändern'), wenn alles davor gueltig ist", () => {
      expect(move(entry("review"), "topic", "back")).toEqual({ action: "show", step: "review", error: null, relabel: false });
    });

    it("nach vorne gesperrt: erster ungueltiger Schritt mit Meldung, Eintrag wird umgeschrieben", () => {
      const noTitle = withValues({ title: "" });
      expect(move(entry("review"), "topic", "back", noTitle)).toEqual({
        action: "show",
        step: "topic",
        error: "TITLE_REQUIRED",
        relabel: true,
      });
      expect(move(entry("rules"), "options", "forward", withValues({ options: ["Pizza", ""] }))).toEqual({
        action: "show",
        step: "options",
        error: "OPTIONS_REQUIRED",
        relabel: true,
      });
      // Halb ausgefuelltes Ende sperrt auch hier (FR-016).
      expect(move(entry("review"), "rules", "forward", withValues({ endsAt: "" }), { endIncomplete: true })).toEqual({
        action: "show",
        step: "rules",
        error: "END_INVALID",
        relabel: true,
      });
    });

    it("Eintraege eines frueheren Formulars werden uebersprungen, damit die Taste nicht ins Leere geht", () => {
      const stale = entry("look", "form-alt");
      expect(move(stale, "topic", "back")).toEqual({ action: "skip", direction: "back" });
      expect(move(stale, "topic", "forward")).toEqual({ action: "skip", direction: "forward" });
      // Ohne bekannte Richtung (aeltere Browser): nichts tun statt raten.
      expect(move(stale, "topic", null)).toEqual({ action: "ignore" });
    });

    it("derselbe Schritt noch einmal wird uebersprungen", () => {
      expect(move(entry("options"), "options", "back")).toEqual({ action: "skip", direction: "back" });
      expect(move(entry("options"), "options", null)).toEqual({ action: "ignore" });
    });

    it("fremde Eintraege (andere Seiten) ueberlaesst sie Next.js", () => {
      expect(move({ __NA: true }, "rules", "back")).toEqual({ action: "ignore" });
      expect(move(null, "rules", "back")).toEqual({ action: "ignore" });
    });
  });
});

describe("Fehler -> Schritt (017/FR-011)", () => {
  // Record ueber alle Fehlercodes von createPoll: kommt ein neuer Code dazu,
  // schlaegt schon die Typpruefung fehl.
  const SERVER_ERRORS: Record<NonNullable<CreatePollState["error"]>, WizardStepId> = {
    TITLE_REQUIRED: "topic",
    OPTIONS_REQUIRED: "options",
    END_INVALID: "rules",
    END_IN_PAST: "rules",
    END_TOO_FAR: "rules",
    SITE_TITLE_TOO_LONG: "look",
    RATE_LIMITED: "review",
    UNKNOWN: "review",
  };

  it.each(Object.entries(SERVER_ERRORS))("%s gehoert zu Schritt %s", (error, step) => {
    expect(stepForError(error as WizardError)).toBe(step);
  });

  it("doppelte Vorschlaege gehoeren zu den Vorschlaegen", () => {
    expect(stepForError("OPTIONS_DUPLICATE")).toBe("options");
  });

  it("hat fuer jeden Fehler einen deutschen Text", () => {
    const codes: WizardError[] = [...(Object.keys(SERVER_ERRORS) as WizardError[]), "OPTIONS_DUPLICATE"];
    for (const code of codes) {
      expect(wizardErrorMessage(code)).toMatch(/\S{3,}/);
    }
    expect(wizardErrorMessage("TITLE_REQUIRED")).toBe("Bitte gib einen Titel mit 3–120 Zeichen ein.");
    expect(wizardErrorMessage("OPTIONS_REQUIRED")).toMatch(/mindestens 2 Vorschläge/);
    expect(wizardErrorMessage("OPTIONS_DUPLICATE")).toMatch(/doppelt|einmal/);
  });
});

describe("Vorschlaege (017/FR-007)", () => {
  it("erkennt doppelte getrimmt und ohne Gross-/Kleinschreibung", () => {
    expect(findDuplicateOptions(["Pizza", " pizza ", "PIZZA", "Sushi"])).toEqual([1, 2]);
    expect(findDuplicateOptions(["Pizza  Hut", "pizza hut"])).toEqual([1]);
    expect(findDuplicateOptions(["Pizza", "Pizzeria", "Café", "Cafe"])).toEqual([]);
  });

  it("ignoriert leere Felder beim Vergleich", () => {
    expect(findDuplicateOptions(["", " ", "Pizza", ""])).toEqual([]);
  });

  it("zaehlt nur ausgefuellte Vorschlaege, getrimmt", () => {
    expect(filledOptions([" Pizza ", "", "  ", "Sushi"])).toEqual(["Pizza", "Sushi"]);
    expect(optionCountLabel(0)).toBe("0 Vorschläge");
    expect(optionCountLabel(1)).toBe("1 Vorschlag");
    expect(optionCountLabel(3)).toBe("3 Vorschläge");
  });

  it("entfernt einzelne Felder, aber nie unter 2", () => {
    expect(canRemoveOption(["a", "b"])).toBe(false);
    expect(canRemoveOption(["a", "b", "c"])).toBe(true);
    expect(removeOptionAt(["a", "b", "c"], 1)).toEqual(["a", "c"]);
    expect(removeOptionAt(["a", "b"], 0)).toEqual(["a", "b"]);
    expect(removeOptionAt(["a", "b", "c"], 7)).toEqual(["a", "b", "c"]);
  });

  it("nennt die leeren Felder, die bis zur Mindestzahl fehlen (von oben)", () => {
    expect(optionFieldsToFill(["", ""])).toEqual([0, 1]);
    expect(optionFieldsToFill(["Pizza", ""])).toEqual([1]);
    expect(optionFieldsToFill(["", " ", "Pizza", ""])).toEqual([0]);
    expect(optionFieldsToFill(["Pizza", "Sushi", ""])).toEqual([]);
  });
});

describe("Schnellwahl fuer das Ende (017/FR-008)", () => {
  function presetValues(now: Date): Record<string, string> {
    return Object.fromEntries(endPresets(now).map((preset) => [preset.label, preset.value]));
  }

  it("bietet Kein Ende, Morgen 20:00, In 3 Tagen, In 1 Woche", () => {
    expect(endPresets(NOW).map((preset) => preset.label)).toEqual([
      "Kein Ende",
      "Morgen 20:00",
      "In 3 Tagen",
      "In 1 Woche",
    ]);
  });

  it("rechnet 20:00 Uhr deutscher Zeit, auch ueber die Zeitumstellung am 25.10.", () => {
    expect(presetValues(NOW)).toEqual({
      "Kein Ende": "",
      "Morgen 20:00": "2026-10-21T20:00",
      "In 3 Tagen": "2026-10-23T20:00",
      "In 1 Woche": "2026-10-27T20:00",
    });
    // Sommerzeit (UTC+2) vor, Winterzeit (UTC+1) nach der Umstellung.
    expect(berlinLocalToUtc("2026-10-21T20:00")?.toISOString()).toBe("2026-10-21T18:00:00.000Z");
    expect(berlinLocalToUtc(presetValues(NOW)["In 1 Woche"])?.toISOString()).toBe("2026-10-27T19:00:00.000Z");
  });

  it("zaehlt die Tage nach deutschem Kalender (kurz nach Mitternacht)", () => {
    // 22:30 UTC = 00:30 Uhr am 21.10. in Berlin
    const afterMidnight = new Date("2026-10-20T22:30:00Z");
    expect(presetValues(afterMidnight)["Morgen 20:00"]).toBe("2026-10-22T20:00");
  });

  it("geht ueber Monats- und Jahresgrenzen", () => {
    const newYearsEve = new Date("2026-12-31T12:00:00Z");
    expect(presetValues(newYearsEve)).toMatchObject({
      "Morgen 20:00": "2027-01-01T20:00",
      "In 3 Tagen": "2027-01-03T20:00",
      "In 1 Woche": "2027-01-07T20:00",
    });
  });

  it("liefert nur Werte, die die Pruefung des Servers bestehen", () => {
    for (const preset of endPresets(NOW)) {
      if (preset.value) {
        expect(validateEnd(berlinLocalToUtc(preset.value), NOW)).toBeNull();
      }
      expect(validateStep("rules", withValues({ endsAt: preset.value }), NOW)).toBeNull();
    }
  });
});

describe("Zusammenfassung (017/FR-010)", () => {
  it("fasst alle Eingaben zusammen", () => {
    expect(summarizePoll(withValues({ title: "  Ausflug  ", options: [" Biergarten ", "", "Pizzeria"] }))).toEqual({
      title: "Ausflug",
      displayName: "Jürgen",
      options: ["Biergarten", "Pizzeria"],
      end: "Di., 27.10.2026, 20:00 Uhr",
      visibility: "Offen",
      visibilityDescription: "bei jedem Vorschlag steht, wer dafür gestimmt hat.",
      siteTitle: "Veganer Stammtisch",
      siteTitleIsDefault: false,
    });
  });

  it("nennt Standards fuer leere optionale Angaben", () => {
    const summary = summarizePoll(
      withValues({ displayName: "  ", endsAt: "", voteVisibility: "secret", siteTitle: "" }),
    );
    expect(summary.displayName).toBe("Organisator");
    expect(summary.end).toBe("Kein Ende");
    expect(summary.visibility).toBe("Geheim");
    expect(summary.visibilityDescription).toBe("alle sehen nur die Anzahl der Stimmen.");
    expect(summary.siteTitle).toBe(DEFAULT_SITE_TITLE);
    expect(summary.siteTitleIsDefault).toBe(true);
  });
});

describe("Verdrahtung im Erstell-Formular (017/FR-006)", () => {
  const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

  const form = read("components/poll-form.tsx");
  // Die Schritte koennen in eigene Dateien ausgelagert sein (components/poll-wizard-*.tsx).
  const localParts = [...form.matchAll(/from "@\/(components\/poll-wizard-[\w-]+)"/g)].map((m) => read(`${m[1]}.tsx`));
  const source = [form, ...localParts].join("\n");

  it("nutzt die Regeln aus lib/poll-wizard und schickt an createPoll", () => {
    expect(form).toMatch(/from "@\/lib\/poll-wizard"/);
    expect(form).toMatch(/useActionState\(\s*createPoll/);
    // React 19 leert sonst das Formular bei einer Fehlermeldung.
    expect(form).toMatch(/onSubmit=\{handleSubmit\}/);
    expect(form).toMatch(/startTransition\(/);
  });

  it.each(["title", "displayName", "siteTitle", "endsAt", "voteVisibility", "options"])(
    "sendet das Feld %s",
    (name) => {
      expect(source).toMatch(new RegExp(`name="${name}"`));
    },
  );

  it("createPoll liest weiterhin dieselben Feldnamen", () => {
    const actions = read("app/actions.ts");
    for (const name of ["title", "displayName", "siteTitle", "endsAt", "voteVisibility"]) {
      expect(actions).toContain(`formData.get("${name}")`);
    }
    expect(actions).toMatch(/formData\s*\.getAll\("options"\)/);
  });

  it("zeigt die Schritte mit aria-current und behaelt alle im DOM", () => {
    expect(source).toMatch(/aria-current=\{[^}]*"step"/);
    expect(source).toMatch(/hidden=\{/);
  });

  it("lib/poll-wizard ist reine Logik ohne React und ohne Server-Module", () => {
    const lib = read("lib/poll-wizard.ts");
    expect(lib).not.toMatch(/from "react"/);
    expect(lib).not.toMatch(/server-only|@\/lib\/supabase|next\//);
  });

  it("Weiter und Erstellen sind verschiedene Knoepfe, ein Klick auf Weiter sendet nie ab", () => {
    // Ohne verschiedene keys wechselt React nur den type des <button>; der
    // Browser fuehrt einen echten Klick oder Enter auf "Weiter" in Schritt 4
    // dann als Absenden aus und die Abstimmung entsteht ohne die Pruefseite.
    const submitButtons = [...source.matchAll(/<Button\b[^>]*\btype="submit"[^>]*>/g)].map((m) => m[0]);
    expect(submitButtons).toHaveLength(1);
    expect(submitButtons[0]).toMatch(/\bkey="create"/);
    expect(form).toMatch(/<Button\b[^>]*\bkey="next"[^>]*\btype="button"[^>]*\bonClick=\{goForward\}/);
  });

  it("nutzt die Regeln: Sperre nach vorne, Serverfehler, Pruefung vor dem Absenden (FR-004, FR-011)", () => {
    expect(form).toMatch(/navigate\(\s*step,\s*target,\s*values/);
    expect(form).toMatch(/stepForError\(\s*state\.error\s*\)/);
    expect(form).toMatch(/firstInvalidStep\(\s*values/);
    // Klick in der Schrittanzeige und Zurueck-Taste des Browsers laufen ueber dieselbe Sperre.
    expect(form).toMatch(/onSelect=\{goTo\}/);
    expect(form).toMatch(/useStepHistory\(\s*step,\s*traverseHistory\s*\)/);
    expect(form).toMatch(/historyMove\(\{[\s\S]{0,120}current: step/);
    // Klick auf den aktuellen Schritt laesst eine Meldung stehen.
    expect(form).toMatch(/if \(target === step\) return;/);
  });

  it("Zurück, Weiter bzw. Zur Prüfung und Erstellen (FR-003)", () => {
    expect(form).toMatch(/onClick=\{goBack\}/);
    expect(form).toContain("{t.back}");
    expect(form).toMatch(/forwardAction\(\s*step,\s*returnToReview,\s*locale\s*\)/);
    expect(form).toMatch(/\{forward\.label\}/);
    expect(form).toContain("{isPending ? t.creating : t.create}");
    // 018: die Texte stehen im Woerterbuch.
    expect(getMessages("de").wizard.back).toBe("Zurück");
    expect(getMessages("de").wizard.creating).toBe("Wird erstellt…");
  });

  it("Enter in einem Feld wirkt wie Weiter (FR-012)", () => {
    expect(form).toMatch(/onKeyDown=\{handleKeyDown\}/);
    expect(form).toMatch(/event\.key !== "Enter"[\s\S]{0,200}enterGoesForward\(\s*step/);
    expect(form).toMatch(/event\.preventDefault\(\);\s*goForward\(\);/);
  });

  it("Fokus auf die Ueberschrift, Meldungen werden vorgelesen (FR-013)", () => {
    expect(source).toMatch(/tabIndex=\{-1\}/);
    expect(form).toMatch(/setFocusTarget\(\{ id: wizardHeadingId\(/);
    expect(source).toMatch(/role="alert"/);
    // Springt der Fokus wegen eines Fehlers auf die Ueberschrift, nennt sie die Meldung.
    expect(source).toMatch(/aria-describedby=\{error \? errorId\(id\) : undefined\}/);
  });

  it("Prüfseite mit Ändern und Datenschutzhinweis (FR-010, 003/FR-015)", () => {
    expect(form).toMatch(/onEdit=\{editStep\}/);
    expect(source).toContain("Ändern");
    expect(source).toMatch(/<PrivacyLink \/>/);
    expect(source).toMatch(/RETENTION_MONTHS/);
    // Waehrend des Absendens kein Schrittwechsel ueber "Ändern".
    expect(form).toMatch(/<ReviewStep[^>]*disabled=\{isPending\}/);
    expect(source).toMatch(/onClick=\{\(\) => onEdit\(step\)\}\s*disabled=\{disabled\}/);
  });

  it("halb ausgefuelltes Ende sperrt Weiter und Erstellen (FR-016)", () => {
    expect(form).toMatch(/validity\.badInput/);
    expect(form).toMatch(/navigate\([\s\S]{0,80}?browserChecks\(\)\)/);
    expect(form).toMatch(/firstInvalidStep\([\s\S]{0,80}?browserChecks\(\)\)/);
    expect(source).toMatch(/ref=\{endsAtRef\}/);
  });

  it("Schritte sind Eintraege im Browser-Verlauf (FR-015)", () => {
    expect(form).toMatch(/window\.history\.pushState\(withWizardHistory\(/);
    expect(form).toMatch(/addEventListener\("popstate"/);
    expect(form).toMatch(/historyDirection\(lastIndex\.current, index\)/);
    // Weitergehen und Umschreiben folgen der Entscheidung aus historyMove.
    expect(form).toMatch(/move\.action === "skip"[\s\S]{0,160}window\.history\.back\(\)/);
    expect(form).toMatch(/move\.relabel[\s\S]{0,200}window\.history\.replaceState\(withWizardHistory\(/);
  });

  it("Schrittanzeige behaelt Haken und Balken bis zum weitesten Schritt (FR-002)", () => {
    expect(form).toMatch(/furthest=\{furthest\}/);
    expect(source).toMatch(/stepStatuses\(current, furthest\)/);
    expect(source).toMatch(/progressPercent\(current, furthest\)/);
  });

  it("Meldungen stehen direkt am Feld, fehlerhafte Felder sind rot umrandet", () => {
    expect(source).toMatch(/name="title"[\s\S]*?<StepError step="topic"[\s\S]*?name="displayName"/);
    expect(source).toMatch(/name="endsAt"[\s\S]*?\/>\s*<StepError step="rules"/);
    expect(source).toMatch(/name="siteTitle"[\s\S]*?\/>\s*<StepError step="look"/);
    // Bei "zu wenige Vorschläge" sind die fehlenden Felder markiert.
    expect(source).toMatch(/optionFieldsToFill\(values\.options\)/);
    // Auch im Fokus rot (aria-Varianten stehen im CSS hinter focus:).
    expect(read("components/ui/input.tsx")).toMatch(/aria-\[invalid=true\]:ring-2 aria-\[invalid=true\]:ring-red-500/);
  });

  it("Tippflaechen fuer den Finger sind mindestens 40 px hoch", () => {
    expect(source).toMatch(/removeOption\(index \+ 1\)\}\s*className="[^"]*\bsize-10\b/);
    expect(source).toMatch(/onClick=\{onAdd\}\s*className="[^"]*\bmin-h-10\b/);
    expect(source).toMatch(/onClick=\{\(\) => onPreset\(preset\.id\)\}\s*className="[^"]*\bmin-h-10\b/);
    expect(source).toMatch(/editSection\(title\)\}\s*className="[^"]*\bmin-h-10\b/);
  });

  it("Name des Organisators hoechstens 60 Zeichen wie bei Teilnehmern", () => {
    expect(MAX_DISPLAY_NAME_LENGTH).toBe(60);
    expect(source).toMatch(/name="displayName"[\s\S]{0,300}maxLength=\{MAX_DISPLAY_NAME_LENGTH\}/);
  });
});
