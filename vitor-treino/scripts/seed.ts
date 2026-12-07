import { eq } from "drizzle-orm";
import { auth } from "../src/lib/auth";
import { db } from "../src/db";
import { muscleGroups, user } from "../src/db/schema";
import { id } from "../src/lib/ids";

const GROUPS = [
  "Peito",
  "Costas",
  "Ombros",
  "Bíceps",
  "Tríceps",
  "Pernas",
  "Glúteos",
  "Core / Abdômen",
  "Cardio",
];

async function main() {
  const email = process.env.PROFESSOR_EMAIL || "vitor@treino.app";
  const password = process.env.PROFESSOR_PASSWORD || "VitorTreino2026!";
  const name = process.env.PROFESSOR_NAME || "Vitor";

  const existing = await db.select().from(user).where(eq(user.email, email)).limit(1);
  if (!existing.length) {
    await auth.api.signUpEmail({
      body: { email, password, name },
    });
    await db.update(user).set({ role: "professor" }).where(eq(user.email, email));
    console.log("Professor criado:", email);
  } else {
    await db.update(user).set({ role: "professor" }).where(eq(user.email, email));
    console.log("Professor já existia; role garantida:", email);
  }

  for (let i = 0; i < GROUPS.length; i++) {
    const nameGroup = GROUPS[i];
    const found = await db
      .select()
      .from(muscleGroups)
      .where(eq(muscleGroups.name, nameGroup))
      .limit(1);
    if (!found.length) {
      await db.insert(muscleGroups).values({
        id: id("grp"),
        name: nameGroup,
        sortOrder: i + 1,
      });
      console.log("Grupo:", nameGroup);
    }
  }

  console.log("Seed ok");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
