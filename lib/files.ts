import { Attachment, uid } from "./data";
const memory = new Map<string, Blob>();
function query<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
) {
  return new Promise<T>((resolve, reject) => {
    const req = indexedDB.open("raina-files", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("files", mode),
        result = action(tx.objectStore("files"));
      tx.oncomplete = () => {
        resolve(result.result);
        db.close();
      };
      tx.onabort = () => {
        reject(tx.error);
        db.close();
      };
    };
  });
}
export async function saveFile(
  file: File,
  temp = false,
  source?: string,
): Promise<Attachment> {
  if (file.size > 25 * 1024 * 1024)
    throw Error("Each file must be under 25 MB.");
  const id = uid();
  if (temp) memory.set(id, file);
  else await query("readwrite", (s) => s.put(file, id));
  return {
    id,
    name: file.name,
    mime: file.type,
    size: file.size,
    source,
    date: Date.now(),
  };
}
export function getFile(id: string): Promise<Blob | undefined> {
  return memory.has(id)
    ? Promise.resolve(memory.get(id))
    : query("readonly", (s) => s.get(id));
}
export function forget(id: string) {
  if (memory.delete(id)) return;
  void query("readwrite", (s) => s.delete(id)).catch(() => {});
}
export function purgeTemp() {
  memory.clear();
}
export async function readText(a: Attachment) {
  if (
    !a.mime.startsWith("text/") &&
    !/\.(md|csv|json|ts|tsx|jsx|js|py|txt|css|html)$/i.test(a.name)
  )
    return "";
  return (await (await getFile(a.id))?.slice(0, 50000).text()) || "";
}
export function clearFiles() {
  return query("readwrite", (store) => store.clear());
}
export async function putReference(slot: number, file: File) {
  if (!file.type.startsWith("image/") || file.size > 25 * 1024 * 1024)
    throw Error("Invalid image");
  const bitmap = await createImageBitmap(file);
  bitmap.close();
  await query("readwrite", (store) => store.put(file, "reference-" + slot));
}
