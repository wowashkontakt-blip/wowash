import "server-only";

import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

const bucket = "wowash";
const mediaBucket = "wowash-media";
const quoteBucket = "wowash-quotes";

type Remote = { url: string; key: string };
type CloudResult<T> = { ok: true; value: T | null } | { ok: false };

const queues = new Map<string, Promise<unknown>>();

function config(): Remote | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const key = process.env.SUPABASE_SECRET_KEY?.trim() ?? "";
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ""), key };
}

export function cloudConfigured() {
  return config() !== null;
}

function authHeaders(remote: Remote, extra?: Record<string, string>) {
  return {
    apikey: remote.key,
    Authorization: `Bearer ${remote.key}`,
    ...extra,
  };
}

let bucketsReady: Promise<void> | null = null;

async function createBucket(remote: Remote, id: string, isPublic: boolean) {
  await fetch(`${remote.url}/storage/v1/bucket`, {
    method: "POST",
    headers: authHeaders(remote, { "Content-Type": "application/json" }),
    body: JSON.stringify({ id, name: id, public: isPublic }),
  }).catch(() => undefined);
}

async function forcePrivate(remote: Remote, id: string) {
  const response = await fetch(`${remote.url}/storage/v1/bucket/${id}`, {
    headers: authHeaders(remote),
  }).catch(() => null);
  if (!response?.ok) return;
  const body = (await response.json().catch(() => null)) as { public?: boolean } | null;
  if (!body?.public) return;
  await fetch(`${remote.url}/storage/v1/bucket/${id}`, {
    method: "PUT",
    headers: authHeaders(remote, { "Content-Type": "application/json" }),
    body: JSON.stringify({ public: false }),
  }).catch(() => undefined);
}

export function ensureBuckets() {
  const remote = config();
  if (!remote) return Promise.resolve();
  bucketsReady ??= createBucket(remote, bucket, false)
    .then(() => createBucket(remote, mediaBucket, true))
    .then(() => createBucket(remote, quoteBucket, false))
    .then(() => forcePrivate(remote, bucket))
    .then(() => forcePrivate(remote, quoteBucket))
    .then(() => undefined)
    .catch(() => undefined);
  return bucketsReady;
}

