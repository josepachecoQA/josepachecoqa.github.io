const fs = require("fs");
const crypto = require("crypto");

(async () => {
  const idRes = await fetch("https://claimable.neon.tech/v1/agent/identity", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "anonymous",
      capabilities: ["postgres"],
      source: "cursor-vitor-treino",
      project_name: "vitor-treino",
      region_id: "aws-us-east-1",
    }),
  });
  const identity = await idRes.json();
  if (!identity.identity_assertion) throw new Error(JSON.stringify(identity));
  fs.writeFileSync("_neon_identity.json", JSON.stringify(identity, null, 2));

  const tokenRes = await fetch("https://claimable.neon.tech/v1/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: identity.identity_assertion,
      resource: "https://claimable.neon.tech/",
    }),
  });
  const token = await tokenRes.json();
  if (!token.access_token) throw new Error(JSON.stringify(token));

  const credsRes = await fetch(
    `https://claimable.neon.tech/v1/projects/${identity.project.id}/credentials`,
    { headers: { Authorization: `Bearer ${token.access_token}` } }
  );
  const creds = await credsRes.json();
  if (!creds.database_url) throw new Error(JSON.stringify(creds));

  const secret = crypto.randomBytes(32).toString("hex");
  const env = [
    `DATABASE_URL=${creds.database_url}`,
    `BETTER_AUTH_SECRET=${secret}`,
    `BETTER_AUTH_URL=http://localhost:3000`,
    `NEXT_PUBLIC_APP_URL=http://localhost:3000`,
    `PROFESSOR_EMAIL=vitor@treino.app`,
    `PROFESSOR_PASSWORD=VitorTreino2026!`,
    `PROFESSOR_NAME=Vitor`,
    `NEON_CLAIMABLE_PROJECT=${identity.project.id}`,
  ].join("\n");
  fs.writeFileSync(".env.local", `${env}\n`);
  console.log("OK project", identity.project.id);
  console.log("DB host", new URL(creds.database_url).host);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
