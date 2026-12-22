import { NextResponse } from "next/server";
import { extractText } from "unpdf";
import { processDocumentLocally } from "@/lib/ai-engine";

export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB safeguard

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const customTitle = (formData.get("title") as string | null)?.trim();
    const subject = (formData.get("subject") as string | null)?.trim() || "Auto-Detect";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "No valid file provided." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { ok: false, error: "File exceeds 15 MB maximum upload size." },
        { status: 400 }
      );
    }

    const fileName = file.name || "Uploaded_Notes.txt";
    const ext = (fileName.split(".").pop() || "txt").toLowerCase();
    let extractedRaw = "";

    if (ext === "pdf" || file.type === "application/pdf") {
      const arrayBuffer = await file.arrayBuffer();
      try {
        const result = await extractText(new Uint8Array(arrayBuffer), {
          mergePages: true,
        });
        extractedRaw =
          typeof result.text === "string"
            ? result.text
            : Array.isArray(result.text)
            ? (result.text as string[]).join("\n")
            : "";
      } catch {
        // Fallback printable ASCII stream extraction for unusual PDF encodings
        const decoder = new TextDecoder("latin1");
        const rawStr = decoder.decode(arrayBuffer);
        const matches = rawStr.match(/\(([^()]{4,200})\)/g) ?? [];
        extractedRaw = matches
          .map((m) => m.slice(1, -1))
          .join(" ")
          .replace(/[^\x20-\x7E\n]/g, " ");
      }
    } else {
      extractedRaw = await file.text();
    }

    const cleanContent = extractedRaw.replace(/\s+/g, " ").trim();
    if (cleanContent.length < 15) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Could not extract readable text from this file. If this is a scanned image PDF, upload a screenshot in Edge Vision instead.",
        },
        { status: 422 }
      );
    }

    const derivedTitle =
      customTitle ||
      fileName
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .trim();

    const studyDoc = processDocumentLocally({
      title: derivedTitle,
      fileName,
      fileType: ext,
      fileSize: file.size,
      subject,
      rawText: cleanContent,
    });

    return NextResponse.json({
      ok: true,
      document: studyDoc,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to process uploaded study document.",
      },
      { status: 500 }
    );
  }
}
