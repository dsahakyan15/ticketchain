const databaseName = "ticketchain-event-artwork";
const coverTable = "covers";

function openCovers() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error("Այս դիտարկիչը չի պահպանում տեղային նկարները։"));
      return;
    }

    const request = indexedDB.open(databaseName, 1);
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
