export type ErrorCode =
  | "conflict"
  | "credential"
  | "locked"
  | "page"
  | "signed-out"
  | "unknown"
  | "validation";

/** An error whose message can be shown to the user as it is. */
export class DeadboltError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DeadboltError";
  }
}
