import { desc, eq, isNull } from "drizzle-orm";
import { InviteForm } from "@/components/invite-form";
import { LogoutButton } from "@/components/logout-button";
import { ProfessorNav, Shell } from "@/components/ui";
import { db } from "@/db";
import { invites, user } from "@/db/schema";
import { requireProfessor } from "@/lib/session";

export default async function AlunosPage() {
  await requireProfessor();
  const students = await db
    .select()
    .from(user)
    .where(eq(user.role, "aluno"))
    .orderBy(desc(user.createdAt));
  const openInvites = await db
    .select()
    .from(invites)
    .where(isNull(invites.usedAt))
    .orderBy(desc(invites.createdAt));

  return (
    <Shell brandHref="/professor">
      <div className="topbar" style={{ marginBottom: "0.5rem" }}>
        <div>
          <p className="eyebrow">Alunos</p>
          <h1>Convites e cadastros</h1>
        </div>
        <LogoutButton />
      </div>
      <ProfessorNav active="alunos" />
      <div className="stack">
        <InviteForm />
        <section className="panel stack">
          <h2>Alunos ativos</h2>
          {students.length === 0 ? (
            <p className="empty">Nenhum aluno ativou o acesso ainda.</p>
          ) : (
            <div className="list">
              {students.map((s) => (
                <article key={s.id} className="card">
                  <strong>{s.name}</strong>
                  <span className="chip">{s.email}</span>
                </article>
              ))}
            </div>
          )}
        </section>
        <section className="panel stack">
          <h2>Convites abertos</h2>
          {openInvites.length === 0 ? (
            <p className="empty">Nenhum convite pendente.</p>
          ) : (
            <div className="list">
              {openInvites.map((inv) => (
                <article key={inv.id} className="card">
                  <strong>{inv.name}</strong>
                  <span className="chip">Código {inv.code}</span>
                  <span className="lead">
                    Expira em {new Date(inv.expiresAt).toLocaleDateString("pt-BR")}
                  </span>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}
