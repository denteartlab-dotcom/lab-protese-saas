import {
  nomeEtapaSemSetor,
  prazoVencimentoEtapaOs,
  type EtapaCadastro,
} from "@/lib/etapas-os";
import { colaboradorEstaExcluido } from "@/lib/colaboradores-listagem";
import { readStorage, writeStorage } from "@/lib/persisted-storage";
import { armazenamentoLaboratorioSomenteLeitura } from "@/lib/armazenamento-laboratorio";

export const TABELA_PRECOS_STORAGE_KEY = "labProteseTabelaPrecos";
export const TABELA_PRECOS_EVENT = "labProteseTabelaPrecosAtualizada";

const TABELAS_PADRAO = ["Tabela Principal"];

/** Estado inicial de tabela de preços para laboratórios novos (sem serviços cadastrados). */
export const TABELA_PRECOS_VAZIA: DadosTabelaPrecosStorage = {
  tabela: "Tabela Principal",
  tabelas: [...TABELAS_PADRAO],
  categoriasPorTabela: { "Tabela Principal": [] },
};

type DadosTabelaPrecosStorage = {
  tabela?: string;
  tabelas?: string[];
  categoriasPorTabela?: Record<string, CategoriaTabelaPrecoOs[]>;
};

export type TipoItemTabelaPrecoOs = "servico" | "produto" | "transporte";

export type EtapaServicoTabelaPrecoOs = {
  id?: string;
  nome: string;
  qtd?: string;
  valorHora?: string;
};

export type ComissaoColaboradorServicoOs = {
  id?: string;
  nome: string;
  valor?: string;
  valorRepeticao?: string;
  padrao?: string;
};

export type ItemCustoServicoTabelaPrecoOs = {
  id: string;
  produtoId: string;
  nome: string;
  qtd: string;
  valorUnitario: string;
};

export type ServicoTabelaPrecoOs = {
  id: string;
  nome: string;
  valor: number;
  prazo?: string;
  prazoDentista?: string;
  /** manual | dente | arcada | arcada_par — ver tipo-cobranca-servico */
  tipoCobranca?: string;
  tipo?: TipoItemTabelaPrecoOs;
  produtoId?: string;
  oculto?: boolean;
  excluido?: boolean;
  /** Produtos do estoque vinculados ao custo do serviço */
  itensCusto?: ItemCustoServicoTabelaPrecoOs[];
  /** Linhas da aba Etapas do serviço na tabela de preços */
  etapas?: EtapaServicoTabelaPrecoOs[];
  opcoesEtapas?: string[];
  comissoesColaboradores?: ComissaoColaboradorServicoOs[];
  comissoesTerceirizados?: ComissaoColaboradorServicoOs[];
};

export type ProdutoOpcaoOs = {
  id: string;
  nome: string;
  valor: number;
  produtoId?: string;
};

export type ColaboradorComissaoOsForm = {
  nome: string;
  comissao: string;
  etapa: string;
};

export type TerceirizadoComissaoOsForm = {
  nome: string;
  servico: string;
  custo: string;
};

export function etapaCadastradaNoServico(
  servico: ServicoTabelaPrecoOs | undefined,
  nomeEtapa: string
) {
  if (!servico?.etapas?.length || !nomeEtapa.trim()) return undefined;
  const norm = normalizarTextoTabela(nomeEtapa);
  return servico.etapas.find((etapa) => normalizarTextoTabela(etapa.nome) === norm);
}

function parseValorMonetarioTabela(value?: string | null) {
  return (
    Number(
      String(value || "0")
        .replace(/[^\d,.-]/g, "")
        .replace(/\./g, "")
        .replace(",", ".")
    ) || 0
  );
}

export function quantidadeEtapaServico(etapa?: EtapaServicoTabelaPrecoOs | null) {
  const raw = etapa?.qtd?.trim() || "1";
  const match = raw.match(/(\d+(?:[.,]\d+)?)/);
  return match ? Number(match[1].replace(",", ".")) : 1;
}

/** Valor da etapa cadastrado na tabela de preços (qtd × valor da etapa). */
export function valorMonetarioEtapaServico(
  servico: ServicoTabelaPrecoOs | undefined,
  nomeEtapa: string
) {
  const etapa = etapaCadastradaNoServico(servico, nomeEtapa);
  if (!etapa) return 0;
  return parseValorMonetarioTabela(etapa.valorHora) * quantidadeEtapaServico(etapa);
}

export function montarPrazoEtapaOs(data: string, hora: string) {
  const horaFmt = (hora || "00:00").trim() || "00:00";
  const dataFmt = data.trim();
  if (!dataFmt) return horaFmt;
  return `${dataFmt} ${horaFmt}`.trim();
}

