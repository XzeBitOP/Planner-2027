import { describe, expect, it } from "vitest";
import { hashPasscode, verifyPasscode } from "@/lib/auth/passcode";

describe("passcode hash", () => {
  it("verifies a matching passcode with the specified scrypt format", () => {
    const stored = hashPasscode("limit-break");
    expect(stored.startsWith("scrypt$")).toBe(true);
    expect(verifyPasscode("limit-break", stored)).toBe(true);
    expect(verifyPasscode("wrong", stored)).toBe(false);
  });
});
