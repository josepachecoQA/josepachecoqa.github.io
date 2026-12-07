import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { Shell } from "@/components/ui";
import { getSession } from "@/lib/session";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/");

  return (
    <Shell brandHref="/login">
      <div className="stack">
        <div>
          <p className="eyebrow">Acesso</p>
          <h1>Entrar no app</h1>
          <p className="lead">Professor e aluno usam e-mail + senha.</p>
        </div>
        <LoginForm />
        <p className="lead">
          Recebeu convite?{" "}
          <Link href="/convite" style={{ color: "var(--accent-2)" }}>
            Ativar com link ou código
          </Link>
        </p>
      </div>
    </Shell>
  );
}
