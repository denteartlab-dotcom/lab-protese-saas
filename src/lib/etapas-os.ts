import { readStorage } from "@/lib/persisted-storage";
import { calcularDataVencimentoPorDias } from "@/lib/prazos-servico";
import { corSetorPorNome } from "@/lib/setores-cadastro";

function isLinhaAuditoriaUrgenciaCliente(linha: string) {
  return linha.includes("Urgência solicitada pelo cliente");
}

export const ETAPAS_STORAGE_KEY = "labProteseEtapas";

export type EtapaCadastro = {
  id: string;
  nome: string;
  setor?: string;
  /** Cor de fundo do nome da etapa (hex). */
  cor?: string;
  tempoMedio?: string;
  calculoPorElemento?: string;
  /** Prazo de vencimento da etapa em dias (contado a partir da data de lançamento da OS). */
  prazoDias?: string;
};

/** Cor de fundo da etapa; usa fallback do setor se não definida. */
export function corFundoEtapa(etapa: EtapaCadastro, corSetorFallback?: string) {
  const cor = etapa.cor?.trim();
  if (cor && /^#[0-9a-fA-F]{6}$/.test(cor)) return cor;
  if (corSetorFallback && /^#[0-9a-fA-F]{6}$/.test(corSetorFallback)) return corSetorFallback;
  return "#f9a8d4";
}

export function corTextoSobreFundo(hex: string) {
  const limpo = hex.replace("#", "");
  if (limpo.length !== 6) return "#374151";
  const r = Number.parseInt(limpo.slice(0, 2), 16);
  const g = Number.parseInt(limpo.slice(2, 4), 16);
  const b = Number.parseInt(limpo.slice(4, 6), 16);
  const luminancia = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminancia > 0.62 ? "#374151" : "#ffffff";
}

export type EtapaOsLinha = {
  /** Índice estável na lista de etapas da OS */
  indice: number;
  nome: string;
  responsavel: string;
  prazo: string;
  observacao: string;
  /** Texto após "tempo" na linha da OS (ex.: "30 min"). */
  tempo?: string;
};

export type EtapasPorServicoOs = {
  titulo: string;
  etapas: EtapaOsLinha[];
};

export function carregarEtapasCadastro(): EtapaCadastro[] {
  const lista = readStorage<EtapaCadastro[]>(ETAPAS_STORAGE_KEY, []);
  return filtrarEtapasCadastro(lista);
}

export function filtrarEtapasCadastro(lista: EtapaCadastro[]): EtapaCadastro[] {
  return lista.filter((e) => e?.nome?.trim());
}

/** Data de vencimento (dd/mm/aaaa) da etapa com base na data de lançamento da OS. */
export function prazoVencimentoEtapaOs(dataLancamentoBr: string, prazoDias?: string | null) {
  return calcularDataVencimentoPorDias(dataLancamentoBr, prazoDias);
}

/** Remove sufixo visual " — Setor" (ex.: "Plano de cera — Resina" → "Plano de cera"). */
export function nomeEtapaSemSetor(nome: string) {
  const texto = nome.trim();
  const separador = texto.indexOf(" — ");
  return separador >= 0 ? texto.slice(0, separador).trim() : texto;
}

/** Nome da etapa alinhado ao cadastro (sem sufixo de setor no rótulo). */
export function normalizarNomeEtapaCadastro(
  nome: string,
  cadastro?: EtapaCadastro[]
) {
  const limpo = nomeEtapaSemSetor(nome);
  const modelos = cadastro ?? carregarEtapasCadastro();
  const exato = modelos.find(
    (m) => m.nome === limpo || m.nome === nome.trim() || nomeEtapaSemSetor(m.nome) === limpo
  );
  return exato?.nome ?? limpo;
}

function parseRestoEtapa(resto: string) {
  let responsavel = "";
  let prazo = "";
  let tempo = "";
  const observacoes: string[] = [];

  for (const parte of resto.split(" - ").map((p) => p.trim()).filter(Boolean)) {
    if (/^resp\./i.test(parte)) {
      responsavel = parte.replace(/^resp\.\s*/i, "").trim();
    } else if (/^tempo\s+/i.test(parte)) {
      tempo = parte.replace(/^tempo\s+/i, "").trim();
    } else if (/^prazo\s+/i.test(parte)) {
      prazo = parte.replace(/^prazo\s*/i, "").trim();
    } else {
      observacoes.push(parte);
    }
  }

  return {
    responsavel,
    prazo,
    tempo,
    observacao: observacoes.join(" - "),
  };
}

/** Converte texto de tempo da etapa (ex.: "30 min") em minutos. */
export function tempoMinutosEtapa(tempo?: string, tempoMedioCadastro?: string) {
  const fonte = (tempo || tempoMedioCadastro || "").trim().toLowerCase();
  if (!fonte) return 0;
  const match = fonte.match(/(\d+(?:[.,]\d+)?)/);
  if (!match) return 0;
  const valor = Number(match[1].replace(",", "."));
  if (!Number.isFinite(valor)) return 0;
  if (/h|hora/.test(fonte)) return Math.round(valor * 60);
  return Math.round(valor);
}

export function parseEtapasInstrucoes(instrucoes?: string | null): EtapaOsLinha[] {
  const linhas = (instrucoes || "").split("\n");
  const etapas: EtapaOsLinha[] = [];

  linhas.forEach((line) => {
    const match = line.trim().match(/^Etapa\s+(.+?):\s*(.*)$/i);
    if (!match) return;
    const nome = normalizarNomeEtapaCadastro(match[1].trim());
    const resto = parseRestoEtapa(match[2] || "");
    etapas.push({
      indice: etapas.length,
      nome,
      ...resto,
    });
  });

  return etapas;
}

export function formatarLinhaEtapa(etapa: Pick<EtapaOsLinha, "nome" | "responsavel" | "prazo" | "observacao">) {
  if (!etapa.nome.trim()) return "";
  const partes = [
    etapa.responsavel.trim() && `resp. ${etapa.responsavel.trim()}`,
    etapa.prazo.trim() && `prazo ${etapa.prazo.trim()}`,
    etapa.observacao.trim(),
  ].filter(Boolean);
  return `Etapa ${etapa.nome.trim()}: ${partes.join(" - ")}`;
}

export function formatarLinhaEtapaComTempo(
  etapa: Pick<EtapaOsLinha, "nome" | "responsavel" | "prazo" | "observacao">,
  tempo?: string
) {
  if (!etapa.nome.trim()) return "";
  const partes = [
    etapa.responsavel.trim() && `resp. ${etapa.responsavel.trim()}`,
    tempo?.trim() && `tempo ${tempo.trim()}`,
    etapa.prazo.trim() && `prazo ${etapa.prazo.trim()}`,
    etapa.observacao.trim(),
  ].filter(Boolean);
  return `Etapa ${etapa.nome.trim()}: ${partes.join(" - ")}`;
}

export function substituirEtapasInstrucoes(instrucoes: string, etapas: EtapaOsLinha[]) {
  const linhas = (instrucoes || "").split("\n");
  const semEtapas = linhas.filter((line) => !/^Etapa\s+/i.test(line.trim()));
  const linhasEtapas = etapas
    .map((etapa) => formatarLinhaEtapa(etapa))
    .filter(Boolean);
  return [...semEtapas, ...linhasEtapas].join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Data/hora exibida na impressão da OS (ex.: 12/06/2024 18:00). */
export function formatarDataHoraEtapaImpressao(prazo?: string, dataEntrada?: string) {
  const limpo = (prazo || "").replace(/^prazo\s+/i, "").trim();
  if (limpo) return limpo;
  return (dataEntrada || "").trim();
}

export function resumoEtapasControle(etapas: EtapaOsLinha[]) {
  if (etapas.length === 0) return "";
  const nomes = [
    ...new Set(etapas.map((e) => nomeEtapaSemSetor(e.nome)).filter(Boolean)),
  ];
  return nomes.join(", ");
}

export type EtapaControleBadge = {
  nome: string;
  cor: string;
  texto: string;
};

/** Nomes únicos das etapas da OS com cor de fundo do cadastro de etapas. */
export function etapasUnicasComCor(
  etapas: EtapaOsLinha[],
  cadastro?: EtapaCadastro[]
): EtapaControleBadge[] {
  const modelos = cadastro ?? carregarEtapasCadastro();
  const vistas = new Set<string>();
  const resultado: EtapaControleBadge[] = [];

  for (const etapa of etapas) {
    const nome = nomeEtapaSemSetor(etapa.nome);
    if (!nome) continue;
    const chave = nome.toLowerCase();
    if (vistas.has(chave)) continue;
    vistas.add(chave);

    const modelo = modelos.find((m) => m.nome.trim().toLowerCase() === chave);
    const fundo = corFundoEtapa(
      modelo ?? { id: "", nome },
      modelo?.setor
        ? corSetorPorNome(modelo.setor, undefined, "") || undefined
        : undefined
    );
    resultado.push({
      nome,
      cor: fundo,
      texto: corTextoSobreFundo(fundo),
    });
  }

  return resultado;
}

export type TerceirizadoOsLinha = {
  nome: string;
  servico: string;
  custo: string;
};

const linhaEstruturadaOs = (line: string) => {
  const t = line.trim();
  return (
    /^Etapa\s+/i.test(t) ||
    /^Colaborador\s+/i.test(t) ||
    /^Terceirizado\s+/i.test(t) ||
    /^Arquivo anexado:/i.test(t) ||
    /^Arquivos anexados:/i.test(t) ||
    /^Material enviado:/i.test(t) ||
    /^Caixa:/i.test(t) ||
    /^Dentista(\s+convidado)?:/i.test(t) ||
    /^Caso odontológico:/i.test(t) ||
    /^Prioridade:/i.test(t) ||
    /^Setor:/i.test(t) ||
    /^Data laboratório:/i.test(t) ||
    /^Data dentista:/i.test(t) ||
    /^OS\s+extern[ao]\s*:/i.test(t) ||
    /^OS\s+interna\s*:/i.test(t) ||
    /^Item adicionado:/i.test(t) ||
    /^Historico situacao:/i.test(t)
  );
};

function ehLinhaOrigemEntrada(line: string) {
  return /^Origem entrada:/i.test(line.trim());
}

/** Texto livre das instruções (sem linhas geradas pela OS). */
export function instrucoesTextoLivre(instrucoes?: string | null) {
  return (instrucoes || "")
    .split("\n")
    .filter((line) => !linhaEstruturadaOs(line))
    .filter((line) => !isLinhaAuditoriaUrgenciaCliente(line))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Observação do serviço na alteração rápida, sem a linha automática de origem. */
export function textoObservacaoServico(instrucoes?: string | null) {
  return instrucoesTextoLivre(instrucoes)
    .split("\n")
    .filter((line) => !ehLinhaOrigemEntrada(line))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Troca só o texto livre e mantém origem, etapas e demais linhas da OS. */
export function substituirTextoLivreInstrucoes(
  instrucoes: string | null | undefined,
  textoLivre: string
) {
  const mantidas = (instrucoes || "")
    .split("\n")
    .filter((line) => {
      const texto = line.trim();
      if (!texto) return false;
      return (
        linhaEstruturadaOs(line) ||
        isLinhaAuditoriaUrgenciaCliente(line) ||
        ehLinhaOrigemEntrada(line)
      );
    });
  const livre = textoLivre.replace(/\n{3,}/g, "\n\n").trim();
  return [...mantidas, ...(livre ? [livre] : [])].join("\n");
}

/** Remove etapas/colaboradores/terceirizados do corpo (ex.: segmento produto da OS dividida). */
export function removerComplementosOsDoCorpo(corpo: string) {
  return (corpo || "")
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      return (
        !/^Etapa\s+/i.test(t) &&
        !/^Colaborador\s+/i.test(t) &&
        !/^Terceirizado\s+/i.test(t)
      );
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function deduplicarEtapas(etapas: EtapaOsLinha[]) {
  const vistas = new Set<string>();
  const filtradas = etapas.filter((etapa) => {
    const chave = etapa.nome.trim().toLowerCase();
    if (!chave || vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
  return filtradas.map((etapa, indice) => ({ ...etapa, indice }));
}

export function parseTerceirizadosInstrucoes(instrucoes?: string | null): TerceirizadoOsLinha[] {
  return (instrucoes || "")
    .split("\n")
    .map((line) => {
      const match = line.trim().match(/^Terceirizado\s+(.+?):\s*(.*?)(?:\s*-\s*custo\s*(.*))?$/i);
      if (!match) return null;
      return {
        nome: match[1].trim(),
        servico: match[2]?.trim() || "",
        custo: match[3]?.trim() || "",
      };
    })
    .filter((item): item is TerceirizadoOsLinha => item !== null && Boolean(item.nome));
}

export function deduplicarColaboradores(colaboradores: ColaboradorOsLinha[]) {
  const vistas = new Set<string>();
  return colaboradores.filter((item) => {
    const chave = item.nome.trim().toLowerCase();
    if (!chave || vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
}

export function deduplicarTerceirizados(terceiros: TerceirizadoOsLinha[]) {
  const vistas = new Set<string>();
  return terceiros.filter((item) => {
    const chave = item.nome.trim().toLowerCase();
    if (!chave || vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
}

export function parseComplementosInstrucoesGrupo(textos: string[]) {
  const texto = textos.filter(Boolean).join("\n");
  return {
    etapas: deduplicarEtapas(parseEtapasInstrucoes(texto)),
    colaboradores: deduplicarColaboradores(parseColaboradoresInstrucoes(texto)),
    terceirizados: deduplicarTerceirizados(parseTerceirizadosInstrucoes(texto)),
    textoLivre: instrucoesTextoLivre(texto),
  };
}

/** Etapas agrupadas por trabalho de serviço (evita misturar etapas de serviços distintos na impressão). */
export function etapasPorServicoImpressao(
  trabalhos: Array<{
    tipoProtese?: string | null;
    instrucoes?: string | null;
    segmentoFaturamento?: string | null;
  }>,
  segmentoEfetivo: (trabalho: {
    segmentoFaturamento?: string | null;
    instrucoes?: string | null;
  }) => "servico" | "produto" | "transporte"
): EtapasPorServicoOs[] {
  return trabalhos
    .filter((row) => segmentoEfetivo(row) === "servico")
    .map((row) => ({
      titulo: (row.tipoProtese || "").trim() || "Serviço",
      etapas: parseEtapasInstrucoes(row.instrucoes),
    }))
    .filter((bloco) => bloco.etapas.length > 0);
}

export type ColaboradorOsLinha = {
  nome: string;
  comissao: string;
  etapa: string;
};

export function parseColaboradoresInstrucoes(instrucoes?: string | null): ColaboradorOsLinha[] {
  return (instrucoes || "")
    .split("\n")
    .map((line) => {
      const match = line
        .trim()
        .match(
          /^Colaborador\s+(.+?):\s*comiss[aã]o\s*((?:R\$\s*)?[\d.,]+\s*%?)(?:\s*-\s*etapa\s*(.*))?$/i
        );
      if (!match) return null;
      const nome = match[1].trim();
      if (!nome || nome === "-") return null;
      return {
        nome,
        comissao: match[2]?.trim() || "0",
        etapa: match[3]?.trim() ? normalizarNomeEtapaCadastro(match[3].trim()) : "",
      };
    })
    .filter((item): item is ColaboradorOsLinha => item !== null && Boolean(item.nome));
}

export function comissaoPercentualSemSufixo(value: string) {
  return (value || "")
    .replace(/R\$\s*/gi, "")
    .replace(/%/g, "")
    .replace(/^\$\s*/, "")
    .trim();
}

export type TipoComissaoOs = "%" | "R$";

export function tipoComissaoDeTexto(value?: string | null): TipoComissaoOs {
  const raw = String(value || "").trim();
  if (/R\$/i.test(raw) || raw.startsWith("$")) return "R$";
  return "%";
}

export function valorNumericoComissaoTexto(value?: string | null): string {
  const limpo = comissaoPercentualSemSufixo(String(value || ""));
  if (!limpo) return "0,00";
  const numero = Number(limpo.replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(numero)) return limpo;
  return numero.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatarComissaoComTipo(tipo: TipoComissaoOs, valor?: string | null): string {
  const num = valorNumericoComissaoTexto(valor);
  return tipo === "R$" ? `R$ ${num}` : `${num}%`;
}

export function exibicaoComissaoDeTexto(value?: string | null): {
  tipo: TipoComissaoOs;
  valor: string;
} {
  return {
    tipo: tipoComissaoDeTexto(value),
    valor: valorNumericoComissaoTexto(value),
  };
}

/** Exibe comissão sempre com sufixo % (ex.: 10,00%). */
export function exibirComissaoPercentual(value: string) {
  const limpo = comissaoPercentualSemSufixo(value);
  if (!limpo) return "";
  const numero = Number(limpo.replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(numero)) return "";
  return (
    numero.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + "%"
  );
}

/** Máscara de digitação para campo de comissão em %. */
export function formatarComissaoPercentInput(value: string) {
  const centavos = Number(String(value).replace(/\D/g, "")) || 0;
  const amount = centavos / 100;
  return (
    amount.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + "%"
  );
}

/** Tira a comissão do colaborador da OS: a linha Colaborador e o responsável da etapa. */
export function removerComissaoColaboradorInstrucoes(
  instrucoes: string | null | undefined,
  nome: string
) {
  const alvo = nome.trim().toLowerCase();
  if (!alvo) return instrucoes || "";
  const linhas = (instrucoes || "").split("\n").flatMap((line) => {
    const texto = line.trim();
    const colaborador = texto.match(/^Colaborador\s+(.+?):/i);
    if (colaborador && colaborador[1].trim().toLowerCase() === alvo) return [];
    if (/^Etapa\s+/i.test(texto)) {
      const etapas = parseEtapasInstrucoes(line);
      if (etapas.length === 1 && etapas[0].responsavel.trim().toLowerCase() === alvo) {
        const nova = formatarLinhaEtapa({ ...etapas[0], responsavel: "" });
        return nova ? [nova] : [];
      }
    }
    return [line];
  });
  return linhas.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function formatarLinhaColaborador(colaborador: ColaboradorOsLinha) {
  if (!colaborador.nome.trim()) return "";
  const tipo = tipoComissaoDeTexto(colaborador.comissao);
  const comissaoTexto = formatarComissaoComTipo(tipo, colaborador.comissao);
  const etapaParte = colaborador.etapa.trim() ? ` - etapa ${colaborador.etapa.trim()}` : "";
  return `Colaborador ${colaborador.nome.trim()}: comissão ${comissaoTexto}${etapaParte}`;
}

/** Colaboradores da aba OS + responsáveis das etapas (sem duplicar nomes). */
export function colaboradoresParaExibicaoControle(
  colaboradores: ColaboradorOsLinha[],
  etapas: EtapaOsLinha[]
) {
  const lista = deduplicarColaboradores(colaboradores);
  const nomes = new Set(lista.map((c) => c.nome.trim().toLowerCase()));

  for (const etapa of etapas) {
    const responsavel = etapa.responsavel.trim();
    if (!responsavel) continue;
    const chave = responsavel.toLowerCase();
    if (nomes.has(chave)) continue;
    nomes.add(chave);
    lista.push({ nome: responsavel, comissao: "", etapa: etapa.nome });
  }

  return lista;
}

export function resumoColaboradorControle(colaboradores: ColaboradorOsLinha[]) {
  if (colaboradores.length === 0) return "";
  const nomes = [...new Set(colaboradores.map((c) => c.nome.trim()).filter(Boolean))];
  return nomes.join(", ");
}

/** Texto da linha Colaborador: (topo) quando etapas não estão em lista. */
export function colaboradorMetadadosImpressao(opts: {
  explicito?: string | null;
  colaboradores?: ColaboradorOsLinha[];
  etapas?: EtapaOsLinha[];
}): string {
  const linha = (opts.explicito || "").trim();
  if (linha) return linha;
  return resumoColaboradorControle(
    colaboradoresParaExibicaoControle(opts.colaboradores || [], opts.etapas || [])
  );
}

/** Colaborador no topo só quando etapas (lista) não substituem a exibição. */
export function colaboradorExibirNoTopoImpressao(
  exibirColaborador: boolean,
  exibirEtapas: boolean,
  etapasLista: EtapaOsLinha[]
): boolean {
  return exibirColaborador && !(exibirEtapas && etapasLista.length > 0);
}

export function colaboradorParaImpressao(instrucoes?: string | null) {
  const linhas = (instrucoes || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const explicito =
    linhas.find((line) => line.startsWith("Colaborador:"))?.replace(/^Colaborador:\s*/i, "").trim() ||
    "";
  return colaboradorMetadadosImpressao({
    explicito,
    colaboradores: parseColaboradoresInstrucoes(instrucoes),
    etapas: parseEtapasInstrucoes(instrucoes),
  });
}

/** Etapas na impressão da OS não exibem colaborador responsável (apenas o nome da etapa). */
export function colaboradorDaEtapaImpressao(
  _etapa: EtapaOsLinha,
  _colaboradores: ColaboradorOsLinha[] = []
): string {
  return "";
}

/** Amostra para preview dos modelos 1–3 (checkbox + data + colaborador + etapa). */
export const PREVIEW_ETAPAS_OS_LISTA: EtapaOsLinha[] = [
  {
    indice: 0,
    nome: "Modelagem",
    responsavel: "",
    prazo: "19/02/2021 08:00",
    observacao: "",
  },
  {
    indice: 1,
    nome: "Metal",
    responsavel: "",
    prazo: "",
    observacao: "",
  },
  {
    indice: 2,
    nome: "Cerâmica",
    responsavel: "Maria",
    prazo: "",
    observacao: "",
  },
  {
    indice: 3,
    nome: "Acabamento",
    responsavel: "",
    prazo: "",
    observacao: "",
  },
];

export const PREVIEW_COLABORADORES_OS_LISTA: ColaboradorOsLinha[] = [
  { nome: "Funcionário", comissao: "10,00", etapa: "Metal" },
  { nome: "Maria", comissao: "8,00", etapa: "Cerâmica" },
];
