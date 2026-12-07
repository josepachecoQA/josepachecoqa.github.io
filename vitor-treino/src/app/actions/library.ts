"use server";

import { eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { exercises, muscleGroups } from "@/db/schema";
import { requireProfessor } from "@/lib/session";
import { id } from "@/lib/ids";

export async function createGroup(formData: FormData) {
  await requireProfessor();
  const name = String(formData.get("name") || "").trim();
  if (!name) throw new Error("Nome obrigatório");
  const max = await db.select().from(muscleGroups).orderBy(asc(muscleGroups.sortOrder));
  await db.insert(muscleGroups).values({
    id: id("grp"),
    name,
    sortOrder: (max.at(-1)?.sortOrder || 0) + 1,
  });
  revalidatePath("/professor/grupos");
  revalidatePath("/professor/exercicios");
}

export async function updateGroup(formData: FormData) {
  await requireProfessor();
  const groupId = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  if (!groupId || !name) throw new Error("Dados inválidos");
  await db.update(muscleGroups).set({ name }).where(eq(muscleGroups.id, groupId));
  revalidatePath("/professor/grupos");
  revalidatePath("/professor/exercicios");
}

export async function deleteGroup(formData: FormData) {
  await requireProfessor();
  const groupId = String(formData.get("id") || "");
  if (!groupId) throw new Error("ID inválido");
  await db.delete(muscleGroups).where(eq(muscleGroups.id, groupId));
  revalidatePath("/professor/grupos");
  revalidatePath("/professor/exercicios");
}

export async function createExercise(formData: FormData) {
  await requireProfessor();
  const name = String(formData.get("name") || "").trim();
  const muscleGroupId = String(formData.get("muscleGroupId") || "");
  const gifUrl = String(formData.get("gifUrl") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;
  if (!name || !muscleGroupId) throw new Error("Nome e grupo são obrigatórios");
  await db.insert(exercises).values({
    id: id("ex"),
    name,
    muscleGroupId,
    gifUrl,
    notes,
  });
  revalidatePath("/professor/exercicios");
  revalidatePath("/professor/treinos");
}

export async function updateExercise(formData: FormData) {
  await requireProfessor();
  const exerciseId = String(formData.get("id") || "");
  const name = String(formData.get("name") || "").trim();
  const muscleGroupId = String(formData.get("muscleGroupId") || "");
  const gifUrl = String(formData.get("gifUrl") || "").trim() || null;
  const notes = String(formData.get("notes") || "").trim() || null;
  if (!exerciseId || !name || !muscleGroupId) throw new Error("Dados inválidos");
  await db
    .update(exercises)
    .set({ name, muscleGroupId, gifUrl, notes, updatedAt: new Date() })
    .where(eq(exercises.id, exerciseId));
  revalidatePath("/professor/exercicios");
  revalidatePath("/professor/treinos");
}

export async function deleteExercise(formData: FormData) {
  await requireProfessor();
  const exerciseId = String(formData.get("id") || "");
  if (!exerciseId) throw new Error("ID inválido");
  await db.delete(exercises).where(eq(exercises.id, exerciseId));
  revalidatePath("/professor/exercicios");
  revalidatePath("/professor/treinos");
}
