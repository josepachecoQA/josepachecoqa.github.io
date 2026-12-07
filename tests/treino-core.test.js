const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");

function loadCore() {
  const code = readFileSync(
    join(__dirname, "..", "treino", "js", "core.js"),
    "utf8"
  );
  const storage = new Map();
  const document = {
    documentElement: { dataset: {} },
    querySelector: () => null,
    getElementById: () => null,
    createElement: () => ({
      id: "",
      rel: "",
      href: "",
      setAttribute() {},
      classList: { add() {}, remove() {} },
    }),
    head: { appendChild() {} },
    body: { appendChild() {} },
  };
  const window = {
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    location: {
      href: "https://josepachecoqa.github.io/treino/",
    },
  };
  window.document = document;
  window.TextEncoder = TextEncoder;
  window.TextDecoder = TextDecoder;
  const btoaFn = (bin) => Buffer.from(bin, "binary").toString("base64");
  const atobFn = (b64) => Buffer.from(b64, "base64").toString("binary");
  window.btoa = btoaFn;
  window.atob = atobFn;
  const context = {
    window,
    document,
    localStorage: window.localStorage,
    TextEncoder,
    TextDecoder,
    URL,
    btoa: btoaFn,
    atob: atobFn,
  };
  vm.createContext(context);
  vm.runInContext(code, context);
  return context.window.TreinoCore;
}

test("encode/decode preserva exercício e GIF na query do aluno", () => {
  const core = loadCore();
  const workout = core.createEmptyWorkout("vitor");
  workout.title = "Superior";
  workout.alunoNome = "Ana";
  const ex = core.createEmptyExercise();
  ex.name = "Supino";
  ex.sets = 4;
  ex.reps = "8";
  ex.gifUrl = "https://cdn.example/supino.gif";
  workout.exercises = [ex];

  const url = new URL(core.buildAlunoUrl(workout));
  assert.equal(url.searchParams.get("p"), "vitor");
  assert.ok(url.searchParams.get("d"));
  assert.equal(url.hash, "");

  const decoded = core.decodeWorkout(url.searchParams.get("d"));
  assert.equal(decoded.title, "Superior");
  assert.equal(decoded.exercises[0].name, "Supino");
  assert.equal(decoded.exercises[0].gifUrl, "https://cdn.example/supino.gif");
});

test("data: GIF não entra no link compartilhado", () => {
  const core = loadCore();
  const workout = core.createEmptyWorkout("plinio");
  workout.title = "Full body";
  const ex = core.createEmptyExercise();
  ex.name = "Prancha";
  ex.gifUrl = "data:image/gif;base64,AAAA";
  workout.exercises = [ex];

  const shared = core.workoutForShare(workout);
  assert.equal(shared.exercises[0].gifUrl, "");
});
