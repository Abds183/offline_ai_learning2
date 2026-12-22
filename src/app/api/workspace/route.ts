import { NextResponse } from "next/server";

// No server database: all data is stored in the visitor's browser (IndexedDB).
export async function GET() {
  return NextResponse.json({ ok: false, storage: "browser" });
}

export async function POST() {
  return NextResponse.json({ ok: true, storage: "browser" });
}