export type EtapaOsLinhaVazia = {
  nome: string;
  setor: string;
  responsavel: string;
  prazo: string;
  observacao: string;
  comissaoReais?: string;
};

export type EtapasFormParaItemServicoOpts = {
  /** Ao salvar: só etapas com prazo, responsável ou observação (não gera linhas vazias). */
  somentePreenchidasNoForm?: boolean;
};

/** Etapa escolhida/preenchida pelo usuário (nome no select já conta; não gera linhas vazias sem nome). */
export function etapaOsTemConteudoParaSalvar(etapa: EtapaOsLinhaVazia) {
  return Boolean(etapa.nome.trim());
}

export type CategoriaTabelaPrecoOs = {
  id: string;
  nome: string;
  servicos: ServicoTabelaPrecoOs[];
  /** Definido ao cadastrar o primeiro item (+ Serviço, + Produto ou + Transporte). */
  tipo?: TipoItemTabelaPrecoOs;
};

export function normalizarTextoTabela(value: string) {
  return value.trim().toLowerCase();
}

export function encontrarCategoriaTabela(
  categorias: CategoriaTabelaPrecoOs[],
  referencia: string
) {
  if (!referencia) return undefined;
  const norm = normalizarTextoTabela(referencia);
  return categorias.find(
    (categoria) =>
      categoria.id === referencia || normalizarTextoTabela(categoria.nome) === norm
  );
}

export function servicosDaCategoriaTabela(
  categorias: CategoriaTabelaPrecoOs[],
  categoriaRef: string
) {
  return encontrarCategoriaTabela(categorias, categoriaRef)?.servicos || [];
}

export function itemVisivelNaOs(item: ServicoTabelaPrecoOs) {
  return !item.excluido && !item.oculto;
}

/** Itens da tabela de preços exibidos no select Serviço da OS (produtos vão na aba Produtos). */
export function servicosSelecionaveisNaOs(servicos: ServicoTabelaPrecoOs[]) {
  return servicos.filter((item) => {
    if (!itemVisivelNaOs(item)) return false;
    const tipo = item.tipo || "servico";
    return tipo === "servico" || tipo === "transporte";
  });
}

export function produtosVisiveisNaOs(servicos: ServicoTabelaPrecoOs[]) {
  return servicos.filter(
    (item) => itemVisivelNaOs(item) && (item.tipo || "servico") === "produto"
  );
}

export type TipoCampoItemOs = "servico" | "produto" | "transporte";

export const CATEGORIA_ESCALA_OS = "DENTES";

/** Tipo homogêneo da categoria (serviço, produto ou transporte). */
export function tipoDominanteCategoriaOs(
  categoria?: CategoriaTabelaPrecoOs | null
): TipoCampoItemOs | null {
  if (categoria?.tipo) return categoria.tipo;
  if (categoria && categoriaEhEscalaDentesOs(categoria)) return "produto";
  if (!categoria?.servicos?.length) return null;
  const visiveis = categoria.servicos.filter(itemVisivelNaOs);
  if (!visiveis.length) return null;
  const tipos = new Set(
    visiveis.map((item) => (item.tipo || (item.produtoId ? "produto" : "servico")) as TipoCampoItemOs)
  );
  if (tipos.has("servico")) return "servico";
  if (tipos.has("produto")) return "produto";
  if (tipos.has("transporte")) return "transporte";
  return (visiveis[0].tipo || "servico") as TipoCampoItemOs;
}

export function categoriaEhEscalaDentesOs(categoria: CategoriaTabelaPrecoOs) {
  return (
    normalizarTextoTabela(categoria.nome) ===
    normalizarTextoTabela(CATEGORIA_ESCALA_OS)
  );
}

/** Categoria criada com + Produto na tabela de preços (inclui DENTES). */
export function categoriaEhDeProdutosOs(categoria: CategoriaTabelaPrecoOs) {
  return tipoDominanteCategoriaOs(categoria) === "produto";
}

/** Produtos visíveis de uma categoria para a aba Produtos da OS. */
export function produtosDaCategoriaNaOs(categoria: CategoriaTabelaPrecoOs) {
  const servicos = categoria.servicos || [];
  if (tipoDominanteCategoriaOs(categoria) === "produto") {
    return servicos.filter(itemVisivelNaOs);
  }
  return produtosVisiveisNaOs(servicos);
}

