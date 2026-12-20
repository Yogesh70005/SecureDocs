"use client";

import { getFileKind } from "@/lib/document-conversion";
import type { DocumentFile } from "@/lib/document-storage";
import { createClient } from "@/lib/supabase/client";

type ApiDocument = {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  starred: boolean;
  source: "upload" | "tool" | "converted";
  folderId: string | null;
  folder: string;
  updatedAt: string;
};

type ApiError = { error?: string };

function toDocumentFile(document: ApiDocument): DocumentFile {
  const megabytes = document.sizeBytes / (1024 * 1024);
  const kind = getFileKind(document.name);

  return {
    id: document.id,
    name: document.name,
    kind,
    size: megabytes < 1
      ? `${Math.max(1, Math.round(document.sizeBytes / 1024))} KB`
      : `${megabytes.toFixed(1)} MB`,
    updated: new Date(document.updatedAt).toLocaleDateString(),
    folder: document.folder,
    color: kind === "PDF" ? "lavender" : kind === "JPG" || kind === "PNG" ? "peach" : "blue",
    starred: document.starred,
    folderId: document.folderId ?? undefined,
    stored: true,
    source: document.source,
    storagePath: document.storagePath,
  };
}

async function getApiError(response: Response, fallback: string): Promise<Error> {
  const body = await response.json().catch(() => null) as ApiError | null;
  return new Error(body?.error || fallback);
}

export async function loadCloudDocuments(): Promise<DocumentFile[]> {
  const response = await fetch("/api/documents");
  if (!response.ok) throw await getApiError(response, "Could not load cloud documents.");
  const result = await response.json() as { documents: ApiDocument[] };
  return result.documents.map(toDocumentFile);
}

export async function loadCloudFolders(): Promise<string[]> {
  const response = await fetch("/api/folders");
  if (!response.ok) throw await getApiError(response, "Could not load cloud folders.");
  const result = await response.json() as { folders: string[] };
  return result.folders;
}

export async function createCloudFolder(name: string): Promise<void> {
  const response = await fetch("/api/folders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    throw await getApiError(response, "Could not create this cloud folder.");
  }
}

export async function uploadCloudDocument(
  file: Blob,
  fileName: string,
  userId: string,
  source: "upload" | "tool" | "converted",
  folderName = "Personal",
): Promise<DocumentFile> {
  const supabase = createClient();
  const id = crypto.randomUUID();
  const storagePath = `${userId}/${id}/file`;
  const { error: uploadError } = await supabase.storage
    .from("securedocs")
    .upload(storagePath, file, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Could not upload this file to private storage: ${uploadError.message}`);
  }

  try {
    const response = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        name: fileName,
        mimeType: file.type,
        sizeBytes: file.size,
        storagePath,
        source,
        folderName,
      }),
    });

    if (!response.ok) {
      throw await getApiError(response, "Could not register the uploaded document.");
    }

    const result = await response.json() as { document: ApiDocument };
    return toDocumentFile(result.document);
  } catch (error) {
    const { error: cleanupError } = await supabase.storage
      .from("securedocs")
      .remove([storagePath]);
    if (cleanupError) {
      console.error("Could not clean up an unregistered uploaded file:", cleanupError);
    }
    throw error;
  }
}

export async function readCloudDocument(storagePath: string): Promise<Blob> {
  const { data, error } = await createClient()
    .storage
    .from("securedocs")
    .download(storagePath);

  if (error) {
    throw new Error(`Could not download this cloud document: ${error.message}`);
  }

  return data;
}

export async function setCloudDocumentStarred(
  id: string,
  starred: boolean,
): Promise<void> {
  const response = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ starred }),
  });

  if (!response.ok) {
    throw await getApiError(response, "Could not update this cloud document.");
  }
}
