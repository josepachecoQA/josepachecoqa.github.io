// apiBase vazio = mesma origem (Vercel).
// No GitHub Pages, aponta para a API do app oficial do Vitor.
window.VITOR_TREINO_CONFIG = {
  apiBase:
    /vercel\.app$/i.test(location.hostname) ||
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1"
      ? ""
      : "https://vitor-treino.vercel.app",
  personalId: "vitor",
};
