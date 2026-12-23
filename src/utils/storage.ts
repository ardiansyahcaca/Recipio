import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  favorites: 'recipio:favorites:v1',
  shopping: 'recipio:shopping:v1',
  recent: 'recipio:recent:v1',
  history: 'recipio:history:v1',
  profile: 'recipio:profile:v1',
} as const;

export async function loadJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

export async function saveJSON(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Persistence is best-effort. The app still works if storage is full.
  }
}

export async function removeKey(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // ignore
  }
}
