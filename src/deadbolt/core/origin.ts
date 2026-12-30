import { DeadboltError } from "./errors";

/** Only encrypted pages can be filled, apart from local development sites. */
export const isFillableOrigin = (origin: string): boolean => {
  if (!URL.canParse(origin)) {
    return false;
  }

  const { protocol, hostname } = new URL(origin);

  return (
    protocol === "https:" || (protocol === "http:" && hostname === "localhost")
  );
};

export const normalizeOrigin = (value: string): string => {
  const trimmed = value.trim();
  const url = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  if (!trimmed || !URL.canParse(url) || !isFillableOrigin(url)) {
    throw new DeadboltError(
      "validation",
      "The site must be a valid https address.",
    );
  }

  return new URL(url).origin;
};
