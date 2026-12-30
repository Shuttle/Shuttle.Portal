import { argon2id } from "hash-wasm";
import { fromBase64, randomBytes, toBase64, utf8, type Bytes } from "./bytes";
import { DeadboltError } from "./errors";

export type WrappedKeyType = "MasterPassword" | "RecoveryKey";

/** A copy of the vault key as the server stores it; the binary values are base64. */
export type WrappedKey = {
  type: WrappedKeyType;
  derivation: string;
  salt: string;
  wrappedKey: string;
};

const FORMAT_VERSION = 1;
const IV_LENGTH = 12;
const SALT_LENGTH = 16;
const VAULT_KEY_LENGTH = 32;

const ARGON2_DERIVATION = "argon2id;m=65536;t=3;p=1";
const HKDF_DERIVATION = "hkdf-sha256";

const RECOVERY_KEY_LENGTH = 32;
// Crockford's base 32: without I, L, O and U, which are easily misread
const RECOVERY_KEY_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export const generateVaultKey = (): Bytes => randomBytes(VAULT_KEY_LENGTH);

export const importKey = (bytes: Bytes): Promise<CryptoKey> =>
  crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);

/**
 * Encrypts with AES-256-GCM. The result is: format version (1 byte), IV (12 bytes), ciphertext and tag. The context is
 * authenticated but not stored, so that data the server moved to another place does not decrypt.
 */
export const seal = async (
  key: CryptoKey,
  plaintext: Bytes,
  context: string,
): Promise<Bytes> => {
  const iv = randomBytes(IV_LENGTH);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: utf8(context) },
    key,
    plaintext,
  );

  const result = new Uint8Array(1 + IV_LENGTH + ciphertext.byteLength);

  result[0] = FORMAT_VERSION;
  result.set(iv, 1);
  result.set(new Uint8Array(ciphertext), 1 + IV_LENGTH);

  return result;
};

export const open = async (
  key: CryptoKey,
  sealed: Bytes,
  context: string,
): Promise<Bytes> => {
  if (sealed[0] !== FORMAT_VERSION) {
    throw new Error("The encrypted data has an unknown format.");
  }

  return new Uint8Array(
    await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: sealed.slice(1, 1 + IV_LENGTH),
        additionalData: utf8(context),
      },
      key,
      sealed.slice(1 + IV_LENGTH),
    ),
  );
};

export const secretContext = (identityId: string, secretId: string): string =>
  `deadbolt:v1:secret:${identityId.toLowerCase()}:${secretId.toLowerCase()}`;

const vaultKeyContext = (identityId: string, type: WrappedKeyType): string =>
  `deadbolt:v1:vault-key:${identityId.toLowerCase()}:${type}`;

/** 160 random bits as eight groups of four characters. */
export const generateRecoveryKey = (): string =>
  Array.from(
    randomBytes(RECOVERY_KEY_LENGTH),
    // 256 is a multiple of 32, so every character is equally likely
    (byte) => RECOVERY_KEY_ALPHABET[byte % 32],
  )
    .join("")
    .replace(/(.{4})(?=.)/g, "$1-");

export const normalizeRecoveryKey = (value: string): string => {
  const result = value
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");

  if (
    result.length !== RECOVERY_KEY_LENGTH ||
    [...result].some((character) => !RECOVERY_KEY_ALPHABET.includes(character))
  ) {
    throw new DeadboltError(
      "credential",
      "The recovery key must have eight groups of four characters.",
    );
  }

  return result;
};

const deriveFromPassword = async (
  password: string,
  salt: Bytes,
  derivation: string,
): Promise<CryptoKey> => {
  const match = /^argon2id;m=(\d+);t=(\d+);p=(\d+)$/.exec(derivation);
  const [memorySize, iterations, parallelism] = (match ?? [])
    .slice(1)
    .map(Number);

  // the parameters come from the server, which must not be able to weaken them or to exhaust the browser
  if (
    !memorySize ||
    !iterations ||
    !parallelism ||
    memorySize < 65536 ||
    memorySize > 1048576 ||
    iterations < 3 ||
    iterations > 20 ||
    parallelism > 8
  ) {
    throw new Error("The key derivation of the master password is not valid.");
  }

  const hash = await argon2id({
    password: password.normalize("NFKC"),
    salt,
    memorySize,
    iterations,
    parallelism,
    hashLength: 32,
    outputType: "binary",
  });

  return importKey(new Uint8Array(hash));
};

// The recovery key is already random, so it needs no deliberately slow derivation.
const deriveFromRecoveryKey = async (
  recoveryKey: string,
  salt: Bytes,
  derivation: string,
): Promise<CryptoKey> => {
  if (derivation !== HKDF_DERIVATION) {
    throw new Error("The key derivation of the recovery key is not valid.");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    utf8(normalizeRecoveryKey(recoveryKey)),
    "HKDF",
    false,
    ["deriveKey"],
  );

  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt,
      info: utf8("deadbolt:v1:recovery-key"),
    },
    key,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
};

const derive = (
  type: WrappedKeyType,
  credential: string,
  salt: Bytes,
  derivation: string,
): Promise<CryptoKey> =>
  type === "MasterPassword"
    ? deriveFromPassword(credential, salt, derivation)
    : deriveFromRecoveryKey(credential, salt, derivation);

export const wrapVaultKey = async (
  vaultKey: Bytes,
  type: WrappedKeyType,
  credential: string,
  identityId: string,
): Promise<WrappedKey> => {
  const salt = randomBytes(SALT_LENGTH);
  const derivation =
    type === "MasterPassword" ? ARGON2_DERIVATION : HKDF_DERIVATION;

  return {
    type,
    derivation,
    salt: toBase64(salt),
    wrappedKey: toBase64(
      await seal(
        await derive(type, credential, salt, derivation),
        vaultKey,
        vaultKeyContext(identityId, type),
      ),
    ),
  };
};

export const unwrapVaultKey = async (
  wrapped: WrappedKey,
  credential: string,
  identityId: string,
): Promise<Bytes> => {
  const key = await derive(
    wrapped.type,
    credential,
    fromBase64(wrapped.salt),
    wrapped.derivation,
  );

  try {
    return await open(
      key,
      fromBase64(wrapped.wrappedKey),
      vaultKeyContext(identityId, wrapped.type),
    );
  } catch {
    throw new DeadboltError(
      "credential",
      wrapped.type === "MasterPassword"
        ? "The master password is not correct."
        : "The recovery key is not correct.",
    );
  }
};
