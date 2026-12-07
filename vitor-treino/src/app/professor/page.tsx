import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import { LogoutButton } from "@/components/logout-button";
import { ProfessorNav, Shell } from "@/components/ui";
import { db } from "@/db";
import { exercises, muscleGroups, user, workouts } from "@/db/schema";
import { requireProfessor } from "@/lib/session";

export default async function ProfessorHomePage() {
  const session = await requireProfessor();
  const [groupsCount] = await db.select({ value: count() }).from(muscleGroups);
  const [exCount] = await db.select({ value: count() }).from(exercises);
  const [studentsCount] = await db
    .select({ value: count() })
    .from(user)
    .where(eq(user.role, "aluno"));
  const recent = await db.select().from(workouts).orderBy(desc(workouts.createdAt)).limit(5);

  return (
    <Shell brandHref="/professor">
      <div className="topbar" style={{ marginBottom: "0.5rem" }}>
        <div>
          <p className="eyebrow">Professor</p>
          <h1>Olá, {session.user.name}</h1>
        </div>
        <LogoutButton />
      </div>
      <ProfessorNav active="home" />
      <div className="stack">
        <div className="grid-2">
          <div className="panel">
            <p className="eyebrow">Biblioteca</p>
            <h2>{groupsCount.value} grupos</h2>
            <p className="lead">{exCount.value} exercícios cadastrados</p>
            <div className="actions" style={{ marginTop: "0.75rem" }}>
              <Link className="btn btn-secondary" href="/professor/exercicios">
                Ver exercícios
              </Link>
            </div>
          </div>
          <div className="panel">
            <p className="eyebrow">Alunos</p>
            <h2>{studentsCount.value} alunos</h2>
            <p className="lead">Convide e monte a planilha</p>
            <div className="actions" style={{ marginTop: "0.75rem" }}>
              <Link className="btn btn-primary" href="/professor/treinos">
                Novo treino
              </Link>
            </div>
          </div>
        </div>
        <section className="panel stack">
          <h2>Treinos recentes</h2>
          {recent.length === 0 ? (
            <p className="empty">Nenhum treino ainda.</p>
          ) : (
            <div className="list">
              {recent.map((w) => (
                <article key={w.id} className="card">
                  <strong>{w.title}</strong>
                  <span className="chip">
                    {new Date(w.createdAt).toLocaleDateString("pt-BR")}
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