/** Itens exibidos no select principal da OS conforme o tipo da categoria. */
export function itensSelecionaveisCategoriaNaOs(
  categoria?: CategoriaTabelaPrecoOs | null
): ServicoTabelaPrecoOs[] {
  if (!categoria) return [];
  const tipo = tipoDominanteCategoriaOs(categoria);
  const servicos = categoria.servicos || [];
  if (tipo === "produto") return produtosVisiveisNaOs(servicos);
  if (tipo === "transporte") {
    return servicos.filter(
      (item) => itemVisivelNaOs(item) && (item.tipo || "servico") === "transporte"
    );
  }
  return servicos.filter(
    (item) => itemVisivelNaOs(item) && (item.tipo || "servico") === "servico"
  );
}

export function rotulosCampoItemOs(tipo: TipoCampoItemOs | null) {
  if (tipo === "produto") {
    return {
      secao: "Produto",
      item: "Produto",
      total: "Total Produto",
      placeholder: "Selecione um Produto",
      vazio: "Nenhum produto nesta categoria",
    };
  }
  if (tipo === "transporte") {
    return {
      secao: "Transporte",
      item: "Transporte",
      total: "Total Transporte",
      placeholder: "Selecione um Transporte",
      vazio: "Nenhum transporte nesta categoria",
    };
  }
  return {
    secao: "Serviço",
    item: "Serviço",
    total: "Total Serviço",
    placeholder: "Selecione um Serviço",
    vazio: "Nenhum serviço nesta categoria",
  };
}

export function buscarItemNaCategoriaTabela(
  categorias: CategoriaTabelaPrecoOs[],
  categoriaRef: string,
  nomeOuId: string
) {
  if (!nomeOuId) return undefined;
  const norm = normalizarTextoTabela(nomeOuId);
  const categoria = encontrarCategoriaTabela(categorias, categoriaRef);
  const lista = categoria?.servicos || [];
  const encontrado = lista.find(
    (item) => item.id === nomeOuId || normalizarTextoTabela(item.nome) === norm
  );
  if (encontrado) return encontrado;
  return buscarServicoNaTabela(categorias, nomeOuId);
}

/** Categorias do select Categoria na OS — só serviço e transporte (produtos ficam na aba Produtos / escala DENTES). */
export function categoriasSelecionaveisNaOs(categorias: CategoriaTabelaPrecoOs[]) {
  return categorias.filter((categoria) => {
    const tipo = tipoDominanteCategoriaOs(categoria);
    if (tipo === "produto") return false;
    const servicos = categoria.servicos || [];
    return servicosSelecionaveisNaOs(servicos).length > 0;
  });
}

/** Nomes das etapas cadastradas nas linhas do serviço (aba Etapas na tabela de preços). */
export function nomesEtapasCadastradasNoServico(
  servico?: ServicoTabelaPrecoOs | null
): string[] {
  const dasLinhas = (servico?.etapas || [])
    .map((etapa) => etapa.nome?.trim())
    .filter(Boolean) as string[];
  return [...new Set(dasLinhas)];
}

/** Serviço tem etapas cadastradas na aba Etapas da tabela de preços. */
export function servicoTemEtapasNaTabela(servico?: ServicoTabelaPrecoOs | null) {
  return nomesEtapasCadastradasNoServico(servico).length > 0;
}

export function itemEhProdutoNaTabela(item: ServicoTabelaPrecoOs) {
  return (item.tipo || "servico") === "produto";
}

export function encontrarCategoriaEscalaOs(categorias: CategoriaTabelaPrecoOs[]) {
  return categorias.find(
    (categoria) =>
      normalizarTextoTabela(categoria.nome) ===
      normalizarTextoTabela(CATEGORIA_ESCALA_OS)
  );
}

/** Produtos visíveis da coluna/categoria DENTES na tabela de preços. */
export function produtosEscalaOs(categorias: CategoriaTabelaPrecoOs[]) {
  const categoria = encontrarCategoriaEscalaOs(categorias);
  if (!categoria) return [];
  return produtosVisiveisNaOs(categoria.servicos || []);
}

/** Retorna o nome se existir na categoria DENTES; caso contrário, string vazia. */
export function normalizarEscalaOs(categorias: CategoriaTabelaPrecoOs[], nome?: string | null) {
  const texto = nome?.trim() || "";
  if (!texto) return "";
  const norm = normalizarTextoTabela(texto);
  const produto = produtosEscalaOs(categorias).find(
    (item) => normalizarTextoTabela(item.nome) === norm
  );
  return produto?.nome || "";
}

