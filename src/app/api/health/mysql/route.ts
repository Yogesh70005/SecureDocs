import { connection } from "next/server";
import { NextResponse } from "next/server";
import { type RowDataPacket } from "mysql2";
import { getMysqlPool } from "@/lib/mysql/server";

export async function GET() {
  await connection();

  try {
    const [rows] = await getMysqlPool().query<RowDataPacket[]>(
      "SELECT 1 AS connected",
    );

    if (rows[0]?.connected !== 1) {
      throw new Error("MySQL health query returned an unexpected result.");
    }

    return NextResponse.json({ status: "ok", database: "mysql" });
  } catch (error) {
    console.error("MySQL health check failed:", error);
    return NextResponse.json(
      {
        status: "unavailable",
        error:
          error instanceof Error && error.message.startsWith("MySQL is not configured")
            ? error.message
            : "Could not connect to MySQL. Check the server and MYSQL_* settings.",
      },
      { status: 503 },
    );
  }
}
