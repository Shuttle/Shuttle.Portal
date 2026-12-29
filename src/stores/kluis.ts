import { defineStore } from "pinia";
import { ref, watch } from "vue";
import configuration from "@/configuration";
import { createApi } from "@/kluis/core/api";
import { KluisError } from "@/kluis/core/errors";
import { createMemoryStore } from "@/kluis/core/store";
import {
  AUTO_LOCK_MINUTES,
  createVaultService,
  type Credential,
  type SecretContent,
  type SecretSummary,
  type VaultStatus,
} from "@/kluis/core/vault";
import router from "@/router";
import { useSessionStore } from "@/stores/session";

// The vault of the identity that is signed in.  Encryption and decryption happen in the browser: the API only receives
// ciphertext.  The vault key is held in memory only, so a reload locks the vault.
export const useKluisStore = defineStore("kluis", () => {
  const sessionStore = useSessionStore();

  const status = ref<VaultStatus>();
  const secrets = ref<SecretSummary[]>([]);

  const service = createVaultService({
    api: createApi(configuration.getKluisUrl(), async () => {
      if (!sessionStore.token) {
        throw new KluisError(
          "signed-out",
          "The session has expired. Sign in again.",
        );
      }

      return sessionStore.token;
    }),
    // signing in and out is up to the Portal
    auth: {
      isSignedIn: async () => !!sessionStore.token,
      signIn: async () => {},
      signOut: async () => {},
    },
    store: createMemoryStore(),
  });

  let lockTimeout: ReturnType<typeof setTimeout> | undefined;
  // incremented by a lock, so that an operation that was still busy does not leave the vault unlocked
  let generation = 0;

  const lock = async () => {
    generation++;
    clearTimeout(lockTimeout);

    secrets.value = [];

    if (status.value === "unlocked") {
      status.value = "locked";
    }

    await service.lock();
  };

  const run = async <T>(action: () => Promise<T>): Promise<T> => {
    const current = generation;

    try {
      const result = await action();

      if (current !== generation) {
        await service.lock();

        throw new KluisError("locked", "The vault was locked.");
      }

      clearTimeout(lockTimeout);
      lockTimeout = setTimeout(lock, AUTO_LOCK_MINUTES * 60_000);

      return result;
    } catch (error) {
      if (error instanceof KluisError) {
        if (error.code === "locked") {
          await lock();
        }

        if (error.code === "signed-out") {
          sessionStore.signOut();

          router.push({
            name: "sign-in",
            query: { returnPath: "/kluis/secrets" },
          });
        }
      }

      throw error;
    }
  };

  const refresh = () =>
    run(async () => {
      const current = generation;
      const newStatus = await service.getStatus();
      const newSecrets =
        newStatus === "unlocked" ? await service.listSecrets() : [];

      if (current === generation) {
        status.value = newStatus;
        secrets.value = newSecrets;
      }
    });

  const unlock = async (masterPassword: string) => {
    await run(() => service.unlock(masterPassword));
    await refresh();
  };

  const prepareKeys = (masterPassword: string, credential?: Credential) =>
    run(() => service.prepareKeys(masterPassword, credential));

  const commitKeys = async () => {
    await run(() => service.commitKeys());
    await refresh();
  };

  const getSecret = (id: string) => run(() => service.getSecret(id));

  const saveSecret = async (
    content: SecretContent,
    existing?: { id: string; version: number },
  ) => {
    await run(() => service.saveSecret(content, existing));
    await refresh();
  };

  const removeSecret = async (id: string) => {
    await run(() => service.removeSecret(id));
    await refresh();
  };

  // nothing of one identity may remain when it signs out, or when another one signs in
  watch(
    () => sessionStore.identityName,
    () => {
      lock();
      status.value = undefined;
    },
    { flush: "sync" },
  );

  return {
    status,
    secrets,
    lock,
    refresh,
    unlock,
    prepareKeys,
    commitKeys,
    getSecret,
    saveSecret,
    removeSecret,
  };
});
