(function (global) {
  const PERSONAL = {
    id: "vitor",
    name: "Vitor",
    fullName: "Vitor Cavalcanti Silva",
    tagline: "Consultoria online · treino na palma da mão",
    fonts: "Anton&family=Archivo:wght@400;500;600;700",
    landing: "/vitor/",
    wa: "5581993194601",
  };

  const STORAGE_KEY = "vitorTreino:v1";
  const MAX_SHARE_CHARS = 12000;

  function uid(prefix) {
    return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { workouts: [] };
      const parsed = JSON.parse(raw);
      return { workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [] };
    } catch {
      return { workouts: [] };
    }
  }

  function saveStore(store) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }

  function listWorkouts() {
    return loadStore()
      .workouts.filter((w) => w.personal === PERSONAL.id)
      .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  }

  function getWorkout(id) {
    return loadStore().workouts.find((w) => w.id === id) || null;
  }

  function upsertWorkout(workout) {
    const store = loadStore();
    const idx = store.workouts.findIndex((w) => w.id === workout.id);
    const next = { ...workout, personal: PERSONAL.id, updatedAt: new Date().toISOString() };
    if (idx >= 0) store.workouts[idx] = next;
    else store.workouts.push(next);
    saveStore(store);
    return next;
  }

  function deleteWorkout(id) {
    const store = loadStore();
    store.workouts = store.workouts.filter((w) => w.id !== id);
    saveStore(store);
  }

  function createEmptyWorkout() {
    const now = new Date().toISOString();
    return {
      id: uid("treino"),
      personal: PERSONAL.id,
      title: "",
      alunoNome: "",
      notes: "",
      createdAt: now,
      updatedAt: now,
      exercises: [],
    };
  }

  function createEmptyExercise() {
    return {
      id: uid("ex"),
      name: "",
      sets: 3,
      reps: "10",
      load: "",
      rest: "60s",
      notes: "",
      gifUrl: "",
    };
  }

  function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function fromBase64Url(str) {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/");
    const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
    const binary = atob(padded + pad);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function workoutForShare(workout) {
    return {
      v: 1,
      id: workout.id,
      personal: PERSONAL.id,
      title: workout.title,
      alunoNome: workout.alunoNome,
      notes: workout.notes,
      exercises: (workout.exercises || []).map((ex) => ({
        id: ex.id,
        name: ex.name,
        sets: ex.sets,
        reps: ex.reps,
        load: ex.load,
        rest: ex.rest,
        notes: ex.notes,
        gifUrl: (ex.gifUrl || "").startsWith("data:") ? "" : ex.gifUrl || "",
      })),
    };
  }

  function encodeWorkout(workout) {
    const payload = workoutForShare(workout);
    const encoded = toBase64Url(JSON.stringify(payload));
    if (encoded.length > MAX_SHARE_CHARS) {
      throw new Error(
        "Link muito grande. Publique os GIFs (upload) ou reduza os exercícios."
      );
    }
    return encoded;
  }

  function decodeWorkout(encoded) {
    const data = JSON.parse(fromBase64Url(encoded));
    if (!data || !Array.isArray(data.exercises)) throw new Error("Treino inválido");
    data.personal = PERSONAL.id;
    return data;
  }

  function buildAlunoUrl(workout) {
    const encoded = encodeWorkout(workout);
    const url = new URL("aluno.html", window.location.href);
    url.searchParams.set("p", PERSONAL.id);
    url.searchParams.set("d", encoded);
    return url.toString();
  }

  function applyTheme() {
    document.documentElement.dataset.theme = PERSONAL.id;
    const brand = document.querySelector("[data-brand]");
    if (brand) brand.innerHTML = `${PERSONAL.name}<span>.</span>`;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute("content", "#0a0a0a");
    return PERSONAL;
  }

  function toast(message) {
    let el = document.querySelector(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function formatDate(iso) {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || "");
        const base64 = result.includes(",") ? result.split(",")[1] : result;
        resolve(base64);
      };
      reader.onerror = () => reject(new Error("Falha ao ler o arquivo"));
      reader.readAsDataURL(file);
    });
  }

  function apiBase() {
    const cfg = global.VITOR_TREINO_CONFIG || {};
    if (typeof cfg.apiBase === "string" && cfg.apiBase.trim()) {
      return cfg.apiBase.replace(/\/$/, "");
    }
    return "";
  }

  async function uploadGif(file) {
    if (!file) throw new Error("Arquivo vazio");
    if (file.size > 1_500_000) {
      throw new Error("GIF/imagem acima de 1,5 MB. Comprima ou use uma URL.");
    }

    const data = await fileToBase64(file);
    const endpoint = `${apiBase()}/api/upload-gif`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: file.name || "movimento.gif",
        contentType: file.type || "image/gif",
        data,
      }),
    });

    let json = null;
    try {
      json = await res.json();
    } catch {
      json = null;
    }

    if (!res.ok || !json || !json.url) {
      throw new Error((json && json.error) || "Falha ao publicar o GIF");
    }
    return json.url;
  }

  function hasPendingLocalGifs(workout) {
    return (workout.exercises || []).some((ex) =>
      String(ex.gifUrl || "").startsWith("data:")
    );
  }

  global.TreinoCore = {
    PERSONAL,
    PERSONALS: { vitor: PERSONAL },
    uid,
    listWorkouts,
    getWorkout,
    upsertWorkout,
    deleteWorkout,
    createEmptyWorkout,
    createEmptyExercise,
    encodeWorkout,
    decodeWorkout,
    buildAlunoUrl,
    applyTheme,
    ensureFonts: applyTheme,
    toast,
    formatDate,
    uploadGif,
    hasPendingLocalGifs,
    workoutForShare,
  };
})(window);
