import Link from "next/link";

export function Shell({
  children,
  brandHref = "/",
}: {
  children: React.ReactNode;
  brandHref?: string;
}) {
  return (
    <main className="shell">
      <header className="topbar">
        <Link href={brandHref} className="brand">
          Vitor<span>.</span>
        </Link>
      </header>
      {children}
    </main>
  );
}

export function ProfessorNav({ active }: { active: string }) {
  const items = [
    { href: "/professor", label: "Início", key: "home" },
    { href: "/professor/grupos", label: "Grupos", key: "grupos" },
    { href: "/professor/exercicios", label: "Exercícios", key: "exercicios" },
    { href: "/professor/alunos", label: "Alunos", key: "alunos" },
    { href: "/professor/treinos", label: "Treinos", key: "treinos" },
  ];
  return (
    <nav className="nav-pills" aria-label="Professor">
      {items.map((item) => (
        <Link key={item.key} href={item.href} data-active={active === item.key}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
