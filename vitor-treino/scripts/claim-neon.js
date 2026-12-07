const fs = require("fs");

(async () => {
  const identity = JSON.parse(fs.readFileSync("_neon_identity.json", "utf8"));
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
  const claimRes = await fetch(
    `https://claimable.neon.tech/v1/projects/${identity.project.id}/claim`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token.access_token}` },
    }
  );
  const claim = await claimRes.json();
  console.log(JSON.stringify(claim, null, 2));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
