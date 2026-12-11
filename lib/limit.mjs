import { getStore } from "@netlify/blobs";

/** A simple daily ceiling, so that a public demo cannot run up a bill. */
export async function underDailyLimit(name, limit) {
  const store = getStore({ name: "limits", consistency: "strong" });
  const key = `${name}-${new Date().toISOString().slice(0, 10)}`;
  const used = Number((await store.get(key)) || 0);
  if (used >= limit) return false;
  await store.set(key, String(used + 1));
  return true;
}
