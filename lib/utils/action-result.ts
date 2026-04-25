/**
 * Discriminated result shape returned by every server action. The client
 * matches on `ok` and shows a toast accordingly.
 */
export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

export function ok<T>(data?: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(error: unknown): ActionResult<never> {
  const message =
    error instanceof Error ? error.message : typeof error === "string" ? error : "Something went wrong";
  return { ok: false, error: message };
}
