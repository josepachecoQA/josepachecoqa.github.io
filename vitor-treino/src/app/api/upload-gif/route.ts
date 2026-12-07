import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getSession } from "@/lib/session";

const ALLOWED = new Set([
  "image/gif",
  "image/webp",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "video/mp4",
]);

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.user.role !== "professor") {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "Upload não configurado (BLOB_READ_WRITE_TOKEN)" },
      { status: 500 }
    );
  }

  const body = await req.json();
  const { filename = "movimento.gif", contentType = "image/gif", data } = body;
  if (!data || typeof data !== "string") {
    return NextResponse.json({ error: "Arquivo ausente" }, { status: 400 });
  }

  const type = String(contentType || "image/gif").toLowerCase();
  if (!ALLOWED.has(type)) {
    return NextResponse.json({ error: "Formato não suportado" }, { status: 400 });
  }

  const buffer = Buffer.from(data, "base64");
  if (!buffer.length || buffer.length > 1_500_000) {
    return NextResponse.json(
      { error: "Arquivo inválido ou acima de 1,5 MB" },
      { status: 400 }
    );
  }

  const ext =
    type === "image/gif"
      ? "gif"
      : type === "image/webp"
        ? "webp"
        : type === "image/png"
          ? "png"
          : type === "video/mp4"
            ? "mp4"
            : "jpg";

  const blob = await put(`exercicios/${randomUUID()}.${ext}`, buffer, {
    access: "public",
    contentType: type,
    token: process.env.BLOB_READ_WRITE_TOKEN,
    addRandomSuffix: false,
  });

  return NextResponse.json({ ok: true, url: blob.url });
}
