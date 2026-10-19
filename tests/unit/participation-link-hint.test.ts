import { readFileSync } from "node:fs";
import { join } from "node:path";

import { PARTICIPATION_LINK_HINT } from "@/lib/participation-link";

describe("Hinweis zum Teilnahme-Link fuer den Organisator", () => {
  it("erklaert, dass der Link an die Teilnehmer geht", () => {
    expect(PARTICIPATION_LINK_HINT).toMatch(/Teilnehmer/);
    expect(PARTICIPATION_LINK_HINT).toMatch(/schick|teil/i);
  });

  it("steht auf der Abstimmungsseite direkt beim Teilnahme-Link", () => {
    const page = readFileSync(join(process.cwd(), "app/poll/[token]/page.tsx"), "utf8");
    expect(page).toMatch(/PARTICIPATION_LINK_HINT[\s\S]{0,400}<CopyLinkButton pollToken=\{token\} \/>/);
  });
});
