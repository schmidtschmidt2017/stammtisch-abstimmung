import type { ArgumentView } from "@/lib/arguments";
import {
  MAX_ARGUMENTS_PER_SIDE_PER_MEMBER,
  MAX_OPTIONS_PER_MEMBER,
  remainingArguments,
  remainingOptions,
} from "@/lib/limits";
import { getMessages } from "@/lib/i18n/messages";

const de = getMessages("de");

function item(side: ArgumentView["side"], isMine: boolean) {
  return { side, isMine };
}

describe("Grenzwerte (004/FR-009, FR-011)", () => {
  it("erlaubt 8 Vorschlaege und je Seite 10 Argumente", () => {
    expect(MAX_OPTIONS_PER_MEMBER).toBe(8);
    expect(MAX_ARGUMENTS_PER_SIDE_PER_MEMBER).toBe(10);
  });
});

describe("remainingOptions", () => {
  it("zieht die eigenen Vorschlaege von 8 ab und wird nie negativ", () => {
    expect(remainingOptions(0)).toBe(8);
    expect(remainingOptions(3)).toBe(5);
    expect(remainingOptions(8)).toBe(0);
    expect(remainingOptions(9)).toBe(0);
  });
});

describe("remainingArguments", () => {
  it("zaehlt nur eigene Argumente, getrennt nach Seite", () => {
    const items = [
      ...Array.from({ length: 4 }, () => item("contra", true)),
      item("pro", true),
      item("pro", false),
      item("contra", false),
    ];
    expect(remainingArguments(items)).toEqual({ contra: 6, pro: 9 });
  });

  it("wird nie negativ", () => {
    const items = Array.from({ length: 12 }, () => item("contra", true));
    expect(remainingArguments(items)).toEqual({ contra: 0, pro: 10 });
  });

  it("ohne Argumente ist alles frei", () => {
    expect(remainingArguments([])).toEqual({ contra: 10, pro: 10 });
  });
});

describe("de.limits (004/FR-015, FR-016, FR-018)", () => {
  it("nennt die verbleibenden Vorschlaege", () => {
    expect(de.limits.optionsRemaining(5)).toBe(
      "Du kannst noch 5 von 8 Vorschlägen machen.",
    );
  });

  it("nennt Contra vor Pro", () => {
    expect(de.limits.argumentsRemaining(6, 10)).toBe(
      "Du kannst hier noch 6 Contra- und 10 Pro-Argumente schreiben.",
    );
  });

  it("nennt beim Ablehnen die richtige Seite", () => {
    expect(de.limits.argumentLimitReached.contra).toContain("10 Contra-Argumente");
    expect(de.limits.argumentLimitReached.pro).toContain("10 Pro-Argumente");
  });
});
