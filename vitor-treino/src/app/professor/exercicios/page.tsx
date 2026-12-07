import { asc, eq } from "drizzle-orm";
import { createExercise, deleteExercise, updateExercise } from "@/app/actions/library";
import { GifUploadField } from "@/components/gif-upload-field";
import { LogoutButton } from "@/components/logout-button";
import { ProfessorNav, Shell } from "@/components/ui";
import { db } from "@/db";
import { exercises, muscleGroups } from "@/db/schema";
import { requireProfessor } from "@/lib/session";

export default async function ExerciciosPage({
  searchParams,
}: {
  searchParams: Promise<{ grupo?: string }>;
}) {
  await requireProfessor();
  const params = await searchParams;
  const groups = await db.select().from(muscleGroups).orderBy(asc(muscleGroups.sortOrder));
  const rows = await db
    .select({
      id: exercises.id,
      name: exercises.name,
      gifUrl: exercises.gifUrl,
      notes: exercises.notes,
      muscleGroupId: exercises.muscleGroupId,
      groupName: muscleGroups.name,
      sortOrder: muscleGroups.sortOrder,
    })
    .from(exercises)
    .innerJoin(muscleGroups, eq(exercises.muscleGroupId, muscleGroups.id))
    .orderBy(asc(muscleGroups.sortOrder), asc(exercises.name));

  const filtered = params.grupo
    ? rows.filter((r) => r.muscleGroupId === params.grupo)
    : rows;

  const grouped = groups
    .map((g) => ({
      group: g,
      items: filtered.filter((r) => r.muscleGroupId === g.id),
    }))
    .filter((g) => g.items.length > 0 || !params.grupo);

  return (
    <Shell brandHref="/professor">
      <div className="topbar" style={{ marginBottom: "0.5rem" }}>
        <div>
          <p className="eyebrow">Biblioteca</p>
          <h1>Exercícios</h1>
          <p className="lead">Cadastre com GIF e agrupe por músculo.</p>
        </div>
        <LogoutButton />
      </div>
      <ProfessorNav active="exercicios" />

      <div className="stack">
        <form action={createExercise} className="panel stack">
          <h2>Novo exercício</h2>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="name">Nome</label>
              <input id="name" name="name" required placeholder="Supino reto" />
            </div>
            <div className="field">
              <label htmlFor="muscleGroupId">Grupo muscular</label>
              <select id="muscleGroupId" name="muscleGroupId" required defaultValue="">
                <option value="" disabled>
                  Selecione
                </option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <GifUploadField />
          <div className="field">
            <label htmlFor="notes">Observações</label>
            <textarea id="notes" name="notes" placeholder="Dica de execução…" />
          </div>
          <button className="btn btn-primary" type="submit">
            Salvar exercício
          </button>
        </form>

        <div className="nav-pills">
          <a href="/professor/exercicios" data-active={!params.grupo}>
            Todos
          </a>
          {groups.map((g) => (
            <a
              key={g.id}
              href={`/professor/exercicios?grupo=${g.id}`}
              data-active={params.grupo === g.id}
            >
              {g.name}
            </a>
          ))}
        </div>

        {grouped.map(({ group, items }) => (
          <section key={group.id} className="panel stack">
            <h2>{group.name}</h2>
            {items.length === 0 ? (
              <p className="empty">Sem exercícios neste grupo.</p>
            ) : (
              <div className="list">
                {items.map((ex) => (
                  <article key={ex.id} className="card">
                    {ex.gifUrl ? (
                      <div className="media">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={ex.gifUrl} alt={ex.name} />
                      </div>
                    ) : null}
                    <form action={updateExercise} className="stack">
                      <input type="hidden" name="id" value={ex.id} />
                      <div className="field">
                        <label>Nome</label>
                        <input name="name" defaultValue={ex.name} required />
                      </div>
                      <div className="field">
                        <label>Grupo</label>
                        <select name="muscleGroupId" defaultValue={ex.muscleGroupId}>
                          {groups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <GifUploadField defaultValue={ex.gifUrl || ""} />
                      <div className="field">
                        <label>Observações</label>
                        <textarea name="notes" defaultValue={ex.notes || ""} />
                      </div>
                      <button className="btn btn-secondary" type="submit">
                        Atualizar
                      </button>
                    </form>
                    <form action={deleteExercise}>
                      <input type="hidden" name="id" value={ex.id} />
                      <button className="btn btn-danger" type="submit">
                        Excluir
                      </button>
                    </form>
                  </article>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </Shell>
  );
}
