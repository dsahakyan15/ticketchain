const databaseName = "eventra-event-artwork";
const previousName = "ticketchain-event-artwork";
const coverTable = "covers";

async function openCovers() {
  if (!globalThis.indexedDB)
    throw new Error("Այս դիտարկիչը չի պահպանում տեղային նկարները։");

  // Keep uploaded covers in place. Older browsers cannot list databases.
  const databases = await indexedDB.databases?.().catch(() => undefined);
  const usePrevious = !databases || (
    databases.some((db) => db.name === previousName) &&
    !databases.some((db) => db.name === databaseName)
  );
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(usePrevious ? previousName : databaseName, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(coverTable);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readEventCover(id: string): Promise<Blob | undefined> {
  const database = await openCovers();
  try {
    return await new Promise((resolve, reject) => {
      const request = database
        .transaction(coverTable)
        .objectStore(coverTable)
        .get(id);
      request.onsuccess = () =>
        resolve(request.result instanceof Blob ? request.result : undefined);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

async function writeCover(change: (table: IDBObjectStore) => void): Promise<void> {
  const database = await openCovers();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(coverTable, "readwrite");
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      change(transaction.objectStore(coverTable));
    });
  } finally {
    database.close();
  }
}

export function saveEventCover(id: string, image: Blob): Promise<void> {
  return writeCover((table) => table.put(image, id));
}

export function discardEventCover(id: string): Promise<void> {
  return writeCover((table) => table.delete(id));
}
