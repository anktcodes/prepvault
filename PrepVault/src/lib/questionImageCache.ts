import * as FileSystem from "expo-file-system/legacy";
import { supabase } from "./supabase";

export const QUESTION_IMAGE_BUCKET = "pdf-library";
const CACHE_DIR = `${FileSystem.documentDirectory ?? FileSystem.cacheDirectory ?? ""}prepvault_qimgs/`;
const SIGNED_URL_EXPIRY_SECONDS = 60 * 60 * 4; // 4 hours (covers 90–120m mocks comfortably)
const SIGN_BATCH_SIZE = 100;
const DOWNLOAD_CONCURRENCY = 6;

export interface RemoteQuestionImageSource {
  storagePath: string;
}

export function isRemoteQuestionImage(
  source: unknown,
): source is RemoteQuestionImageSource {
  return (
    typeof source === "object" &&
    source !== null &&
    "storagePath" in source &&
    typeof (source as RemoteQuestionImageSource).storagePath === "string"
  );
}

function toLocalFileUri(storagePath: string): string {
  const safeName = storagePath.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${CACHE_DIR}${safeName}`;
}

let dirReadyPromise: Promise<void> | null = null;
async function ensureCacheDir(): Promise<void> {
  if (!CACHE_DIR) return;
  if (!dirReadyPromise) {
    dirReadyPromise = (async () => {
      const info = await FileSystem.getInfoAsync(CACHE_DIR);
      if (!info.exists) {
        await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
      }
    })().catch((err) => {
      dirReadyPromise = null;
      throw err;
    });
  }
  return dirReadyPromise;
}

const resolvedMemoryUris = new Map<string, string>();
const inflightDownloads = new Map<string, Promise<string | null>>();
let prefetchStarted = false;

export function getCachedQuestionImageUriSync(
  storagePath: string,
): string | null {
  return resolvedMemoryUris.get(storagePath) ?? null;
}

export async function getCachedQuestionImageUri(
  storagePath: string,
): Promise<string | null> {
  const memo = resolvedMemoryUris.get(storagePath);
  if (memo) return memo;

  try {
    const localUri = toLocalFileUri(storagePath);
    const info = await FileSystem.getInfoAsync(localUri);
    if (info.exists && (info as { size?: number }).size !== 0) {
      resolvedMemoryUris.set(storagePath, localUri);
      return localUri;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function ensureQuestionImageCached(
  storagePath: string,
): Promise<string | null> {
  const existing = await getCachedQuestionImageUri(storagePath);
  if (existing) return existing;

  const pending = inflightDownloads.get(storagePath);
  if (pending) return pending;

  const task = (async (): Promise<string | null> => {
    try {
      await ensureCacheDir();
      const { data, error } = await supabase.storage
        .from(QUESTION_IMAGE_BUCKET)
        .createSignedUrl(storagePath, SIGNED_URL_EXPIRY_SECONDS);

      if (error || !data?.signedUrl) {
        return null;
      }

      const localUri = toLocalFileUri(storagePath);
      const result = await FileSystem.downloadAsync(data.signedUrl, localUri);
      if (result.status === 200) {
        resolvedMemoryUris.set(storagePath, result.uri);
        return result.uri;
      }

      // Clean up partial/error response file
      await FileSystem.deleteAsync(localUri, { idempotent: true }).catch(
        () => {},
      );
      return data.signedUrl;
    } catch {
      return null;
    } finally {
      inflightDownloads.delete(storagePath);
    }
  })();

  inflightDownloads.set(storagePath, task);
  return task;
}

/**
 * Quietly checks which question images are missing from disk, batch-signs them
 * in chunks of 100, and downloads them in polite parallel batches.
 * Safe to call on app start — runs once per session and ignores offline errors.
 */
export async function prefetchAllQuestionImages(
  storagePaths: string[],
): Promise<void> {
  if (prefetchStarted || storagePaths.length === 0) return;
  prefetchStarted = true;

  try {
    await ensureCacheDir();

    // 1. Filter to only images not already cached on disk
    const existingSet = new Set<string>();
    try {
      const files = await FileSystem.readDirectoryAsync(CACHE_DIR);
      for (const f of files) {
        existingSet.add(f);
      }
    } catch {
      // directory might be empty
    }

    const missing: string[] = [];
    for (const p of storagePaths) {
      const safeName = p.replace(/[^a-zA-Z0-9._-]/g, "_");
      if (existingSet.has(safeName)) {
        resolvedMemoryUris.set(p, `${CACHE_DIR}${safeName}`);
      } else {
        missing.push(p);
      }
    }

    if (missing.length === 0) return;

    // 2. Batch-sign missing paths in chunks of 100
    for (let i = 0; i < missing.length; i += SIGN_BATCH_SIZE) {
      const batch = missing.slice(i, i + SIGN_BATCH_SIZE);
      const { data: signedList, error } = await supabase.storage
        .from(QUESTION_IMAGE_BUCKET)
        .createSignedUrls(batch, SIGNED_URL_EXPIRY_SECONDS);

      if (error || !signedList) continue;

      const jobs: Array<{ path: string; signedUrl: string }> = [];
      for (const item of signedList) {
        if (item?.path && item?.signedUrl && !item.error) {
          jobs.push({ path: item.path, signedUrl: item.signedUrl });
        }
      }

      // 3. Download concurrently in small polite batches
      for (let j = 0; j < jobs.length; j += DOWNLOAD_CONCURRENCY) {
        const slice = jobs.slice(j, j + DOWNLOAD_CONCURRENCY);
        await Promise.allSettled(
          slice.map(async ({ path, signedUrl }) => {
            if (resolvedMemoryUris.has(path)) return;
            const localUri = toLocalFileUri(path);
            try {
              const res = await FileSystem.downloadAsync(signedUrl, localUri);
              if (res.status === 200) {
                resolvedMemoryUris.set(path, res.uri);
              } else {
                await FileSystem.deleteAsync(localUri, {
                  idempotent: true,
                }).catch(() => {});
              }
            } catch {
              await FileSystem.deleteAsync(localUri, {
                idempotent: true,
              }).catch(() => {});
            }
          }),
        );
      }
    }
  } catch {
    // Allow retry on next app open if network was unavailable
    prefetchStarted = false;
  }
}
