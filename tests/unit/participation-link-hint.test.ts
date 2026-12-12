import { readFileSync } from "node:fs";
import { join } from "node:path";

import { getMessages } from "@/lib/i18n/messages";

describe("Hinweis zum Teilnahme-Link fuer den Organisator", () => {
  it("erklaert, dass der Link an die Teilnehmer geht", () => {
    const hint = getMessages("de").poll.participationHint;
    expect(hint).toMatch(/Teilnehmer/);
    expect(hint).toMatch(/schick|teil/i);
  });

  it("steht auf der Abstimmungsseite direkt beim Teilnahme-Link", () => {
    const page = readFileSync(join(process.cwd(), "app/poll/[token]/page.tsx"), "utf8");
    expect(page).toMatch(/participationHint[\s\S]{0,400}<CopyLinkButton pollToken=\{token\} \/>/);
  });
});
