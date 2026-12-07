const { put } = require("@vercel/blob");
const { randomUUID } = require("node:crypto");

const ALLOWED_TYPES = new Set([
  "image/gif",
  "image/webp",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "video/mp4",
]);

const MAX_BYTES = 1_500_000;

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function bad(res, status, message) {
  cors(res);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify({ ok: false, error: message }));
}

function extFor(type, filename) {
  const fromName = String(filename || "").split(".").pop();
  if (fromName && fromName.length <= 5) return fromName.toLowerCase();
  if (type === "image/gif") return "gif";
  if (type === "image/webp") return "webp";
  if (type === "image/png") return "png";
  if (type === "video/mp4") return "mp4";
  return "jpg";
}

module.exports = async function handler(req, res) {
  cors(res);

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method !== "POST") {
    return bad(res, 405, "Use POST");
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return bad(res, 500, "Upload não configurado (BLOB_READ_WRITE_TOKEN).");
  }

  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString("utf8");
    const body = JSON.parse(raw || "{}");
    const { filename = "movimento.gif", contentType = "image/gif", data } = body;

    if (!data || typeof data !== "string") {
      return bad(res, 400, "Arquivo ausente");
    }

    const type = String(contentType || "image/gif").toLowerCase();
    if (!ALLOWED_TYPES.has(type)) {
      return bad(res, 400, "Formato não suportado. Use GIF, WebP, PNG, JPG ou MP4.");
    }

    const buffer = Buffer.from(data, "base64");
    if (!buffer.length) return bad(res, 400, "Arquivo inválido");
    if (buffer.length > MAX_BYTES) {
      return bad(res, 400, "Arquivo acima de 1,5 MB. Comprima o GIF.");
    }

    const pathname = `exercicios/${randomUUID()}.${extFor(type, filename)}`;
    const blob = await put(pathname, buffer, {
      access: "public",
      contentType: type,
      token: process.env.BLOB_READ_WRITE_TOKEN,
      addRandomSuffix: false,
    });

    cors(res);
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ ok: true, url: blob.url }));
  } catch (err) {
    return bad(res, 500, err.message || "Erro interno no upload");
  }
};
