import { parseCurrencyBr } from "@/lib/cliente-financeiro";
import { normalizarChaveStatusOs } from "@/lib/status-os";
import { STATUS_TRABALHO } from "@/lib/utils";

export type SegmentoFaturamento = "servico" | "produto" | "transporte";

export type ItemOsLinha = {
  servico: string;
  produtoId?: string;
  situacao?: string;
};

const FRETE_PREFIXO_RE = /^(frete|transporte)\s*:/i;

export function grupoOsIdOf(trabalho: { id: string; grupoOsId?: string | null }) {
  return trabalho.grupoOsId || trabalho.id;
}

/** Todas as linhas da mesma OS (serviço + produto + transporte), incluindo a linha “pai”. */
export function whereGrupoOs(trabalho: { id: string; grupoOsId?: string | null }) {
  const chave = grupoOsIdOf(trabalho);
  return {
    OR: [{ id: chave }, { grupoOsId: chave }],
  };
}

export function classificarItemOs(item: ItemOsLinha): SegmentoFaturamento {
  if (item.produtoId) return "produto";
  const servico = item.servico.trim();
  if (/^produto:/i.test(servico)) return "produto";
  if (FRETE_PREFIXO_RE.test(servico)) return "transporte";
  return "servico";
}

/** Nome do paciente fica bloqueado enquanto existir item na lista da OS. */
export function osTemServicoAdicionado(itens: readonly unknown[]) {
  return itens.length > 0;
}

/** Status gravado neste serviço. Não usa a situação de outro item da mesma OS. */
export function statusTrabalhoParaSalvar(
  itens: ItemOsLinha[],
  formSituacao?: string
): string {
  for (const item of itens) {
    if (classificarItemOs(item) !== "servico") continue;
    const situacaoBruta = item.situacao?.trim();
    if (situacaoBruta) {
      const situacao = normalizarChaveStatusOs(situacaoBruta);
      if (STATUS_TRABALHO[situacao]) return situacao;
    }
  }
  return formSituacao?.trim() || "pedido";
}

export function nomeExibicaoItemOs(item: ItemOsLinha) {
  return item.servico
    .replace(/^Produto:\s*/i, "")
    .replace(/^(frete|transporte):\s*/i, "")
    .trim();
}

export function valorLiquidoItemOs(item: {
  valor: number;
  desconto?: string;
  descontoTipo?: string;
}) {
  if (!Number.isFinite(item.valor) || item.valor <= 0.009) {
    return 0;
  }
  const descontoTexto = item.desconto || "0,00";
  const descontoValor =
    item.descontoTipo === "valor" || descontoTexto.trim().startsWith("R$")
      ? parseCurrencyBr(descontoTexto)
      : item.valor *
        (Math.min(Math.max(Number(descontoTexto.replace(",", ".") || 0), 0), 100) / 100);

  return Math.max(item.valor - descontoValor, 0);
}

export function trechoDescontoLinhaItemOs(
  item: ItemOsLinha & { desconto?: string; descontoTipo?: string; valor?: number }
) {
  if (!itemUsaCamposOdontologicos(item) || !item.desconto) return "";
  if (item.valor !== undefined && item.valor <= 0.009) return "";
  const tipo = item.descontoTipo === "valor" ? "valor" : "percentual";
  if (
    item.desconto === "0" ||
    item.desconto === "0,00" ||
    item.desconto === "R$ 0,00"
  ) {
    return "";
  }
  return ` - desc ${item.desconto} - descTipo ${tipo}`;
}

export function parseDescontoTipoLinhaItem(line: string, desconto: string) {
  const match = line.match(/ - descTipo (percentual|valor)(?: -|$)/i);
  if (match) return match[1].toLowerCase();
  return desconto.startsWith("R$") ? "valor" : "percentual";
}

/** Valor líquido de uma linha `Item adicionado:` (com desconto, se houver). */
export function valorLiquidoDeLinhaItemAdicionado(line: string): number | null {
  const match = line.match(/^Item adicionado:\s*(.*?)\s*-\s*dentes/i);
  if (!match) return null;

  const valorTexto = line.match(
    / - valor (.*?)(?: - categoria| - desc| - situação| - produtoId| - urgente| - repetição| - repeticao| - obs|$)/i
  )?.[1];
  if (!valorTexto) return null;

  const valor = parseCurrencyBr(valorTexto);
  const descontoRaw = line
    .match(
      / - desc (.*?)(?: - descTipo| - categoria| - situação| - produtoId| - urgente| - repetição| - repeticao| - obs|$)/i
    )?.[1]
    ?.trim();
  const descontoTipo = parseDescontoTipoLinhaItem(line, descontoRaw || "");
  return valorLiquidoItemOs({ valor, desconto: descontoRaw, descontoTipo });
}

