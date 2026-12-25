export type Answer<T> = { ok: true; data: T } | { ok: false; error: string; range?: { low: number; high: number } };

/** Sends JSON to one of our routes. A lost connection comes back as an ordinary error text. */
export async function send<T>(url: string, body: object, method = "POST"): Promise<Answer<T>> {
  try {
    const response = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json();
    return response.ok ? { ok: true, data } : { ok: false, error: data.error, range: data.range };
  } catch {
    return { ok: false, error: "No connection. Nothing was sent, please try again." };
  }
}
