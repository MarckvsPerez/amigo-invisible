import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

/** Alfabeto Crockford base32: sin I, L, O ni U para evitar confusiones al dictarlo. */
export const CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const CODE_LENGTH = 16; // 16 * 5 bits = 80 bits de entropía

/** Genera un código aleatorio criptográficamente seguro (sin sesgo: 256 es múltiplo de 32). */
export function generateCode(): string {
  const bytes = randomBytes(CODE_LENGTH);
  let code = "";
  for (const byte of bytes) code += CODE_ALPHABET[byte & 31];
  return code;
}

/** Presenta el código en grupos de 4: ABCD-EFGH-JKMN-PQRS. */
export function formatCode(code: string): string {
  return code.match(/.{1,4}/g)?.join("-") ?? code;
}

/**
 * Normaliza lo que escribe la persona: mayúsculas, sin espacios ni guiones,
 * y corrige las confusiones típicas (O→0, I/L→1). Devuelve null si no es un código válido.
 */
export function normalizeCode(input: string): string | null {
  const cleaned = input
    .toUpperCase()
    .replace(/[\s\-_.]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
  if (cleaned.length !== CODE_LENGTH) return null;
  for (const char of cleaned) if (!CODE_ALPHABET.includes(char)) return null;
  return cleaned;
}

export function hashCode(code: string, pepper: string): string {
  return createHmac("sha256", pepper).update(code).digest("hex");
}

export function verifyCode(code: string, expectedHash: string, pepper: string): boolean {
  const actual = Buffer.from(hashCode(code, pepper), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Token de sesión opaco para la cookie. */
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** RNG criptográfico para el sorteo. */
export const cryptoRng = (maxExclusive: number) => randomInt(maxExclusive);
