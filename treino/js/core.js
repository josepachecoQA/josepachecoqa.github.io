(function (global) {
  const PERSONALS = {
    vitor: {
      id: "vitor",
      name: "Vitor",
      fullName: "Vitor Cavalcanti Silva",
      tagline: "Consultoria online · treino na palma da mão",
      fonts: "Anton&family=Archivo:wght@400;500;600;700",
      landing: "../vitor/",
      wa: "5581993194601",
    },
    plinio: {
      id: "plinio",
      name: "Plínio",
      fullName: "Plínio Robson da Silva",
      tagline: "Treino individualizado · hipertrofia e disciplina",
      fonts: "Unbounded:wght@500;600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700",
      landing: "../plinio/",
      wa: "558191153566",
    },
  };

  const STORAGE_KEY = "treinoApp:v1";
  const MAX_SHARE_CHARS = 12000;

  function uid(prefix) {
    return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { workouts: [] };
      const parsed = JSON.parse(raw);
      return {
        workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
      };
    } catch {
      return { workouts: [] };
    }
  }

  function saveStore(store) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }

  function listWorkouts(personalId) {
    return loadStore()
      .workouts.filter((w) => w.personal === personalId)
      .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  }

  function getWorkout(id) {
    return loadStore().workouts.find((w) => w.id === id) || null;
  }

  function upsertWorkout(workout) {
    const store = loadStore();
    const idx = store.workouts.findIndex((w) => w.id === workout.id);
    const next = {
      ...workout,
      updatedAt: new Date().toISOString(),
    };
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

  function createEmptyWorkout(personalId) {
    const now = new Date().toISOString();
    return {
      id: uid("treino"),
      personal: personalId,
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
      personal: workout.personal,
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
    const json = JSON.stringify(payload);
    const encoded = toBase64Url(json);
    if (encoded.length > MAX_SHARE_CHARS) {
      throw new Error(
        "Link muito grande. Use URLs de GIF (não arquivos locais) ou reduza os exercícios."
      );
    }
    return encoded;
  }

  function decodeWorkout(encoded) {
    const json = fromBase64Url(encoded);
    const data = JSON.parse(json);
    if (!data || !data.personal || !Array.isArray(data.exercises)) {
      throw new Error("Treino inválido");
    }
    return data;
  }

  function buildAlunoUrl(workout) {
    const encoded = encodeWorkout(workout);
    // Query string (not hash): WhatsApp and many apps strip #fragments.
    const url = new URL("aluno.html", window.location.href);
    url.searchParams.set("p", workout.personal);
    url.searchParams.set("d", encoded);
    return url.toString();
  }

  function applyTheme(personalId) {
    const personal = PERSONALS[personalId] || PERSONALS.vitor;
    document.documentElement.dataset.theme = personal.id;
    const brand = document.querySelector("[data-brand]");
    if (brand) brand.innerHTML = `${personal.name}<span>.</span>`;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", personal.id === "plinio" ? "#f4f7f2" : "#0a0a0a");
    }
    return personal;
  }

  function ensureFonts(personalId) {
    const personal = PERSONALS[personalId] || PERSONALS.vitor;
    const id = `fonts-${personal.id}`;
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${personal.fonts}&display=swap`;
    document.head.appendChild(link);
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
    toast._timer = setTimeout(() => el.classList.remove("show"), 2600);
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

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error("Arquivo vazio"));
      if (file.size > 1_500_000) {
        return reject(new Error("GIF/imagem acima de 1,5 MB. Comprima ou use uma URL."));
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Falha ao ler o arquivo"));
      reader.readAsDataURL(file);
    });
  }

  global.TreinoCore = {
    PERSONALS,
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
    ensureFonts,
    toast,
    formatDate,
    readFileAsDataUrl,
    workoutForShare,
  };
})(window);
