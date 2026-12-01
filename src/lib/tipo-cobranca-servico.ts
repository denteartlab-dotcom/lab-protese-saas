import type { MessageKey } from "@/lib/i18n";

/** Como a quantidade do serviço entra na ordem de serviço. */
export const TIPOS_COBRANCA_SERVICO = [
  { value: "manual", label: "Manual / Livre (Padrão)" },
  { value: "dente", label: "Por Dente Unitário" },
  { value: "arcada", label: "Por Arcada (SUP / INF)" },
  { value: "arcada_par", label: "Arcada Completa / Par" },
] as const;

export type TipoCobrancaServico = (typeof TIPOS_COBRANCA_SERVICO)[number]["value"];

export function normalizarTipoCobrancaServico(value?: string | null): TipoCobrancaServico {
  if (value === "dente" || value === "arcada" || value === "arcada_par") return value;
  return "manual";
}

export function rotuloTipoCobrancaServico(tipo: TipoCobrancaServico) {
  return TIPOS_COBRANCA_SERVICO.find((item) => item.value === tipo)?.label ?? "Manual / Livre (Padrão)";
}

/** Chave i18n do rótulo, a mesma da tabela de preços. */
export function chaveRotuloTipoCobranca(tipo: TipoCobrancaServico): MessageKey {
  if (tipo === "dente") return "cadastros.tabelaPrecos.tipoCobranca.dente";
  if (tipo === "arcada") return "cadastros.tabelaPrecos.tipoCobranca.arcada";
  if (tipo === "arcada_par") return "cadastros.tabelaPrecos.tipoCobranca.arcadaPar";
  return "cadastros.tabelaPrecos.tipoCobranca.manual";
}

export function tipoCobrancaPermiteQuantidadeManual(tipo: TipoCobrancaServico) {
  return tipo === "manual";
}

/** Vazio continua 1. "0" permanece 0, para cobrança automática sem dente/arcada. */
export function quantidadeNumericaOs(quantidade: string | number | null | undefined) {
  const texto = String(quantidade ?? "").trim();
  if (!texto) return 1;
  const n = Number(texto.replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return 1;
  return n;
}

function arcadasCompletas(
  dentes: string[],
  superiores: readonly string[],
  inferiores: readonly string[]
) {
  const set = new Set(dentes);
  const sup = superiores.length > 0 && superiores.every((dente) => set.has(dente));
  const inf = inferiores.length > 0 && inferiores.every((dente) => set.has(dente));
  return { sup, inf };
}

/**
 * Quantidade conforme o tipo de cobrança e o odontograma.
 * `null` = manual: a ordem não altera a quantidade digitada.
 */
export function quantidadePorTipoCobranca(
  tipo: TipoCobrancaServico,
  dentes: string[],
  superiores: readonly string[],
  inferiores: readonly string[]
): number | null {
  if (tipo === "manual") return null;
  if (tipo === "dente") return dentes.length;
  const { sup, inf } = arcadasCompletas(dentes, superiores, inferiores);
  if (tipo === "arcada") return Number(sup) + Number(inf);
  if (tipo === "arcada_par") return sup && inf ? 1 : 0;
  return null;
}

export function quantidadeTextoPorTipoCobranca(
  tipo: TipoCobrancaServico,
  dentes: string[],
  superiores: readonly string[],
  inferiores: readonly string[],
  quantidadeAtual = "1"
) {
  const calculada = quantidadePorTipoCobranca(tipo, dentes, superiores, inferiores);
  if (calculada === null) return quantidadeAtual || "1";
  return String(calculada);
}

export function dicaTipoCobrancaServico(tipo: TipoCobrancaServico) {
  if (tipo === "dente") return "Quantidade igual aos dentes marcados no odontograma.";
  if (tipo === "arcada") return "1 para cada arcada completa (SUP ou INF).";
  if (tipo === "arcada_par") return "1 quando SUP e INF estão completas.";
  return "A quantidade é digitada na ordem de serviço.";
}
