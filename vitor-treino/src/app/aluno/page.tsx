import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { LogoutButton } from "@/components/logout-button";
import { Shell } from "@/components/ui";
import { db } from "@/db";
import { workouts } from "@/db/schema";
import { requireAluno } from "@/lib/session";

export default async function AlunoHomePage() {
  const session = await requireAluno();
  const list = await db
    .select()
    .from(workouts)
    .where(eq(workouts.studentId, session.user.id))
    .orderBy(desc(workouts.createdAt));

  return (
    <Shell brandHref="/aluno">
      <div className="topbar">
        <div>
          <p className="eyebrow">Aluno</p>
          <h1>Olá, {session.user.name}</h1>
          <p className="lead">Seus treinos com o Vitor</p>
        </div>
        <LogoutButton />
      </div>
      <section className="panel stack">
        <h2>Fichas</h2>
        {list.length === 0 ? (
          <p className="empty">Nenhum treino atribuído ainda.</p>
        ) : (
          <div className="list">
            {list.map((w) => (
              <article key={w.id} className="card">
                <strong>{w.title}</strong>
                <span className="chip">
                  {new Date(w.createdAt).toLocaleDateString("pt-BR")}
                </span>
                <Link className="btn btn-primary" href={`/aluno/treino/${w.id}`}>
                  Abrir treino
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </Shell>
  );
}
