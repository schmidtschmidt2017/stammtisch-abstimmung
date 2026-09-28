import { createCensor, normalizeWord, validateWord } from "@/lib/censor";

describe("createCensor (008)", () => {
  const censor = createCensor(["scheiße", "fuck", "fucking", "a.b", "Hurensohn"]);

  it("ersetzt jeden Buchstaben durch ein Sternchen", () => {
    expect(censor("Das ist Scheiße!")).toBe("Das ist *******!");
  });

  it("trifft Schreibweisen mit ss/ß und Grossbuchstaben", () => {
    expect(censor("SCHEISSE")).toBe("********");
    expect(censor("scheissegal")).toBe("********gal");
    expect(censor("Scheißegal")).toBe("*******gal");
  });

  it("trifft Wortteile", () => {
    expect(censor("Hurensohnverein")).toBe("*********verein");
  });

  it("bevorzugt den laengeren Treffer", () => {
    expect(censor("fucking hell")).toBe("******* hell");
  });

  it("sucht Sonderzeichen woertlich", () => {
    expect(censor("a.b und axb")).toBe("*** und axb");
  });

  it("laesst anderes unveraendert", () => {
    expect(censor("Barsch, Klassiker, Dickens, Cocktail")).toBe("Barsch, Klassiker, Dickens, Cocktail");
    expect(censor("")).toBe("");
  });

  it("gleicht Umlaute aus", () => {
    const umlaut = createCensor(["dämlich"]);
    expect(umlaut("Daemlich und DÄMLICH")).toBe("******** und *******");
  });

  it("ohne Woerter bleibt alles gleich", () => {
    expect(createCensor([])("Scheiße")).toBe("Scheiße");
  });
});

describe("normalizeWord / validateWord", () => {
  it("normalisiert fuer Dubletten", () => {
    expect(normalizeWord("  Scheiße ")).toBe(normalizeWord("SCHEISSE"));
    expect(normalizeWord("Döner   Box")).toBe("doener box");
  });

  it("prueft die Laenge", () => {
    expect(validateWord("a")).toBe("WORD_TOO_SHORT");
    expect(validateWord("  ")).toBe("WORD_TOO_SHORT");
    expect(validateWord("ab")).toBeNull();
    expect(validateWord("a".repeat(41))).toBe("WORD_TOO_LONG");
  });
});
