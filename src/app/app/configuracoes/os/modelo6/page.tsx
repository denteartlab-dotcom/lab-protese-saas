"use client";

import { Suspense } from "react";
import { ConfiguracoesOsModelo4Conteudo } from "@/components/configuracoes/ConfiguracoesOsModelo4Conteudo";

export default function ConfiguracoesOsModelo6Page() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-slate-500">Carregando…</p>}>
      <ConfiguracoesOsModelo4Conteudo modeloId="modelo6" larguraPreviewMm={52} />
    </Suspense>
  );
}
