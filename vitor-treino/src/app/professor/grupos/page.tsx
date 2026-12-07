import { asc } from "drizzle-orm";
import { createGroup, deleteGroup, updateGroup } from "@/app/actions/library";
import { LogoutButton } from "@/components/logout-button";
import { ProfessorNav, Shell } from "@/components/ui";
import { db } from "@/db";
import { muscleGroups } from "@/db/schema";
import { requireProfessor } from "@/lib/session";

export default async function GruposPage() {
  await requireProfessor();
  const groups = await db.select().from(muscleGroups).orderBy(asc(muscleGroups.sortOrder));

  return (
    <Shell brandHref="/professor">
      <div className="topbar" style={{ marginBottom: "0.5rem" }}>
        <div>
          <p className="eyebrow">Biblioteca</p>
          <h1>Grupos musculares</h1>
        </div>
        <LogoutButton />
      </div>
      <ProfessorNav active="grupos" />
      <div className="stack">
        <form action={createGroup} className="panel stack">
          <h2>Novo grupo</h2>
          <div className="field">
            <label htmlFor="name">Nome</label>
            <input id="name" name="name" placeholder="Ex.: Posterior de coxa" required />
          </div>
          <button className="btn btn-primary" type="submit">
            Adicionar grupo
          </button>
        </form>

        <section className="list">
          {groups.map((g) => (
            <article key={g.id} className="card">
              <form action={updateGroup} className="stack">
                <input type="hidden" name="id" value={g.id} />
                <div className="field">
                  <label>Nome</label>
                  <input name="name" defaultValue={g.name} required />
                </div>
                <div className="actions">
                  <button className="btn btn-secondary" type="submit">
                    Salvar
                  </button>
                </div>
              </form>
              <form action={deleteGroup}>
                <input type="hidden" name="id" value={g.id} />
                <button className="btn btn-danger" type="submit">
                  Excluir
                </button>
              </form>
            </article>
          ))}
          {groups.length === 0 ? <p className="empty">Nenhum grupo ainda.</p> : null}
        </section>
      </div>
    </Shell>
  );
}
