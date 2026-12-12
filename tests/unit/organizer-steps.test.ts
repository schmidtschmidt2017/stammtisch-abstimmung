import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { LocaleProvider } from "@/components/i18n-provider";
import { OrganizerSteps } from "@/components/organizer-steps";
import { getMessages } from "@/lib/i18n/messages";
import { LOCALES, type Locale } from "@/lib/i18n/config";
import {
  isOrganizerStep,
  nextOrganizerStep,
  organizerStepStorageKey,
  ORGANIZER_STEPS,
  previousOrganizerStep,
  readOrganizerStep,
} from "@/lib/organizer-steps";

/*
 * 020: Organisator-Bereich in Schritten (specs/020-verwaltung-in-schritten).
 */

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

function render(locale: Locale = "de") {
  return renderToStaticMarkup(
    createElement(
      LocaleProvider as ComponentType<{ locale: Locale; children?: ReactNode }>,
      { locale },
      createElement(OrganizerSteps, {
        pollToken: "abc",
        panels: {
          share: createElement("p", null, "PANEL-share"),
          rules: createElement("p", null, "PANEL-rules"),
          look: createElement("p", null, "PANEL-look"),
          moderation: createElement("p", null, "PANEL-moderation"),
          ai: createElement("p", null, "PANEL-ai"),
        },
      }),
    ),
  );
}

describe("Reihenfolge und Navigation", () => {
  it("hat fuenf Schritte in fester Reihenfolge", () => {
    expect(ORGANIZER_STEPS).toEqual(["share", "rules", "look", "moderation", "ai"]);
  });

  it("geht vor und zurueck, ohne ueber die Enden hinaus", () => {
    expect(previousOrganizerStep("share")).toBeNull();
    expect(nextOrganizerStep("share")).toBe("rules");
    expect(previousOrganizerStep("look")).toBe("rules");
    expect(nextOrganizerStep("ai")).toBeNull();
  });

  it("merkt sich den Schritt je Abstimmung und verwirft Unbekanntes", () => {
    expect(organizerStepStorageKey("t1")).not.toBe(organizerStepStorageKey("t2"));
    expect(readOrganizerStep("moderation")).toBe("moderation");
    expect(readOrganizerStep("admin")).toBe("share");
    expect(readOrganizerStep(null)).toBe("share");
    expect(isOrganizerStep("toString")).toBe(false);
  });
});

describe("Schrittanzeige", () => {
  it("zeigt alle fuenf Schritte als Knoepfe, der erste ist aktiv", () => {
    const html = render();
    expect(html.match(/<button/g)).toHaveLength(6); // 5 Schritte + Weiter
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toMatch(/Schritt 1 von 5/);
    for (const name of ["Teilen", "Ablauf", "Aussehen", "Moderation", "KI &amp; Hilfe"]) {
      expect(html).toContain(name);
    }
  });

  it("zeigt nur den aktiven Schritt, die anderen bleiben im DOM", () => {
    const html = render();
    const sections = html.match(/<section[^>]*>/g) ?? [];
    expect(sections).toHaveLength(5);
    expect(sections.filter((tag) => tag.includes("hidden"))).toHaveLength(4);
    expect(html).toMatch(/<section aria-labelledby="verwaltung-share"[^>]*>(?:(?!<section).)*PANEL-share/);
    for (const panel of ["rules", "look", "moderation", "ai"]) expect(html).toContain(`PANEL-${panel}`);
  });

  it("im ersten Schritt gibt es nur Weiter mit dem Namen des naechsten Schritts", () => {
    const html = render();
    expect(html.replace(/<[^>]*>/g, "")).toMatch(/Weiter: Ablauf/);
    expect(html.replace(/<[^>]*>/g, "")).not.toMatch(/Zurück/);
  });

  it("gibt es in allen Sprachen", () => {
    for (const locale of LOCALES) {
      const steps = getMessages(locale).organizer.steps;
      expect(steps.label.trim()).not.toBe("");
      for (const step of ORGANIZER_STEPS) {
        expect(steps[step].name.trim()).not.toBe("");
        expect(steps[step].description.trim()).not.toBe("");
      }
    }
    expect(render("fr")).toMatch(/Partager/);
  });
});

describe("Verteilung im Organisator-Bereich", () => {
  const box = read("components/organizer-box.tsx");
  const panel = (step: string, next: string | null) => {
    const start = box.indexOf(`${step}: (`);
    const end = next ? box.indexOf(`${next}: (`) : box.length;
    expect(start).toBeGreaterThan(-1);
    return box.slice(start, end);
  };

  it("jede Einstellung steht in ihrem Schritt", () => {
    expect(panel("share", "rules")).toMatch(/participationLink[\s\S]*adminLink[\s\S]*<ShareSummary/);
    expect(panel("rules", "look")).toMatch(/<VoteVisibilityForm[\s\S]*<PollEndForm[\s\S]*<PollMailForm/);
    expect(panel("look", "moderation")).toMatch(/<SiteTitleForm[\s\S]*kind="logo"[\s\S]*kind="hintergrund"/);
    expect(panel("moderation", "ai")).toMatch(/<CensorWordEditor[\s\S]*<BlockedList/);
    expect(panel("ai", null)).toMatch(/<AiKeyForm[\s\S]*<HelpBox/);
    expect(box).toMatch(/<OrganizerSteps/);
  });

  it("der Teilnahme-Link steht nicht doppelt auf der Seite", () => {
    expect(read("app/poll/[token]/page.tsx")).toMatch(/viewer\.isOrganizer && !\(adminKey && poll\.moderation\)/);
  });
});
