export async function getJson(url: string) {
  const res = await fetch(url);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    throw new Error(typeof json.error === 'string' ? json.error : `Error ${res.status} en ${url}`);
  }
  return json;
}