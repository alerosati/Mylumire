// Only an explicit opt-in writes a compressed copy. No user identifiers in filenames or URLs.
function openPhotos(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("mylumire-device-photos", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("copies");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function devicePhoto(
  owner: string,
  id: string,
  write?: Blob | null,
): Promise<Blob | undefined> {
  if (!owner || !id) throw Error("Missing owner or entry");
  const db = await openPhotos();
  try {
    return await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction("copies", write === undefined ? "readonly" : "readwrite");
      const store = tx.objectStore("copies");
      const key = [owner, id];
      const request =
        write === undefined
          ? store.get(key)
          : write === null
            ? store.delete(key)
            : store.put(write, key);
      tx.oncomplete = () => resolve(request.result instanceof Blob ? request.result : undefined);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export async function clearPhotos(owner: string) {
  if (!owner) throw Error("Missing owner");
  if (typeof indexedDB === "undefined") return;
  const db = await openPhotos();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("copies", "readwrite");
      tx.objectStore("copies").delete(IDBKeyRange.bound([owner], [owner, []]));
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
