import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { resetProgress, toggleProgress } from "@/app/actions/workouts";
import { LogoutButton } from "@/components/logout-button";
import { Shell } from "@/components/ui";
import { db } from "@/db";
import { exercises, workoutItems, workoutProgress, workouts } from "@/db/schema";
import { requireAluno } from "@/lib/session";

export default async function AlunoTreinoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAluno();
  const { id } = await params;
  const workout = (
    await db
      .select()
      .from(workouts)
      .where(and(eq(workouts.id, id), eq(workouts.studentId, session.user.id)))
      .limit(1)
  )[0];
  if (!workout) notFound();

  const items = await db
    .select({
      id: workoutItems.id,
      sets: workoutItems.sets,
      reps: workoutItems.reps,
      load: workoutItems.load,
      rest: workoutItems.rest,
      notes: workoutItems.notes,
      exerciseName: exercises.name,
      gifUrl: exercises.gifUrl,
      exerciseNotes: exercises.notes,
    })
    .from(workoutItems)
    .innerJoin(exercises, eq(workoutItems.exerciseId, exercises.id))
    .where(eq(workoutItems.workoutId, id))
    .orderBy(asc(workoutItems.sortOrder));

  const progress = await db
    .select()
    .from(workoutProgress)
    .where(
      and(
        eq(workoutProgress.workoutId, id),
        eq(workoutProgress.studentId, session.user.id)
      )
    );
  const doneMap = new Map(progress.map((p) => [p.workoutItemId, p.done]));
  const doneCount = items.filter((item) => doneMap.get(item.id)).length;

  return (
    <Shell brandHref="/aluno">
      <div className="topbar">
        <div>
          <p className="eyebrow">Ficha do dia</p>
          <h1>{workout.title}</h1>
          <p className="lead">
            {doneCount} de {items.length} concluídos
          </p>
        </div>
        <LogoutButton />
      </div>
      <div className="actions" style={{ marginBottom: "1rem" }}>
        <Link className="btn btn-ghost" href="/aluno">
          ← Voltar
        </Link>
        <form action={resetProgress}>
          <input type="hidden" name="workoutId" value={id} />
          <button className="btn btn-ghost" type="submit">
            Zerar progresso
          </button>
        </form>
      </div>
      {workout.notes ? <p className="panel">{workout.notes}</p> : null}
      <div className="list">
        {items.map((item, index) => {
          const done = Boolean(doneMap.get(item.id));
          return (
            <article
              key={item.id}
              className="card"
              style={done ? { outline: "2px solid color-mix(in srgb, var(--ok) 55%, transparent)" } : undefined}
            >
              {item.gifUrl ? (
                <div className="media">
                  {/\.mp4($|\?)/i.test(item.gifUrl) ? (
                    <video src={item.gifUrl} muted loop autoPlay playsInline controls />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.gifUrl} alt={item.exerciseName} />
                  )}
                </div>
              ) : (
                <div className="media">Sem GIF deste movimento</div>
              )}
              <div className="actions" style={{ justifyContent: "space-between" }}>
                <div>
                  <p className="eyebrow">Exercício {index + 1}</p>
                  <h2>{item.exerciseName}</h2>
                </div>
                <form action={toggleProgress}>
                  <input type="hidden" name="workoutId" value={id} />
                  <input type="hidden" name="workoutItemId" value={item.id} />
                  <button className={done ? "btn btn-secondary" : "btn btn-primary"} type="submit">
                    {done ? "Feito" : "Concluir"}
                  </button>
                </form>
              </div>
              <div className="actions">
                <span className="chip">{item.sets} séries</span>
                <span className="chip">{item.reps} reps</span>
                {item.load ? <span className="chip">{item.load}</span> : null}
                {item.rest ? <span className="chip">Descanso {item.rest}</span> : null}
              </div>
              {item.notes || item.exerciseNotes ? (
                <p className="lead">{item.notes || item.exerciseNotes}</p>
              ) : null}
            </article>
          );
        })}
      </div>
    </Shell>
  );
}
