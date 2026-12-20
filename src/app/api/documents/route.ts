import { type ResultSetHeader, type RowDataPacket } from "mysql2";
import { connection, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMysqlPool } from "@/lib/mysql/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SOURCES = new Set(["upload", "tool", "converted"]);

type DocumentRow = RowDataPacket & {
  id: string;
  name: string;
  mime_type: string;
  size_bytes: string | number;
  storage_key: string;
  starred: number | boolean;
  source: "upload" | "tool" | "converted";
  folder_id: string | null;
  folder_name: string | null;
  created_at: Date;
};

function toDocument(row: DocumentRow) {
  return {
    id: row.id,
    name: row.name,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes),
    storagePath: row.storage_key,
    starred: Boolean(row.starred),
    source: row.source,
    folderId: row.folder_id,
    folder: row.folder_name ?? "Personal",
    updatedAt: new Date(row.created_at).toISOString(),
  };
}

export async function GET() {
  await connection();

  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to access your documents." }, { status: 401 });
    }

    const [rows] = await getMysqlPool().execute<DocumentRow[]>(
      `SELECT d.id, d.name, d.mime_type, d.size_bytes, d.storage_key,
              d.starred, d.source, d.folder_id, f.name AS folder_name, d.created_at
       FROM documents AS d
       LEFT JOIN folders AS f
         ON f.id = d.folder_id AND f.user_id = d.user_id
       WHERE d.user_id = ?
       ORDER BY d.created_at DESC`,
      [user.id],
    );

    return NextResponse.json({ documents: rows.map(toDocument) });
  } catch (error) {
    console.error("Could not list documents:", error);
    return NextResponse.json(
      { error: "Could not load cloud documents. Check the backend configuration." },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
  await connection();

  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to upload documents." }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Document metadata is required." }, { status: 400 });
    }

    const input = body as Record<string, unknown>;
    const { id, name, mimeType, sizeBytes, storagePath, source, folderName } = input;

    if (
      typeof id !== "string" ||
      !UUID_PATTERN.test(id) ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 255 ||
      typeof mimeType !== "string" ||
      mimeType.length > 127 ||
      typeof sizeBytes !== "number" ||
      !Number.isSafeInteger(sizeBytes) ||
      sizeBytes <= 0 ||
      (folderName !== undefined && (
        typeof folderName !== "string" ||
        folderName.trim().length > 255
      )) ||
      typeof storagePath !== "string" ||
      storagePath.length > 768 ||
      storagePath !== `${user.id}/${id}/file` ||
      typeof source !== "string" ||
      !SOURCES.has(source)
    ) {
      return NextResponse.json({ error: "Document metadata is invalid." }, { status: 400 });
    }

    const { data: storedObjects, error: storageError } = await supabase.storage
      .from("securedocs")
      .list(`${user.id}/${id}`, { limit: 2 });
    if (storageError) {
      console.error("Could not verify the uploaded private file:", storageError);
      return NextResponse.json(
        { error: "Could not verify the uploaded file in private storage." },
        { status: 502 },
      );
    }
    if (!storedObjects.some((object) => object.name === "file")) {
      return NextResponse.json(
        { error: "The uploaded private file could not be found." },
        { status: 400 },
      );
    }

    let folderId: string | null = null;
    let resolvedFolderName = "Personal";
    if (typeof folderName === "string" && folderName.trim() && folderName.trim() !== "Personal") {
      const [folders] = await getMysqlPool().execute<
        (RowDataPacket & { id: string })[]
      >(
        "SELECT id FROM folders WHERE user_id = ? AND name = ?",
        [user.id, folderName.trim()],
      );
      if (!folders.length) {
        return NextResponse.json({ error: "The selected folder does not exist." }, { status: 400 });
      }
      folderId = folders[0].id;
      resolvedFolderName = folderName.trim();
    }

    await getMysqlPool().execute<ResultSetHeader>(
      `INSERT INTO documents
         (id, user_id, folder_id, name, mime_type, size_bytes, storage_key, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, user.id, folderId, name.trim(), mimeType || "application/octet-stream", sizeBytes, storagePath, source],
    );

    return NextResponse.json(
      {
        document: {
          id,
          name: name.trim(),
          mimeType: mimeType || "application/octet-stream",
          sizeBytes,
          storagePath,
          starred: false,
          source,
          folderId,
          folder: resolvedFolderName,
          updatedAt: new Date().toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Could not save document metadata:", error);
    return NextResponse.json(
      { error: "Could not save document metadata. The uploaded file was not added to your library." },
      { status: 503 },
    );
  }
}
