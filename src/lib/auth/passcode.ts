import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LEN = 32;
const SCRYPT = { N: 16384, r: 8, p: 1 } as const;

export function hashPasscode(passcode: string): string {
  const salt = randomBytes(16);
  const key = scryptSync(passcode, salt, KEY_LEN, SCRYPT);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export function verifyPasscode(passcode: string, stored: string | undefined | null): boolean {
  if (!stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const saltHex = parts[1];
  const keyHex = parts[2];
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(keyHex)) return false;
  let expected: Buffer;
  let actual: Buffer;
  try {
    expected = Buffer.from(keyHex, "hex");
    actual = scryptSync(passcode, Buffer.from(saltHex, "hex"), expected.length || KEY_LEN, SCRYPT);
  } catch {
    return false;
  }
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}
