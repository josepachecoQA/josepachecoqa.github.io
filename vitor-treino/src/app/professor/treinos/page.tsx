import { asc, desc, eq } from "drizzle-orm";
import { deleteWorkout } from "@/app/actions/workouts";
import { LogoutButton } from "@/components/logout-button";
import { WorkoutBuilder } from "@/components/workout-builder";
import { ProfessorNav, Shell } from "@/components/ui";
import { db } from "@/db";
import { exercises, muscleGroups, user, workouts } from "@/db/schema";
import { requireProfessor } from "@/lib/session";

export default async function TreinosPage() {
  await requireProfessor();
  const students = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .where(eq(user.role, "aluno"))
    .orderBy(asc(user.name));
  const groups = await db
    .select({ id: muscleGroups.id, name: muscleGroups.name })
    .from(muscleGroups)
    .orderBy(asc(muscleGroups.sortOrder));
  const exRows = await db
    .select({
      id: exercises.id,
      name: exercises.name,
      muscleGroupId: exercises.muscleGroupId,
      gifUrl: exercises.gifUrl,
    })
    .from(exercises)
    .orderBy(asc(exercises.name));
  const recent = await db
    .select({
      id: workouts.id,
      title: workouts.title,
      createdAt: workouts.createdAt,
      studentName: user.name,
    })
    .from(workouts)
    .innerJoin(user, eq(workouts.studentId, user.id))
    .orderBy(desc(workouts.createdAt))
    .limit(20);

  return (
    <Shell brandHref="/professor">
      <div className="topbar" style={{ marginBottom: "0.5rem" }}>
        <div>
          <p className="eyebrow">Planilhas</p>
          <h1>Treinos dos alunos</h1>
        </div>
        <LogoutButton />
      </div>
      <ProfessorNav active="treinos" />
      <div className="stack">
        <WorkoutBuilder students={students} groups={groups} exercises={exRows} />
        <section className="panel stack">
          <h2>Treinos salvos</h2>
          {recent.length === 0 ? (
            <p className="empty">Nenhuma planilha ainda.</p>
          ) : (
            <div className="list">
              {recent.map((w) => (
                <article key={w.id} className="card">
                  <strong>{w.title}</strong>
                  <span className="chip">{w.studentName}</span>
                  <form action={deleteWorkout}>
                    <input type="hidden" name="id" value={w.id} />
                    <button className="btn btn-danger" type="submit">
                      Excluir
                    </button>
                  </form>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}