async function readCloudResult<T>(name: string): Promise<CloudResult<T>> {
  const remote = config();
  if (!remote) return { ok: false };
  try {
    const response = await fetch(`${remote.url}/storage/v1/object/${bucket}/${name}.json`, {
      headers: authHeaders(remote),
      cache: "no-store",
    });
    if (response.ok) return { ok: true, value: (await response.json()) as T };
    const body = (await response.json().catch(() => null)) as { message?: string; error?: string } | null;
    const message = `${body?.message ?? ""} ${body?.error ?? ""}`.toLowerCase();
    if (response.status === 400 && message.includes("object not found")) return { ok: true, value: null };
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

export async function readCloud<T>(name: string): Promise<T | null> {
  const result = await readCloudResult<T>(name);
  return result.ok ? result.value : null;
}

/** `missing` means the file was never saved. `error` means do not overwrite it. */
export async function loadCloud<T>(name: string): Promise<{ ok: true; value: T | null } | { ok: false }> {
  return readCloudResult<T>(name);
}

export async function writeCloud(name: string, value: unknown) {
  const remote = config();
  if (!remote) return false;
  await ensureBuckets();
  try {
    const response = await fetch(`${remote.url}/storage/v1/object/${bucket}/${name}.json`, {
      method: "POST",
      headers: authHeaders(remote, {
        "Content-Type": "application/json",
        "x-upsert": "true",
      }),
      body: JSON.stringify(value),
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function uploadMedia(name: string, bytes: Buffer, contentType: string) {
  const remote = config();
  if (!remote) return null;
  // Soft cap aligned with Vercel body / memory budgets (see lib/limits.ts).
  if (bytes.length > 1_200_000) return null;
  await ensureBuckets();
  const response = await fetch(`${remote.url}/storage/v1/object/${mediaBucket}/${name}`, {
    method: "POST",
    headers: authHeaders(remote, {
      "Content-Type": contentType,
      "x-upsert": "true",
    }),
    body: new Uint8Array(bytes),
  });
  if (!response.ok) return null;
  return `${remote.url}/storage/v1/object/public/${mediaBucket}/${name}`;
}

export async function deleteMedia(src: string) {
  if (!isMediaUrl(src)) return;
  const remote = config();
  const name = src.split("/").pop()?.split("?")[0] ?? "";
  if (!remote || !/^[a-z0-9._-]+$/i.test(name)) return;
  await fetch(`${remote.url}/storage/v1/object/${mediaBucket}/${name}`, {
    method: "DELETE",
    headers: authHeaders(remote),
  }).catch(() => undefined);
}

export async function uploadQuotePhoto(name: string, bytes: Buffer) {
  const remote = config();
  if (!remote) return false;
  await ensureBuckets();
  const response = await fetch(`${remote.url}/storage/v1/object/${quoteBucket}/${name}`, {
    method: "POST",
    headers: authHeaders(remote, {
      "Content-Type": "image/jpeg",
      "x-upsert": "true",
    }),
    body: new Uint8Array(bytes),
  });
  return response.ok;
}

export async function signQuotePhoto(name: string, expiresIn: number) {
  const remote = config();
  if (!remote || !/^[a-f0-9]{16}\.jpg$/.test(name)) return null;
  const response = await fetch(`${remote.url}/storage/v1/object/sign/${quoteBucket}/${name}`, {
    method: "POST",
    headers: authHeaders(remote, { "Content-Type": "application/json" }),
    body: JSON.stringify({ expiresIn }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const body = (await response.json()) as { signedURL?: string; signedUrl?: string };
  const signed = body.signedURL ?? body.signedUrl;
  if (!signed) return null;
  if (signed.startsWith("http")) return signed;
  return `${remote.url}/storage/v1${signed}`;
}

export function quotesStayLocal() {
  return !config();
}

export function isMediaUrl(src: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, "") ?? "";
  return Boolean(url) && src.startsWith(`${url}/storage/v1/object/public/${mediaBucket}/`);
}

function enqueue<T>(key: string, job: () => Promise<T>): Promise<T> {
  const previous = queues.get(key) ?? Promise.resolve();
  const run = previous.then(job, job);
  queues.set(
    key,
    run.then(
      () => undefined,
      () => undefined,
    ),
  );
  return run;
}

async function readStored<T>(name: string, filePath: string): Promise<{ data: T | null; canWrite: boolean }> {
  if (config()) {
    const result = await readCloudResult<T>(name);
    if (!result.ok) return { data: null, canWrite: false };
    return { data: result.value, canWrite: true };
  }
  try {
    return { data: JSON.parse(await readFile(filePath, "utf8")) as T, canWrite: true };
  } catch {
    return { data: null, canWrite: true };
  }
}

async function writeStored(name: string, filePath: string, value: unknown) {
  if (config()) return writeCloud(name, value);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  return true;
}

export async function mergeJson<T>(options: {
  name: string;
  filePath: string;
  fallback: T;
  mutate: (current: T) => T;
  done: (current: T) => boolean;
}) {
  return enqueue(options.name, async () => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const stored = await readStored<T>(options.name, options.filePath);
      if (!stored.canWrite) return false;
      const next = options.mutate(stored.data ?? options.fallback);
      const wrote = await writeStored(options.name, options.filePath, next);
      if (!wrote) return false;
      const check = await readStored<T>(options.name, options.filePath);
      if (check.data && options.done(check.data)) return true;
    }
    return false;
  });
}

export async function readState<T>(name: string, filePath: string): Promise<T | null> {
  const stored = await readStored<T>(name, filePath);
  return stored.data;
}
