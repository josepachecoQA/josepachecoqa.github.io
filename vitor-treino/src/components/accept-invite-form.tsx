"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { acceptInvite } from "@/app/actions/students";
import { authClient } from "@/lib/auth-client";

export function AcceptInviteForm({
  token = "",
  defaultName = "",
  defaultEmail = "",
}: {
  token?: string;
  defaultName?: string;
  defaultEmail?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await acceptInvite(fd);
      const email = String(fd.get("email") || "");
      const password = String(fd.get("password") || "");
      const { error: loginError } = await authClient.signIn.email({ email, password });
      if (loginError) {
        router.push("/login");
        return;
      }
      router.push("/aluno");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao ativar convite");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="panel stack" onSubmit={onSubmit}>
      {error ? <p className="error">{error}</p> : null}
      {token ? <input type="hidden" name="token" value={token} /> : null}
      {!token ? (
        <div className="field">
          <label htmlFor="code">Código do convite</label>
          <input id="code" name="code" required placeholder="ABC12345" />
        </div>
      ) : null}
      <div className="field">
        <label htmlFor="name">Seu nome</label>
        <input id="name" name="name" defaultValue={defaultName} required />
      </div>
      <div className="field">
        <label htmlFor="email">E-mail</label>
        <input
          id="email"
          name="email"
          type="email"
          defaultValue={defaultEmail}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="password">Criar senha</label>
        <input id="password" name="password" type="password" minLength={8} required />
      </div>
      <button className="btn btn-primary" type="submit" disabled={loading}>
        {loading ? "Ativando…" : "Ativar acesso"}
      </button>
    </form>
  );
}
