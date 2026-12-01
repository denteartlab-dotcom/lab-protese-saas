/** Verifica se a OS já foi faturada em Contas a Receber (lançamento "Cobrança OS" ativo). */

export type LancamentoFaturaOs = {
  id: string;
  status: string;
  descricao: string;
  tipo?: string;
  valor?: number | null;
  /** Vencimento da nota. O Controle só trava a OS se a nota ainda aparece em Contas a Receber. */
  data?: string | Date | null;
  clienteId?: string | null;
  trabalho?: { id?: string; numeroOs?: number | null } | null;
  /** Cliente inativo some de Contas a Receber; a cobrança dele não trava a OS. */
  cliente?: { id?: string | null; ativo?: boolean | null } | null;
};

function numerosOsNoTextoCobranca(descricao: string): number[] {
  // Remove @@trab:ids@@ e outros metadados — senão dígitos do id viram "OS" falsas.
  const limpa = descricao
    .replace(/@@trab:[a-zA-Z0-9_,-]+@@/gi, " ")
    .replace(/@@[^@\n]+@@/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Só a lista numérica logo após "Cobrança OS" (ex.: "12, 4"), nunca o restante da descrição.
  const match = limpa.match(/cobran[cç]a\s+os\s+([\d]+(?:\s*,\s*[\d]+)*)/i);
  if (!match) return [];
  return match[1]
    .split(",")
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isInteger(value) && value > 0 && value < 1_000_000);
}

export function numerosOsDoLancamentoFatura(lancamento: LancamentoFaturaOs): number[] {
  const doTexto = numerosOsNoTextoCobranca(lancamento.descricao);
  // O texto da nota manda. O vínculo trabalhoId não pode puxar outro número de OS.
  if (doTexto.length > 0) return Array.from(new Set(doTexto));
  if (lancamento.trabalho?.numeroOs && lancamento.trabalho.numeroOs > 0) {
    return [lancamento.trabalho.numeroOs];
  }
  return [];
}

export function lancamentoCreditoUtilizado(lancamento: LancamentoFaturaOs) {
  const descricao = lancamento.descricao
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
  return descricao.startsWith("credito utilizado") || descricao.includes("desconto com credito");
}

/** Receita gerada por faturamento de OS (contas a receber), não movimento de caixa até o pagamento. */
export function ehDescricaoReceitaOs(descricao: string) {
  const d = descricao
    .replace(/\s+/g, " ")
    .trim()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
  if (d.includes("desconto com credito") || d.startsWith("credito utilizado")) return false;
  if (d.startsWith("cobranca os")) return true;
  return /^os\s*#\d+/i.test(d) || /\bos\s*#\d+/i.test(d);
}

/** Lançamento de fatura OS ainda válido (não cancelado / excluído). */
export function lancamentoFaturaOsAtivo(lancamento: LancamentoFaturaOs) {
  if (lancamento.status === "cancelado") return false;
  const descricao = lancamento.descricao.toLowerCase();
  return descricao.startsWith("cobrança os") || lancamentoCreditoUtilizado(lancamento);
}

