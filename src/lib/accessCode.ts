import { randomInt } from "crypto";

const LONG_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I/O/0/1

/** 0000, 1234, 9876, 2005 and the like: the first ones anybody would guess. */
function isObvious(pin: string): boolean {
  const steps = new Set([1, 2, 3].map((i) => Number(pin[i]) - Number(pin[i - 1])));
  const sameStep = steps.size === 1 && [0, 1, -1].includes([...steps][0]!);
  return sameStep || pin.slice(0, 2) === pin.slice(2) || /^(19|20)/.test(pin);
}

/**
 * Students get 4 numbers, which are easy to remember. Admins control the whole
 * workspace, so theirs stay long and practically impossible to guess.
 */
export function generateCode(role: "STUDENT" | "ADMIN"): string {
  if (role === "ADMIN") {
    return Array.from({ length: 10 }, () => LONG_ALPHABET[randomInt(LONG_ALPHABET.length)]).join("");
  }
  let pin: string;
  do pin = String(randomInt(10_000)).padStart(4, "0");
  while (isObvious(pin));
  return pin;
}

/** Tries before giving up when a random code is already in use. */
export const CODE_ATTEMPTS = 50;
