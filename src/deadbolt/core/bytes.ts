export type Bytes = Uint8Array<ArrayBuffer>;

export const randomBytes = (length: number): Bytes =>
  crypto.getRandomValues(new Uint8Array(length));

export const utf8 = (value: string): Bytes =>
  new Uint8Array(new TextEncoder().encode(value));

export const toBase64 = (bytes: Uint8Array): string => {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
};

export const fromBase64 = (value: string): Bytes =>
  Uint8Array.from(atob(value), (character) => character.charCodeAt(0));

export const toBase64Url = (bytes: Uint8Array): string =>
  toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
