"use client";

import { useState } from "react";
import { createStudentInvite } from "@/app/actions/students";

export function InviteForm() {
  const [result, setResult] = useState<{ token: string; code: string } | null>(null);
  const [error, setError] = useState("");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://vitor-treino.vercel.app";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setResult(null);
    try {
      const fd = new FormData(e.currentTarget);
      const data = await createStudentInvite(fd);
      setResult(data);
      e.currentTarget.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao criar convite");
    }
  }

  const link = result ? `${appUrl}/convite/${result.token}` : "";
  const wa = result
    ? `https://wa.me/?text=${encodeURIComponent(
        `Olá! Seu acesso ao app do Vitor:\nLink: ${link}\nCódigo: ${result.code}`
      )}`
    : "";

  return (
    <div className="stack">
      <form className="panel stack" onSubmit={onSubmit}>
        <h2>Convidar aluno</h2>
        {error ? <p className="error">{error}</p> : null}
        <div className="grid-2">
          <div className="field">
            <label htmlFor="name">Nome</label>
            <input id="name" name="name" required placeholder="Nome do aluno" />
          </div>
          <div className="field">
            <label htmlFor="email">E-mail (opcional)</label>
            <input id="email" name="email" type="email" placeholder="aluno@email.com" />
          </div>
        </div>
        <button className="btn btn-primary" type="submit">
          Gerar link e código
        </button>
      </form>
      {result ? (
        <div className="panel stack">
          <p className="success">Convite criado</p>
          <p className="lead">Código: <strong>{result.code}</strong></p>
          <p className="lead" style={{ wordBreak: "break-all" }}>
            {link}
          </p>
          <div className="actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigator.clipboard.writeText(link)}
            >
              Copiar link
            </button>
            <a className="btn btn-primary" href={wa} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}
