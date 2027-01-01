export const PREFIX = "mipafolio:v1:";

export interface KeyValueStore {
  get(key: string): string | null;
  /** false bila kuota penuh atau penyimpanan diblokir. */
  set(key: string, value: string): boolean;
  remove(key: string): void;
  keys(prefix: string): string[];
}

export function memoryStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    get: (key) => data.get(key) ?? null,
    set: (key, value) => {
      data.set(key, value);
      return true;
    },
    remove: (key) => void data.delete(key),
    keys: (prefix) => [...data.keys()].filter((key) => key.startsWith(prefix)),
  };
}

function browserStore(): KeyValueStore | null {
  try {
    const storage = window.localStorage;
    storage.setItem(`${PREFIX}probe`, "1");
    storage.removeItem(`${PREFIX}probe`);
    return {
      get: (key) => storage.getItem(key),
      set: (key, value) => {
        try {
          storage.setItem(key, value);
          return true;
        } catch {
          return false;
        }
      },
      remove: (key) => storage.removeItem(key),
      keys: (prefix) =>
        Object.keys(storage).filter((key) => key.startsWith(prefix)),
    };
  } catch {
    return null;
  }
}

const persistent = browserStore();
export const isPersistent = persistent !== null;
export const store: KeyValueStore = persistent ?? memoryStore();

/** Data rusak disisihkan (tidak dibuang diam-diam), lalu nilai bawaan dipakai. */
export function readJson<T>(
  key: string,
  parse: (value: unknown) => T,
  fallback: T,
  from: KeyValueStore = store,
): T {
  const raw = from.get(PREFIX + key);
  if (raw === null) return fallback;
  try {
    return parse(JSON.parse(raw));
  } catch {
    from.set(`${PREFIX}${key}.corrupt`, raw);
    return fallback;
  }
}

export function writeJson(
  key: string,
  value: unknown,
  to: KeyValueStore = store,
): boolean {
  return to.set(PREFIX + key, JSON.stringify(value));
}
