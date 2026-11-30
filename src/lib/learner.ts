const KEY = "noesis.learner-id";
/** Browser-only: a stable random ID for this device's practice history. */
export function getLearnerId(): string {
  let id = localStorage.getItem(KEY);
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) { id = crypto.randomUUID(); localStorage.setItem(KEY, id); }
  return id;
}
