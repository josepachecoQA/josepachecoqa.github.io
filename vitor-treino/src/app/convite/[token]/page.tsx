import Link from "next/link";
import { eq } from "drizzle-orm";
import { AcceptInviteForm } from "@/components/accept-invite-form";
import { Shell } from "@/components/ui";
import { db } from "@/db";
import { invites } from "@/db/schema";

export default async function ConviteTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invite = (
    await db.select().from(invites).where(eq(invites.token, token)).limit(1)
  )[0];

  return (
    <Shell brandHref="/login">
      <div className="stack">
        <div>
          <p className="eyebrow">Convite</p>
          <h1>Ativar acesso</h1>
          {!invite || invite.usedAt ? (
            <p className="error">Convite inválido ou já utilizado.</p>
          ) : invite.expiresAt.getTime() < Date.now() ? (
            <p className="error">Este convite expirou. Peça um novo ao Vitor.</p>
          ) : (
            <p className="lead">
              Olá{invite.name ? `, ${invite.name}` : ""}! Crie sua senha para ver os treinos.
            </p>
          )}
        </div>
        {invite && !invite.usedAt && invite.expiresAt.getTime() >= Date.now() ? (
          <AcceptInviteForm
            token={token}
            defaultName={invite.name}
            defaultEmail={invite.email || ""}
          />
        ) : null}
        <Link href="/login" className="lead">
          Já tem conta? Entrar
        </Link>
      </div>
    </Shell>
  );
}
