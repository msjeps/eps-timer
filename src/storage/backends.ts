import type { Snapshot, SnapshotBackend } from './programStore';

/**
 * Supports réels des programmes : IndexedDB (base principale) et
 * localStorage (copie de secours). Écrits sans bibliothèque (`idb` était
 * prévu) : deux opérations seulement, lire et écrire un bloc, ne justifient
 * pas une dépendance.
 */

const DB_NAME = 'eps-timer';
const STORE = 'donnees';
const KEY = 'programmes';
/** Certaines WebView restent bloquées à l'ouverture : au-delà, on passe sur la copie de secours. */
const OPEN_TIMEOUT_MS = 4000;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let done = false;
    const fail = (why: string) => {
      if (done) return;
      done = true;
      dbPromise = null; // nouvel essai à la prochaine opération
      reject(new Error(why));
    };
    const timer = setTimeout(() => fail('IndexedDB ne répond pas'), OPEN_TIMEOUT_MS);
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => {
        clearTimeout(timer);
        if (done) {
          req.result.close();
          return;
        }
        done = true;
        const db = req.result;
        // Une autre version de l'appli demande la base : on la libère.
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        clearTimeout(timer);
        fail('IndexedDB refuse l’ouverture');
      };
      req.onblocked = () => {
        clearTimeout(timer);
        fail('IndexedDB bloquée');
      };
    } catch {
      clearTimeout(timer);
      fail('IndexedDB absente');
    }
  });
  return dbPromise;
}

export function indexedDbBackend(): SnapshotBackend | null {
  if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) return null;
  return {
    async read() {
      const db = await openDb();
      return new Promise<unknown>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).get(KEY);
        req.onsuccess = () => resolve(req.result === undefined ? null : req.result);
        req.onerror = () => reject(req.error);
      });
    },
    async write(snapshot: Snapshot) {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(snapshot, KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    },
  };
}

export function localStorageBackend(key: string): SnapshotBackend {
  return {
    async read() {
      const raw = window.localStorage.getItem(key);
      return raw === null ? null : (JSON.parse(raw) as unknown);
    },
    async write(snapshot: Snapshot) {
      window.localStorage.setItem(key, JSON.stringify(snapshot));
    },
  };
}

/** Demande au navigateur de ne pas effacer les données en cas de manque de place (sans effet si refusé). */
export function askPersistentStorage(): void {
  try {
    const s = navigator.storage as { persist?: () => Promise<boolean> } | undefined;
    if (s && typeof s.persist === 'function') s.persist().catch(() => undefined);
  } catch {
    /* rien à faire */
  }
}