/** Marca produto da categoria DENTES como excluído na tabela de preços. */
export function excluirProdutoEscalaOs(
  nomeTabela: string,
  produtoId: string
): boolean {
  if (typeof window === "undefined" || !produtoId) return false;
  const saved = readStorage<DadosTabelaPrecosStorage | null>(
    TABELA_PRECOS_STORAGE_KEY,
    null
  );
  if (!saved?.categoriasPorTabela) return false;

  let alterou = false;
  const categoriasPorTabela = Object.fromEntries(
    Object.entries(saved.categoriasPorTabela).map(([tabela, categorias]) => {
      if (tabela !== nomeTabela) return [tabela, categorias];
      const proximas = categorias.map((categoria) => {
        if (
          normalizarTextoTabela(categoria.nome) !==
          normalizarTextoTabela(CATEGORIA_ESCALA_OS)
        ) {
          return categoria;
        }
        const servicos = (categoria.servicos || []).map((item) => {
          if (item.id !== produtoId) return item;
          alterou = true;
          return { ...item, excluido: true };
        });
        return { ...categoria, servicos };
      });
      return [tabela, proximas];
    })
  );

  if (!alterou) return false;

  const payload: DadosTabelaPrecosStorage = {
    ...saved,
    categoriasPorTabela,
  };
  writeStorage(TABELA_PRECOS_STORAGE_KEY, payload);
  void sincronizarTabelaPrecosServidor(payload);
  return true;
}

