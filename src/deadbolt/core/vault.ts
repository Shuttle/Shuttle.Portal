import type { Api, PasswordProfile, ServerVault } from "./api";
import { fromBase64, toBase64, utf8, type Bytes } from "./bytes";
import {
  generateRecoveryKey,
  generateVaultKey,
  importKey,
  open,
  seal,
  secretContext,
  unwrapVaultKey,
  wrapVaultKey,
  type WrappedKey,
  type WrappedKeyType,
} from "./crypto";
import { DeadboltError } from "./errors";
import { normalizeOrigin } from "./origin";
import type { Store } from "./store";

export interface SignIn {
  isSignedIn(): Promise<boolean>;
  signIn(): Promise<void>;
  signOut(): Promise<void>;
}

/** The form fields to fill in; they are detected when these are empty. */
export type FieldSelectors = {
  usernameSelector?: string;
  passwordSelector?: string;
};

export type VaultStatus =
  "locked" | "signed-out" | "uninitialized" | "unlocked";

/** Everything in here is encrypted: the server sees none of it. */
export type SecretContent = FieldSelectors & {
  name: string;
  origin: string;
  username: string;
  password: string;
};

export type Secret = SecretContent & { id: string; version: number };

export type SecretSummary = Omit<Secret, "password">;

export type Credential = { type: WrappedKeyType; value: string };

type Unlocked = { identityId: string; vaultKey: string; expiresAt: number };

type Pending = {
  identityId: string;
  vaultKey: string;
  keys: WrappedKey[];
  /** Undefined when the vault is being set up. */
  version?: number;
};

type Dependencies = { api: Api; auth: SignIn; store: Store };

const UNLOCKED = "unlocked";
const PENDING = "pending";

export const AUTO_LOCK_MINUTES = 15;
/** Applies even when the server returns a shorter minimum. */
export const HARD_MINIMUM_PASSWORD_LENGTH = 8;

const getMinimumLength = ({ minimumLength }: PasswordProfile) =>
  Math.max(HARD_MINIMUM_PASSWORD_LENGTH, minimumLength);

export type VaultService = ReturnType<typeof createVaultService>;

