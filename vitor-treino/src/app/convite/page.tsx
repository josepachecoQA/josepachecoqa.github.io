import Link from "next/link";
import { AcceptInviteForm } from "@/components/accept-invite-form";
import { Shell } from "@/components/ui";

export default function ConvitePage() {
  return (
    <Shell brandHref="/login">
      <div className="stack">
        <div>
          <p className="eyebrow">Convite</p>
          <h1>Ativar com código</h1>
          <p className="lead">Cole o código que o Vitor enviou no WhatsApp.</p>
        </div>
        <AcceptInviteForm />
        <Link href="/login" className="lead">
          Já tem conta? Entrar
        </Link>
      </div>
    </Shell>
  );
}
