"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createWorkout } from "@/app/actions/workouts";

type Group = { id: string; name: string };
type Exercise = {
  id: string;
  name: string;
  muscleGroupId: string;
  gifUrl: string | null;
};
type Student = { id: string; name: string; email: string };
type DraftItem = {
  exerciseId: string;
  name: string;
  groupName: string;
  sets: number;
  reps: string;
  load: string;
  rest: string;
  notes: string;
};

export function WorkoutBuilder({
  students,
  groups,
  exercises,
}: {
  students: Student[];
  groups: Group[];
  exercises: Exercise[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<DraftItem[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("");

  const byGroup = useMemo(() => {
    return groups
      .map((g) => ({
        group: g,
        items: exercises.filter(
          (ex) =>
            ex.muscleGroupId === g.id &&
            (!filter || ex.name.toLowerCase().includes(filter.toLowerCase()))
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, exercises, filter]);

  function addExercise(ex: Exercise, groupName: string) {
    setItems((prev) => [
      ...prev,
      {
        exerciseId: ex.id,
        name: ex.name,
        groupName,
        sets: 3,
        reps: "10",
        load: "",
        rest: "60s",
        notes: "",
      },
    ]);
  }

  function updateItem(index: number, patch: Partial<DraftItem>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const fd = new FormData(e.currentTarget);
      fd.set(
        "items",
        JSON.stringify(
          items.map((item) => ({
            exerciseId: item.exerciseId,
            sets: item.sets,
            reps: item.reps,
            load: item.load,
            rest: item.rest,
            notes: item.notes,
          }))
        )
      );
      await createWorkout(fd);
      setItems([]);
      e.currentTarget.reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar treino");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack">
      <form className="panel stack" onSubmit={onSubmit}>
        <h2>Montar planilha</h2>
        {error ? <p className="error">{error}</p> : null}
        <div className="grid-2">
          <div className="field">
            <label htmlFor="title">Nome do treino</label>
            <input id="title" name="title" required placeholder="Treino A — Superior" />
          </div>
          <div className="field">
            <label htmlFor="studentId">Aluno</label>
            <select id="studentId" name="studentId" required defaultValue="">
              <option value="" disabled>
                Selecione
              </option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.email})
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="notes">Observação geral</label>
          <input id="notes" name="notes" placeholder="Aquecer 5 min…" />
        </div>

        <div className="stack">
          <h3>Exercícios da planilha</h3>
          {items.length === 0 ? (
            <p className="empty">Escolha exercícios da biblioteca abaixo.</p>
          ) : (
            <div className="list">
              {items.map((item, index) => (
                <article key={`${item.exerciseId}-${index}`} className="card">
                  <strong>
                    {item.name} · {item.groupName}
                  </strong>
                  <div className="grid-2">
                    <div className="field">
                      <label>Séries</label>
                      <input
                        type="number"
                        min={1}
                        value={item.sets}
                        onChange={(e) =>
                          updateItem(index, { sets: Number(e.target.value) || 1 })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Reps</label>
                      <input
                        value={item.reps}
                        onChange={(e) => updateItem(index, { reps: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Carga</label>
                      <input
                        value={item.load}
                        onChange={(e) => updateItem(index, { load: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Descanso</label>
                      <input
                        value={item.rest}
                        onChange={(e) => updateItem(index, { rest: e.target.value })}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => removeItem(index)}
                  >
                    Remover
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>

        <button className="btn btn-primary" type="submit" disabled={saving || !items.length}>
          {saving ? "Salvando…" : "Salvar treino para o aluno"}
        </button>
      </form>

      <section className="panel stack">
        <h2>Biblioteca</h2>
        <div className="field">
          <label htmlFor="filter">Buscar exercício</label>
          <input
            id="filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Ex.: remada"
          />
        </div>
        {byGroup.map(({ group, items: exItems }) => (
          <div key={group.id} className="stack">
            <h3>{group.name}</h3>
            <div className="list">
              {exItems.map((ex) => (
                <article key={ex.id} className="card">
                  <div className="actions" style={{ justifyContent: "space-between" }}>
                    <strong>{ex.name}</strong>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => addExercise(ex, group.name)}
                    >
                      Adicionar
                    </button>
                  </div>
                  {ex.gifUrl ? (
                    <div className="media">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ex.gifUrl} alt={ex.name} />
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        ))}
        {byGroup.length === 0 ? (
          <p className="empty">Cadastre exercícios na biblioteca primeiro.</p>
        ) : null}
      </section>
    </div>
  );
}