/** Inclui produto na categoria DENTES da tabela de preços (cria a categoria se não existir). */
export function adicionarProdutoEscalaOs(
  nomeTabela: string,
  nomeProduto: string
): ServicoTabelaPrecoOs | null {
  const nome = nomeProduto.trim();
  if (!nome || typeof window === "undefined") return null;

  const saved = readStorage<DadosTabelaPrecosStorage | null>(
    TABELA_PRECOS_STORAGE_KEY,
    null
  );
  const categoriasPorTabela = { ...(saved?.categoriasPorTabela || {}) };
  const categorias = [...(categoriasPorTabela[nomeTabela] || [])];

  let indiceDentes = categorias.findIndex(
    (categoria) =>
      normalizarTextoTabela(categoria.nome) ===
      normalizarTextoTabela(CATEGORIA_ESCALA_OS)
  );

  if (indiceDentes === -1) {
    categorias.push({
      id: `cat-dentes-${Date.now()}`,
      nome: CATEGORIA_ESCALA_OS,
      tipo: "produto",
      servicos: [],
    });
    indiceDentes = categorias.length - 1;
  }

  const categoriaDentes = categorias[indiceDentes];
  const jaExiste = (categoriaDentes.servicos || []).some(
    (item) =>
      !item.excluido &&
      normalizarTextoTabela(item.nome) === normalizarTextoTabela(nome)
  );
  if (jaExiste) return null;

  const novo: ServicoTabelaPrecoOs = {
    id: `escala-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nome,
    valor: 0,
    tipo: "produto",
    oculto: false,
    excluido: false,
  };

  categorias[indiceDentes] = {
    ...categoriaDentes,
    tipo: "produto",
    servicos: [...(categoriaDentes.servicos || []), novo],
  };

  categoriasPorTabela[nomeTabela] = categorias;
  const payload: DadosTabelaPrecosStorage = {
    ...saved,
    categoriasPorTabela,
    tabela: saved?.tabela?.trim() || nomeTabela,
  };
  writeStorage(TABELA_PRECOS_STORAGE_KEY, payload);
  void sincronizarTabelaPrecosServidor(payload);
  notificarTabelasPrecoAtualizadas();
  return novo;
}

export function produtosCadastradosNaTabela(categorias: CategoriaTabelaPrecoOs[]) {
  return categorias.flatMap((categoria) =>
    produtosVisiveisNaOs(categoria.servicos || [])
  );
}

/** Produtos das categorias + Produto na tabela de preços (aba Produtos da OS). */
export function produtosCadastradosNaOs(categorias: CategoriaTabelaPrecoOs[]) {
  return categorias.flatMap((categoria) => produtosDaCategoriaNaOs(categoria));
}

export function tabelaPrecoTemProdutos(categorias: CategoriaTabelaPrecoOs[]) {
  return produtosCadastradosNaTabela(categorias).length > 0;
}

export function tabelaPrecoTemProdutosNaOs(categorias: CategoriaTabelaPrecoOs[]) {
  return produtosCadastradosNaOs(categorias).length > 0;
}

export function produtosOpcoesNaOs(categorias: CategoriaTabelaPrecoOs[]): ProdutoOpcaoOs[] {
  const vistos = new Set<string>();
  const opcoes: ProdutoOpcaoOs[] = [];
  for (const item of produtosCadastradosNaOs(categorias)) {
    const chave = item.produtoId || item.id;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    opcoes.push({
      id: chave,
      nome: item.nome,
      valor: item.valor,
      produtoId: item.produtoId,
    });
  }
  return opcoes;
}

type ProdutoEstoqueOsRef = {
  id: string;
  nome: string;
  valor?: number;
};

function qtdTextoItemCustoOs(rawQtd?: string | null) {
  const raw = String(rawQtd ?? "1").trim() || "1";
  const match = raw.match(/(\d+(?:[.,]\d+)?)/);
  return match ? match[1].replace(",", ".") : "1";
}

/** Une produtos do estoque com preços da tabela de preços (+ Produto) e itens de custo do serviço. */
export function montarProdutosOpcoesOs(
  categorias: CategoriaTabelaPrecoOs[],
  produtosEstoque: ProdutoEstoqueOsRef[] = [],
  servico?: ServicoTabelaPrecoOs | null
): ProdutoOpcaoOs[] {
  const porId = new Map<string, ProdutoOpcaoOs>();

  for (const item of produtosOpcoesNaOs(categorias)) {
    porId.set(item.id, item);
  }

  for (const produto of produtosEstoque) {
    if (!produto?.id) continue;
    const naTabela = porId.get(produto.id);
    if (naTabela) {
      porId.set(produto.id, {
        ...naTabela,
        nome: naTabela.nome || produto.nome,
      });
      continue;
    }
    porId.set(produto.id, {
      id: produto.id,
      nome: produto.nome,
      valor: Number(produto.valor) || 0,
      produtoId: produto.id,
    });
  }

  for (const item of servico?.itensCusto || []) {
    const produtoId = item.produtoId?.trim();
    if (!produtoId) continue;
    const naTabela = porId.get(produtoId);
    const doEstoque = produtosEstoque.find((produto) => produto.id === produtoId);
    const valorTabela = naTabela?.valor;
    const valorCusto = parseValorMonetarioTabela(item.valorUnitario);
    porId.set(produtoId, {
      id: produtoId,
      nome: item.nome?.trim() || naTabela?.nome || doEstoque?.nome || "Produto",
      valor: valorTabela && valorTabela > 0 ? valorTabela : valorCusto,
      produtoId,
    });
  }

  return Array.from(porId.values()).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export type ProdutoOsLinhaInicial = {
  produtoId: string;
  quantidade: string;
  valorUnitario: number;
  observacao: string;
};

/** Pré-preenche produtos da OS com os itens de custo cadastrados no serviço na tabela de preços. */
export function produtosOsIniciaisDoServico(
  servico: ServicoTabelaPrecoOs,
  opcoes: ProdutoOpcaoOs[]
): ProdutoOsLinhaInicial[] {
  const itens = servico.itensCusto || [];
  if (!itens.length) return [];

  return itens
    .filter((item) => item.produtoId?.trim())
    .map((item) => {
      const produtoId = item.produtoId.trim();
      const opcao = opcoes.find(
        (produto) => produto.id === produtoId || produto.produtoId === produtoId
      );
      const quantidade = qtdTextoItemCustoOs(item.qtd);
      const qtdNum = Number(quantidade) || 1;
      const unit =
        opcao?.valor && opcao.valor > 0
          ? opcao.valor
          : parseValorMonetarioTabela(item.valorUnitario);
      return {
        produtoId,
        quantidade,
        valorUnitario: unit,
        observacao: item.nome?.trim() || opcao?.nome || "",
      };
    });
}

export function comissoesColaboradoresDoServico(servico?: ServicoTabelaPrecoOs | null) {
  return (servico?.comissoesColaboradores || []).filter((linha) => linha.nome?.trim());
}

export function comissoesTerceirizadosDoServico(servico?: ServicoTabelaPrecoOs | null) {
  return (servico?.comissoesTerceirizados || []).filter((linha) => linha.nome?.trim());
}

export function servicoTemComissoesColaboradoresNaTabela(servico?: ServicoTabelaPrecoOs | null) {
  return comissoesColaboradoresDoServico(servico).length > 0;
}

export function servicoTemComissoesTerceirizadosNaTabela(servico?: ServicoTabelaPrecoOs | null) {
  return comissoesTerceirizadosDoServico(servico).length > 0;
}

/** Produtos vinculados ao serviço na tabela de preços (itens de custo). */
export function servicoTemProdutosNaTabela(servico?: ServicoTabelaPrecoOs | null) {
  return (servico?.itensCusto || []).some((item) => Boolean(item.produtoId?.trim()));
}

function formatarPercentualComissaoTabela(value?: string | null) {
  const numero = parseValorMonetarioTabela(value);
  return numero.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function percentualComissaoLinhaTabela(
  linha: ComissaoColaboradorServicoOs,
  repeticao = false
) {
  const bruto = repeticao ? linha.valorRepeticao : linha.valor;
  return parseValorMonetarioTabela(bruto);
}

export function comissaoColaboradorNaTabelaServico(
  servico: ServicoTabelaPrecoOs | undefined,
  nomeColaborador: string,
  repeticao = false
) {
  const linha = comissoesColaboradoresDoServico(servico).find(
    (item) => normalizarTextoTabela(item.nome) === normalizarTextoTabela(nomeColaborador)
  );
  if (!linha) return "";
  const bruto = repeticao ? linha.valorRepeticao : linha.valor;
  return formatarPercentualComissaoTabela(bruto);
}

export function colaboradoresIniciaisFormParaOsServico(
  servico: ServicoTabelaPrecoOs,
  repeticao = false
): ColaboradorComissaoOsForm[] {
  return comissoesColaboradoresDoServico(servico)
    .filter((linha) => !colaboradorEstaExcluido({ nome: linha.nome }))
    .map((linha) => ({
      nome: linha.nome.trim(),
      comissao: formatarPercentualComissaoTabela(repeticao ? linha.valorRepeticao : linha.valor),
      etapa: "",
    }));
}

export function terceirizadosIniciaisFormParaOsServico(
  servico: ServicoTabelaPrecoOs,
  baseValor: number,
  repeticao = false
): TerceirizadoComissaoOsForm[] {
  return comissoesTerceirizadosDoServico(servico).map((linha) => {
    const percentual = percentualComissaoLinhaTabela(linha, repeticao);
    const custoNum = (baseValor * percentual) / 100;
    return {
      nome: linha.nome.trim(),
      servico: servico.nome,
      custo: custoNum.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
    };
  });
}

/** Etapas da OS: somente as registradas no serviço na tabela de preços. */
export function nomesEtapasParaOsServico(
  servico: ServicoTabelaPrecoOs | undefined,
  _todosCadastro: EtapaCadastro[]
): string[] {
  return nomesEtapasCadastradasNoServico(servico);
}

export function modelosEtapasParaOsServico(
  servico: ServicoTabelaPrecoOs | undefined,
  todosCadastro: EtapaCadastro[]
): EtapaCadastro[] {
  const nomes = nomesEtapasParaOsServico(servico, todosCadastro);
  if (nomes.length === 0) return [];

  const mapaCadastro = new Map(
    todosCadastro.map((modelo) => [normalizarTextoTabela(modelo.nome), modelo])
  );

  return nomes.map((nome, indice) => {
    const existente = mapaCadastro.get(normalizarTextoTabela(nome));
    if (existente) return existente;
    return { id: `os-svc-${indice}-${nome}`, nome };
  });
}

export function linhasEtapasVaziasParaOs(
  servico: ServicoTabelaPrecoOs | undefined,
  todosCadastro: EtapaCadastro[]
): EtapaOsLinhaVazia[] {
  return modelosEtapasParaOsServico(servico, todosCadastro).map((modelo) => ({
    nome: modelo.nome,
    setor: modelo.setor || "",
    responsavel: "",
    prazo: "",
    observacao: "",
  }));
}

/** Preenche todas as etapas do serviço com prazos calculados (Entrada = data/hora de lançamento). */
export function etapasIniciaisFormParaOsServico(
  servico: ServicoTabelaPrecoOs,
  todosCadastro: EtapaCadastro[],
  dataLancamento: string,
  horaLaboratorio = ""
): EtapaOsLinhaVazia[] {
  const mapaCadastro = new Map(
    todosCadastro.map((modelo) => [normalizarTextoTabela(modelo.nome), modelo])
  );

  const horaPadrao = horaLaboratorio.trim() || "00:00";

  return linhasEtapasVaziasParaOs(servico, todosCadastro).map((linha, index) => {
    const modelo = mapaCadastro.get(normalizarTextoTabela(linha.nome));
    const isEntrada =
      index === 0 || /^entrada$/i.test(nomeEtapaSemSetor(linha.nome));
    let dataPrazo = "";
    if (isEntrada && dataLancamento.trim()) {
      dataPrazo = dataLancamento.trim();
    } else if (modelo?.prazoDias?.trim()) {
      dataPrazo = prazoVencimentoEtapaOs(dataLancamento, modelo.prazoDias);
    }
    return {
      ...linha,
      setor: linha.setor || modelo?.setor || "",
      prazo: montarPrazoEtapaOs(dataPrazo, horaPadrao),
    };
  });
}

/** Etapas do formulário da OS filtradas pelas etapas cadastradas no serviço (tabela de preços). */
export function etapasFormParaItemServico(
  nomeServico: string,
  etapasForm: EtapaOsLinhaVazia[],
  categorias: CategoriaTabelaPrecoOs[],
  todosCadastro: EtapaCadastro[],
  opts?: EtapasFormParaItemServicoOpts
): EtapaOsLinhaVazia[] {
  const servico = buscarServicoNaTabela(categorias, nomeServico);
  const permitidos = new Set(
    nomesEtapasParaOsServico(servico, todosCadastro).map((n) => normalizarTextoTabela(n))
  );
  let filtradas: EtapaOsLinhaVazia[] = [];
  if (permitidos.size > 0) {
    filtradas = etapasForm.filter(
      (e) => e.nome.trim() && permitidos.has(normalizarTextoTabela(e.nome))
    );
  } else if (!opts?.somentePreenchidasNoForm) {
    filtradas = etapasForm.filter((e) => e.nome.trim());
  }

  if (opts?.somentePreenchidasNoForm) {
    return filtradas.filter(etapaOsTemConteudoParaSalvar);
  }

  if (filtradas.length > 0) return filtradas;
  if (servico) return linhasEtapasVaziasParaOs(servico, todosCadastro);
  return etapasForm;
}

export function buscarServicoNaTabela(
  categorias: CategoriaTabelaPrecoOs[],
  nomeOuId: string
) {
  if (!nomeOuId) return undefined;
  const norm = normalizarTextoTabela(nomeOuId);
  for (const categoria of categorias) {
    const servico = categoria.servicos.find(
      (item) => item.id === nomeOuId || normalizarTextoTabela(item.nome) === norm
    );
    if (servico) return servico;
  }
  return undefined;
}

export function categoriaDoServicoNaTabela(
  categorias: CategoriaTabelaPrecoOs[],
  nomeServico: string
) {
  const norm = normalizarTextoTabela(nomeServico);
  const categoria = categorias.find((item) =>
    item.servicos.some((servico) => normalizarTextoTabela(servico.nome) === norm)
  );
  return categoria?.nome || "";
}

function normalizarCategoriasTabelaPrecoOs(
  categorias: CategoriaTabelaPrecoOs[]
): CategoriaTabelaPrecoOs[] {
  return (categorias || []).map((categoria) => {
    const tipoCategoria =
      categoria.tipo ||
      (categoriaEhEscalaDentesOs(categoria) ? "produto" : undefined);

    const servicos = (categoria.servicos || []).map((item) => {
      let tipo = item.tipo;
      if (!tipo && item.produtoId) tipo = "produto";
      if (!tipo && tipoCategoria === "produto") tipo = "produto";
      return {
        ...item,
        tipo: tipo || "servico",
        valor: Number(item.valor) || 0,
      };
    });

    const tipoResolvido =
      tipoCategoria ||
      (() => {
        const visiveis = servicos.filter(itemVisivelNaOs);
        if (!visiveis.length) return undefined;
        return (visiveis[0].tipo || "servico") as TipoItemTabelaPrecoOs;
      })();

    return {
      ...categoria,
      servicos,
      tipo: tipoResolvido,
    };
  });
}

export function encontrarChaveTabelaPreco(
  mapa: Record<string, CategoriaTabelaPrecoOs[]>,
  nome?: string | null
) {
  if (!nome?.trim()) return undefined;
  const norm = normalizarTextoTabela(nome);
  const exata = Object.keys(mapa).find((chave) => chave === nome);
  if (exata) return exata;
  return Object.keys(mapa).find((chave) => normalizarTextoTabela(chave) === norm);
}

export type DadosTabelaPrecoOsCarregados = {
  tabela: string;
  tabelas: string[];
  categoriasPorTabela: Record<string, CategoriaTabelaPrecoOs[]>;
};

export function carregarDadosTabelaPrecoOs(): DadosTabelaPrecoOsCarregados {
  const saved = readStorage<DadosTabelaPrecosStorage | null>(
    TABELA_PRECOS_STORAGE_KEY,
    null
  );
  return parseDadosTabelaPrecoOsRemoto(saved);
}

/** Normaliza payload JsonStore da tabela de preços (servidor / issue 007). */
export function parseDadosTabelaPrecoOsRemoto(
  saved: DadosTabelaPrecosStorage | null | undefined
): DadosTabelaPrecoOsCarregados {
  const tabelas = extrairNomesTabelasPreco(saved);
  const categoriasRaw = saved?.categoriasPorTabela || {};
  const categoriasPorTabela = Object.fromEntries(
    Object.entries(categoriasRaw).map(([nomeTabela, categorias]) => [
      nomeTabela,
      normalizarCategoriasTabelaPrecoOs(categorias),
    ])
  );
  return {
    tabela: saved?.tabela?.trim() || tabelas[0] || "Tabela Principal",
    tabelas,
    categoriasPorTabela,
  };
}

export function carregarCategoriasPorTabelaPreco(): Record<string, CategoriaTabelaPrecoOs[]> {
  return carregarDadosTabelaPrecoOs().categoriasPorTabela;
}

export function extrairNomesTabelasPreco(
  saved: DadosTabelaPrecosStorage | null | undefined
): string[] {
  if (!saved) return [...TABELAS_PADRAO];

  const daLista = (saved.tabelas || []).map((t) => t.trim()).filter(Boolean);
  const dasChaves = Object.keys(saved.categoriasPorTabela || {}).map((t) =>
    t.trim()
  );
  const unicas = [...new Set([...daLista, ...dasChaves].filter(Boolean))];
  return unicas.length > 0 ? unicas : [...TABELAS_PADRAO];
}

/** Nomes de todas as tabelas (JsonStore do laboratório). */
export function carregarNomesTabelasPreco(): string[] {
  const saved = readStorage<DadosTabelaPrecosStorage | null>(
    TABELA_PRECOS_STORAGE_KEY,
    null
  );
  return extrairNomesTabelasPreco(saved);
}

/** Sincroniza tabelas de preços no servidor (SQLite) para outras telas lerem. */
export async function sincronizarTabelaPrecosServidor(
  dados: DadosTabelaPrecosStorage
) {
  if (typeof window === "undefined") return;
  if (armazenamentoLaboratorioSomenteLeitura()) return;
  try {
    const res = await fetch(`/api/json-store/${encodeURIComponent(TABELA_PRECOS_STORAGE_KEY)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    });
    if (!res.ok) return;
    notificarTabelasPrecoAtualizadas();
  } catch {
    /* offline — espelho em memória mantém o valor */
  }
}

