"use client";

import { usePathname } from "next/navigation";
import { AppFaixaTopo } from "@/components/AppFaixaTopo";
import { useSessaoAutenticada } from "@/hooks/use-sessao-autenticada";
import { paginaIgnoraInatividade } from "@/lib/sessao-navegacao";

/** Login e páginas públicas — mesma faixa cinza estreita da referência. */
export function SiteTopoMarca() {
  const pathname = usePathname() ?? "";
  // Na home e no login o 401 de visitante não pode disparar ida ao /login.
  const autenticado = useSessaoAutenticada(!paginaIgnoraInatividade(pathname));

  if (
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/cadastro" ||
    pathname === "/fcy1o2js8l4rmqx9vdwk" ||
    pathname === "/recuperar-senha" ||
    pathname === "/redefinir-senha" ||
    pathname.includes("/imprimir") ||
    pathname.startsWith("/app") ||
    pathname.startsWith("/extrato/") ||
    pathname.startsWith("/fatura/") ||
    pathname.startsWith("/assinatura-vencida") ||
    pathname.startsWith("/pagamento")
  ) {
    return null;
  }

  const logoHref =
    autenticado === null ? "/login" : autenticado ? "/app" : "/login";

  return (
    <div className="no-print">
      <AppFaixaTopo esquerda={null} direita={null} logoHref={logoHref} />
    </div>
  );
}
