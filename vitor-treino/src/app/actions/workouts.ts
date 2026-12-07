"use server";

import { and, asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { workoutItems, workoutProgress, workouts } from "@/db/schema";
import { requireAluno, requireProfessor } from "@/lib/session";
import { id } from "@/lib/ids";

export async function createWorkout(formData: FormData) {
  const session = await requireProfessor();
  const title = String(formData.get("title") || "").trim();
  const studentId = String(formData.get("studentId") || "");
  const notes = String(formData.get("notes") || "").trim() || null;
  const rawItems = String(formData.get("items") || "[]");

  if (!title || !studentId) throw new Error("Título e aluno são obrigatórios");

  let items: Array<{
    exerciseId: string;
    sets: number;
    reps: string;
    load?: string;
    rest?: string;
    notes?: string;
  }> = [];
  try {
    items = JSON.parse(rawItems);
  } catch {
    throw new Error("Itens inválidos");
  }
  if (!items.length) throw new Error("Adicione ao menos um exercício");

  const workoutId = id("treino");
  await db.insert(workouts).values({
    id: workoutId,
    title,
    studentId,
    notes,
    createdBy: session.user.id,
  });

  await db.insert(workoutItems).values(
    items.map((item, index) => ({
      id: id("item"),
      workoutId,
      exerciseId: item.exerciseId,
      sets: Number(item.sets) || 3,
      reps: String(item.reps || "10"),
      load: item.load || null,
      rest: item.rest || null,
      notes: item.notes || null,
      sortOrder: index,
    }))
  );

  revalidatePath("/professor/treinos");
  revalidatePath("/aluno");
  return { id: workoutId };
}

export async function deleteWorkout(formData: FormData) {
  await requireProfessor();
  const workoutId = String(formData.get("id") || "");
  if (!workoutId) throw new Error("ID inválido");
  await db.delete(workouts).where(eq(workouts.id, workoutId));
  revalidatePath("/professor/treinos");
  revalidatePath("/aluno");
}

export async function toggleProgress(formData: FormData) {
  const session = await requireAluno();
  const workoutId = String(formData.get("workoutId") || "");
  const workoutItemId = String(formData.get("workoutItemId") || "");
  if (!workoutId || !workoutItemId) throw new Error("Dados inválidos");

  const existing = await db
    .select()
    .from(workoutProgress)
    .where(
      and(
        eq(workoutProgress.workoutItemId, workoutItemId),
        eq(workoutProgress.studentId, session.user.id)
      )
    )
    .limit(1);

  if (existing[0]) {
    await db
      .update(workoutProgress)
      .set({ done: !existing[0].done, updatedAt: new Date() })
      .where(eq(workoutProgress.id, existing[0].id));
  } else {
    await db.insert(workoutProgress).values({
      id: id("prog"),
      workoutId,
      workoutItemId,
      studentId: session.user.id,
      done: true,
    });
  }

  revalidatePath(`/aluno/treino/${workoutId}`);
}

export async function resetProgress(formData: FormData) {
  const session = await requireAluno();
  const workoutId = String(formData.get("workoutId") || "");
  if (!workoutId) throw new Error("ID inválido");
  await db
    .delete(workoutProgress)
    .where(
      and(
        eq(workoutProgress.workoutId, workoutId),
        eq(workoutProgress.studentId, session.user.id)
      )
    );
  revalidatePath(`/aluno/treino/${workoutId}`);
}

export async function listWorkoutItems(workoutId: string) {
  return db
    .select()
    .from(workoutItems)
    .where(eq(workoutItems.workoutId, workoutId))
    .orderBy(asc(workoutItems.sortOrder));
}
