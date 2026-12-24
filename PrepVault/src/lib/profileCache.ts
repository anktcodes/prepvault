import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";

export type CachedProfile = {
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
};

const STORAGE_KEY = "prepvault_profile_cache_v1";

let memoryCache: CachedProfile | null = null;
let inflightPromise: Promise<CachedProfile | null> | null = null;

export function getMemoryProfile(): CachedProfile | null {
  return memoryCache;
}

export async function getStoredProfile(): Promise<CachedProfile | null> {
  if (memoryCache) return memoryCache;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedProfile;
    memoryCache = parsed;
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchAndCacheProfile(
  forceRefresh = false,
): Promise<CachedProfile | null> {
  if (!forceRefresh && memoryCache) {
    return memoryCache;
  }

  if (inflightPromise) {
    return inflightPromise;
  }

  inflightPromise = (async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: profileData } = await supabase
        .from("profiles")
        .select("full_name, email, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      const resolved: CachedProfile = {
        full_name:
          profileData?.full_name ||
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          "PrepVault User",
        email: profileData?.email || user.email || "",
        avatar_url:
          profileData?.avatar_url ||
          user.user_metadata?.avatar_url ||
          user.user_metadata?.picture ||
          null,
      };

      memoryCache = resolved;
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(resolved));
      return resolved;
    } catch (error) {
      console.error("Error loading user profile:", error);
      return memoryCache;
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
}

export async function clearProfileCache(): Promise<void> {
  memoryCache = null;
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
