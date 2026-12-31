type Options = {
  attempts?: number;
  // Milliseconds between the attempts.
  interval?: number;
  isCancelled?: () => boolean;
};

// Waits for a change that is processed after its request has been accepted, by checking for it a number of times.  Returns
// `false` when it has not been processed in time.
export async function waitUntil(
  predicate: () => Promise<boolean>,
  { attempts = 12, interval = 500, isCancelled = () => false }: Options = {},
): Promise<boolean> {
  for (let attempt = 0; attempt < attempts && !isCancelled(); attempt++) {
    if (await predicate()) {
      return true;
    }

    await new Promise((resolve) => setTimeout(resolve, interval));
  }

  return false;
}
