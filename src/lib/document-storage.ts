import { readCloudDocument } from "@/lib/cloud-documents";

export type FileKind = "PDF" | "DOCX" | "XLSX" | "JPG" | "PNG" | "ZIP" | "TXT";

export type DocumentFile = {
  id: number | string;
  name: string;
  kind: FileKind;
  size: string;
  updated: string;
  folder: string;
  folderId?: string;
  color: string;
  starred?: boolean;
  pages?: number;
  stored?: boolean;
  pinHash?: string;
  storagePath?: string;
  source?: "upload" | "tool" | "converted" | "mock";
};

type StoredDocument = DocumentFile & { blob: Blob };

const DATABASE_NAME = "securedocs-library";
const STORE_NAME = "documents";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open the local document library."));
  });
}

export async function saveDocument(file: DocumentFile, blob: Blob): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put({ ...file, stored: true, blob } satisfies StoredDocument);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not save this document locally."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Saving this document was interrupted."));
  });
  database.close();
}

export async function loadDocuments(): Promise<DocumentFile[]> {
  const database = await openDatabase();
  const documents = await new Promise<StoredDocument[]>((resolve, reject) => {
    const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result as StoredDocument[]);
    request.onerror = () => reject(request.error ?? new Error("Could not load the local document library."));
  });
  database.close();
  return documents.map(({ blob: _blob, ...file }) => {
    void _blob;
    return { ...file, stored: true };
  });
}

export async function readDocument(
  file: Pick<DocumentFile, "id" | "storagePath">,
): Promise<Blob | undefined> {
  if (file.storagePath) return readCloudDocument(file.storagePath);
  if (typeof file.id !== "number") {
    throw new Error("This document is missing its local storage record.");
  }

  const database = await openDatabase();
  const record = await new Promise<StoredDocument | undefined>((resolve, reject) => {
    const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(file.id);
    request.onsuccess = () => resolve(request.result as StoredDocument | undefined);
    request.onerror = () => reject(request.error ?? new Error("Could not read the selected document."));
  });
  database.close();
  return record?.blob;
}

export async function updateDocument(file: DocumentFile): Promise<void> {
  if (file.storagePath || typeof file.id !== "number") {
    throw new Error("Cloud document metadata must be updated through the document API.");
  }
  const blob = await readDocument(file);
  if (!blob) return;
  await saveDocument(file, blob);
}
