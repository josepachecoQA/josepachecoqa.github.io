(function () {
  const {
    PERSONALS,
    listWorkouts,
    getWorkout,
    upsertWorkout,
    deleteWorkout,
    createEmptyWorkout,
    createEmptyExercise,
    buildAlunoUrl,
    applyTheme,
    ensureFonts,
    toast,
    formatDate,
    readFileAsDataUrl,
  } = window.TreinoCore;

  const params = new URLSearchParams(window.location.search);
  let personalId = params.get("p");
  let editingId = params.get("w");

  const els = {
    gate: document.getElementById("gate"),
    app: document.getElementById("app"),
    listView: document.getElementById("list-view"),
    editorView: document.getElementById("editor-view"),
    workoutList: document.getElementById("workout-list"),
    emptyList: document.getElementById("empty-list"),
    exerciseList: document.getElementById("exercise-list"),
    form: document.getElementById("workout-form"),
    title: document.getElementById("field-title"),
    aluno: document.getElementById("field-aluno"),
    notes: document.getElementById("field-notes"),
    personalLabel: document.getElementById("personal-label"),
  };

  let draft = null;

  function setPersonal(id) {
    if (!PERSONALS[id]) return;
    personalId = id;
    ensureFonts(id);
    applyTheme(id);
    els.personalLabel.textContent = PERSONALS[id].name;
    const url = new URL(window.location.href);
    url.searchParams.set("p", id);
    if (editingId) url.searchParams.set("w", editingId);
    else url.searchParams.delete("w");
    history.replaceState({}, "", url);
    els.gate.classList.add("hidden");
    els.app.classList.remove("hidden");
  }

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
    url.searchParams.set("p", personalId);
    url.searchParams.set("w", draft.id);
    history.replaceState({}, "", url);
    renderExercises();
  }

  function renderList() {
    const items = listWorkouts(personalId);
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
            <input data-field="gifUrl" value="${escapeAttr(ex.gifUrl && !ex.gifUrl.startsWith("data:") ? ex.gifUrl : "")}" placeholder="https://…/movimento.gif">
            <p class="gif-help">Cole a URL de um GIF, ou envie um arquivo abaixo (fica salvo neste aparelho; para link do aluno, prefira URL).</p>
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

  function mediaPreview(src) {
    if (!src) return "Sem preview do movimento";
    if (/\.mp4($|\?)/i.test(src) || src.startsWith("data:video")) {
      return `<video src="${escapeAttr(src)}" muted loop autoplay playsinline></video>`;
    }
    return `<img src="${escapeAttr(src)}" alt="Demonstração do exercício">`;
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
    const named = draft.exercises.filter((ex) => ex.name);
    if (!named.length) {
      toast("Adicione pelo menos um exercício com nome");
      return null;
    }
    const saved = upsertWorkout(draft);
    draft = structuredClone(saved);
    toast("Treino salvo");
    return saved;
  }

  async function shareWorkout(workout) {
    try {
      const url = buildAlunoUrl(workout);
      if (navigator.share) {
        await navigator.share({
          title: workout.title,
          text: `Seu treino com ${PERSONALS[workout.personal].name}`,
          url,
        });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast("Link do aluno copiado");
    } catch (err) {
      if (err && err.name === "AbortError") return;
      try {
        const url = buildAlunoUrl(workout);
        await navigator.clipboard.writeText(url);
        toast("Link do aluno copiado");
      } catch (inner) {
        toast(inner.message || err.message || "Não foi possível compartilhar");
      }
    }
  }

  function whatsappShare(workout) {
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

  document.getElementById("pick-vitor").addEventListener("click", () => {
    setPersonal("vitor");
    showList();
  });
  document.getElementById("pick-plinio").addEventListener("click", () => {
    setPersonal("plinio");
    showList();
  });

  document.getElementById("btn-new").addEventListener("click", () => {
    showEditor(createEmptyWorkout(personalId));
  });

  document.getElementById("btn-back").addEventListener("click", showList);

  document.getElementById("btn-add-exercise").addEventListener("click", () => {
    syncDraftFromForm();
    draft.exercises.push(createEmptyExercise());
    renderExercises();
  });

  document.getElementById("btn-save").addEventListener("click", () => {
    saveDraft();
  });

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
    if (delId) {
      if (confirm("Excluir este treino?")) {
        deleteWorkout(delId);
        renderList();
        toast("Treino excluído");
      }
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
    try {
      const dataUrl = await readFileAsDataUrl(fileInput.files[0]);
      draft.exercises[index].gifUrl = dataUrl;
      const preview = els.exerciseList.querySelector(`[data-preview="${index}"]`);
      if (preview) preview.innerHTML = mediaPreview(dataUrl);
      toast("GIF anexado neste aparelho");
    } catch (err) {
      toast(err.message || "Falha no upload");
      fileInput.value = "";
    }
  });

  els.exerciseList.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;
    const up = btn.getAttribute("data-up");
    const down = btn.getAttribute("data-down");
    const remove = btn.getAttribute("data-remove");

    if (up !== null && up !== undefined && btn.hasAttribute("data-up")) {
      const i = Number(up);
      if (i > 0) {
        const tmp = draft.exercises[i - 1];
        draft.exercises[i - 1] = draft.exercises[i];
        draft.exercises[i] = tmp;
        renderExercises();
      }
      return;
    }
    if (down !== null && down !== undefined && btn.hasAttribute("data-down")) {
      const i = Number(down);
      if (i < draft.exercises.length - 1) {
        const tmp = draft.exercises[i + 1];
        draft.exercises[i + 1] = draft.exercises[i];
        draft.exercises[i] = tmp;
        renderExercises();
      }
      return;
    }
    if (remove !== null && remove !== undefined && btn.hasAttribute("data-remove")) {
      draft.exercises.splice(Number(remove), 1);
      renderExercises();
    }
  });

  if (personalId && PERSONALS[personalId]) {
    setPersonal(personalId);
    if (editingId) {
      const existing = getWorkout(editingId);
      if (existing) showEditor(existing);
      else showList();
    } else {
      showList();
    }
  } else {
    document.documentElement.dataset.theme = "vitor";
    ensureFonts("vitor");
  }
})();
