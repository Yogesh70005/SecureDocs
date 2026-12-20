import { type ResultSetHeader, type RowDataPacket } from "mysql2";
import { connection, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getMysqlPool } from "@/lib/mysql/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();

  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to update documents." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!UUID_PATTERN.test(id)) {
      return NextResponse.json({ error: "Document ID is invalid." }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }

    if (
      !body ||
      typeof body !== "object" ||
      typeof (body as Record<string, unknown>).starred !== "boolean"
    ) {
      return NextResponse.json({ error: "A favorite state is required." }, { status: 400 });
    }

    const starred = (body as { starred: boolean }).starred;
    const [result] = await getMysqlPool().execute<ResultSetHeader>(
      "UPDATE documents SET starred = ? WHERE id = ? AND user_id = ?",
      [starred, id, user.id],
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    return NextResponse.json({ id, starred });
  } catch (error) {
    console.error("Could not update document:", error);
    return NextResponse.json(
      { error: "Could not update this cloud document." },
      { status: 503 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();

  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Sign in to delete documents." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!UUID_PATTERN.test(id)) {
      return NextResponse.json({ error: "Document ID is invalid." }, { status: 400 });
    }

    const [documents] = await getMysqlPool().execute<
      (RowDataPacket & { storage_key: string })[]
    >(
      "SELECT storage_key FROM documents WHERE id = ? AND user_id = ?",
      [id, user.id],
    );

    if (!documents.length) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    const { error: storageError } = await supabase.storage
      .from("securedocs")
      .remove([documents[0].storage_key]);

    if (storageError) {
      console.error("Could not remove the private document file:", storageError);
      return NextResponse.json(
        { error: "Could not remove the private file; document metadata was kept." },
        { status: 502 },
      );
    }

    const [result] = await getMysqlPool().execute<ResultSetHeader>(
      "DELETE FROM documents WHERE id = ? AND user_id = ?",
      [id, user.id],
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "The file was removed, but its database record could not be deleted." },
        { status: 503 },
      );
    }

    return NextResponse.json({ id, deleted: true });
  } catch (error) {
    console.error("Could not delete document metadata:", error);
    return NextResponse.json(
      { error: "Could not delete this cloud document." },
      { status: 503 },
    );
  }
}
