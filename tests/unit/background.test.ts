import { detectImageType, MAX_BACKGROUND_BYTES, validateBackground } from "@/lib/background";

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const webp = new Uint8Array([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBP")]);

describe("detectImageType (011/FR-002)", () => {
  it("erkennt JPG, PNG und WebP am Dateikopf", () => {
    expect(detectImageType(jpeg)).toBe("image/jpeg");
    expect(detectImageType(png)).toBe("image/png");
    expect(detectImageType(webp)).toBe("image/webp");
  });

  it("lehnt andere Dateien ab", () => {
    expect(detectImageType(new Uint8Array(Buffer.from("<svg onload=alert(1)>")))).toBeNull();
    expect(detectImageType(new Uint8Array(Buffer.from("%PDF-1.7")))).toBeNull();
    expect(detectImageType(new Uint8Array([]))).toBeNull();
  });
});

describe("validateBackground", () => {
  it("prueft Groesse und Typ", () => {
    expect(validateBackground(jpeg)).toEqual({ mime: "image/jpeg" });
    expect(validateBackground(new Uint8Array())).toEqual({ error: "EMPTY" });
    const big = new Uint8Array(MAX_BACKGROUND_BYTES + 1);
    big.set(jpeg);
    expect(validateBackground(big)).toEqual({ error: "TOO_LARGE" });
    expect(validateBackground(new Uint8Array(Buffer.from("hallo")))).toEqual({ error: "NOT_AN_IMAGE" });
  });
});
