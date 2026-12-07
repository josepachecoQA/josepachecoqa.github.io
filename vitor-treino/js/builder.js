(function () {
  const {
    PERSONAL,
    listWorkouts,
    getWorkout,
    upsertWorkout,
    deleteWorkout,
    createEmptyWorkout,
    createEmptyExercise,
    buildAlunoUrl,
    applyTheme,
    toast,
    formatDate,
    uploadGif,
    hasPendingLocalGifs,
  } = window.TreinoCore;

  const params = new URLSearchParams(window.location.search);
  let editingId = params.get("w");

  const els = {
    listView: document.getElementById("list-view"),
    editorView: document.getElementById("editor-view"),
    workoutList: document.getElementById("workout-list"),
    emptyList: document.getElementById("empty-list"),
    exerciseList: document.getElementById("exercise-list"),
    title: document.getElementById("field-title"),
    aluno: document.getElementById("field-aluno"),
    notes: document.getElementById("field-notes"),
  };

  let draft = null;

  applyTheme();

  function showList() {
    editingId = null;
    draft = null;
    els.listView.classList.remove("hidden");
    els.editorView.classList.add("hidden");
    const url = new URL(window.location.href);
    url.searchParams.delete("w");
    history.replaceState({}, "", url);
    renderList();
  }

  function showEditor(workout) {
    draft = structuredClone(workout);
    editingId = workout.id;
    els.listView.classList.add("hidden");
    els.editorView.classList.remove("hidden");
    els.title.value = draft.title || "";
    els.aluno.value = draft.alunoNome || "";
    els.notes.value = draft.notes || "";
    const url = new URL(window.location.href);
    url.searchParams.set("w", draft.id);
    history.replaceState({}, "", url);
    renderExercises();
  }

  function renderList() {
    const items = listWorkouts();
    els.workoutList.innerHTML = "";
    els.emptyList.classList.toggle("hidden", items.length > 0);

    items.forEach((w) => {
      const card = document.createElement("article");
      card.className = "workout-item";
      card.innerHTML = `
        <div>
          <h3>${escapeHtml(w.title || "Treino sem nome")}</h3>
          <p class="workout-meta">
            ${escapeHtml(w.alunoNome || "Aluno não informado")} ·
            ${w.exercises.length} exercício(s) ·
            ${formatDate(w.updatedAt)}
          </p>
        </div>
        <div class="actions">
          <button type="button" class="btn btn-primary" data-edit="${w.id}">Editar</button>
          <button type="button" class="btn btn-secondary" data-share="${w.id}">Compartilhar</button>
          <button type="button" class="btn btn-danger" data-del="${w.id}">Excluir</button>
        </div>
      `;
      els.workoutList.appendChild(card);
    });
  }

  function mediaPreview(src) {
    if (!src) return "Sem preview do movimento";
    if (/\.mp4($|\?)/i.test(src) || src.startsWith("data:video")) {
      return `<video src="${escapeAttr(src)}" muted loop autoplay playsinline></video>`;
    }
    return `<img src="${escapeAttr(src)}" alt="Demonstração do exercício">`;
  }

  function renderExercises() {
    els.exerciseList.innerHTML = "";
    if (!draft.exercises.length) {
      els.exerciseList.innerHTML = `<p class="empty">Nenhum exercício ainda. Adicione o primeiro.</p>`;
      return;
    }

    draft.exercises.forEach((ex, index) => {
      const card = document.createElement("article");
      card.className = "exercise-card";
      card.dataset.index = String(index);
      const publicGif = ex.gifUrl && !ex.gifUrl.startsWith("data:") ? ex.gifUrl : "";
      const status = publicGif
        ? `<span class="chip">GIF no link do aluno ✓</span>`
        : ex.gifUrl
          ? `<span class="chip">Publicando…</span>`
          : "";
      card.innerHTML = `
        <div class="panel-head">
          <strong>Exercício ${index + 1}</strong>
          <div class="actions">
            <button type="button" class="btn btn-ghost" data-up="${index}" ${index === 0 ? "disabled" : ""}>↑</button>
            <button type="button" class="btn btn-ghost" data-down="${index}" ${index === draft.exercises.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" class="btn btn-danger" data-remove="${index}">Remover</button>
          </div>
        </div>
        <div class="stack">
          <div class="field">
            <label>Nome do exercício</label>
            <input data-field="name" value="${escapeAttr(ex.name)}" placeholder="Ex.: Supino reto" required>
          </div>
          <div class="grid-2">
            <div class="field">
              <label>Séries</label>
              <input data-field="sets" type="number" min="1" max="20" value="${escapeAttr(ex.sets)}">
            </div>
            <div class="field">
              <label>Repetições</label>
              <input data-field="reps" value="${escapeAttr(ex.reps)}" placeholder="8-12">
            </div>
            <div class="field">
              <label>Carga</label>
              <input data-field="load" value="${escapeAttr(ex.load)}" placeholder="40kg ou RPE 7">
            </div>
            <div class="field">
              <label>Descanso</label>
              <input data-field="rest" value="${escapeAttr(ex.rest)}" placeholder="90s">
            </div>
          </div>
          <div class="field">
            <label>Observações</label>
            <textarea data-field="notes" rows="2" placeholder="Tempo sob tensão, amplitude, dica de execução…">${escapeHtml(ex.notes)}</textarea>
          </div>
          <div class="field">
            <label>GIF / vídeo do movimento (URL)</label>
            <input data-field="gifUrl" value="${escapeAttr(publicGif)}" placeholder="https://…/movimento.gif">
            <p class="gif-help">Envie um arquivo abaixo: ele é publicado automaticamente e o aluno vê no celular.</p>
            ${status}
          </div>
          <div class="field">
            <label>Enviar GIF/imagem</label>
            <input type="file" accept="image/gif,image/webp,image/png,image/jpeg,video/mp4" data-file="${index}">
          </div>
          <div class="exercise-media" data-preview="${index}">
            ${mediaPreview(ex.gifUrl)}
          </div>
        </div>
      `;
      els.exerciseList.appendChild(card);
    });
  }

  function syncDraftFromForm() {
    draft.title = els.title.value.trim();
    draft.alunoNome = els.aluno.value.trim();
    draft.notes = els.notes.value.trim();

    els.exerciseList.querySelectorAll(".exercise-card").forEach((card) => {
      const index = Number(card.dataset.index);
      if (!draft.exercises[index]) return;
      card.querySelectorAll("[data-field]").forEach((input) => {
        const field = input.getAttribute("data-field");
        // Keep hosted gifUrl if the visible URL field is empty but we still have a data: preview mid-upload
        if (field === "gifUrl") {
          const typed = input.value.trim();
          if (typed) draft.exercises[index].gifUrl = typed;
          return;
        }
        draft.exercises[index][field] = input.value;
      });
    });
  }

  function saveDraft() {
    syncDraftFromForm();
    if (!draft.title) {
      toast("Dê um nome ao treino");
      els.title.focus();
      return null;
    }
    draft.exercises = draft.exercises.map((ex) => ({
      ...ex,
      name: (ex.name || "").trim(),
      sets: Number(ex.sets) || 1,
      reps: String(ex.reps || "").trim(),
      load: String(ex.load || "").trim(),
      rest: String(ex.rest || "").trim(),
      notes: String(ex.notes || "").trim(),
      gifUrl: String(ex.gifUrl || "").trim(),
    }));
    if (!draft.exercises.some((ex) => ex.name)) {
      toast("Adicione pelo menos um exercício com nome");
      return null;
    }
    const saved = upsertWorkout(draft);
    draft = structuredClone(saved);
    toast("Treino salvo");
    return saved;
  }

  async function shareWorkout(workout) {
    if (hasPendingLocalGifs(workout)) {
      toast("Espere o GIF terminar de publicar antes de compartilhar");
      return;
    }
    try {
      const url = buildAlunoUrl(workout);
      if (navigator.share) {
        await navigator.share({
          title: workout.title,
          text: `Seu treino com ${PERSONAL.name}`,
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast("Link do aluno copiado");
    } catch (err) {
      if (err && err.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(buildAlunoUrl(workout));
        toast("Link do aluno copiado");
      } catch (inner) {
        toast(inner.message || err.message || "Não foi possível compartilhar");
      }
    }
  }

  function whatsappShare(workout) {
    if (hasPendingLocalGifs(workout)) {
      toast("Espere o GIF terminar de publicar antes de compartilhar");
      return;
    }
    try {
      const url = buildAlunoUrl(workout);
      const text = encodeURIComponent(
        `Olá${workout.alunoNome ? ` ${workout.alunoNome}` : ""}! Seu treino *${workout.title}* está pronto:\n${url}`
      );
      window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast(err.message || "Falha ao montar o link");
    }
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/'/g, "&#39;");
  }

  document.getElementById("btn-new").addEventListener("click", () => {
    showEditor(createEmptyWorkout());
  });
  document.getElementById("btn-back").addEventListener("click", showList);
  document.getElementById("btn-add-exercise").addEventListener("click", () => {
    syncDraftFromForm();
    draft.exercises.push(createEmptyExercise());
    renderExercises();
  });
  document.getElementById("btn-save").addEventListener("click", () => saveDraft());
  document.getElementById("btn-share").addEventListener("click", () => {
    const saved = saveDraft();
    if (saved) shareWorkout(saved);
  });
  document.getElementById("btn-whatsapp").addEventListener("click", () => {
    const saved = saveDraft();
    if (saved) whatsappShare(saved);
  });

  els.workoutList.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;
    const editId = btn.getAttribute("data-edit");
    const shareId = btn.getAttribute("data-share");
    const delId = btn.getAttribute("data-del");
    if (editId) {
      const workout = getWorkout(editId);
      if (workout) showEditor(workout);
      return;
    }
    if (shareId) {
      const workout = getWorkout(shareId);
      if (workout) shareWorkout(workout);
      return;
    }
    if (delId && confirm("Excluir este treino?")) {
      deleteWorkout(delId);
      renderList();
      toast("Treino excluído");
    }
  });

  els.exerciseList.addEventListener("input", (event) => {
    const input = event.target.closest("[data-field]");
    if (!input) return;
    const card = input.closest(".exercise-card");
    const index = Number(card.dataset.index);
    const field = input.getAttribute("data-field");
    draft.exercises[index][field] = input.value;
    if (field === "gifUrl") {
      const preview = card.querySelector(`[data-preview="${index}"]`);
      if (preview) preview.innerHTML = mediaPreview(input.value.trim());
    }
  });

  els.exerciseList.addEventListener("change", async (event) => {
    const fileInput = event.target.closest("input[type='file'][data-file]");
    if (!fileInput || !fileInput.files || !fileInput.files[0]) return;
    const index = Number(fileInput.getAttribute("data-file"));
    const file = fileInput.files[0];
    const preview = els.exerciseList.querySelector(`[data-preview="${index}"]`);
    try {
      toast("Publicando GIF…");
      fileInput.disabled = true;
      const localPreview = URL.createObjectURL(file);
      if (preview) preview.innerHTML = mediaPreview(localPreview);
      const publicUrl = await uploadGif(file);
      draft.exercises[index].gifUrl = publicUrl;
      if (preview) preview.innerHTML = mediaPreview(publicUrl);
      const urlField = els.exerciseList
        .querySelector(`.exercise-card[data-index="${index}"] [data-field="gifUrl"]`);
      if (urlField) urlField.value = publicUrl;
      upsertWorkout({
        ...draft,
        title: els.title.value.trim() || draft.title,
        alunoNome: els.aluno.value.trim(),
        notes: els.notes.value.trim(),
      });
      toast("GIF publicado — aluno já consegue ver");
      renderExercises();
    } catch (err) {
      toast(err.message || "Falha no upload");
      fileInput.value = "";
    } finally {
      fileInput.disabled = false;
    }
  });

  els.exerciseList.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;
    if (btn.hasAttribute("data-up")) {
      const i = Number(btn.getAttribute("data-up"));
      if (i > 0) {
        [draft.exercises[i - 1], draft.exercises[i]] = [draft.exercises[i], draft.exercises[i - 1]];
        renderExercises();
      }
      return;
    }
    if (btn.hasAttribute("data-down")) {
      const i = Number(btn.getAttribute("data-down"));
      if (i < draft.exercises.length - 1) {
        [draft.exercises[i + 1], draft.exercises[i]] = [draft.exercises[i], draft.exercises[i + 1]];
        renderExercises();
      }
      return;
    }
    if (btn.hasAttribute("data-remove")) {
      draft.exercises.splice(Number(btn.getAttribute("data-remove")), 1);
      renderExercises();
    }
  });

  if (editingId) {
    const existing = getWorkout(editingId);
    if (existing) showEditor(existing);
    else showList();
  } else {
    showList();
  }
})();
