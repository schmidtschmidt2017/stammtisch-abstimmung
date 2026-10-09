import { randomBytes } from "node:crypto";

import {
  checkOpenAiKeyFormat,
  decryptApiKey,
  encryptApiKey,
  keyHint,
  maskApiKey,
  parseMasterKeys,
} from "@/lib/ai-key-crypto";

const b64 = () => randomBytes(32).toString("base64");
const KEY = "sk-proj-AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-AbCd";
const POLL = "11111111-2222-4333-8444-555555555555";
const OTHER_POLL = "99999999-2222-4333-8444-555555555555";

describe("parseMasterKeys", () => {
  it("liest Version:Base64, der erste Eintrag ist aktuell", () => {
    const parsed = parseMasterKeys(`2:${b64()},1:${b64()}`);
    expect(parsed?.current).toBe(2);
    expect([...parsed!.keys.keys()].sort()).toEqual([1, 2]);
  });
  it("lehnt fehlende oder kaputte Werte ab", () => {
    for (const bad of [undefined, "", "abc", "1:", "x:" + b64(), "1:" + randomBytes(16).toString("base64"), `1:${b64()},1:${b64()}`]) {
      expect(parseMasterKeys(bad)).toBeNull();
    }
  });
});

describe("encryptApiKey / decryptApiKey (AES-256-GCM)", () => {
  const master = parseMasterKeys(`1:${b64()}`)!;

  it("Roundtrip, Chiffrat ohne Klartext, jedes Mal neuer IV", () => {
    const a = encryptApiKey(KEY, POLL, master);
    const b = encryptApiKey(KEY, POLL, master);
    expect(decryptApiKey(a, POLL, master)).toBe(KEY);
    expect(a.iv).not.toBe(b.iv);
    expect(JSON.stringify(a)).not.toContain(KEY.slice(8, 30));
    expect(a.keyVersion).toBe(1);
    expect(a.iv).toMatch(/^[A-Za-z0-9_-]{16}$/);
    expect(a.authTag).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });

  it("andere Abstimmung (AAD), Manipulation oder falscher Master-Key ergeben null", () => {
    const a = encryptApiKey(KEY, POLL, master);
    expect(decryptApiKey(a, OTHER_POLL, master)).toBeNull();
    const flipped = a.ciphertext[0] === "A" ? "B" + a.ciphertext.slice(1) : "A" + a.ciphertext.slice(1);
    expect(decryptApiKey({ ...a, ciphertext: flipped }, POLL, master)).toBeNull();
    expect(decryptApiKey({ ...a, authTag: "A".repeat(22) }, POLL, master)).toBeNull();
    expect(decryptApiKey(a, POLL, parseMasterKeys(`1:${b64()}`)!)).toBeNull();
  });

  it("Rotation: alte Version bleibt lesbar, unbekannte Version ergibt null", () => {
    const v1 = parseMasterKeys(`1:${b64()}`)!;
    const old = encryptApiKey(KEY, POLL, v1);
    const rotated = parseMasterKeys(`2:${b64()},1:${v1.keys.get(1)!.toString("base64")}`)!;
    expect(decryptApiKey(old, POLL, rotated)).toBe(KEY);
    expect(encryptApiKey(KEY, POLL, rotated).keyVersion).toBe(2);
    expect(decryptApiKey({ ...old, keyVersion: 7 }, POLL, rotated)).toBeNull();
  });

  it("wirft nie und schreibt nichts ins Log", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    expect(decryptApiKey({ keyVersion: 1, iv: "kaputt", authTag: "kaputt", ciphertext: "kaputt" }, POLL, master)).toBeNull();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("Anzeige und Format", () => {
  it("zeigt nur die letzten 4 Zeichen", () => {
    expect(keyHint(KEY)).toBe("AbCd");
    expect(maskApiKey(KEY)).toBe("sk-…AbCd");
  });
  it("checkOpenAiKeyFormat: ok, format, admin", () => {
    expect(checkOpenAiKeyFormat(KEY)).toBe("ok");
    expect(checkOpenAiKeyFormat("sk-" + "a".repeat(40))).toBe("ok");
    expect(checkOpenAiKeyFormat("sk-admin-" + "a".repeat(40))).toBe("admin");
    for (const bad of ["", "pk-" + "a".repeat(40), "sk-kurz", "sk-abc def" + "a".repeat(30), "sk-" + "a".repeat(251), "sk-" + "a".repeat(30) + "\n"]) {
      expect(checkOpenAiKeyFormat(bad)).toBe("format");
    }
  });
});