function descricaoBaseCobranca(descricao: string) {
  return descricao
    .replace(/@@[^@\n]+@@/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

/**
 * Só a nota "Cobrança OS" mantém o serviço faturado.
 * Crédito, recebimento parcial e saldo restante não deixam a OS faturada depois que a cobrança sai.
 */
export function lancamentoEhCobrancaOsPrincipal(lancamento: LancamentoFaturaOs) {
  if (lancamento.status === "cancelado") return false;
  // Saiu de Contas a Receber junto com o cliente (lixeira / inativo). O lançamento
  // ainda existe no banco, mas não pode continuar travando a ordem.
  if (lancamento.cliente?.ativo === false) return false;
  const base = descricaoBaseCobranca(lancamento.descricao);
  if (base.endsWith("saldo restante")) return false;
  if (base.startsWith("recebimento parcial")) return false;
  if (base.startsWith("saldo anterior incorporado")) return false;
  if (base.startsWith("credito utilizado") || base.includes("desconto com credito")) return false;
  return base.startsWith("cobranca os") || base.startsWith("cobranca sem o.s") || base.startsWith("cobranca sem os");
}

export function osEstaFaturadaContasReceber(
  numeroOs: number,
  trabalhoIds: string[],
  lancamentos: LancamentoFaturaOs[],
  clienteId?: string | null
): boolean {
  return trabalhoIds.some((id) =>
    trabalhoEstaFaturado({ id, numeroOs, clienteId }, lancamentos)
  );
}

const META_TRABALHOS_COBRANCA = /@@trab:([a-zA-Z0-9_,-]+)@@/;

/** Grava quais linhas (serviço/produto/transporte) entraram na cobrança. */
export function empacotarCobrancaOs(descricaoBase: string, trabalhoIds: string[]) {
  const base = descricaoBase.replace(META_TRABALHOS_COBRANCA, "").trim();
  const ids = [...new Set(trabalhoIds.filter(Boolean))];
  if (!ids.length) return base;
  return `${base} @@trab:${ids.join(",")}@@`;
}

/** Ids gravados em @@trab@@. Null quando a nota é legada e não tem a meta. */
export function idsMetaTrabalhosCobranca(descricao: string): string[] | null {
  const match = descricao.match(META_TRABALHOS_COBRANCA);
  if (!match) return null;
  return Array.from(
    new Set(
      match[1]
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
    )
  );
}

export function idsTrabalhosFaturadosNoLancamento(lancamento: LancamentoFaturaOs) {
  const daMeta = idsMetaTrabalhosCobranca(lancamento.descricao);
  if (daMeta) return daMeta;
  if (lancamento.trabalho?.id) return [lancamento.trabalho.id];
  return [];
}

export type TrabalhoRelacionadoFatura = {
  id: string;
  numeroOs: number;
  clienteId?: string | null;
  cliente?: { id?: string | null } | null;
};

/** Trabalhos/OS que entram na impressão de uma fatura (somente do cliente do lançamento). */
export function trabalhosRelacionadosLancamentoFatura<T extends TrabalhoRelacionadoFatura>(
  lancamento: LancamentoFaturaOs & { cliente?: { id?: string | null } | null },
  todosTrabalhos: T[],
  clienteIdContexto?: string | null
): T[] {
  const idsFaturados = idsTrabalhosFaturadosNoLancamento(lancamento);
  const temMetaIds = META_TRABALHOS_COBRANCA.test(lancamento.descricao);
  const clienteId =
    lancamento.cliente?.id?.trim() ||
    clienteIdContexto?.trim() ||
    undefined;

  const pertenceAoCliente = (trabalho: T) => {
    if (!clienteId) return true;
    const idTrabalho = trabalho.clienteId?.trim() || trabalho.cliente?.id?.trim();
    return idTrabalho === clienteId;
  };

  if (temMetaIds && idsFaturados.length > 0) {
    return todosTrabalhos.filter(
      (trabalho) =>
        idsFaturados.includes(trabalho.id) && pertenceAoCliente(trabalho)
    );
  }

  const numerosOs = numerosOsDoLancamentoFatura(lancamento);
  return todosTrabalhos.filter((trabalho) => {
    if (!pertenceAoCliente(trabalho)) return false;
    if (idsFaturados.includes(trabalho.id)) return true;
    if (trabalho.id === lancamento.trabalho?.id) return true;
    if (!numerosOs.length) return false;
    return numerosOs.includes(trabalho.numeroOs);
  });
}

function clienteIdDoLancamento(lancamento: LancamentoFaturaOs) {
  return lancamento.cliente?.id?.trim() || lancamento.clienteId?.trim() || "";
}

function dataSomenteDia(value: string | Date): Date | null {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return new Date(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate());
  }
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/**
 * Mesma regra da lista de Contas a Receber no mês corrente:
 * paga ou vencida continua visível; em aberto só entra se o vencimento está neste mês.
 * Parcela futura ou nota que o painel não mostra não pode manter a OS faturada.
 */
export function notaApareceNoPainelContasReceber(
  lancamento: LancamentoFaturaOs,
  agora = new Date()
) {
  if (lancamento.status === "cancelado") return false;
  if (
    typeof lancamento.valor === "number" &&
    Math.abs(lancamento.valor) <= 0.009
  ) {
    return false;
  }
  if (lancamento.status === "pago") return true;
  if (lancamento.data == null || lancamento.data === "") return true;
  const vencimento = dataSomenteDia(lancamento.data);
  if (!vencimento) return true;
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  if (vencimento < hoje) return true;
  const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
  return vencimento >= inicioMes && vencimento <= fimMes;
}

/**
 * Linha ainda cobrada em Contas a Receber.
 * Só trava se a nota do mesmo cliente aparece na lista de Contas a Receber e aponta para esta linha.
 * Crédito, recebimento, saldo, cliente inativo, nota sem cliente e parcela fora do mês não travam.
 * Com @@trab: só os ids da meta. Sem meta: o número escrito na nota.
 */
export function trabalhoEstaFaturado(
  trabalho: { id: string; numeroOs: number; clienteId?: string | null },
  lancamentos: LancamentoFaturaOs[]
): boolean {
  const clienteTrabalho = trabalho.clienteId?.trim() || "";
  return lancamentos.some((lancamento) => {
    if (!lancamentoEhCobrancaOsPrincipal(lancamento)) return false;
    if (!notaApareceNoPainelContasReceber(lancamento)) return false;
    const base = descricaoBaseCobranca(lancamento.descricao);
    if (!base.startsWith("cobranca os")) return false;
    const clienteLancamento = clienteIdDoLancamento(lancamento);
    // Sem cliente a nota não entra em Contas a Receber.
    if (!clienteLancamento) return false;
    if (clienteTrabalho && clienteTrabalho !== clienteLancamento) return false;
    const idsMeta = idsMetaTrabalhosCobranca(lancamento.descricao);
    const numeros = numerosOsNoTextoCobranca(lancamento.descricao);
    if (idsMeta) {
      if (!idsMeta.includes(trabalho.id)) return false;
      // Meta antiga não trava se o texto da nota já não cita este número.
      if (numeros.length > 0 && !numeros.includes(trabalho.numeroOs)) return false;
      return true;
    }
    if (numeros.length > 0) return numeros.includes(trabalho.numeroOs);
    return Boolean(lancamento.trabalho?.id && lancamento.trabalho.id === trabalho.id);
  });
}

export const MENSAGEM_OS_FATURADA_NAO_EXCLUI =
  "Esta ordem de serviço já foi faturada. Exclua primeiro o lançamento em Financeiro › Contas a Receber.";

/**
 * Cliente inativo/excluído some do Contas a Receber — nesse caso permite excluir a OS
 * mesmo faturada (não há como remover o lançamento pela tela financeira).
 */
export function clienteAusenteOuInativoPermiteExcluirOsFaturada(
  cliente: { ativo?: boolean | null } | null | undefined
): boolean {
  if (!cliente) return true;
  return cliente.ativo === false;
}

export function chaveGrupoOsTrabalho(trabalho: { id: string; grupoOsId?: string | null }) {
  return trabalho.grupoOsId || trabalho.id;
}

export function trabalhosDoMesmoGrupoOs<
  T extends { id: string; grupoOsId?: string | null },
>(trabalho: T, todos: T[]): T[] {
  const chave = chaveGrupoOsTrabalho(trabalho);
  return todos.filter((t) => chaveGrupoOsTrabalho(t) === chave);
}

/** Serviço/produto/transporte do grupo com cobrança ativa em contas a receber. */
export function grupoOsEstaFaturado(
  trabalho: {
    id: string;
    numeroOs: number;
    grupoOsId?: string | null;
    clienteId?: string | null;
    cliente?: { id?: string | null } | null;
  },
  todosTrabalhos: { id: string; numeroOs: number; grupoOsId?: string | null }[],
  lancamentos: LancamentoFaturaOs[]
): boolean {
  const grupo = trabalhosDoMesmoGrupoOs(trabalho, todosTrabalhos);
  const clienteId = trabalho.clienteId || trabalho.cliente?.id || null;
  return osEstaFaturadaContasReceber(
    trabalho.numeroOs,
    grupo.map((t) => t.id),
    lancamentos,
    clienteId
  );
}
