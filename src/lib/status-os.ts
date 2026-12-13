import { STATUS_TRABALHO } from "@/lib/utils";

const ALIASES_STATUS_OS: Record<string, string> = {
  recebido: "pedido",
  processando: "producao",
  "saiu para entrega": "saiu_entrega",
  "saiu-entrega": "saiu_entrega",
  "recebido pelo cliente": "recebido_cliente",
  "recebido cliente": "recebido_cliente",
  "entregue ao cliente": "entregue_cliente",
  "entregue cliente": "entregue_cliente",
};

function semAcentos(valor: string) {
  return valor.normalize("NFD").replace(/\p{M}/gu, "");
}

const ROTULO_PARA_CHAVE_STATUS_OS = Object.fromEntries(
  Object.entries(STATUS_TRABALHO).map(([chave, meta]) => [
    semAcentos(meta.label.trim().toLowerCase()),
    chave,
  ])
) as Record<string, string>;

/** Valores brutos no banco que equivalem à situação Produção (filtro Prisma do Módulo TV). */
export const STATUS_DB_MODULO_TV = ["producao", "processando"] as const;

function resolverChaveStatusConhecida(raw: string): string | null {
  if (!raw) return null;
  const alias = ALIASES_STATUS_OS[raw];
  if (alias) return alias;
  if (STATUS_TRABALHO[raw]) return raw;
  const porRotulo = ROTULO_PARA_CHAVE_STATUS_OS[raw];
  if (porRotulo) return porRotulo;
  const underscored = raw.replace(/[\s-]+/g, "_");
  if (STATUS_TRABALHO[underscored]) return underscored;
  return null;
}

export function normalizarChaveStatusOs(status?: string | null): string {
  const original = (status ?? "").trim();
  const raw = semAcentos(original.toLowerCase());
  if (!raw) return "pendente";

  const direto = resolverChaveStatusConhecida(raw);
  if (direto) return direto;

  // A linha do item às vezes grava "finalizado - desc 3%" no lugar da situação.
  for (const pedaco of raw.split(/\s+-\s+/)) {
    const chave = resolverChaveStatusConhecida(pedaco.trim());
    if (chave && STATUS_TRABALHO[chave]) return chave;
  }

  const primeira = raw.split(/\s+/)[0] || "";
  const chavePalavra = resolverChaveStatusConhecida(primeira);
  if (chavePalavra && STATUS_TRABALHO[chavePalavra]) return chavePalavra;

  return raw.replace(/[\s-]+/g, "_");
}

/** Situação do item na linha `Item adicionado`, sem desconto, categoria ou observação. */
export function extrairSituacaoItemLinha(line: string, fallback?: string | null) {
  const match = (line || "").match(
    / - situa(?:ção|cao)\s+(.+?)(?:\s+-\s+(?:produtoId|urgente|repeti(?:ção|cao)|obs|desc|descTipo|categoria)\b|$)/i
  );
  const bruto = (match?.[1] || "").split(/\s+-\s+/)[0]?.trim() || "";
  return normalizarChaveStatusOs(bruto || fallback);
}

export function labelStatusOs(status?: string | null): string {
  const key = normalizarChaveStatusOs(status);
  const meta = STATUS_TRABALHO[key as keyof typeof STATUS_TRABALHO];
  const original = (status ?? "").trim();
  return meta?.label ?? (original || "Pendente");
}

export function metaStatusOs(status?: string | null) {
  const key = normalizarChaveStatusOs(status);
  const meta = STATUS_TRABALHO[key as keyof typeof STATUS_TRABALHO];
  return {
    key,
    label: meta?.label ?? (status?.trim() || "Pendente"),
    color: meta?.color ?? "bg-slate-100 text-slate-700",
  };
}

/** Módulo TV: só exibe OS com situação Produção (etapa atual vem do mapa de etapas). */
export function trabalhoVisivelModuloTv(status?: string | null): boolean {
  return normalizarChaveStatusOs(status) === "producao";
}