/** Formato na requisição impressa: `% 5.00` ou `R$ 5,00` (referência Smart Prótese). */
export function formatarDescontoImpressaoOs(desconto?: string, descontoTipo?: string) {
  const texto = (desconto || "").trim();
  if (!texto || texto === "0" || texto === "0,00" || texto === "R$ 0,00") {
    return "% 0.00";
  }
  const tipo =
    descontoTipo === "valor" || texto.startsWith("R$") ? "valor" : "percentual";
  if (tipo === "valor") {
    const valor = parseCurrencyBr(texto);
    return `R$ ${valor.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  const numerico = texto.replace("%", "").replace(",", ".").trim();
  const pct = Number(numerico);
  if (Number.isFinite(pct)) {
    return `% ${pct.toFixed(2)}`;
  }
  if (texto.startsWith("%")) return texto;
  return `% ${texto}`;
}

export function formatarDescontoItemOs(item: ItemOsLinha & {
  desconto?: string;
  descontoTipo?: string;
}) {
  if (!itemUsaCamposOdontologicos(item)) {
    return "";
  }
  const desconto = (item.desconto || "0,00").trim();
  if (!desconto || desconto === "0" || desconto === "0,00" || desconto === "R$ 0,00") {
    return "";
  }
  return formatarDescontoImpressaoOs(desconto, item.descontoTipo);
}

export function itemUsaCamposOdontologicos(item: ItemOsLinha) {
  return classificarItemOs(item) === "servico";
}

export function itemExibeBadgeProduto(item: ItemOsLinha) {
  return classificarItemOs(item) === "produto";
}

export function itemExibeBadgeTransporte(item: ItemOsLinha) {
  return classificarItemOs(item) === "transporte";
}

export function dividirItensPorSegmento<T extends ItemOsLinha>(itens: T[]) {
  const servico: T[] = [];
  const produto: T[] = [];
  const transporte: T[] = [];
  for (const item of itens) {
    const tipo = classificarItemOs(item);
    if (tipo === "produto") produto.push(item);
    else if (tipo === "transporte") transporte.push(item);
    else servico.push(item);
  }
  return { servico, produto, transporte };
}

export function deveDividirOs<T extends ItemOsLinha>(itens: T[]) {
  const { servico, produto, transporte } = dividirItensPorSegmento(itens);
  if (servico.length > 1) return true;
  const segmentosPreenchidos = [servico, produto, transporte].filter((lista) => lista.length > 0).length;
  return segmentosPreenchidos > 1;
}

export type BlocoSalvarOs<T extends ItemOsLinha = ItemOsLinha> = {
  segmento: SegmentoFaturamento;
  itens: T[];
};

/** Um trabalho por serviço; produto e transporte permanecem em bloco único cada. */
export function planejarBlocosSalvarOs<T extends ItemOsLinha>(itens: T[]): BlocoSalvarOs<T>[] {
  const { servico, produto, transporte } = dividirItensPorSegmento(itens);
  const blocos: BlocoSalvarOs<T>[] = [];
  for (const item of servico) {
    blocos.push({ segmento: "servico", itens: [item] });
  }
  if (produto.length > 0) blocos.push({ segmento: "produto", itens: produto });
  if (transporte.length > 0) blocos.push({ segmento: "transporte", itens: transporte });
  return blocos;
}

export function tituloTrabalhoServicoItem(item: ItemOsLinha) {
  const nome = (item.servico || "").trim();
  return nome || "Serviço";
}

/** Título gravado em Trabalho.tipoProtese por segmento (nunca vazio — exigido pela API). */
export function tituloSegmentoOs(
  itens: ItemOsLinha[],
  segmento: SegmentoFaturamento,
  fallback = ""
) {
  if (segmento === "servico") {
    const primeiro = itens.find((item) => classificarItemOs(item) === "servico");
    const nome = (primeiro?.servico || fallback).trim();
    return nome || "Serviço";
  }

  if (segmento === "transporte") {
    const frete = itens.find((item) => classificarItemOs(item) === "transporte");
    const nome = frete ? nomeExibicaoItemOs(frete) : fallback.trim();
    return nome || "Transporte";
  }

  const produto = itens.find((item) => classificarItemOs(item) === "produto");
  const nome = produto ? nomeExibicaoItemOs(produto) : fallback.trim();
  if (nome) return nome;
  const qtd = itens.filter((item) => classificarItemOs(item) === "produto").length;
  return qtd > 1 ? "Produtos" : "Produto";
}

export function parseItensAdicionadosLinhas(instrucoes?: string | null) {
  return (instrucoes || "")
    .split("\n")
    .filter((line) => line.trim().startsWith("Item adicionado:"));
}

export function itemSomenteFrete(item: ItemOsLinha) {
  return classificarItemOs(item) === "transporte";
}

/** OS antiga: segmento produto com itens só de frete/transporte. */
export function trabalhoSomenteFrete(instrucoes?: string | null) {
  const linhas = parseItensAdicionadosLinhas(instrucoes);
  if (linhas.length === 0) return false;
  return linhas.every((line) => {
    const match = line.match(/^Item adicionado:\s*(.*?)\s*-\s*dentes/i);
    const servico = match?.[1]?.trim() || "";
    return itemSomenteFrete({ servico });
  });
}

export function segmentoEfetivoTrabalho(trabalho: {
  segmentoFaturamento?: string | null;
  instrucoes?: string | null;
}): SegmentoFaturamento {
  const segmento = (trabalho.segmentoFaturamento || "servico") as SegmentoFaturamento;
  if (segmento === "transporte") return "transporte";
  if (segmento === "produto" && trabalhoSomenteFrete(trabalho.instrucoes)) return "transporte";
  return segmento === "produto" ? "produto" : "servico";
}

export type BadgeSegmentoOs = "produto" | "transporte" | null;

export function badgeSegmentoOs(trabalho: {
  segmentoFaturamento?: string | null;
  instrucoes?: string | null;
}): BadgeSegmentoOs {
  const efetivo = segmentoEfetivoTrabalho(trabalho);
  if (efetivo === "produto") return "produto";
  if (efetivo === "transporte") return "transporte";
  return null;
}

export function rotuloSegmentoOs(trabalho: {
  segmentoFaturamento?: string | null;
  instrucoes?: string | null;
}) {
  const badge = badgeSegmentoOs(trabalho);
  if (badge === "transporte") return "Transporte";
  if (badge === "produto") return "Produto";
  return "Serviço";
}

/** Situação exibida na listagem (controle) — Produto/Transporte ou status de produção. */
export function situacaoExibicaoTrabalho(
  trabalho: {
    segmentoFaturamento?: string | null;
    instrucoes?: string | null;
    status: string;
  },
  _primeiroItem?: ItemOsLinha | null
): { kind: "produto" | "transporte" | "status"; status: string } {
  void _primeiroItem;
  const badge = badgeSegmentoOs(trabalho);
  if (badge === "produto") return { kind: "produto", status: trabalho.status };
  if (badge === "transporte") return { kind: "transporte", status: trabalho.status };
  return { kind: "status", status: trabalho.status };
}

export function trabalhoEhProdutoOuTransporte(
  trabalho: {
    segmentoFaturamento?: string | null;
    instrucoes?: string | null;
  },
  _primeiroItem?: ItemOsLinha | null
) {
  void _primeiroItem;
  const efetivo = segmentoEfetivoTrabalho(trabalho);
  return efetivo === "produto" || efetivo === "transporte";
}

/** Itens das instruções que pertencem ao segmento do registro (serviço/produto/transporte). */
export function filtrarItensPorSegmentoTrabalho<
  T extends { servico: string; produtoId?: string },
>(itens: T[], trabalho: { segmentoFaturamento?: string | null; instrucoes?: string | null }) {
  const segmento = segmentoEfetivoTrabalho(trabalho);
  return itens.filter((item) => classificarItemOs(item) === segmento);
}

/** Ficha de OS sem linha de serviço odontológico (só produto/transporte ou ficha vazia). */
export function trabalhoEhFichaSemServico(trabalho: {
  tipoProtese?: string | null;
  instrucoes?: string | null;
  segmentoFaturamento?: string | null;
}) {
  if (segmentoEfetivoTrabalho(trabalho) !== "servico") return false;
  const linhas = parseItensAdicionadosLinhas(trabalho.instrucoes);
  if (linhas.length === 0) {
    const nome = (trabalho.tipoProtese || "").trim();
    return !nome || /^serviço$/i.test(nome) || /^novo serviço$/i.test(nome);
  }
  return linhas.every((line) => {
    const match = line.match(/^Item adicionado:\s*(.*?)\s*-\s*dentes/i);
    const servico = match?.[1]?.trim() || "";
    return classificarItemOs({ servico }) !== "servico";
  });
}

export function editIdPreferidoGrupo(
  grupo: Array<{ id: string; segmentoFaturamento?: string | null }>
) {
  return (
    grupo.find((t) => (t.segmentoFaturamento || "servico") === "servico")?.id ||
    grupo[0]?.id
  );
}

export function filtrarTrabalhoPorSituacaoFaturamento(
  trabalho: { segmentoFaturamento?: string | null; instrucoes?: string | null; status: string },
  situacaoOs: string
) {
  const efetivo = segmentoEfetivoTrabalho(trabalho);
  if (situacaoOs === "produto") return efetivo === "produto";
  if (situacaoOs === "transporte") return efetivo === "transporte";
  return efetivo === "servico" && trabalho.status === situacaoOs;
}

/** Registros de serviço da mesma OS (numeroOs) — vários serviços no mesmo protocolo. */
export function servicosMesmaOs<
  T extends { numeroOs: number; segmentoFaturamento?: string | null; instrucoes?: string | null },
>(trabalhos: T[], numeroOs: number) {
  return trabalhos.filter(
    (trabalho) =>
      trabalho.numeroOs === numeroOs && segmentoEfetivoTrabalho(trabalho) === "servico"
  );
}

/** Segmentos produto da mesma OS (numeroOs), exceto frete legado no segmento produto. */
export function produtosMesmaOs<T extends { numeroOs: number; segmentoFaturamento?: string | null; instrucoes?: string | null }>(
  trabalhos: T[],
  numeroOs: number
) {
  return trabalhos.filter(
    (trabalho) =>
      trabalho.numeroOs === numeroOs && segmentoEfetivoTrabalho(trabalho) === "produto"
  );
}

/** Segmentos transporte da mesma OS (numeroOs), incluindo legado produto+só frete. */
export function transportesMesmaOs<T extends { numeroOs: number; segmentoFaturamento?: string | null; instrucoes?: string | null }>(
  trabalhos: T[],
  numeroOs: number
) {
  return trabalhos.filter(
    (trabalho) =>
      trabalho.numeroOs === numeroOs && segmentoEfetivoTrabalho(trabalho) === "transporte"
  );
}

/** Produto e transporte vinculados ao serviço da mesma OS. */
export function segmentosCobraveisMesmaOs<T extends { numeroOs: number; segmentoFaturamento?: string | null; instrucoes?: string | null }>(
  trabalhos: T[],
  numeroOs: number
) {
  return [...produtosMesmaOs(trabalhos, numeroOs), ...transportesMesmaOs(trabalhos, numeroOs)];
}

export function servicoFinalizadoParaCobranca(status: string) {
  return status === "finalizado" || status === "entregue";
}

/** Situação no Lançar Receita que deve listar produto e transporte da mesma OS. */
export function situacaoReceitaVinculaProdutoTransporte(situacaoOs: string) {
  return servicoFinalizadoParaCobranca(situacaoOs);
}

type TrabalhoCobrancaParcial = {
  id: string;
  numeroOs: number;
  status: string;
  segmentoFaturamento?: string | null;
  instrucoes?: string | null;
};

/** Produto e transporte só entram na cobrança quando todo serviço da OS já finalizou ou já foi faturado. */
export function osLiberadaParaCobrarComplementos<T extends TrabalhoCobrancaParcial>(
  trabalhos: T[],
  numeroOs: number,
  estaFaturado: (trabalho: T) => boolean
) {
  const servicos = trabalhos.filter(
    (trabalho) =>
      trabalho.numeroOs === numeroOs && segmentoEfetivoTrabalho(trabalho) === "servico"
  );
  if (servicos.length === 0) return false;
  return servicos.every(
    (servico) => servicoFinalizadoParaCobranca(servico.status) || estaFaturado(servico)
  );
}

/**
 * Não faturados: só o serviço já finalizado entra no valor.
 * Serviço em outra etapa espera finalizar. Produto e transporte esperam os serviços da OS.
 */
export function listarTrabalhosNaoFaturados<T extends TrabalhoCobrancaParcial>(
  trabalhos: T[],
  estaFaturado: (trabalho: T) => boolean
): T[] {
  const incluidos = new Map<string, T>();
  for (const trabalho of trabalhos) {
    if (estaFaturado(trabalho)) continue;
    const segmento = segmentoEfetivoTrabalho(trabalho);
    if (segmento === "servico") {
      if (!servicoFinalizadoParaCobranca(trabalho.status)) continue;
      incluidos.set(trabalho.id, trabalho);
      continue;
    }
    if (!osLiberadaParaCobrarComplementos(trabalhos, trabalho.numeroOs, estaFaturado)) {
      continue;
    }
    incluidos.set(trabalho.id, trabalho);
  }

  return Array.from(incluidos.values());
}

export type LinhaItemNaoFaturado<T> = {
  id: string;
  trabalho: T;
  servico: string;
  qtd: string;
  dentes: string;
  cor: string;
  valor: number;
  segmento: SegmentoFaturamento;
};

function parseItemAdicionadoLinha(
  line: string,
  trabalho: { tipoProtese?: string | null; dentes?: string | null; cor?: string | null }
) {
  const match = line.match(
    /^Item adicionado:\s*(.*?)\s*-\s*dentes\s*(.*?)\s*-\s*cor\s*(.*?)\s*-\s*qtd\s*(.*?)\s*-\s*valor\s*(.*)$/i
  );
  if (!match) return null;

  const servicoRaw = match[1]?.trim() || trabalho.tipoProtese || "—";
  const produtoId = line
    .match(/ - produtoId (.*?)(?: - urgente| - repetição| - repeticao| - obs|$)/i)?.[1]
    ?.trim();
  const segmento = classificarItemOs({
    servico: servicoRaw,
    produtoId: produtoId || undefined,
  });
  const valorLinha = valorLiquidoDeLinhaItemAdicionado(line) ?? 0;

  return {
    servico: nomeExibicaoItemOs({ servico: servicoRaw }) || servicoRaw,
    dentes: match[2]?.trim() || trabalho.dentes || "",
    cor: match[3]?.trim() || trabalho.cor || "",
    qtd: match[4]?.trim() || "1",
    valor: valorLinha,
    segmento,
  };
}

/** Uma linha por item (serviço/produto/transporte), como no controle de produção. */
export function expandirTrabalhosNaoFaturadosLinhas<
  T extends {
    id: string;
    numeroOs: number;
    tipoProtese: string;
    status: string;
    dentes?: string | null;
    cor?: string | null;
    valor?: number;
    instrucoes?: string | null;
    segmentoFaturamento?: string | null;
  },
>(trabalhos: T[]): LinhaItemNaoFaturado<T>[] {
  const linhas: LinhaItemNaoFaturado<T>[] = [];

  for (const trabalho of trabalhos) {
    const segmentoTrabalho = segmentoEfetivoTrabalho(trabalho);
    const itens = parseItensAdicionadosLinhas(trabalho.instrucoes)
      .map((line) => parseItemAdicionadoLinha(line, trabalho))
      .filter(
        (item): item is NonNullable<ReturnType<typeof parseItemAdicionadoLinha>> =>
          item !== null && item.segmento === segmentoTrabalho
      );

    if (itens.length === 0) {
      linhas.push({
        id: trabalho.id,
        trabalho,
        servico: trabalho.tipoProtese,
        qtd: "1",
        dentes: trabalho.dentes || "",
        cor: trabalho.cor || "",
        valor: Number(trabalho.valor) || 0,
        segmento: segmentoTrabalho,
      });
      continue;
    }

    itens.forEach((item, idx) => {
      linhas.push({
        id: `${trabalho.id}:${idx}`,
        trabalho,
        servico: item.servico,
        qtd: item.qtd,
        dentes: item.dentes,
        cor: item.cor,
        valor: item.valor,
        segmento: item.segmento,
      });
    });
  }

  return linhas.sort((a, b) => {
    if (a.trabalho.numeroOs !== b.trabalho.numeroOs) {
      return a.trabalho.numeroOs - b.trabalho.numeroOs;
    }
    const ordemSegmento =
      ORDEM_SEGMENTO_FATURAMENTO[a.segmento] - ORDEM_SEGMENTO_FATURAMENTO[b.segmento];
    if (ordemSegmento !== 0) return ordemSegmento;
    return a.servico.localeCompare(b.servico, "pt-BR");
  });
}

export type ContagemSegmentosOs = {
  servicos: number;
  produtos: number;
  transportes: number;
};

/** Conta itens da OS (serviço, produto, transporte) somando linhas de todos os registros do mesmo número. */
export function contagemItensOsPorSegmento<
  T extends {
    numeroOs: number;
    tipoProtese?: string | null;
    segmentoFaturamento?: string | null;
    instrucoes?: string | null;
  },
>(trabalhos: T[], numeroOs: number): ContagemSegmentosOs {
  const contagem: ContagemSegmentosOs = { servicos: 0, produtos: 0, transportes: 0 };
  const registros = trabalhos.filter((t) => t.numeroOs === numeroOs);
  if (!registros.length) return contagem;

  for (const trabalho of registros) {
    const linhas = parseItensAdicionadosLinhas(trabalho.instrucoes);
    if (linhas.length === 0) {
      const segmento = segmentoEfetivoTrabalho(trabalho);
      if (segmento === "servico") contagem.servicos += 1;
      else if (segmento === "produto") contagem.produtos += 1;
      else contagem.transportes += 1;
      continue;
    }

    for (const line of linhas) {
      const match = line.match(/^Item adicionado:\s*(.*?)\s*-\s*dentes/i);
      const servico = match?.[1]?.trim() || trabalho.tipoProtese || "";
      const produtoId = line
        .match(/ - produtoId (.*?)(?: - urgente| - repetição| - repeticao| - obs|$)/i)?.[1]
        ?.trim();
      const segmento = classificarItemOs({ servico, produtoId: produtoId || undefined });
      if (segmento === "servico") contagem.servicos += 1;
      else if (segmento === "produto") contagem.produtos += 1;
      else contagem.transportes += 1;
    }
  }

  return contagem;
}

export function rotuloContagemSegmentosOs(contagem: ContagemSegmentosOs) {
  const partes: string[] = [];
  if (contagem.servicos > 0) partes.push(`${contagem.servicos} serv.`);
  if (contagem.produtos > 0) partes.push(`${contagem.produtos} prod.`);
  if (contagem.transportes > 0) partes.push(`${contagem.transportes} transp.`);
  return partes.length ? partes.join(" · ") : "—";
}

/** OS com mais de um segmento (serviço, produto e/ou transporte). */
export type RegistroGrupoOs = {
  id: string;
  segmentoFaturamento?: string | null;
  instrucoes?: string | null;
  tipoProtese?: string | null;
};

function nomeServicoItemParaMatch(item: ItemOsLinha) {
  return nomeExibicaoItemOs(item) || item.servico.trim();
}

/** Localiza o trabalho de serviço do grupo que corresponde a um item (vários serviços na mesma OS). */
export function buscarRegistroGrupoItemServico(
  registros: RegistroGrupoOs[],
  item: ItemOsLinha,
  idsUsados: Set<string>
): { reg?: RegistroGrupoOs; migrarSegmento?: SegmentoFaturamento } {
  const disponiveis = registros.filter((r) => !idsUsados.has(r.id));
  const alvo = nomeServicoItemParaMatch(item).toLowerCase();

  for (const reg of disponiveis) {
    if (segmentoEfetivoTrabalho(reg) !== "servico") continue;
    const titulo = (reg.tipoProtese || "").trim().toLowerCase();
    if (titulo && titulo === alvo) return { reg };

    const linhas = parseItensAdicionadosLinhas(reg.instrucoes);
    if (linhas.length === 1) {
      const match = linhas[0].match(/^Item adicionado:\s*(.*?)\s*-\s*dentes/i);
      const nomeLinha = (match?.[1]?.trim() || "").toLowerCase();
      const nomeExib = nomeExibicaoItemOs({ servico: nomeLinha }).toLowerCase();
      if (nomeExib && nomeExib === alvo) return { reg };
    }
  }

  const servicosDisp = disponiveis.filter((r) => segmentoEfetivoTrabalho(r) === "servico");
  if (servicosDisp.length === 1) return { reg: servicosDisp[0] };

  return {};
}

export function buscarRegistroParaBlocoSalvar(
  registros: RegistroGrupoOs[],
  bloco: BlocoSalvarOs,
  idsUsados: Set<string>
): { reg?: RegistroGrupoOs; migrarSegmento?: SegmentoFaturamento } {
  if (bloco.segmento === "servico" && bloco.itens.length === 1) {
    return buscarRegistroGrupoItemServico(registros, bloco.itens[0], idsUsados);
  }
  return buscarRegistroGrupoSegmento(registros, bloco.segmento, idsUsados);
}

/** Localiza o trabalho do grupo para gravar um segmento (inclui legado produto+só frete). */
export function buscarRegistroGrupoSegmento(
  registros: RegistroGrupoOs[],
  segmento: SegmentoFaturamento,
  idsUsados: Set<string>
): { reg?: RegistroGrupoOs; migrarSegmento?: SegmentoFaturamento } {
  const disponiveis = registros.filter((r) => !idsUsados.has(r.id));
  const porEfetivo = disponiveis.find((r) => segmentoEfetivoTrabalho(r) === segmento);
  if (porEfetivo) {
    const raw = (porEfetivo.segmentoFaturamento || "servico") as SegmentoFaturamento;
    const migrar = raw !== segmento ? segmento : undefined;
    return { reg: porEfetivo, migrarSegmento: migrar };
  }

  if (segmento === "transporte") {
    const legadoFrete = disponiveis.find(
      (r) =>
        (r.segmentoFaturamento || "servico") === "produto" &&
        segmentoEfetivoTrabalho(r) === "transporte"
    );
    if (legadoFrete) {
      return { reg: legadoFrete, migrarSegmento: "transporte" };
    }
  }

  if (segmento === "servico") {
    const servico = disponiveis.find((r) => (r.segmentoFaturamento || "servico") === "servico");
    if (servico) return { reg: servico };
  }

  return {};
}

export const ORDEM_SALVAR_SEGMENTOS_OS: SegmentoFaturamento[] = [
  "servico",
  "transporte",
  "produto",
];

export function grupoOsTemMultiplosSegmentos<
  T extends {
    segmentoFaturamento?: string | null;
    instrucoes?: string | null;
  },
>(grupo: T[]) {
  const segmentos = new Set(grupo.map((trabalho) => segmentoEfetivoTrabalho(trabalho)));
  return segmentos.size > 1;
}

export function trabalhosDoMesmoGrupoOsId<
  T extends { id: string; grupoOsId?: string | null },
>(trabalho: T, todos: T[]) {
  const chave = grupoOsIdOf(trabalho);
  return todos.filter((t) => grupoOsIdOf(t) === chave);
}

export function grupoOsTemProdutoOuTransporte<
  T extends {
    segmentoFaturamento?: string | null;
    instrucoes?: string | null;
  },
>(grupo: T[]) {
  return grupo.some((t) => segmentoEfetivoTrabalho(t) !== "servico");
}

export function linhaServicoDoGrupoOs<
  T extends {
    segmentoFaturamento?: string | null;
    instrucoes?: string | null;
  },
>(grupo: T[]) {
  return grupo.find((t) => segmentoEfetivoTrabalho(t) === "servico");
}

/** Todos os registros de serviço do mesmo grupo (vários serviços na mesma OS). */
export function linhasServicoDoGrupoOs<
  T extends {
    segmentoFaturamento?: string | null;
    instrucoes?: string | null;
  },
>(grupo: T[]) {
  return grupo.filter((t) => segmentoEfetivoTrabalho(t) === "servico");
}

type TrabalhoServicoPrincipalOs = {
  id: string;
  numeroOs: number;
  grupoOsId?: string | null;
  createdAt?: Date | string;
  segmentoFaturamento?: string | null;
  instrucoes?: string | null;
};

function chaveOsNotificacao(trabalho: TrabalhoServicoPrincipalOs) {
  if (Number.isFinite(trabalho.numeroOs) && trabalho.numeroOs > 0) {
    return `os-${trabalho.numeroOs}`;
  }
  return trabalho.grupoOsId?.trim() || trabalho.id;
}

function tempoCriacaoTrabalho(trabalho: TrabalhoServicoPrincipalOs) {
  if (!trabalho.createdAt) return Number.POSITIVE_INFINITY;
  const ms = new Date(trabalho.createdAt).getTime();
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
}

/** Serviço principal do protocolo: linha-pai (id = grupoOsId) ou o serviço mais antigo. */
export function escolherServicoPrincipalOs<T extends TrabalhoServicoPrincipalOs>(
  grupo: T[]
): T {
  const servicos = linhasServicoDoGrupoOs(grupo);
  const lista = servicos.length ? servicos : grupo;
  const raiz = lista.find((t) => t.grupoOsId && t.id === t.grupoOsId);
  if (raiz) return raiz;
  return [...lista].sort((a, b) => tempoCriacaoTrabalho(a) - tempoCriacaoTrabalho(b))[0];
}

/**
 * Uma linha por OS quando há vários serviços cadastrados no mesmo protocolo.
 * Usado nas notificações de prazo para avisar só o serviço principal.
 */
export function filtrarServicoPrincipalPorOs<T extends TrabalhoServicoPrincipalOs>(
  trabalhos: T[]
): T[] {
  const grupos = new Map<string, T[]>();
  for (const trabalho of trabalhos) {
    if (segmentoEfetivoTrabalho(trabalho) !== "servico") continue;
    const chave = chaveOsNotificacao(trabalho);
    const lista = grupos.get(chave) || [];
    lista.push(trabalho);
    grupos.set(chave, lista);
  }
  return Array.from(grupos.values()).map((grupo) => escolherServicoPrincipalOs(grupo));
}

type TrabalhoContagemItensOs = {
  numeroOs: number;
  tipoProtese?: string | null;
  segmentoFaturamento?: string | null;
  instrucoes?: string | null;
};

/** OS com mais de um item imprimível (vários serviços, segmentos ou linhas de item). */
export function osTemMultiplosItensImpressao<T extends TrabalhoContagemItensOs>(
  trabalhos: T[],
  numeroOs: number
): boolean {
  const registros = trabalhos.filter((trabalho) => trabalho.numeroOs === numeroOs);
  if (!registros.length) return false;
  if (grupoOsTemMultiplosSegmentos(registros)) return true;
  if (linhasServicoDoGrupoOs(registros).length > 1) return true;

  const contagem = contagemItensOsPorSegmento(trabalhos, numeroOs);
  return contagem.servicos + contagem.produtos + contagem.transportes > 1;
}

type FiltrosControleProducao = {
  filtroProdutos: boolean;
  filtroFichasSemServicos: boolean;
};

/** Visibilidade de uma linha na listagem do Controle de Produção. */
export function deveExibirTrabalhoNoControleProducao<
  T extends {
    tipoProtese?: string | null;
    instrucoes?: string | null;
    segmentoFaturamento?: string | null;
  },
>(
  trabalho: T,
  grupo: T[],
  filtros: FiltrosControleProducao,
  primeiroItem?: ItemOsLinha
) {
  if (trabalhoEhProdutoOuTransporte(trabalho, primeiroItem)) {
    return filtros.filtroProdutos;
  }
  if (trabalhoEhFichaSemServico(trabalho)) {
    if (filtros.filtroFichasSemServicos) return true;
    if (grupoOsTemProdutoOuTransporte(grupo)) return true;
    return false;
  }
  return true;
}

/**
 * Garante a linha de serviço na listagem quando o grupo tem produto/transporte
 * (ex.: produto criado antes do serviço ou ficha de serviço ainda vazia).
 */
export function expandirControleProducaoComServicoDoGrupo<
  T extends {
    id: string;
    grupoOsId?: string | null;
    tipoProtese?: string | null;
    instrucoes?: string | null;
    segmentoFaturamento?: string | null;
  },
>(lista: T[], todosTrabalhos: T[], filtros: FiltrosControleProducao): T[] {
  const porGrupo = new Map<string, T[]>();
  for (const t of todosTrabalhos) {
    const chave = grupoOsIdOf(t);
    const arr = porGrupo.get(chave);
    if (arr) arr.push(t);
    else porGrupo.set(chave, [t]);
  }

  const ids = new Set(lista.map((t) => t.id));
  const extras: T[] = [];

  for (const trabalho of lista) {
    if (segmentoEfetivoTrabalho(trabalho) === "servico") continue;
    const grupo = porGrupo.get(grupoOsIdOf(trabalho)) ?? [];
    for (const servico of linhasServicoDoGrupoOs(grupo)) {
      if (ids.has(servico.id)) continue;
      if (!deveExibirTrabalhoNoControleProducao(servico, grupo, filtros)) continue;
      extras.push(servico);
      ids.add(servico.id);
    }
  }

  if (!extras.length) return lista;
  return [...lista, ...extras];
}

export const ORDEM_SEGMENTO_FATURAMENTO: Record<SegmentoFaturamento, number> = {
  servico: 0,
  produto: 1,
  transporte: 2,
};