/** Lista tabelas: servidor primeiro, depois espelho em memória. */
export async function carregarNomesTabelasPrecoRemoto(): Promise<string[]> {
  if (typeof window === "undefined") return [...TABELAS_PADRAO];

  const localCompleto = readStorage<DadosTabelaPrecosStorage | null>(
    TABELA_PRECOS_STORAGE_KEY,
    null
  );
  const nomesLocal = extrairNomesTabelasPreco(localCompleto);

  try {
    const res = await fetch(
      `/api/json-store/${encodeURIComponent(TABELA_PRECOS_STORAGE_KEY)}`
    );
    if (res.ok) {
      const saved = (await res.json()) as DadosTabelaPrecosStorage | null;
      if (saved && typeof saved === "object" && !Array.isArray(saved)) {
        const nomesServidor = extrairNomesTabelasPreco(saved);
        if (nomesServidor.length > 0) return nomesServidor;
      }
      if (localCompleto) {
        void sincronizarTabelaPrecosServidor(localCompleto);
      }
    }
  } catch {
    /* fallback local */
  }

  return nomesLocal;
}

export function notificarTabelasPrecoAtualizadas() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(TABELA_PRECOS_EVENT));
}

export type MudancaItemTabelaPrecosCliente = {
  tipo: TipoItemTabelaPrecoOs;
  nomeAnterior: string;
  nomeNovo: string;
  valorNovo: number;
  produtoId?: string | null;
};

/**
 * Após editar nome/valor na tabela de preços, atualiza OS ainda não faturadas
 * que usam o mesmo serviço/produto/transporte.
 */
export async function propagarMudancasTabelaPrecosParaOsCliente(
  mudancas: MudancaItemTabelaPrecosCliente[]
): Promise<{ trabalhosAtualizados: number; linhasAtualizadas: number } | null> {
  if (typeof window === "undefined") return null;
  const validas = mudancas.filter(
    (m) =>
      m.nomeAnterior.trim() &&
      m.nomeNovo.trim() &&
      Number.isFinite(m.valorNovo) &&
      (m.nomeAnterior.trim() !== m.nomeNovo.trim() || Number.isFinite(m.valorNovo))
  );
  if (validas.length === 0) return null;

  try {
    const res = await fetch("/api/tabela-precos/propagar-os", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mudancas: validas }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      trabalhosAtualizados?: number;
      linhasAtualizadas?: number;
    };
    return {
      trabalhosAtualizados: Number(data.trabalhosAtualizados) || 0,
      linhasAtualizadas: Number(data.linhasAtualizadas) || 0,
    };
  } catch {
    return null;
  }
}
