const fs = require("fs");
const { execFileSync } = require("child_process");

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith("#") && line.includes("="))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i), line.slice(i + 1)];
    })
);

const keys = [
  "DATABASE_URL",
  "BETTER_AUTH_SECRET",
  "BLOB_READ_WRITE_TOKEN",
  "PROFESSOR_EMAIL",
  "PROFESSOR_PASSWORD",
  "PROFESSOR_NAME",
];

const fixed = {
  BETTER_AUTH_URL: "https://vitor-treino.vercel.app",
  NEXT_PUBLIC_APP_URL: "https://vitor-treino.vercel.app",
};

for (const [key, value] of Object.entries({ ...fixed, ...Object.fromEntries(keys.map((k) => [k, env[k]])) })) {
  if (!value) {
    console.log("skip missing", key);
    continue;
  }
  for (const target of ["production", "preview", "development"]) {
    try {
      execFileSync(
        "npx",
        ["vercel", "env", "add", key, target, "--force", "--yes"],
        {
          input: value + "\n",
          stdio: ["pipe", "inherit", "inherit"],
          shell: true,
        }
      );
      console.log("set", key, target);
    } catch (err) {
      console.error("fail", key, target, err.message);
    }
  }
}
