import { hashPasscode } from "../src/lib/auth/passcode";

const passcode = process.argv[2];
if (!passcode) {
  console.error("Usage: npm run hash-passcode -- <passcode>");
  process.exit(1);
}
console.log(hashPasscode(passcode));
