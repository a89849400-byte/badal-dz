/**
 * Native IndexedDB storage layer with automatic localStorage fallback.
 * Stores listings, exchange offers, conversations, and metadata locally
 * so the app works as a full-stack static bundle on GitHub Pages.
 */

const DB_NAME = 'badaldz_db';
const DB_VERSION = 1;
const STORE_LISTINGS = 'listings';
const STORE_OFFERS = 'offers';
const STORE_CONVERSATIONS = 'conversations';
const STORE_META = 'meta';

export type StoreName =
  | typeof STORE_LISTINGS
  | typeof STORE_OFFERS
  | typeof STORE_CONVERSATIONS
  | typeof STORE_META;

export const STORES = {
  listings: STORE_LISTINGS,
  offers: STORE_OFFERS,
  conversations: STORE_CONVERSATIONS,
  meta: STORE_META,
} as const;

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }

    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_LISTINGS)) {
          db.createObjectStore(STORE_LISTINGS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_OFFERS)) {
          db.createObjectStore(STORE_OFFERS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_CONVERSATIONS)) {
          db.createObjectStore(STORE_CONVERSATIONS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

function lsKey(store: string): string {
  return `badaldz_store_${store}`;
}

function readLocalFallback<T>(store: StoreName): T[] {
  try {
    const raw = window.localStorage.getItem(lsKey(store));
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocalFallback<T>(store: StoreName, items: T[]): void {
  try {
    window.localStorage.setItem(lsKey(store), JSON.stringify(items));
  } catch {
    // Quota exceeded or storage disabled
  }
}

export async function getAllRecords<T>(store: StoreName): Promise<T[]> {
  const db = await openDb();
  if (!db) return readLocalFallback<T>(store);

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => resolve(readLocalFallback<T>(store));
    } catch {
      resolve(readLocalFallback<T>(store));
    }
  });
}

export async function putRecord<T>(store: StoreName, record: T): Promise<void> {
  const db = await openDb();
  if (!db) {
    const existing = readLocalFallback<T>(store);
    const id = (record as { id?: string; key?: string }).id ?? (record as { key?: string }).key;
    const filtered = existing.filter((item) => {
      const itemId = (item as { id?: string; key?: string }).id ?? (item as { key?: string }).key;
      return itemId !== id;
    });
    filtered.push(record);
    writeLocalFallback(store, filtered);
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deleteRecord(store: StoreName, id: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    const existing = readLocalFallback<{ id?: string; key?: string }>(store);
    writeLocalFallback(
      store,
      existing.filter((item) => (item.id ?? item.key) !== id)
    );
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function replaceAllRecords<T>(store: StoreName, records: T[]): Promise<void> {
  const db = await openDb();
  if (!db) {
    writeLocalFallback(store, records);
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(store, 'readwrite');
      const objectStore = tx.objectStore(store);
      objectStore.clear();
      for (const record of records) {
        objectStore.put(record);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getMetaValue<T>(key: string): Promise<T | null> {
  const all = await getAllRecords<{ key: string; value: T }>(STORES.meta);
  const entry = all.find((item) => item.key === key);
  return entry ? entry.value : null;
}

export async function setMetaValue<T>(key: string, value: T): Promise<void> {
  await putRecord(STORES.meta, { key, value });
}
