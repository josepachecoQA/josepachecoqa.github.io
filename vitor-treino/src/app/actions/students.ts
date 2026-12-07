"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { invites, user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { requireProfessor } from "@/lib/session";
import { id, inviteCode } from "@/lib/ids";

export async function createStudentInvite(formData: FormData) {
  const session = await requireProfessor();
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase() || null;
  if (!name) throw new Error("Nome obrigatório");

  const token = id("inv");
  const code = inviteCode();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14);

  await db.insert(invites).values({
    id: id("invite"),
    token,
    code,
    name,
    email,
    createdBy: session.user.id,
    expiresAt,
  });

  revalidatePath("/professor/alunos");
  return { token, code };
}

export async function acceptInvite(formData: FormData) {
  const token = String(formData.get("token") || "").trim();
  const code = String(formData.get("code") || "").trim().toUpperCase();
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!password || password.length < 8) {
    throw new Error("Senha com no mínimo 8 caracteres");
  }
  if (!email) throw new Error("E-mail obrigatório");

  const invite = token
    ? (
        await db.select().from(invites).where(eq(invites.token, token)).limit(1)
      )[0]
    : (
        await db
          .select()
          .from(invites)
          .where(and(eq(invites.code, code), isNull(invites.usedAt)))
          .limit(1)
      )[0];

  if (!invite || invite.usedAt) throw new Error("Convite inválido ou já usado");
  if (invite.expiresAt.getTime() < Date.now()) throw new Error("Convite expirado");

  const existing = await db.select().from(user).where(eq(user.email, email)).limit(1);
  if (existing.length) throw new Error("E-mail já cadastrado. Faça login.");

  await auth.api.signUpEmail({
    body: {
      email,
      password,
      name: name || invite.name,
    },
  });

  const created = (
    await db.select().from(user).where(eq(user.email, email)).limit(1)
  )[0];
  if (!created) throw new Error("Falha ao criar aluno");

  await db.update(user).set({ role: "aluno" }).where(eq(user.id, created.id));
  await db
    .update(invites)
    .set({ usedAt: new Date(), studentId: created.id, email })
    .where(eq(invites.id, invite.id));

  return { ok: true };
}
