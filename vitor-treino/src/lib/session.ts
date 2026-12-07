import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireProfessor() {
  const session = await requireSession();
  if (session.user.role !== "professor") redirect("/aluno");
  return session;
}

export async function requireAluno() {
  const session = await requireSession();
  if (session.user.role !== "aluno") redirect("/professor");
  return session;
}
