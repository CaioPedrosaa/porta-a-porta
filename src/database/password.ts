import * as Crypto from 'expo-crypto';

// LIMITATION, on purpose and written down (plano-p1.md section 6): this is
// SHA-256 with a per-user salt, not a password KDF. It has no work factor, so
// it does not slow an attacker who copies the database file and tries a
// dictionary against it. bcrypt and Argon2 both need a native build and would
// take the project out of Expo Go, so they are out of P1's scope. What this
// does buy, and what P1 is actually after, is that `senha` stops being
// readable: the column no longer holds the password itself.
const SCHEME = 'sha256';
const SALT_BYTES = 16;

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

const digest = (salt: string, plain: string) =>
  Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${plain}`
  );

// Equal-length comparison that does not stop at the first different character.
// The stakes are low on a local database, but a comparison that leaks timing is
// not a pattern worth copying into the next screen.
function equals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let difference = 0;

  for (let index = 0; index < a.length; index += 1) {
    difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }

  return difference === 0;
}

export function isHashed(stored: string): boolean {
  return stored.startsWith(`${SCHEME}$`);
}

export async function hashPassword(plain: string): Promise<string> {
  const salt = toHex(await Crypto.getRandomBytesAsync(SALT_BYTES));

  return `${SCHEME}$${salt}$${await digest(salt, plain)}`;
}

export async function verifyPassword(
  plain: string,
  stored: string
): Promise<boolean> {
  const [scheme, salt, expected] = stored.split('$');

  if (scheme !== SCHEME || !salt || !expected) return false;

  return equals(await digest(salt, plain), expected);
}

// Invite codes are read out loud and typed by hand, so the alphabet drops the
// characters that get confused for one another (0/O, 1/I/L).
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

export async function generateInviteCode(): Promise<string> {
  const bytes = await Crypto.getRandomBytesAsync(CODE_LENGTH);

  return Array.from(bytes)
    .map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length])
    .join('');
}
