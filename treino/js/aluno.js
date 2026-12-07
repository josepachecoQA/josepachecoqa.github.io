(function () {
  const {
    PERSONALS,
    decodeWorkout,
    applyTheme,
    ensureFonts,
    toast,
  } = window.TreinoCore;

  const params = new URLSearchParams(window.location.search);
  const personalHint = params.get("p");
  const hash = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(hash);
  // Prefer query (?d=) so WhatsApp keeps the payload; hash kept for links antigos.
  const encoded = params.get("d") || hashParams.get("d");

  const els = {
    error: document.getElementById("error"),
    content: document.getElementById("content"),
    title: document.getElementById("treino-title"),
    subtitle: document.getElementById("treino-subtitle"),
    notes: document.getElementById("treino-notes"),
    list: document.getElementById("exercise-list"),
    progressLabel: document.getElementById("progress-label"),
    progressBar: document.getElementById("progress-bar"),
    reset: document.getElementById("btn-reset"),
  };

  let workout = null;
  const doneKey = () => `treinoDone:${workout?.id || "unknown"}`;

  function loadDone() {
    try {
      const raw = localStorage.getItem(doneKey());
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveDone(map) {
    localStorage.setItem(doneKey(), JSON.stringify(map));
  }

  function mediaHtml(src, name) {
    if (!src) {
      return `<div class="exercise-media">Sem GIF deste movimento</div>`;
    }
    if (/\.mp4($|\?)/i.test(src) || src.startsWith("data:video")) {
      return `<div class="exercise-media"><video src="${escapeAttr(src)}" muted loop autoplay playsinline controls></video></div>`;
    }
    return `<div class="exercise-media"><img src="${escapeAttr(src)}" alt="Demonstração: ${escapeAttr(name)}"></div>`;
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

  function updateProgress() {
    const done = loadDone();
    const total = workout.exercises.length || 1;
    const count = workout.exercises.filter((ex) => done[ex.id]).length;
    const pct = Math.round((count / total) * 100);
    els.progressLabel.textContent = `${count} de ${workout.exercises.length} concluídos`;
    els.progressBar.style.width = `${pct}%`;
  }

  function render() {
    const personal = PERSONALS[workout.personal] || PERSONALS.vitor;
    ensureFonts(personal.id);
    applyTheme(personal.id);
    document.title = `${workout.title || "Treino"} · ${personal.name}`;

    els.title.textContent = workout.title || "Seu treino";
    els.subtitle.textContent = [
      workout.alunoNome ? `Olá, ${workout.alunoNome}` : null,
      personal.name,
      `${workout.exercises.length} exercício(s)`,
    ]
      .filter(Boolean)
      .join(" · ");

    if (workout.notes) {
      els.notes.classList.remove("hidden");
      els.notes.textContent = workout.notes;
    } else {
      els.notes.classList.add("hidden");
    }

    const done = loadDone();
    els.list.innerHTML = "";

    workout.exercises.forEach((ex, index) => {
      const card = document.createElement("article");
      card.className = `exercise-card${done[ex.id] ? " is-done" : ""}`;
      card.innerHTML = `
        ${mediaHtml(ex.gifUrl, ex.name)}
        <div class="panel-head">
          <div>
            <p class="eyebrow">Exercício ${index + 1}</p>
            <h2>${escapeHtml(ex.name || "Exercício")}</h2>
          </div>
          <button type="button" class="btn ${done[ex.id] ? "btn-secondary" : "btn-primary"}" data-toggle="${escapeAttr(ex.id)}">
            ${done[ex.id] ? "Feito" : "Concluir"}
          </button>
        </div>
        <div class="exercise-stats">
          <span class="chip">${escapeHtml(ex.sets || "-")} séries</span>
          <span class="chip">${escapeHtml(ex.reps || "-")} reps</span>
          ${ex.load ? `<span class="chip">${escapeHtml(ex.load)}</span>` : ""}
          ${ex.rest ? `<span class="chip">Descanso ${escapeHtml(ex.rest)}</span>` : ""}
        </div>
        ${ex.notes ? `<p class="lead">${escapeHtml(ex.notes)}</p>` : ""}
      `;
      els.list.appendChild(card);
    });

    updateProgress();
    els.error.classList.add("hidden");
    els.content.classList.remove("hidden");
  }

  els.list.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-toggle]");
    if (!btn) return;
    const id = btn.getAttribute("data-toggle");
    const done = loadDone();
    done[id] = !done[id];
    saveDone(done);
    render();
  });

  els.reset.addEventListener("click", () => {
    localStorage.removeItem(doneKey());
    render();
    toast("Progresso zerado");
  });

  try {
    if (!encoded) throw new Error("Link sem treino");
    workout = decodeWorkout(encoded);
    if (personalHint && !workout.personal) workout.personal = personalHint;
    render();
  } catch (err) {
    document.documentElement.dataset.theme = personalHint === "plinio" ? "plinio" : "vitor";
    ensureFonts(document.documentElement.dataset.theme);
    els.error.classList.remove("hidden");
    els.content.classList.add("hidden");
    els.error.querySelector("p").textContent =
      err.message || "Não foi possível abrir este treino. Peça um novo link ao personal.";
  }
})();
