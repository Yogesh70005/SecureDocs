import { randomUUID } from "node:crypto";
import { type ResultSetHeader, type RowDataPacket } from "mysql2";
import { connection, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMysqlPool } from "@/lib/mysql/server";

const RESERVED_NAMES = new Set([
  "all files",
  "favorites",
  "marketing",
  "work",
  "finance",
  "legal",
  "personal",
]);

export async function GET() {
  await connection();

  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to access your folders." }, { status: 401 });
    }

    const [rows] = await getMysqlPool().execute<
      (RowDataPacket & { name: string })[]
    >(
      "SELECT name FROM folders WHERE user_id = ? ORDER BY created_at ASC",
      [user.id],
    );

    return NextResponse.json({ folders: rows.map((row) => row.name) });
  } catch (error) {
    console.error("Could not list folders:", error);
    return NextResponse.json(
      { error: "Could not load cloud folders." },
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
      return NextResponse.json({ error: "Sign in to create folders." }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    const name = body && typeof body === "object"
      ? (body as Record<string, unknown>).name
      : undefined;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 255 ||
      RESERVED_NAMES.has(name.trim().toLowerCase())
    ) {
      return NextResponse.json({ error: "Folder name is invalid or reserved." }, { status: 400 });
    }

    const folderId = randomUUID();
    await getMysqlPool().execute<ResultSetHeader>(
      "INSERT INTO folders (id, user_id, name) VALUES (?, ?, ?)",
      [folderId, user.id, name.trim()],
    );

    return NextResponse.json({ id: folderId, name: name.trim() }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ER_DUP_ENTRY") {
      return NextResponse.json({ error: "A folder with that name already exists." }, { status: 409 });
    }
    console.error("Could not create folder:", error);
    return NextResponse.json(
      { error: "Could not create this cloud folder." },
      { status: 503 },
    );
  }
}
