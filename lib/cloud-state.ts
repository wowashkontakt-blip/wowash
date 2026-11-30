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

const mediaBucket = "wowash-media";
let mediaReady = false;

export async function uploadMedia(name: string, bytes: Buffer, contentType: string) {
  const remote = config();
  if (!remote) return null;
  if (!mediaReady) {
    await fetch(`${remote.url}/storage/v1/bucket`, {
      method: "POST",
      headers: {
        apikey: remote.key,
        Authorization: `Bearer ${remote.key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ id: mediaBucket, name: mediaBucket, public: true }),
    }).catch(() => undefined);
    mediaReady = true;
  }
  const response = await fetch(`${remote.url}/storage/v1/object/${mediaBucket}/${name}`, {
    method: "POST",
    headers: {
      apikey: remote.key,
      Authorization: `Bearer ${remote.key}`,
      "Content-Type": contentType,
      "x-upsert": "true",
    },
    body: new Uint8Array(bytes),
  });
  if (!response.ok) return null;
  return `${remote.url}/storage/v1/object/public/${mediaBucket}/${name}`;
}

export function isMediaUrl(src: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, "") ?? "";
  return Boolean(url) && src.startsWith(`${url}/storage/v1/object/public/${mediaBucket}/`);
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
