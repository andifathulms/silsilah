// lib/save-retry.ts: when a save is sent again (spec-editor §6.6, BE-6). Pure; the loop lives in Workspace.saveChanges.

/** Wait before try n (1 = the first retry): 2, 4, 8, 16 s, then every 30 s. */
export function retryDelay(n: number): number {
  return n <= 4 ? 2000 * 2 ** (n - 1) : 30000;
}

/** Only a request that may never have arrived is sent again: no answer, or a server error. */
export function isRetryable(err: unknown): boolean {
  const status = (err as { status?: number } | null)?.status;
  return status === undefined ? err instanceof TypeError : status === 0 || status >= 500;
}

/** "Coba sekarang" in the top bar. */
export const RETRY_EVENT = "silsilah:save-retry";
