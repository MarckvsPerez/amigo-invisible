import { describe, expect, it } from "vitest";
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  formatCode,
  generateCode,
  hashCode,
  normalizeCode,
  verifyCode,
} from "@/domain/codes";

describe("codes", () => {
  it("generates 16-char Crockford base32 codes", () => {
    const codes = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const code = generateCode();
      expect(code).toHaveLength(CODE_LENGTH);
      for (const char of code) expect(CODE_ALPHABET).toContain(char);
      codes.add(code);
    }
    expect(codes.size).toBe(2000);
  });

  it("uses the whole alphabet (no obvious bias)", () => {
    const counts = new Map<string, number>();
    for (let i = 0; i < 2000; i++) for (const c of generateCode()) counts.set(c, (counts.get(c) ?? 0) + 1);
    expect(counts.size).toBe(32);
    // 32000 chars / 32 = 1000 esperado por símbolo
    for (const n of counts.values()) expect(n).toBeGreaterThan(800);
  });

  it("formats and normalizes user input", () => {
    const code = "0123456789ABCDEF";
    expect(formatCode(code)).toBe("0123-4567-89AB-CDEF");
    expect(normalizeCode("0123-4567-89ab-cdef")).toBe(code);
    expect(normalizeCode(" 0123 4567 89AB CDEF ")).toBe(code);
    expect(normalizeCode("O123-4567-89AB-CDEF")).toBe(code); // O → 0
    expect(normalizeCode("0I23-4567-89AB-CDEF")).toBe(code); // I → 1
    expect(normalizeCode("short")).toBeNull();
    expect(normalizeCode("0123-4567-89AB-CDEU")).toBeNull(); // U no existe en Crockford
  });

  it("hashes with a pepper and verifies in constant time", () => {
    const code = generateCode();
    const hash = hashCode(code, "pepper-1");
    expect(hash).not.toContain(code);
    expect(verifyCode(code, hash, "pepper-1")).toBe(true);
    expect(verifyCode(code, hash, "pepper-2")).toBe(false);
    expect(verifyCode(generateCode(), hash, "pepper-1")).toBe(false);
    expect(verifyCode(code, "abc", "pepper-1")).toBe(false);
  });
});
