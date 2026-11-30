import "server-only";

const bucket = "wowash";

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const key = process.env.SUPABASE_SECRET_KEY?.trim() ?? "";
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

export async function readCloud<T>(name: string): Promise<T | null> {
  const remote = config();
  if (!remote) return null;
  try {
    const response = await fetch(`${remote.url}/storage/v1/object/${bucket}/${name}.json`, {
      headers: { apikey: remote.key, Authorization: `Bearer ${remote.key}` },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function writeCloud(name: string, value: unknown) {
  const remote = config();
  if (!remote) return false;
  try {
    const response = await fetch(`${remote.url}/storage/v1/object/${bucket}/${name}.json`, {
      method: "POST",
      headers: {
        apikey: remote.key,
        Authorization: `Bearer ${remote.key}`,
        "Content-Type": "application/json",
        "x-upsert": "true",
      },
      body: JSON.stringify(value),
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}
