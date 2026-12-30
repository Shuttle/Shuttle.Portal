import type { WrappedKey } from "./crypto";
import { DeadboltError } from "./errors";

/** The requirements for a master password. The server cannot enforce these, since it never receives one. */
export type PasswordProfile = { minimumLength: number };

export type ServerVault = {
  identityId: string;
  version: number;
  /** Empty when the vault has not been set up yet. */
  keys: WrappedKey[];
  passwordProfile: PasswordProfile;
};

export type ServerSecret = { id: string; version: number; payload: string };

export interface Api {
  getVault(): Promise<ServerVault>;
  createVault(keys: WrappedKey[]): Promise<void>;
  replaceKeys(version: number, keys: WrappedKey[]): Promise<void>;
  getSecrets(): Promise<ServerSecret[]>;
  /** Returns the new version; version 0 adds the secret. */
  saveSecret(id: string, version: number, payload: string): Promise<number>;
  removeSecret(id: string): Promise<void>;
}

export const createApi = (
  baseUrl: string,
  getAccessToken: () => Promise<string>,
): Api => {
  const send = async (method: string, path: string, body?: unknown) => {
    let response: Response;

    const accessToken = await getAccessToken();

    try {
      response = await fetch(`${baseUrl.replace(/\/$/, "")}/v1/${path}`, {
        method,
        cache: "no-store",
        credentials: "omit",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new DeadboltError(
        "unknown",
        "The Deadbolt server cannot be reached.",
      );
    }

    if (response.status === 401) {
      throw new DeadboltError(
        "signed-out",
        "The session has expired. Sign in again.",
      );
    }

    if (response.status === 409) {
      throw new DeadboltError(
        "conflict",
        "This was changed on another device. Reload and try again.",
      );
    }

    if (!response.ok) {
      throw new DeadboltError(
        "unknown",
        `The Deadbolt server responded with status ${response.status}.`,
      );
    }

    return response;
  };

  return {
    getVault: async () => (await send("GET", "vault")).json(),
    createVault: async (keys) => {
      await send("POST", "vault", { keys });
    },
    replaceKeys: async (version, keys) => {
      await send("PUT", "vault/keys", { version, keys });
    },
    getSecrets: async () => (await send("GET", "secrets")).json(),
    saveSecret: async (id, version, payload) =>
      (await (await send("PUT", `secrets/${id}`, { version, payload })).json())
        .version,
    removeSecret: async (id) => {
      await send("DELETE", `secrets/${id}`);
    },
  };
};