export const createVaultService = ({ api, auth, store }: Dependencies) => {
  const lock = () => store.remove(UNLOCKED, PENDING);

  const findUnlocked = async (): Promise<Unlocked | undefined> => {
    const unlocked = await store.get<Unlocked>(UNLOCKED);

    if (!unlocked) {
      return undefined;
    }

    // the alarm that locks the vault does not fire while the computer sleeps
    if (unlocked.expiresAt <= Date.now()) {
      await lock();

      return undefined;
    }

    return unlocked;
  };

  const setUnlocked = (identityId: string, vaultKey: string) =>
    store.set(UNLOCKED, {
      identityId,
      vaultKey,
      expiresAt: Date.now() + AUTO_LOCK_MINUTES * 60_000,
    } satisfies Unlocked);

  const useVaultKey = async () => {
    const unlocked = await findUnlocked();

    if (!unlocked) {
      throw new DeadboltError("locked", "The vault is locked.");
    }

    await setUnlocked(unlocked.identityId, unlocked.vaultKey);

    return {
      identityId: unlocked.identityId,
      key: await importKey(fromBase64(unlocked.vaultKey)),
    };
  };

  const openVaultKey = async (
    vault: ServerVault,
    { type, value }: Credential,
  ): Promise<Bytes> => {
    const wrapped = vault.keys.find((item) => item.type === type);

    if (!wrapped) {
      throw new DeadboltError("unknown", "The vault has not been set up.");
    }

    return unwrapVaultKey(wrapped, value, vault.identityId);
  };

  const getSecrets = async (): Promise<Secret[]> => {
    const { identityId, key } = await useVaultKey();
    const secrets = await api.getSecrets();

    return Promise.all(
      secrets.map(async ({ id, version, payload }) => {
        const content = await open(
          key,
          fromBase64(payload),
          secretContext(identityId, id),
        ).catch(() => {
          throw new DeadboltError(
            "unknown",
            "A secret cannot be decrypted: it may have been tampered with.",
          );
        });

        return {
          ...(JSON.parse(new TextDecoder().decode(content)) as SecretContent),
          id,
          version,
        };
      }),
    );
  };

  const getSecret = async (id: string): Promise<Secret> => {
    const secret = (await getSecrets()).find((item) => item.id === id);

    if (!secret) {
      throw new DeadboltError("conflict", "The secret no longer exists.");
    }

    return secret;
  };

  return {
    lock,
    getSecret,

    async getStatus(): Promise<VaultStatus> {
      if (!(await auth.isSignedIn())) {
        await lock();

        return "signed-out";
      }

      if (await findUnlocked()) {
        return "unlocked";
      }

      try {
        return (await api.getVault()).keys.length ? "locked" : "uninitialized";
      } catch (error) {
        if (error instanceof DeadboltError && error.code === "signed-out") {
          return "signed-out";
        }

        throw error;
      }
    },

    async signIn() {
      // someone else may be signing in
      await lock();
      await auth.signIn();
    },

    async signOut() {
      await lock();
      await auth.signOut();
    },

    async unlock(masterPassword: string) {
      const vault = await api.getVault();
      const vaultKey = await openVaultKey(vault, {
        type: "MasterPassword",
        value: masterPassword,
      });

      await setUnlocked(vault.identityId, toBase64(vaultKey));
    },

    getMinimumPasswordLength: async () =>
      getMinimumLength((await api.getVault()).passwordProfile),

    /**
     * Wraps the vault key with a new master password and a new recovery key, and returns the recovery key. Nothing is
     * sent to the server until `commitKeys`, so that the user can first confirm that the recovery key was saved.
     *
     * The credential opens the existing vault; without one, a new vault is set up.
     */
    async prepareKeys(
      masterPassword: string,
      credential?: Credential,
    ): Promise<string> {
      const vault = await api.getVault();
      const minimumLength = getMinimumLength(vault.passwordProfile);

      if (masterPassword.length < minimumLength) {
        throw new DeadboltError(
          "validation",
          `The master password must have at least ${minimumLength} characters.`,
        );
      }

      if (!credential && vault.keys.length) {
        throw new DeadboltError(
          "conflict",
          "The vault has already been set up.",
        );
      }

      const { identityId } = vault;
      const vaultKey = credential
        ? await openVaultKey(vault, credential)
        : generateVaultKey();
      const recoveryKey = generateRecoveryKey();

      await store.set(PENDING, {
        identityId,
        vaultKey: toBase64(vaultKey),
        version: credential ? vault.version : undefined,
        keys: [
          await wrapVaultKey(
            vaultKey,
            "MasterPassword",
            masterPassword,
            identityId,
          ),
          await wrapVaultKey(vaultKey, "RecoveryKey", recoveryKey, identityId),
        ],
      } satisfies Pending);

      return recoveryKey;
    },

    async commitKeys() {
      const pending = await store.get<Pending>(PENDING);

      if (!pending) {
        throw new DeadboltError("locked", "The vault was locked. Start again.");
      }

      if (pending.version === undefined) {
        await api.createVault(pending.keys);
      } else {
        await api.replaceKeys(pending.version, pending.keys);
      }

      await store.remove(PENDING);
      await setUnlocked(pending.identityId, pending.vaultKey);
    },

    async listSecrets(): Promise<SecretSummary[]> {
      return (await getSecrets())
        .map((secret) => {
          const { password, ...summary } = secret;
          void password;

          return summary;
        })
        .sort((a, b) => a.name.localeCompare(b.name));
    },

    async saveSecret(
      content: SecretContent,
      existing?: { id: string; version: number },
    ) {
      const { identityId, key } = await useVaultKey();
      const id = existing?.id ?? crypto.randomUUID();
      const origin = normalizeOrigin(content.origin);

      const value: SecretContent = {
        name: content.name.trim() || new URL(origin).host,
        origin,
        username: content.username,
        password: content.password,
        usernameSelector: content.usernameSelector || undefined,
        passwordSelector: content.passwordSelector || undefined,
      };

      await api.saveSecret(
        id,
        existing?.version ?? 0,
        toBase64(
          await seal(
            key,
            utf8(JSON.stringify(value)),
            secretContext(identityId, id),
          ),
        ),
      );
    },

    async removeSecret(id: string) {
      await useVaultKey();
      await api.removeSecret(id);
    },
  };
};
