"use client";

import { useState } from "react";

export function GifUploadField({
  name = "gifUrl",
  defaultValue = "",
}: {
  name?: string;
  defaultValue?: string;
}) {
  const [url, setUrl] = useState(defaultValue);
  const [status, setStatus] = useState("");
  const [uploading, setUploading] = useState(false);

  async function onFile(file: File | null) {
    if (!file) return;
    setUploading(true);
    setStatus("Publicando GIF…");
    try {
      const buffer = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      buffer.forEach((b) => {
        binary += String.fromCharCode(b);
      });
      const data = btoa(binary);
      const res = await fetch("/api/upload-gif", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type || "image/gif",
          data,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.url) throw new Error(json.error || "Falha no upload");
      setUrl(json.url);
      setStatus("GIF publicado");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Erro no upload");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="stack">
      <div className="field">
        <label>GIF / vídeo (URL)</label>
        <input
          name={name}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://…/movimento.gif"
        />
      </div>
      <div className="field">
        <label>Enviar arquivo</label>
        <input
          type="file"
          accept="image/gif,image/webp,image/png,image/jpeg,video/mp4"
          disabled={uploading}
          onChange={(e) => onFile(e.target.files?.[0] || null)}
        />
        {status ? <p className="lead">{status}</p> : null}
      </div>
      {url ? (
        <div className="media">
          {/\.mp4($|\?)/i.test(url) ? (
            <video src={url} muted loop autoPlay playsInline />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="Preview do movimento" />
          )}
        </div>
      ) : null}
    </div>
  );
}
