"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { sairParaRotaApp } from "@/lib/navegar-app";
import { carregarJsonCache } from "@/lib/cache-listas-sessao";
import { hrefAppNaSessao } from "@/lib/rotas-app";
import { AlertTriangle, ImageUp, Info, Plus, Save, Tag, Trash2 } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import {
  ImprimirOsModal,
  type TrabalhoImpressaoOs,
} from "@/components/ImprimirOsModal";
import { Button, CampoDataBr, CampoHoraBr, Input, Modal, Select, SelectPesquisavel, Textarea } from "@/components/ui";
import { EscalaCorCamposOs } from "@/components/producao/EscalaCorCamposOs";
import { BadgeCliqueSituacaoEtapa } from "@/components/producao/EtapasOsEditor";
import { textoCombinaBusca } from "@/lib/busca-texto";
import { formatDateBr, parseBrDate, dateToBrShort } from "@/lib/datas-br";
import { dataEntradaParaApi } from "@/lib/os-data-criacao";
import { extrairOsExterna, linhaOsExterna } from "@/lib/os-externa";
import { corrigirMojibakeUtf8 } from "@/lib/corrigir-mojibake-utf8";
import { propsInputComSelecaoAoFocar } from "@/lib/input-selecao";
import { usePageReady } from "@/hooks/use-page-ready";
import { useArmazenamentoGaleria } from "@/hooks/use-armazenamento-galeria";
import { useUploadAnexosOs } from "@/hooks/use-upload-anexos-os";
import {
  getProdutosEstoqueExtras,
  parseQuantidadeEstoque,
  PRODUTOS_ESTOQUE_EVENT,
  sincronizarMovimentosOs,
  type MovimentoEstoque,
} from "@/lib/estoque";
import {
  buscarRegistroParaBlocoSalvar,
  classificarItemOs,
  deveDividirOs,
  grupoOsTemMultiplosSegmentos,
  editIdPreferidoGrupo,
  formatarDescontoItemOs,
  itemExibeBadgeProduto,
  itemExibeBadgeTransporte,
  itemSomenteFrete,
  itemUsaCamposOdontologicos,
  nomeExibicaoItemOs,
  osTemServicoAdicionado,
  parseDescontoTipoLinhaItem,
  planejarBlocosSalvarOs,
  statusTrabalhoParaSalvar,
  tituloSegmentoOs,
  tituloTrabalhoServicoItem,
  trechoDescontoLinhaItemOs,
  valorLiquidoItemOs,
  type SegmentoFaturamento,
} from "@/lib/trabalho-os-segmento";
import { extrairSituacaoItemLinha, normalizarChaveStatusOs } from "@/lib/status-os";
import {
  clienteBloqueadoNovaOsPorSaldoDevedor,
  mensagemBloqueioSaldoDevedorOs,
  type LancamentoResumo,
} from "@/lib/cliente-financeiro";
import { nomePacienteProntoParaVerificacaoDuplicata } from "@/lib/paciente-nome-os";
import {
  linhaPrioridadeOs,
  normalizarPrioridadeOsForm,
  parsePrioridadeOsInstrucoes,
  type PrioridadeOsForm,
} from "@/lib/prioridade-os";
import {
  linhaSetorOs,
  parseSetorOsInstrucoes,
  setorResponsavelDasEtapas,
} from "@/lib/setor-os";
import {
  anexosParaLinhasInstrucoes,
  classeCampoCabecalhoOsBloqueado,
  clienteDescontoGeralDeObservacoes,
  clienteDescontoGeralTipoDeObservacoes,
  descontoFormularioParaValorUn,
  descontoItemResolvidoParaValor,
  descontoZeradoPorTipo,
} from "@/lib/cabecalho-os-form";
import {
  anexosFromGrupoTrabalhos,
  bytesArquivosOs,
  formatarMbUsados,
  linhaOrigemEntradaOs,
  LIMITE_BYTES_TOTAL_ANEXOS_OS,
  LIMITE_MB_TOTAL_ANEXOS_OS,
  origemEntradaEhCliente,
} from "@/lib/os-anexos";
import {
  aplicarRepresentanteEmColaboradoresOs,
  aplicarRepresentanteEmEtapasOs,
  nomeRepresentanteColaboradorCliente,
} from "@/lib/cliente-representante";
import {
  calcularDatasPrazoServico,
  completarPrazosOsComTabela,
  linhasInstrucaoPrazosOs,
  nomeServicoParaPrazo,
  prazosAoSelecionarServico,
  prazosSalvosNasInstrucoes,
  servicoComPrazoPorNomes,
} from "@/lib/prazos-servico";
import { prazosEtapasDoPlano } from "@/lib/ia-melhor-horario-os";
import { BotaoMelhorHorarioIa } from "@/components/producao/MelhorHorarioIaModal";
import {
  ARMAZENAMENTO_LAB_PRONTO_EVENT,
} from "@/lib/armazenamento-laboratorio";
import {
  buscarItemNaCategoriaTabela,
  buscarServicoNaTabela,
  carregarDadosTabelaPrecoOs,
  categoriaDoServicoNaTabela,
  encontrarCategoriaTabela,
  encontrarChaveTabelaPreco,
  itensSelecionaveisCategoriaNaOs,
  rotulosCampoItemOs,
  tipoDominanteCategoriaOs,
  etapasFormParaItemServico,
  etapasIniciaisFormParaOsServico,
  modelosEtapasParaOsServico,
  montarPrazoEtapaOs,
  valorMonetarioEtapaServico,
  normalizarEscalaOs,
  servicoTemEtapasNaTabela,
  servicoTemComissoesColaboradoresNaTabela,
  servicoTemComissoesTerceirizadosNaTabela,
  colaboradoresIniciaisFormParaOsServico,
  terceirizadosIniciaisFormParaOsServico,
  comissaoColaboradorNaTabelaServico,
  comissoesColaboradoresDoServico,
  comissoesTerceirizadosDoServico,
  montarProdutosOpcoesOs,
  produtosOsIniciaisDoServico,
  categoriasSelecionaveisNaOs,
  TABELA_PRECOS_EVENT,
  TABELA_PRECOS_VAZIA,
  type ServicoTabelaPrecoOs,
} from "@/lib/tabela-precos-os";
import {
  chaveRotuloTipoCobranca,
  normalizarTipoCobrancaServico,
  quantidadeNumericaOs,
  quantidadeTextoPorTipoCobranca,
  tipoCobrancaPermiteQuantidadeManual,
} from "@/lib/tipo-cobranca-servico";
import { QuantidadeStepperOs } from "@/components/producao/QuantidadeStepperOs";
import { ImagemDente } from "@/components/producao/ImagemDente";
import { carregarColaboradoresListagem,
  colaboradorEstaExcluido,
  COLABORADORES_ATUALIZADOS_EVENT,
  type ColaboradorListagem,
} from "@/lib/colaboradores-listagem";
import { carregarProdutosListagem } from "@/lib/produtos-listagem";
import { comissaoCadastroColaborador, calcularComissaoSobreServicos, formatarComissaoCalculadaExibicao } from "@/lib/colaborador-remuneracao";
import {
  carregarEtapasCadastro,
  deduplicarColaboradores,
  deduplicarEtapas,
  exibirComissaoPercentual,
  formatarComissaoPercentInput,
  formatarComissaoComTipo,
  exibicaoComissaoDeTexto,
  formatarLinhaColaborador,
  formatarLinhaEtapaComTempo,
  nomeEtapaSemSetor,
  tempoMinutosEtapa,
  instrucoesTextoLivre,
  parseComplementosInstrucoesGrupo,
  removerComplementosOsDoCorpo,
  prazoVencimentoEtapaOs,
  tipoComissaoDeTexto,
  type EtapaCadastro,
} from "@/lib/etapas-os";
import {
  carregarMateriaisDentistaCadastro,
  MATERIAIS_DENTISTA_ATUALIZADA_EVENT,
  salvarMateriaisDentistaCadastro,
} from "@/lib/materiais-dentista-cadastro";
import {
  carregarSetoresCadastro,
  corSetorPorNome,
  setorCadastroPorNome,
  type SetorCadastro,
} from "@/lib/setores-cadastro";
import { readStorage, writeStorage } from "@/lib/persisted-storage";
import { cn, exibirTexto, STATUS_TRABALHO } from "@/lib/utils";
import { labelStatusTrabalho } from "@/lib/i18n/status-trabalho-i18n";
import {
  etapasConcluidasModulo,
  indiceEtapaAtualDeConcluidas,
  persistirEtapaAtualOs,
  podeAlterarSituacaoEtapaServico,
  situacaoEtapaAposClique,
  situacaoEtapaServico,
  type SituacaoEtapaServico,
} from "@/lib/modulo-producao-etapas";
import {
  carregarConfiguracoesGerais,
  CONFIG_GERAIS_ATUALIZADA_EVENT,
} from "@/lib/configuracoes-gerais";
import { itensDaOsModulo } from "@/lib/modulo-producao-os";
import { bodyTrabalhoSemNull } from "@/lib/trabalho-api-body";
import { fetchTrabalhoContexto } from "@/lib/trabalho-contexto-cliente";
import { notificarTrabalhosAtualizados } from "@/lib/trabalhos-events";
import {
  DENTES_DECIDUOS_INFERIORES,
  DENTES_DECIDUOS_SUPERIORES,
  tipoDenticaoFromNumerosDentes,
} from "@/lib/dentes-imagens";

type Cliente = {
  id: string;
  nome: string;
  observacoes?: string | null;
  representanteColaboradorId?: string | null;
};
type Produto = { id: string; nome: string; categoria?: string | null; valor: number; estoque?: number; unidadeMedida?: string };
type TerceirizadoOpcao = {
  id: string;
  nome: string;
  origem: "fornecedor" | "prestador";
  valorComissao?: string;
  valorComissaoRepeticao?: string;
  tipoServico?: string;
};
type TerceirizadoStorage = {
  id?: string;
  nome?: string;
  valorComissao?: string;
  valorComissaoRepeticao?: string;
  tipoServico?: string;
};
type ServicoTabelaPreco = {
  id: string;
  nome: string;
  valor: number;
  prazo?: string;
  prazoDentista?: string;
  tipo?: "servico" | "produto" | "transporte";
  produtoId?: string;
};
type CategoriaTabelaPreco = { id: string; nome: string; servicos: ServicoTabelaPreco[] };
type LancamentoFinanceiro = {
  tipo: string;
  status: string;
  valor: number;
  data?: Date | string;
  clienteId?: string | null;
  cliente?: { id?: string | null } | null;
  descricao?: string;
};
type ArquivoOs = { name: string; type: string; url: string };
type TrabalhoEdicao = {
  id: string;
  numeroOs: number;
  segmentoFaturamento?: string;
  grupoOsId?: string | null;
  grupo?: TrabalhoEdicao[];
  clienteId: string;
  pacienteId?: string;
  tipoProtese: string;
  dentes?: string | null;
  cor?: string | null;
  material?: string | null;
  escala?: string | null;
  dataEntrada: string;
  dataPrevista?: string | null;
  valor: number;
  status: string;
  observacoes?: string | null;
  instrucoes?: string | null;
  cliente?: { observacoes?: string | null };
  paciente?: { nome?: string | null };
};
type EtapaOsForm = {
  nome: string;
  setor: string;
  responsavel: string;
  prazo: string;
  observacao: string;
  comissaoReais?: string;
};

type EtapaOsItemServico = EtapaOsForm;

type ItemAdicionado = {
  id: string;
  servico: string;
  categoria?: string;
  numeroDente: string;
  corDente: string;
  quantidade: string;
  valor: number;
  descontoTipo?: string;
  desconto?: string;
  situacao?: string;
  produtoId?: string;
  observacao?: string;
  urgente?: boolean;
  repeticao?: boolean;
  /** Etapas preenchidas para este serviço (uma OS com vários serviços). */
  etapasServico?: EtapaOsItemServico[];
};
type CampoData = "dataLancamento" | "dataLaboratorio" | "dataDentista";
type TipoDenticao = "permanente" | "deciduos";

const FORNECEDORES_STORAGE_KEY = "labProteseFornecedores";
const PRESTADORES_STORAGE_KEY = "labProtesePrestadores";
const ETAPAS_STORAGE_KEY = "labProteseEtapas";
const SETORES_STORAGE_KEY = "labProteseSetores";
const COLABORADORES_STORAGE_KEY = "labProteseColaboradores";

const ACCEPT_ANEXOS_OS =
  "image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf,.stl,.obj,.ply,.zip,application/octet-stream,model/stl";

const dentesSuperiores = ["18", "17", "16", "15", "14", "13", "12", "11", "21", "22", "23", "24", "25", "26", "27", "28"];
const dentesInferiores = ["48", "47", "46", "45", "44", "43", "42", "41", "31", "32", "33", "34", "35", "36", "37", "38"];
const dentesDeciduosSuperiores = [...DENTES_DECIDUOS_SUPERIORES];
const dentesDeciduosInferiores = [...DENTES_DECIDUOS_INFERIORES];

function requiredLabel(label: string, show = false) {
  return (
    <span>
      {label} {show && <span className="text-red-600">(*) Campo Obrigatório</span>}
    </span>
  );
}

function parseMoney(value: string) {
  const normalized = value
    .replace(/[^\d,.-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  return Number(normalized) || 0;
}

function CampoValorComissaoReadonly({
  label = "Valor da Comissão",
  tipo,
  valor,
}: {
  label?: string;
  tipo: "%" | "R$";
  valor: string;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-slate-700">{label}</label>
      <div className="flex overflow-hidden rounded-lg border border-slate-300 bg-slate-100 shadow-sm">
        <span className="flex w-12 shrink-0 items-center justify-center border-r border-slate-300 bg-slate-200/70 px-1 text-sm font-medium text-slate-600">
          {tipo === "R$" ? "R$" : "%"}
        </span>
        <input
          readOnly
          value={valor || "0,00"}
          className="w-full cursor-default bg-slate-100 px-3 py-2 text-sm text-slate-700 outline-none"
          placeholder="0,00"
        />
      </div>
    </div>
  );
}

type ProdutoOsLinha = {
  produtoId: string;
  quantidade: string;
  valorUnitario: string;
  valor: string;
  observacao: string;
};

function valorUnitarioProdutoOsLinha(produtoOs: ProdutoOsLinha) {
  return parseMoney(produtoOs.valorUnitario || produtoOs.valor || "R$ 0,00");
}

function valorTotalLinhaProdutoOsLinha(produtoOs: ProdutoOsLinha) {
  const qtd = Number(produtoOs.quantidade || 1) || 1;
  return valorUnitarioProdutoOsLinha(produtoOs) * qtd;
}

function produtoOsLinhaVazio(): ProdutoOsLinha {
  return {
    produtoId: "",
    quantidade: "1",
    valorUnitario: "R$ 0,00",
    valor: "R$ 0,00",
    observacao: "",
  };
}

function atualizarProdutoOsLinhaQuantidade(item: ProdutoOsLinha, quantidade: string): ProdutoOsLinha {
  const qtd = Number(quantidade) || 1;
  return {
    ...item,
    quantidade,
    valor: (valorUnitarioProdutoOsLinha(item) * qtd).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    }),
  };
}

function atualizarProdutoOsLinhaSelecao(
  item: ProdutoOsLinha,
  produto: { valor: number } | undefined,
  produtoId: string
): ProdutoOsLinha {
  const qtd = Number(item.quantidade || 1) || 1;
  const unit = produto?.valor ?? valorUnitarioProdutoOsLinha(item);
  const valorUnitario = unit.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return {
    ...item,
    produtoId,
    valorUnitario,
    valor: (unit * qtd).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
  };
}

function produtoOsLinhaFromInicial(linha: {
  produtoId: string;
  quantidade: string;
  valorUnitario: number;
  observacao: string;
}): ProdutoOsLinha {
  const qtd = Number(linha.quantidade || 1) || 1;
  const valorUnitario = linha.valorUnitario.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  return {
    produtoId: linha.produtoId,
    quantidade: linha.quantidade,
    valorUnitario,
    valor: (linha.valorUnitario * qtd).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    }),
    observacao: linha.observacao,
  };
}

function itensFromTrabalho(trabalho: TrabalhoEdicao): ItemAdicionado[] {
  const itens = (trabalho.instrucoes || "")
    .split("\n")
    .map((rawLine, index) => {
      const line = corrigirMojibakeUtf8(rawLine);
      const match = line.match(
        /^Item adicionado:\s*(.*?)\s*-\s*dentes\s*(.*?)\s*-\s*cor\s*(.*?)\s*-\s*qtd\s*(.*?)\s*-\s*valor\s*(.*)$/i
      );
      if (!match) return null;
      return {
        id: `${trabalho.id}-${index}`,
        servico: match[1]?.trim() || trabalho.tipoProtese,
        categoria:
          line.match(/ - categoria (.*?)(?: - desc| - situação| - produtoId| - urgente| - repetição| - repeticao| - obs|$)/i)?.[1]?.trim() ||
          trabalho.escala ||
          "",
        numeroDente: match[2]?.trim() || trabalho.dentes || "-",
        corDente: match[3]?.trim() || trabalho.cor || "-",
        quantidade: match[4]?.trim() || "1",
        valor: parseMoney(line.match(/ - valor (.*?)(?: - categoria| - desc| - situação| - produtoId| - urgente| - repetição| - repeticao| - obs|$)/i)?.[1] || match[5] || ""),
        desconto:
          line.match(
            / - desc (.*?)(?: - descTipo| - categoria| - situação| - produtoId| - urgente| - repetição| - repeticao| - obs|$)/i
          )?.[1]?.trim() || "0,00",
        descontoTipo: parseDescontoTipoLinhaItem(
          line,
          line.match(
            / - desc (.*?)(?: - descTipo| - categoria| - situação| - produtoId| - urgente| - repetição| - repeticao| - obs|$)/i
          )?.[1]?.trim() || "0,00"
        ),
        situacao: extrairSituacaoItemLinha(line, trabalho.status),
        produtoId: line.match(/ - produtoId (.*?)(?: - urgente| - repetição| - repeticao| - obs|$)/i)?.[1]?.trim() || "",
        observacao: line.match(/ - obs (.*)$/i)?.[1]?.trim() || "",
        urgente: / - urgente(?: -|$)/i.test(line),
        repeticao: / - repetição(?: -|$)| - repeticao(?: -|$)/i.test(line),
      };
    })
    .filter(Boolean) as ItemAdicionado[];

  if (itens.length > 0) return itens;

  return [
    {
      id: `${trabalho.id}-principal`,
      servico: trabalho.tipoProtese,
      categoria: trabalho.escala || "",
      numeroDente: trabalho.dentes || "-",
      corDente: trabalho.cor || "-",
      quantidade: "1",
      valor: trabalho.valor || 0,
      desconto: "0,00",
      situacao: normalizarChaveStatusOs(trabalho.status),
      urgente: false,
      repeticao: false,
    },
  ];
}

export default function OrdemServicoPage() {
  const { t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const osNumeroParam = searchParams.get("os");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const trabalhoContextoRef = useRef<TrabalhoEdicao | null>(null);
  const prazosOsAplicadosRef = useRef("");
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [lancamentosFinanceiros, setLancamentosFinanceiros] = useState<LancamentoFinanceiro[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [opcoesTerceirizados, setOpcoesTerceirizados] = useState<TerceirizadoOpcao[]>([]);
  const [tabelaPrecoAtual, setTabelaPrecoAtual] = useState("Tabela Principal");
  const [categoriasPorTabelaPreco, setCategoriasPorTabelaPreco] = useState<Record<string, CategoriaTabelaPreco[]>>({});
  const [materiais, setMateriais] = useState<string[]>([]);
  const [materiaisCarregados, setMateriaisCarregados] = useState(false);
  const [materiaisSelecionados, setMateriaisSelecionados] = useState<string[]>([]);
  const [materialQuantidades, setMaterialQuantidades] = useState<Record<string, number>>({});
  const [materialAberto, setMaterialAberto] = useState(false);
  const [buscaMaterial, setBuscaMaterial] = useState("");
  const [novoMaterial, setNovoMaterial] = useState("");
  const [modalMaterialAberto, setModalMaterialAberto] = useState(false);
  const [tipoDenticao, setTipoDenticao] = useState<TipoDenticao>("permanente");
  const [dentes, setDentes] = useState<string[]>([]);
  const [erroLimiteMbAnexos, setErroLimiteMbAnexos] = useState<string | null>(null);
  const [anexosExistentes, setAnexosExistentes] = useState<ArquivoOs[]>([]);
  const anexosUpload = useUploadAnexosOs((novos) => {
    setAnexosExistentes((atuais) => {
      const urls = new Set(atuais.map((anexo) => anexo.url));
      const merged = [...atuais];
      for (const anexo of novos) {
        if (!urls.has(anexo.url)) merged.push(anexo);
      }
      return merged;
    });
  });
  const arquivos = anexosUpload.pendentes;
  const [nomeUsuarioSessao, setNomeUsuarioSessao] = useState("");
  const { esgotado: galeriaEsgotada, mensagemBloqueioUpload, podeEnviarArquivos } =
    useArmazenamentoGaleria();
  const [abaServico, setAbaServico] = useState<
    "etapas" | "produtos" | "colaboradores" | "terceirizados"
  >("etapas");
  const [modelosEtapas, setModelosEtapas] = useState<EtapaCadastro[]>([]);
  const [setoresCadastrados, setSetoresCadastrados] = useState<SetorCadastro[]>([]);
  const [colaboradoresOpcoes, setColaboradoresOpcoes] = useState<ColaboradorListagem[]>([]);
  const [etapas, setEtapas] = useState<EtapaOsForm[]>([]);
  const [indiceEtapaAtual, setIndiceEtapaAtual] = useState(0);
  const [calendarioEtapaAberto, setCalendarioEtapaAberto] = useState<number | null>(null);
  const [avisoEtapa, setAvisoEtapa] = useState("");
  const [exigeAnteriorFinalizada, setExigeAnteriorFinalizada] = useState(
    () => carregarConfiguracoesGerais().producaoEtapaExigeAnteriorFinalizada
  );
  const [produtosOs, setProdutosOs] = useState<ProdutoOsLinha[]>([]);
  const [colaboradores, setColaboradores] = useState<
    Array<{ nome: string; comissao: string; etapa: string }>
  >([]);
  const [terceirizados, setTerceirizados] = useState<
    Array<{ nome: string; servico: string; custo: string }>
  >([]);
  const [itensAdicionados, setItensAdicionados] = useState<ItemAdicionado[]>([]);
  const [itemSelecionadoId, setItemSelecionadoId] = useState<string | null>(null);
  const [grupoOsRegistros, setGrupoOsRegistros] = useState<
    Array<{
      id: string;
      segmentoFaturamento: SegmentoFaturamento;
      instrucoes?: string | null;
    }>
  >([]);
  const [salvando, setSalvando] = useState(false);
  const [metaGrupoOsEdicao, setMetaGrupoOsEdicao] = useState<{
    clienteId: string;
    pacienteId: string;
    numeroOs: number;
    grupoOsId: string;
    dataEntrada: string;
  } | null>(null);
  const [imprimirOsAposSalvar, setImprimirOsAposSalvar] = useState<{
    trabalho: TrabalhoImpressaoOs;
    multiplosSegmentos: boolean;
  } | null>(null);
  const [avisoAdicionarServico, setAvisoAdicionarServico] = useState("");
  const [mostrarAlertasObrigatorios, setMostrarAlertasObrigatorios] = useState(false);
  const [avisoPacienteDuplicado, setAvisoPacienteDuplicado] = useState<{
    numerosOs: number[];
  } | null>(null);
  const [form, setForm] = useState({
    numeroOs: "",
    osExterna: "",
    clienteId: "",
    pacienteNome: "",
    prioridadeOs: "media" as PrioridadeOsForm,
    setorOs: "",
    casoUrgente: "",
    caixa: "",
    dentista: "",
    materialEnviado: "",
    produtoId: "",
    tipoProtese: "",
    categoria: "",
    quantidade: "1",
    valor: "R$ 0,00",
    descontoTipo: "percentual",
    desconto: "0,00",
    dataLancamento: new Date().toLocaleDateString("pt-BR"),
    dataLaboratorio: "",
    horaLaboratorio: "",
    dataDentista: "",
    horaDentista: "",
    escala: "",
    cor: "",
    situacao: "producao",
    urgente: false,
    repeticao: false,
    instrucoes: "",
    observacoes: "",
  });

  const paginaPronta = usePageReady(async () => {
    if (typeof window === "undefined") return;

    try {
      const dados = carregarDadosTabelaPrecoOs();
      setTabelaPrecoAtual(dados.tabela);
      setCategoriasPorTabelaPreco(
        dados.categoriasPorTabela ??
          TABELA_PRECOS_VAZIA.categoriasPorTabela ?? { "Tabela Principal": [] }
      );
    } catch {
      setCategoriasPorTabelaPreco(
        TABELA_PRECOS_VAZIA.categoriasPorTabela ?? { "Tabela Principal": [] }
      );
    }

    try {
      const fornecedores = readStorage<TerceirizadoStorage[]>(FORNECEDORES_STORAGE_KEY, []);
      const prestadores = readStorage<TerceirizadoStorage[]>(PRESTADORES_STORAGE_KEY, []);
      const fornecedoresAtivos: TerceirizadoOpcao[] = Array.isArray(fornecedores)
        ? fornecedores
            .filter((fornecedor) => fornecedor?.nome)
            .map((fornecedor) => ({
              id: `fornecedor-${fornecedor.id || fornecedor.nome}`,
              nome: String(fornecedor.nome),
              origem: "fornecedor" as const,
            }))
        : [];
      const prestadoresAtivos: TerceirizadoOpcao[] = Array.isArray(prestadores)
        ? prestadores
            .filter((prestador) => prestador?.nome)
            .map((prestador) => ({
              id: `prestador-${prestador.id || prestador.nome}`,
              nome: String(prestador.nome),
              origem: "prestador" as const,
              valorComissao: String(prestador.valorComissao || "0,00%"),
              valorComissaoRepeticao: String(prestador.valorComissaoRepeticao || "0,00%"),
              tipoServico: String(prestador.tipoServico || ""),
            }))
        : [];
      setOpcoesTerceirizados([...prestadoresAtivos, ...fornecedoresAtivos]);
    } catch {
      setOpcoesTerceirizados([]);
    }

    try {
      setMateriais(carregarMateriaisDentistaCadastro());
    } catch {
      setMateriais([]);
    }
    setMateriaisCarregados(true);

    try {
      const parsed = readStorage<EtapaCadastro[]>(ETAPAS_STORAGE_KEY, []);
      const setoresParsed = readStorage<SetorCadastro[]>(SETORES_STORAGE_KEY, []);
      setModelosEtapas(Array.isArray(parsed) ? parsed : []);
      setSetoresCadastrados(Array.isArray(setoresParsed) ? setoresParsed : []);
      setColaboradoresOpcoes(carregarColaboradoresListagem());
    } catch {
      setModelosEtapas([]);
      setSetoresCadastrados([]);
      setColaboradoresOpcoes(carregarColaboradoresListagem());
    }

    function aplicarExtrasEstoque(lista: Produto[]) {
      const extras = getProdutosEstoqueExtras();
      return lista.map((produto) => ({
        ...produto,
        ...extras[produto.id],
        estoque: Number(extras[produto.id]?.estoque ?? produto.estoque ?? 0),
        unidadeMedida: String(extras[produto.id]?.unidadeMedida ?? produto.unidadeMedida ?? "un (Unitário)"),
      }));
    }

    async function carregarProdutosOs() {
      const lista = await carregarProdutosListagem();
      setProdutos(aplicarExtrasEstoque(lista));
    }

    async function fetchJson(url: string, fallback: unknown) {
      try {
        const response = await fetch(url);
        if (!response.ok) return fallback;
        return await response.json();
      } catch {
        return fallback;
      }
    }

    const contexto = await fetchTrabalhoContexto({ osId: editId });
    if (contexto.ok) {
      const dados = contexto.dados;
      setClientes(dados.clientes);
      setLancamentosFinanceiros(dados.lancamentosReceita);
      if (!editId) {
        setForm((current) => ({ ...current, numeroOs: String(dados.proximoNumeroOs) }));
      }
      setProdutos(aplicarExtrasEstoque(dados.produtos));
      setModelosEtapas(dados.etapas);
      setSetoresCadastrados(dados.setores);
      setColaboradoresOpcoes(
        dados.colaboradores.filter((item) => !colaboradorEstaExcluido(item))
      );
      setExigeAnteriorFinalizada(dados.configuracoesGerais.producaoEtapaExigeAnteriorFinalizada);
      setTabelaPrecoAtual(dados.tabelaPrecos.tabela);
      setCategoriasPorTabelaPreco(
        Object.keys(dados.tabelaPrecos.categoriasPorTabela).length > 0
          ? dados.tabelaPrecos.categoriasPorTabela
          : TABELA_PRECOS_VAZIA.categoriasPorTabela ?? { "Tabela Principal": [] }
      );
      if (dados.trabalho) {
        trabalhoContextoRef.current = dados.trabalho as TrabalhoEdicao;
      }
    } else {
      const [clientesData, nextOsData, financeiroData] = await Promise.all([
        fetchJson("/api/clientes", []),
        fetchJson("/api/trabalhos/next-os", null),
        fetchJson("/api/financeiro?tipo=receita", null),
      ]);

      await carregarProdutosOs();

      if (Array.isArray(clientesData)) setClientes(clientesData);
      if (
        financeiroData &&
        typeof financeiroData === "object" &&
        "lancamentos" in financeiroData &&
        Array.isArray((financeiroData as { lancamentos: LancamentoFinanceiro[] }).lancamentos)
      ) {
        setLancamentosFinanceiros((financeiroData as { lancamentos: LancamentoFinanceiro[] }).lancamentos);
      }
      if (nextOsData && typeof nextOsData === "object" && "numeroOs" in nextOsData) {
        setForm((current) => ({ ...current, numeroOs: String(nextOsData.numeroOs) }));
      }
    }
  });

  useEffect(() => {
    let ativo = true;
    void fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { name?: string } | null) => {
        if (!ativo) return;
        const nome = typeof data?.name === "string" ? data.name.trim() : "";
        if (nome) setNomeUsuarioSessao(nome);
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (!paginaPronta || typeof window === "undefined") return;

    function carregarOpcoesTerceirizados() {
      try {
        const fornecedores = readStorage<TerceirizadoStorage[]>(FORNECEDORES_STORAGE_KEY, []);
        const prestadores = readStorage<TerceirizadoStorage[]>(PRESTADORES_STORAGE_KEY, []);

        const fornecedoresAtivos: TerceirizadoOpcao[] = Array.isArray(fornecedores)
          ? fornecedores
              .filter((fornecedor) => fornecedor?.nome)
              .map((fornecedor) => ({
                id: `fornecedor-${fornecedor.id || fornecedor.nome}`,
                nome: String(fornecedor.nome),
                origem: "fornecedor",
              }))
          : [];
        const prestadoresAtivos: TerceirizadoOpcao[] = Array.isArray(prestadores)
          ? prestadores
              .filter((prestador) => prestador?.nome)
              .map((prestador) => ({
                id: `prestador-${prestador.id || prestador.nome}`,
                nome: String(prestador.nome),
                origem: "prestador",
                valorComissao: String(prestador.valorComissao || "0,00%"),
                valorComissaoRepeticao: String(prestador.valorComissaoRepeticao || "0,00%"),
                tipoServico: String(prestador.tipoServico || ""),
              }))
          : [];

        setOpcoesTerceirizados([...prestadoresAtivos, ...fornecedoresAtivos]);
      } catch {
        setOpcoesTerceirizados([]);
      }
    }

    carregarOpcoesTerceirizados();
  }, [paginaPronta]);

  useEffect(() => {
    const atualizar = () => {
      setExigeAnteriorFinalizada(
        carregarConfiguracoesGerais().producaoEtapaExigeAnteriorFinalizada
      );
    };
    atualizar();
    window.addEventListener(CONFIG_GERAIS_ATUALIZADA_EVENT, atualizar);
    return () => window.removeEventListener(CONFIG_GERAIS_ATUALIZADA_EVENT, atualizar);
  }, []);

  useEffect(() => {
    if (!avisoEtapa) return;
    const timer = window.setTimeout(() => setAvisoEtapa(""), 4000);
    return () => window.clearTimeout(timer);
  }, [avisoEtapa]);

  useEffect(() => {
    if (!paginaPronta || typeof window === "undefined") return;

    function carregarMateriaisDentista() {
      try {
        const lista = carregarMateriaisDentistaCadastro();
        setMateriais(lista);
        setMateriaisSelecionados((selecionados) => {
          const atualizados = selecionados.filter((material) => lista.includes(material));
          if (atualizados.length !== selecionados.length) {
            const quantidades = Object.fromEntries(
              Object.entries(materialQuantidades).filter(([material]) => lista.includes(material))
            ) as Record<string, number>;
            setMaterialQuantidades(quantidades);
            updateMaterialEnviado(atualizados, quantidades);
          }
          return atualizados;
        });
      } catch {
        setMateriais([]);
      } finally {
        setMateriaisCarregados(true);
      }
    }

    carregarMateriaisDentista();
  }, [paginaPronta]);

  useEffect(() => {
    if (editId || !paginaPronta || !form.clienteId || !nomePacienteProntoParaVerificacaoDuplicata(form.pacienteNome)) {
      setAvisoPacienteDuplicado(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({
        clienteId: form.clienteId,
        nome: form.pacienteNome.trim(),
      });
      void fetch(`/api/trabalhos/verificar-paciente?${params}`, { signal: controller.signal })
        .then(async (res) => {
          if (!res.ok) {
            setAvisoPacienteDuplicado(null);
            return;
          }
          const data = (await res.json()) as { duplicado?: boolean; numerosOs?: number[] };
          setAvisoPacienteDuplicado(
            data.duplicado && data.numerosOs?.length
              ? { numerosOs: data.numerosOs }
              : null
          );
        })
        .catch(() => {
          /* abort ou rede */
        });
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [editId, form.clienteId, form.pacienteNome, paginaPronta]);

  useEffect(() => {
    if (!paginaPronta || typeof window === "undefined") return;

    function sincronizarTabelaPrecos() {
      const dados = carregarDadosTabelaPrecoOs();
      if (Object.keys(dados.categoriasPorTabela).length > 0) {
        setCategoriasPorTabelaPreco(dados.categoriasPorTabela);
        setTabelaPrecoAtual(dados.tabela);
      }
    }

    sincronizarTabelaPrecos();
    window.addEventListener(TABELA_PRECOS_EVENT, sincronizarTabelaPrecos);
    window.addEventListener(ARMAZENAMENTO_LAB_PRONTO_EVENT, sincronizarTabelaPrecos);
    window.addEventListener("focus", sincronizarTabelaPrecos);
    return () => {
      window.removeEventListener(TABELA_PRECOS_EVENT, sincronizarTabelaPrecos);
      window.removeEventListener(ARMAZENAMENTO_LAB_PRONTO_EVENT, sincronizarTabelaPrecos);
      window.removeEventListener("focus", sincronizarTabelaPrecos);
    };
  }, [paginaPronta]);

  useEffect(() => {
    if (!paginaPronta || typeof window === "undefined") return;

    function carregarModelosEtapasESetores() {
      try {
        setModelosEtapas(carregarEtapasCadastro());
        setSetoresCadastrados(carregarSetoresCadastro());
        setColaboradoresOpcoes(carregarColaboradoresListagem());
      } catch {
        setModelosEtapas([]);
        setSetoresCadastrados([]);
        setColaboradoresOpcoes(carregarColaboradoresListagem());
      }
    }

    carregarModelosEtapasESetores();
    window.addEventListener("storage", carregarModelosEtapasESetores);
    window.addEventListener(COLABORADORES_ATUALIZADOS_EVENT, carregarModelosEtapasESetores);
    return () => {
      window.removeEventListener("storage", carregarModelosEtapasESetores);
      window.removeEventListener(COLABORADORES_ATUALIZADOS_EVENT, carregarModelosEtapasESetores);
    };
  }, [paginaPronta]);

  useEffect(() => {
    if (!editId || modelosEtapas.length === 0) return;
    setEtapas((prev) =>
      prev.map((etapa) => ({
        ...etapa,
        setor: etapa.setor || modeloEtapa(etapa.nome)?.setor || "",
      }))
    );
  }, [editId, modelosEtapas]);

  useEffect(() => {
    if (!paginaPronta || typeof window === "undefined") return;
    const handler = () => {
      try {
        setMateriais(carregarMateriaisDentistaCadastro());
      } catch {
        setMateriais([]);
      }
    };
    window.addEventListener(MATERIAIS_DENTISTA_ATUALIZADA_EVENT, handler);
    return () => window.removeEventListener(MATERIAIS_DENTISTA_ATUALIZADA_EVENT, handler);
  }, [paginaPronta]);

  useEffect(() => {
    if (!paginaPronta) return;

    async function recarregarProdutosOs() {
      const lista = await carregarProdutosListagem();
      const extras = getProdutosEstoqueExtras();
      setProdutos(
        lista.map((produto) => ({
          ...produto,
          ...extras[produto.id],
          estoque: Number(extras[produto.id]?.estoque ?? 0),
          unidadeMedida: String(extras[produto.id]?.unidadeMedida ?? "un (Unitário)"),
        }))
      );
    }

    window.addEventListener(PRODUTOS_ESTOQUE_EVENT, recarregarProdutosOs);
    return () => {
      window.removeEventListener(PRODUTOS_ESTOQUE_EVENT, recarregarProdutosOs);
    };
  }, [paginaPronta]);

  useEffect(() => {
    if (!editId || !paginaPronta) return;
    let mounted = true;

    async function carregarEdicao() {
      let payload = trabalhoContextoRef.current;
      if (!payload) {
        const res = await fetch(`/api/trabalhos/${editId}`);
        if (!res.ok) return;
        payload = (await res.json()) as TrabalhoEdicao;
      }
      if (!mounted || !payload) return;

      const grupo =
        Array.isArray(payload.grupo) && payload.grupo.length > 0 ? payload.grupo : [payload];
      const trabalho =
        grupo.find((item) => item.id === editId) ||
        grupo.find((item) => (item.segmentoFaturamento || "servico") === "servico") ||
        grupo[0];
      if (!trabalho) return;

      setGrupoOsRegistros(
        grupo.map((item) => ({
          id: item.id,
          segmentoFaturamento: (item.segmentoFaturamento || "servico") as SegmentoFaturamento,
          instrucoes: item.instrucoes,
          tipoProtese: item.tipoProtese,
        }))
      );
      setAnexosExistentes(anexosFromGrupoTrabalhos(grupo));

      const dentesTexto = trabalho.dentes || "";
      const itensCarregados = grupo.flatMap((item) => itensFromTrabalho(item));
      const primeiroItem = itensCarregados[0];
      const textosInstrucoesGrupo = grupo.map((item) => item.instrucoes || "");
      const instrucoesGrupo =
        textosInstrucoesGrupo.find((texto) => texto.trim().length > 0) ||
        trabalho.instrucoes ||
        "";
      const linhasInstrucoes = instrucoesGrupo.split("\n");
      const valorLinha = (prefixo: string) =>
        linhasInstrucoes
          .find((line) => line.startsWith(prefixo))
          ?.replace(prefixo, "")
          .trim() || "";
      const dentesBase = primeiroItem?.numeroDente || dentesTexto;
      const dentesExplicitos = dentesBase
        .split(",")
        .map((dente) => dente.trim())
        .filter((dente) => /^\d+$/.test(dente));
      const denticaoCarregada = tipoDenticaoFromDentes(dentesExplicitos);
      const dentesCarregados = dentesFromResumo(dentesBase, denticaoCarregada);

      const descontoCliente = clienteConfigFromObservacoes(trabalho.cliente?.observacoes).descontoGeral;
      const descontoItem = primeiroItem?.desconto || "0,00";
      const valorUnitarioEdicao =
        primeiroItem && Number(primeiroItem.quantidade || 1) > 0
          ? primeiroItem.valor / Number(primeiroItem.quantidade || 1)
          : 0;
      const descontoEdicao = descontoItemResolvidoParaValor(
        valorUnitarioEdicao,
        descontoItem,
        descontoCliente,
        primeiroItem?.descontoTipo
      );

      setTipoDenticao(denticaoCarregada);
      setDentes(Array.from(new Set(dentesCarregados)));
      setItensAdicionados(itensCarregados);
      setItemSelecionadoId(null);
      setProdutosOs([]);

      const complementos = parseComplementosInstrucoesGrupo(
        grupo.map((item) => item.instrucoes || "")
      );
      const etapasCarregadas = complementos.etapas.map((etapa) =>
        sincronizarComissaoEtapa({
          nome: etapa.nome,
          setor: "",
          responsavel: etapa.responsavel,
          prazo: etapa.prazo,
          observacao: etapa.observacao,
        })
      );
      setEtapas(etapasCarregadas);
      const itemId =
        itensDaOsModulo({
          id: trabalho.id,
          numeroOs: trabalho.numeroOs,
          tipoProtese: trabalho.tipoProtese,
          valor: trabalho.valor ?? 0,
          status: trabalho.status,
          instrucoes: trabalho.instrucoes,
        })[0]?.id ?? `${trabalho.id}-principal`;
      const concluidas = etapasConcluidasModulo(`${trabalho.id}:${itemId}`);
      setIndiceEtapaAtual(indiceEtapaAtualDeConcluidas(concluidas, etapasCarregadas.length));
      setColaboradores(
        complementos.colaboradores.map((item) => ({
          nome: item.nome,
          comissao: formatarComissaoComTipo(tipoComissaoDeTexto(item.comissao), item.comissao),
          etapa: item.etapa,
        }))
      );
      setTerceirizados(
        complementos.terceirizados.map((item) => ({
          nome: item.nome,
          servico: item.servico,
          custo: item.custo,
        }))
      );

      setMetaGrupoOsEdicao({
        clienteId: trabalho.clienteId,
        pacienteId: trabalho.pacienteId || "",
        numeroOs: trabalho.numeroOs,
        grupoOsId: trabalho.grupoOsId || trabalho.id,
        dataEntrada: trabalho.dataEntrada,
      });

      const dataLancamentoEdicao = dateToBrShort(new Date(trabalho.dataEntrada));
      const prazosEdicao = completarPrazosOsComTabela({
        atuais: prazosSalvosNasInstrucoes(instrucoesGrupo),
        servico: servicoComPrazoPorNomes(
          [...itensCarregados.map((item) => item.servico), trabalho.tipoProtese],
          (nome) => buscarServicoNaTabela(categoriasTabelaPreco, nome)
        ),
        dataBase: parseBrDate(dataLancamentoEdicao) || new Date(trabalho.dataEntrada),
        dataPrevistaLaboratorio: trabalho.dataPrevista
          ? dateToBrShort(new Date(trabalho.dataPrevista))
          : "",
      });

      setForm((current) => ({
        ...current,
        numeroOs: String(trabalho.numeroOs),
        osExterna: extrairOsExterna(instrucoesGrupo),
        clienteId: trabalho.clienteId,
        pacienteNome: trabalho.paciente?.nome || "",
        prioridadeOs:
          parsePrioridadeOsInstrucoes(textosInstrucoesGrupo.join("\n")) ||
          normalizarPrioridadeOsForm(valorLinha("Prioridade:")) ||
          "media",
        setorOs:
          parseSetorOsInstrucoes(textosInstrucoesGrupo.join("\n")) ||
          setorResponsavelDasEtapas(complementos.etapas, modelosEtapas),
        caixa: valorLinha("Caixa:"),
        dentista: valorLinha("Dentista:") || valorLinha("Dentista convidado:"),
        tipoProtese: "",
        categoria: "",
        quantidade: "1",
        valor: "R$ 0,00",
        descontoTipo: "percentual",
        desconto: "0,00",
        dataLancamento: dataLancamentoEdicao,
        dataLaboratorio: prazosEdicao.dataLaboratorio,
        horaLaboratorio: prazosEdicao.horaLaboratorio,
        dataDentista: prazosEdicao.dataDentista,
        horaDentista: prazosEdicao.horaDentista,
        escala: normalizarEscalaOs(categoriasTabelaCompleta, trabalho.escala),
        cor: trabalho.cor || "",
        materialEnviado: trabalho.material || "",
        situacao: normalizarChaveStatusOs(trabalho.status),
        urgente: Boolean(primeiroItem?.urgente),
        repeticao: Boolean(primeiroItem?.repeticao),
        observacoes: trabalho.observacoes || "",
        instrucoes: complementos.textoLivre,
      }));
    }

    carregarEdicao();
    return () => {
      setGrupoOsRegistros([]);
      setMetaGrupoOsEdicao(null);
      setAnexosExistentes([]);
      trabalhoContextoRef.current = null;
      mounted = false;
    };
  }, [editId, paginaPronta]);

  useEffect(() => {
    if (editId || !osNumeroParam) return;
    const numero = Number(osNumeroParam);
    if (!Number.isFinite(numero)) return;

    void (async () => {
      try {
        let lista: Array<{ id?: string; numeroOs?: number }> = [];
        await carregarJsonCache<Array<{ id?: string; numeroOs?: number }>>(
          "/api/trabalhos",
          (dados) => {
            lista = Array.isArray(dados) ? dados : [];
          }
        );
        if (!Array.isArray(lista)) return;
        const trabalho = lista.find(
          (t: { numeroOs?: number }) => Number(t.numeroOs) === numero
        );
        if (trabalho?.id) {
          sairParaRotaApp(`/app/producao/os?edit=${trabalho.id}`);
        }
      } catch {
        // ignora
      }
    })();
  }, [editId, osNumeroParam, router]);

  function parseCurrency(value: string) {
    return Number(value.replace(/\D/g, "")) / 100;
  }

  function clienteConfigFromObservacoes(observacoes?: string | null) {
    const texto = observacoes || "";
    const value = (prefix: string) =>
      texto
        .split("\n")
        .find((line) => line.startsWith(prefix))
        ?.replace(prefix, "")
        .trim() || "";

    return {
      tabelaPreco: value("Tabela de Preço:"),
      descontoGeral: clienteDescontoGeralDeObservacoes(observacoes),
      descontoGeralTipo: clienteDescontoGeralTipoDeObservacoes(observacoes),
      limiteSaldoDevedor: value("Limite Saldo Devedor:"),
    };
  }

  function clienteConfig(clienteId: string) {
    const cliente = clientes.find((item) => item.id === clienteId);
    return clienteConfigFromObservacoes(cliente?.observacoes || "");
  }

  const tabelaPrecoSelecionada = useMemo(() => {
    const tabelaDoCliente = form.clienteId ? clienteConfig(form.clienteId).tabelaPreco : "";
    const chaveCliente = encontrarChaveTabelaPreco(categoriasPorTabelaPreco, tabelaDoCliente);
    if (chaveCliente) return chaveCliente;
    const chaveAtual = encontrarChaveTabelaPreco(categoriasPorTabelaPreco, tabelaPrecoAtual);
    if (chaveAtual) return chaveAtual;
    const primeiraComItens = Object.entries(categoriasPorTabelaPreco).find(
      ([, categorias]) => categoriasSelecionaveisNaOs(categorias).length > 0
    )?.[0];
    return primeiraComItens || Object.keys(categoriasPorTabelaPreco)[0] || "Tabela Principal";
  }, [clientes, form.clienteId, categoriasPorTabelaPreco, tabelaPrecoAtual]);

  const categoriasTabelaCompleta = categoriasPorTabelaPreco[tabelaPrecoSelecionada] || [];
  const categoriasTabelaPreco = categoriasSelecionaveisNaOs(categoriasTabelaCompleta);

  useEffect(() => {
    if (!editId) {
      prazosOsAplicadosRef.current = "";
      return;
    }
    if (prazosOsAplicadosRef.current === editId) return;
    if (categoriasTabelaPreco.length === 0) return;
    const servico = servicoComPrazoPorNomes(
      itensAdicionados.map((item) => item.servico),
      (nome) => buscarServicoNaTabela(categoriasTabelaPreco, nome)
    );
    if (!servico && itensAdicionados.length === 0) return;
    prazosOsAplicadosRef.current = editId;
    if (!servico) return;
    setForm((current) => {
      const completos = completarPrazosOsComTabela({
        atuais: {
          dataLaboratorio: current.dataLaboratorio,
          horaLaboratorio: current.horaLaboratorio,
          dataDentista: current.dataDentista,
          horaDentista: current.horaDentista,
        },
        servico,
        dataBase: parseBrDate(current.dataLancamento) || new Date(),
      });
      if (
        completos.dataLaboratorio === current.dataLaboratorio &&
        completos.dataDentista === current.dataDentista &&
        completos.horaLaboratorio === current.horaLaboratorio &&
        completos.horaDentista === current.horaDentista
      ) {
        return current;
      }
      return {
        ...current,
        dataLaboratorio: completos.dataLaboratorio,
        dataDentista: completos.dataDentista,
        horaLaboratorio: completos.horaLaboratorio,
        horaDentista: completos.horaDentista,
      };
    });
  }, [editId, itensAdicionados, categoriasTabelaPreco]);

  function recarregarTabelaPrecoOs() {
    const dados = carregarDadosTabelaPrecoOs();
    if (Object.keys(dados.categoriasPorTabela).length > 0) {
      setCategoriasPorTabelaPreco(dados.categoriasPorTabela);
    }
  }
  const categoriaAtualOs = useMemo(
    () => encontrarCategoriaTabela(categoriasTabelaPreco, form.categoria),
    [categoriasTabelaPreco, form.categoria]
  );
  const tipoItemCategoriaOs = tipoDominanteCategoriaOs(categoriaAtualOs);
  const rotulosItemOs = rotulosCampoItemOs(tipoItemCategoriaOs);
  const itensDaCategoria = useMemo(
    () => itensSelecionaveisCategoriaNaOs(categoriaAtualOs),
    [categoriaAtualOs]
  );
  const servicoOsAtual = useMemo(() => {
    const nome = form.tipoProtese.trim();
    if (!nome || /^Transporte:/i.test(nome) || /^Produto:/i.test(nome)) return undefined;
    return buscarServicoNaTabela(categoriasTabelaPreco, nome);
  }, [form.tipoProtese, categoriasTabelaPreco]);
  const tipoCobrancaOs = normalizarTipoCobrancaServico(servicoOsAtual?.tipoCobranca);
  const quantidadeManualOs = tipoCobrancaPermiteQuantidadeManual(tipoCobrancaOs);

  useEffect(() => {
    if (quantidadeManualOs) return;
    const listas = dentesPorDenticao();
    const quantidade = quantidadeTextoPorTipoCobranca(
      tipoCobrancaOs,
      dentes,
      listas.superiores,
      listas.inferiores
    );
    setForm((current) =>
      current.quantidade === quantidade ? current : { ...current, quantidade }
    );
  }, [dentes, tipoDenticao, tipoCobrancaOs, quantidadeManualOs]);

  useEffect(() => {
    if (quantidadeManualOs || !itemSelecionadoId) return;
    const qtd = quantidadeNumericaOs(form.quantidade);
    const valor = parseCurrency(form.valor) * qtd;
    const numeroDente = numeroDenteServico();
    setItensAdicionados((atuais) => {
      const item = atuais.find((entry) => entry.id === itemSelecionadoId);
      if (!item || tipoItemAdicionado(item) !== "servico") return atuais;
      if (
        item.quantidade === form.quantidade &&
        Math.abs(item.valor - valor) < 0.01 &&
        item.numeroDente === numeroDente
      ) {
        return atuais;
      }
      return atuais.map((entry) =>
        entry.id === itemSelecionadoId
          ? { ...entry, quantidade: form.quantidade, valor, numeroDente }
          : entry
      );
    });
  }, [
    form.quantidade,
    form.valor,
    dentes,
    tipoDenticao,
    itemSelecionadoId,
    quantidadeManualOs,
  ]);

  const produtosOpcoesOs = useMemo(() => {
    return montarProdutosOpcoesOs(categoriasTabelaCompleta, produtos, servicoOsAtual);
  }, [servicoOsAtual, categoriasTabelaCompleta, produtos]);

  const modelosEtapasOs = useMemo(() => {
    if (!servicoOsAtual) return [];
    return modelosEtapasParaOsServico(servicoOsAtual, modelosEtapas);
  }, [servicoOsAtual, modelosEtapas]);

  const exibeLinhasEtapasOs = Boolean(
    servicoOsAtual &&
      servicoTemEtapasNaTabela(servicoOsAtual) &&
      etapas.some((etapa) => etapa.nome.trim())
  );
  const colaboradoresComissaoServico = useMemo(
    () => comissoesColaboradoresDoServico(servicoOsAtual),
    [servicoOsAtual]
  );
  const terceirizadosComissaoServico = useMemo(
    () => comissoesTerceirizadosDoServico(servicoOsAtual),
    [servicoOsAtual]
  );

  function valorBaseComissaoTerceirizadoOs() {
    if (servicoOsAtual) {
      return servicoOsAtual.valor * Number(form.quantidade || 1);
    }
    return parseCurrency(form.valor) * Number(form.quantidade || 1);
  }

  function comissaoColaboradorCadastroOs(cadastro: ColaboradorListagem) {
    const tipoRaw = form.repeticao
      ? cadastro.tipoValorComissaoRepeticao
      : cadastro.tipoValorComissao;
    const tipo = tipoRaw === "R$" ? "R$" : "%";
    const bruto = comissaoCadastroColaborador(
      {
        tipoContratacao: cadastro.tipoContratacao,
        valorComissao: cadastro.comissaoPercentual,
        comissaoRepeticao: cadastro.comissaoRepeticao,
      },
      cadastro.comissaoPercentual,
      Boolean(form.repeticao)
    );
    return formatarComissaoComTipo(tipo, bruto);
  }

  /** Base da comissão: só o serviço atual (nunca produto nem transporte). */
  function valorBaseComissaoColaboradorOs() {
    if (servicoOsAtual) {
      const subtotal = servicoOsAtual.valor * Number(form.quantidade || 1);
      return valorComDesconto(subtotal, form.descontoTipo, form.desconto);
    }
    if (form.tipoProtese.trim() && !/^Transporte:/i.test(form.tipoProtese) && !/^Produto:/i.test(form.tipoProtese)) {
      const subtotal = parseCurrency(form.valor) * Number(form.quantidade || 1);
      return valorComDesconto(subtotal, form.descontoTipo, form.desconto);
    }
    return itensAdicionados
      .filter((item) => tipoItemAdicionado(item) === "servico")
      .reduce(
        (sum, item) => sum + valorComDesconto(item.valor, item.descontoTipo, item.desconto),
        0
      );
  }

  function exibicaoComissaoColaboradorCalculadaOs(colaborador: {
    nome: string;
    comissao: string;
  }) {
    const cadastro = colaboradoresOpcoes.find((item) => item.nome === colaborador.nome);
    const comissaoTabela = comissaoColaboradorNaTabelaServico(
      servicoOsAtual,
      colaborador.nome,
      form.repeticao
    );
    let tipo: "%" | "R$" = tipoComissaoDeTexto(colaborador.comissao);
    let taxa = colaborador.comissao;
    if (comissaoTabela) {
      tipo = "%";
      taxa = comissaoTabela;
    } else if (cadastro) {
      const tipoRaw = form.repeticao
        ? cadastro.tipoValorComissaoRepeticao
        : cadastro.tipoValorComissao;
      tipo = tipoRaw === "R$" ? "R$" : "%";
      taxa = comissaoCadastroColaborador(
        {
          tipoContratacao: cadastro.tipoContratacao,
          valorComissao: cadastro.comissaoPercentual,
          comissaoRepeticao: cadastro.comissaoRepeticao,
        },
        cadastro.comissaoPercentual,
        Boolean(form.repeticao)
      );
    }
    const calculado = calcularComissaoSobreServicos(
      valorBaseComissaoColaboradorOs(),
      taxa,
      tipo
    );
    return {
      tipo: "R$" as const,
      valor: formatarComissaoCalculadaExibicao(calculado),
    };
  }

  function comissaoTerceirizadoCadastroOs(opcao: {
    valorComissao?: string;
    valorComissaoRepeticao?: string;
  }) {
    const raw = form.repeticao ? opcao.valorComissaoRepeticao : opcao.valorComissao;
    return formatarComissaoComTipo(tipoComissaoDeTexto(raw), raw || "0,00");
  }

  function aplicarComissoesServicoNaOs(servico: ServicoTabelaPrecoOs) {
    if (servicoTemComissoesColaboradoresNaTabela(servico)) {
      setColaboradores(colaboradoresIniciaisFormParaOsServico(servico, form.repeticao));
    } else {
      setColaboradores([]);
    }

    if (servicoTemComissoesTerceirizadosNaTabela(servico)) {
      setTerceirizados(
        terceirizadosIniciaisFormParaOsServico(
          servico,
          servico.valor * Number(form.quantidade || 1),
          form.repeticao
        )
      );
    } else {
      setTerceirizados([]);
    }
  }

  useEffect(() => {
    setColaboradores((atuais) => {
      if (atuais.length === 0) return atuais;
      let mudou = false;
      const proximos = atuais.map((item) => {
        if (!item.nome.trim()) return item;
        const comissaoTabela = comissaoColaboradorNaTabelaServico(
          servicoOsAtual,
          item.nome,
          form.repeticao
        );
        const cadastro = colaboradoresOpcoes.find((c) => c.nome === item.nome);
        const comissao = comissaoTabela
          ? formatarComissaoComTipo("%", comissaoTabela)
          : cadastro
            ? comissaoColaboradorCadastroOs(cadastro)
            : formatarComissaoComTipo("%", "0,00");
        if (item.comissao === comissao) return item;
        mudou = true;
        return { ...item, comissao };
      });
      return mudou ? proximos : atuais;
    });
  }, [form.repeticao, servicoOsAtual, colaboradoresOpcoes]);

  useEffect(() => {
    setTerceirizados((atuais) => {
      if (atuais.length === 0) return atuais;
      let mudou = false;
      const proximos = atuais.map((item) => {
        if (!item.nome.trim()) return item;
        const opcao = opcoesTerceirizados.find((terceirizado) => terceirizado.nome === item.nome);
        if (opcao) {
          const custo = comissaoTerceirizadoCadastroOs(opcao);
          if (item.custo === custo) return item;
          mudou = true;
          return { ...item, custo };
        }
        if (!servicoOsAtual || !servicoTemComissoesTerceirizadosNaTabela(servicoOsAtual)) {
          return item;
        }
        const linha = terceirizadosComissaoServico.find(
          (terceiro) => terceiro.nome.trim() === item.nome.trim()
        );
        if (!linha) return item;
        const custo = formatarComissaoComTipo(
          "%",
          form.repeticao ? linha.valorRepeticao : linha.valor
        );
        if (item.custo === custo) return item;
        mudou = true;
        return { ...item, custo };
      });
      return mudou ? proximos : atuais;
    });
  }, [
    form.repeticao,
    servicoOsAtual,
    terceirizadosComissaoServico,
    opcoesTerceirizados,
  ]);

  useEffect(() => {
    if (!form.categoria) return;
    const categoriaValida = categoriasTabelaPreco.some(
      (categoria) => categoria.nome === form.categoria || categoria.id === form.categoria
    );
    if (!categoriaValida) {
      setForm((atual) => ({
        ...atual,
        categoria: "",
        tipoProtese: "",
        valor: "R$ 0,00",
      }));
    }
  }, [categoriasTabelaPreco, tabelaPrecoSelecionada, form.categoria]);

  function categoriaDoServico(nomeServico: string) {
    const naTabelaAtual = categoriaDoServicoNaTabela(categoriasTabelaPreco, nomeServico);
    if (naTabelaAtual) return naTabelaAtual;

    return categoriaDoServicoNaTabela(Object.values(categoriasPorTabelaPreco).flat(), nomeServico);
  }

  function lancamentosResumoOs(): LancamentoResumo[] {
    return lancamentosFinanceiros.map((lancamento) => ({
      tipo: lancamento.tipo,
      status: lancamento.status,
      valor: lancamento.valor,
      data: lancamento.data ?? new Date().toISOString(),
      clienteId: lancamento.clienteId ?? lancamento.cliente?.id ?? null,
      descricao: lancamento.descricao ?? "",
    }));
  }

  const bloqueioSaldoDevedorOs = useMemo(() => {
    if (editId || !form.clienteId) return null;
    const cliente = clientes.find((item) => item.id === form.clienteId);
    return clienteBloqueadoNovaOsPorSaldoDevedor(
      form.clienteId,
      lancamentosResumoOs(),
      cliente?.observacoes
    );
  }, [editId, form.clienteId, clientes, lancamentosFinanceiros]);

  function nomeRepresentanteClienteAtual(clienteId = form.clienteId) {
    if (!clienteId) return "";
    const cliente = clientes.find((item) => item.id === clienteId);
    return nomeRepresentanteColaboradorCliente(cliente, colaboradoresOpcoes);
  }

  function aplicarRepresentanteClienteNaOs(
    etapasAtuais: typeof etapas,
    colaboradoresAtuais: typeof colaboradores,
    servico?: ServicoTabelaPrecoOs
  ) {
    const nome = nomeRepresentanteClienteAtual();
    if (!nome) {
      return { etapas: etapasAtuais, colaboradores: colaboradoresAtuais };
    }
    return {
      etapas: aplicarRepresentanteEmEtapasOs(etapasAtuais, nome, (etapa) =>
        sincronizarComissaoEtapa(etapa)
      ),
      colaboradores: aplicarRepresentanteEmColaboradoresOs(
        colaboradoresAtuais,
        nome,
        servico,
        form.repeticao,
        colaboradoresOpcoes
      ),
    };
  }

  function aplicarConfiguracaoCliente(clienteId: string) {
    const config = clienteConfig(clienteId);
    const descontoTipo = config.descontoGeralTipo || "percentual";
    const descontoCliente =
      config.descontoGeral || (descontoTipo === "valor" ? "R$ 0,00" : "0,00");
    setForm((current) => ({
      ...current,
      clienteId,
      descontoTipo,
      desconto: descontoFormularioParaValorUn(
        parseCurrency(current.valor),
        descontoTipo,
        descontoCliente,
        descontoCliente
      ),
    }));

    const representante = aplicarRepresentanteClienteNaOs(
      etapas,
      colaboradores,
      servicoOsAtual
    );
    setEtapas(representante.etapas);
    setColaboradores(representante.colaboradores);
  }

  function descontoGeralDoClienteSelecionado(clienteId = form.clienteId) {
    if (!clienteId) return { desconto: "0,00", descontoTipo: "percentual" as const };
    const config = clienteConfig(clienteId);
    return {
      desconto: config.descontoGeral || (config.descontoGeralTipo === "valor" ? "R$ 0,00" : "0,00"),
      descontoTipo: config.descontoGeralTipo || ("percentual" as const),
    };
  }

  useEffect(() => {
    if (!form.clienteId || itemSelecionadoId) return;
    const { desconto, descontoTipo } = descontoGeralDoClienteSelecionado(form.clienteId);
    setForm((current) => {
      const nextDesconto = descontoFormularioParaValorUn(
        parseCurrency(current.valor),
        descontoTipo,
        desconto,
        desconto
      );
      if (current.desconto === nextDesconto && current.descontoTipo === descontoTipo) {
        return current;
      }
      return { ...current, descontoTipo, desconto: nextDesconto };
    });
  }, [form.clienteId, clientes, itemSelecionadoId]);

  function formatCurrencyInput(value: string) {
    return parseCurrency(value).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function prazosDoServicoSelecionado(tipoProtese: string, dataLancamento: string) {
    const servico = buscarServicoNaTabela(categoriasTabelaPreco, tipoProtese);
    const basePrazo = parseBrDate(dataLancamento) || new Date();
    return servico ? calcularDatasPrazoServico(servico, basePrazo) : { dataLaboratorio: "", dataDentista: "" };
  }

  /** Valor do select principal (opções usam só o nome; produto/transporte gravam com prefixo). */
  function valorSelectServico() {
    const texto = form.tipoProtese.trim();
    if (/^(transporte|frete)\s*:/i.test(texto)) {
      return texto.replace(/^(transporte|frete)\s*:/i, "").trim();
    }
    if (/^produto:\s*/i.test(texto)) {
      return texto.replace(/^produto:\s*/i, "").trim();
    }
    return texto;
  }

  function selecionarCategoriaServico(categoriaNome: string) {
    setForm((current) => ({
      ...current,
      categoria: categoriaNome,
      tipoProtese: "",
      produtoId: "",
      valor: "R$ 0,00",
    }));
    setEtapas([]);
    setIndiceEtapaAtual(0);
    setColaboradores([]);
    setTerceirizados([]);
    setProdutosOs([]);
    setAvisoAdicionarServico("");
    setAbaServico("etapas");
  }

  function selecionarServicoTabela(servicoRef: string) {
    if (!servicoRef) {
      setForm((current) => ({
        ...current,
        tipoProtese: "",
        produtoId: "",
        valor: "R$ 0,00",
      }));
      setEtapas([]);
      setIndiceEtapaAtual(0);
      setColaboradores([]);
      setTerceirizados([]);
      setProdutosOs([]);
      return;
    }

    const servico = buscarItemNaCategoriaTabela(
      categoriasTabelaPreco,
      form.categoria,
      servicoRef
    );
    if (!servico) return;

    const tipo = servico.tipo || "servico";
    const valorNumero = servico.valor ?? 0;
    const valorFmt =
      servico.valor !== undefined
        ? valorNumero.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
        : "R$ 0,00";
    const descontoCliente = descontoGeralDoClienteSelecionado();
    const descontoServico =
      tipo === "servico"
        ? descontoFormularioParaValorUn(
            valorNumero,
            descontoCliente.descontoTipo,
            descontoCliente.desconto,
            descontoCliente.desconto
          )
        : descontoZeradoPorTipo(descontoCliente.descontoTipo);

    if (tipo === "transporte") {
      setProdutosOs([]);
      setEtapas([]);
      setIndiceEtapaAtual(0);
      setColaboradores([]);
      setTerceirizados([]);
      setForm((current) => ({
        ...current,
        tipoProtese: `Transporte: ${servico.nome}`,
        produtoId: "",
        valor: valorFmt,
        desconto: descontoServico,
        descontoTipo: descontoCliente.descontoTipo,
        quantidade: "1",
      }));
      setAvisoAdicionarServico("");
      return;
    }

    if (tipo === "produto") {
      setEtapas([]);
      setIndiceEtapaAtual(0);
      setColaboradores([]);
      setTerceirizados([]);
      setProdutosOs([]);
      setForm((current) => ({
        ...current,
        tipoProtese: `Produto: ${servico.nome}`,
        produtoId: servico.produtoId || servico.id,
        valor: valorFmt,
        desconto: descontoServico,
        descontoTipo: descontoCliente.descontoTipo,
        quantidade: "1",
      }));
      setAvisoAdicionarServico("");
      return;
    }

    const prazos = prazosDoServicoSelecionado(servico.nome, form.dataLancamento);
    const opcoesServico = montarProdutosOpcoesOs(categoriasTabelaCompleta, produtos, servico);
    const produtosIniciais = produtosOsIniciaisDoServico(servico, opcoesServico).map(
      produtoOsLinhaFromInicial
    );
    setProdutosOs(produtosIniciais);
    setForm((current) => ({
      ...current,
      tipoProtese: servico.nome,
      produtoId: "",
      valor: valorFmt,
      desconto: descontoServico,
      quantidade: quantidadeTextoPorTipoCobranca(
        normalizarTipoCobrancaServico(servico.tipoCobranca),
        dentes,
        dentesPorDenticao().superiores,
        dentesPorDenticao().inferiores,
        "1"
      ),
      ...prazosAoSelecionarServico(current, prazos),
    }));
    if (servicoTemEtapasNaTabela(servico)) {
      setIndiceEtapaAtual(0);
      setAbaServico("etapas");
    } else {
      setIndiceEtapaAtual(0);
    }

    const etapasIniciais = servicoTemEtapasNaTabela(servico)
      ? etapasIniciaisFormParaOsServico(
          servico,
          modelosEtapas,
          form.dataLancamento,
          form.horaLaboratorio
        ).map((etapa) => sincronizarComissaoEtapa(etapa))
      : [];

    const colaboradoresIniciais = servicoTemComissoesColaboradoresNaTabela(servico)
      ? colaboradoresIniciaisFormParaOsServico(servico, form.repeticao)
      : [];

    const comRepresentante = aplicarRepresentanteClienteNaOs(
      etapasIniciais,
      colaboradoresIniciais,
      servico
    );
    setEtapas(comRepresentante.etapas);
    setColaboradores(comRepresentante.colaboradores);
    const setorServico = setorResponsavelDasEtapas(comRepresentante.etapas, modelosEtapas);
    if (setorServico) {
      setForm((current) =>
        current.setorOs === setorServico ? current : { ...current, setorOs: setorServico }
      );
    }
    setAvisoAdicionarServico("");
  }

  function atualizarSituacaoEtapaOs(index: number, situacao: SituacaoEtapaServico) {
    const validacao = podeAlterarSituacaoEtapaServico({
      index,
      situacao,
      indiceAtual: indiceEtapaAtual,
      totalEtapas: etapas.length,
      exigeAnteriorFinalizada,
    });
    if (!validacao.permitido) {
      setAvisoEtapa(validacao.motivo || "Não é possível alterar esta etapa agora.");
      return;
    }
    setAvisoEtapa("");
    if (validacao.novoIndice !== undefined) {
      setIndiceEtapaAtual(validacao.novoIndice);
      return;
    }
    if (situacao === "atual") {
      setIndiceEtapaAtual(index);
    }
  }

  async function persistirEtapaAtualFormOs(trabalhoId: string, instrucoes?: string | null) {
    if (etapas.length === 0) return;
    const itemId =
      itensDaOsModulo({
        id: trabalhoId,
        numeroOs: Number(form.numeroOs) || 0,
        tipoProtese: form.tipoProtese,
        valor: parseCurrency(form.valor),
        status: form.situacao,
        instrucoes: instrucoes ?? form.instrucoes,
      })[0]?.id ?? `${trabalhoId}-principal`;
    await persistirEtapaAtualOs({
      trabalhoId,
      itemId,
      indiceAtual: indiceEtapaAtual,
      totalEtapas: etapas.length,
    });
  }

  function formatPercentInput(value: string) {
    const amount = Number(value.replace(/\D/g, "")) / 100;
    return amount.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function brDateToIso(value: string) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const [day, month, year] = value.split("/");
    if (!day || !month || !year) return "";
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  function isoDateToBr(value: string) {
    const [year, month, day] = value.split("-");
    if (!day || !month || !year) return "";
    return `${day}/${month}/${year}`;
  }

  function atualizarCampoData(campo: CampoData, valorData: string) {
    setForm((current) => {
      const next = { ...current, [campo]: valorData };
      if (campo !== "dataLancamento") return next;
      const nome = nomeServicoParaPrazo([
        current.tipoProtese,
        ...itensAdicionados.map((item) => item.servico),
      ]);
      if (!nome) return next;
      const calculados = prazosDoServicoSelecionado(nome, valorData);
      return { ...next, ...prazosAoSelecionarServico(next, calculados) };
    });
  }

  function dateField(label: string, campo: CampoData, disabled = false) {
    return (
      <CampoDataBr
        label={label}
        value={form[campo]}
        onChange={(valorData) => {
          if (disabled) return;
          atualizarCampoData(campo, valorData);
        }}
        disabled={disabled}
        inputClassName={disabled ? classeCampoCabecalhoOsBloqueado : undefined}
      />
    );
  }

  function formatMateriaisSelecionados(
    selecionados: string[],
    quantidades = materialQuantidades
  ) {
    return selecionados
      .map((material) => `${material} (${quantidades[material] || 1})`)
      .join(", ");
  }

  function updateMaterialEnviado(
    selecionados: string[],
    quantidades = materialQuantidades
  ) {
    setForm((current) => ({
      ...current,
      materialEnviado: formatMateriaisSelecionados(selecionados, quantidades),
    }));
  }

  function toggleMaterial(material: string) {
    const selecionados = materiaisSelecionados.includes(material)
      ? materiaisSelecionados.filter((item) => item !== material)
      : [...materiaisSelecionados, material];

    const quantidades = { ...materialQuantidades };
    if (selecionados.includes(material)) quantidades[material] = quantidades[material] || 1;
    else delete quantidades[material];

    setMaterialQuantidades(quantidades);
    setMateriaisSelecionados(selecionados);
    updateMaterialEnviado(selecionados, quantidades);
  }

  function alterarQuantidadeMaterial(material: string, delta: number) {
    if (!materiaisSelecionados.includes(material)) return;
    const quantidades = {
      ...materialQuantidades,
      [material]: Math.max((materialQuantidades[material] || 1) + delta, 1),
    };
    setMaterialQuantidades(quantidades);
    updateMaterialEnviado(materiaisSelecionados, quantidades);
  }

  async function adicionarMaterial() {
    const material = (novoMaterial || buscaMaterial).trim();
    if (!material) return;
    const jaExiste = materiais.some(
      (item) => item.toLowerCase() === material.toLowerCase()
    );
    const atualizados = jaExiste ? materiais : [...materiais, material];
    setMateriais(atualizados);
    try {
      await salvarMateriaisDentistaCadastro(atualizados);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Não foi possível salvar o material.");
      return;
    }
    setNovoMaterial("");
    setBuscaMaterial("");
    setModalMaterialAberto(false);
    if (!materiaisSelecionados.includes(material)) toggleMaterial(material);
  }

  const materiaisFiltrados = materiais.filter((material) =>
    textoCombinaBusca(material, buscaMaterial)
  );

  function valorComDesconto(valor: number, descontoTipo?: string, desconto?: string) {
    if (!Number.isFinite(valor) || valor <= 0.009) {
      return 0;
    }
    const descontoTexto = desconto || "0,00";
    const descontoValor =
      descontoTipo === "valor" || descontoTexto.trim().startsWith("R$")
        ? parseCurrency(descontoTexto)
        : valor * (Math.min(Math.max(Number(descontoTexto.replace(",", ".") || 0), 0), 100) / 100);

    return Math.max(valor - descontoValor, 0);
  }

  function parsePercentual(value = "") {
    return Number(value.replace("%", "").replace(/\./g, "").replace(",", ".")) || 0;
  }

  function itensParaCalculo() {
    if (!itemSelecionadoId) return itensAdicionados;
    const novosItens = itensDoFormulario();
    const indexSelecionado = itensAdicionados.findIndex((item) => item.id === itemSelecionadoId);
    if (indexSelecionado < 0) return itensAdicionados;
    return [
      ...itensAdicionados.slice(0, indexSelecionado),
      ...novosItens,
      ...itensAdicionados.slice(indexSelecionado + 1),
    ];
  }

  const totalItensOs = useMemo(
    () =>
      itensAdicionados.reduce(
        (sum, item) => sum + valorComDesconto(item.valor, item.descontoTipo, item.desconto),
        0
      ),
    [itensAdicionados]
  );

  const totalLinhaServico = useMemo(() => {
    const produtosSelecionados = produtosOs.filter(
      (produto) =>
        produto.produtoId || produto.observacao?.trim() || parseCurrency(produto.valor) > 0
    );
    if (produtosSelecionados.length > 0) {
      return produtosSelecionados.reduce(
        (sum, produto) => sum + valorTotalLinhaProdutoOsLinha(produto),
        0
      );
    }
    if (!form.tipoProtese.trim()) return 0;
    const subtotal = parseCurrency(form.valor) * quantidadeNumericaOs(form.quantidade);
    return valorComDesconto(subtotal, form.descontoTipo, form.desconto);
  }, [
    form.valor,
    form.quantidade,
    form.descontoTipo,
    form.desconto,
    form.tipoProtese,
    produtosOs,
  ]);

  function selecionarTerceirizado(index: number, nome: string) {
    const linhaTabela = terceirizadosComissaoServico.find(
      (item) => item.nome.trim() === nome.trim()
    );
    const opcao = opcoesTerceirizados.find((item) => item.nome === nome);
    if (opcao) {
      setTerceirizados((atuais) =>
        atuais.map((item, i) =>
          i === index
            ? {
                ...item,
                nome,
                servico: opcao.tipoServico || item.servico,
                custo: comissaoTerceirizadoCadastroOs(opcao),
              }
            : item
        )
      );
      return;
    }
    if (linhaTabela && servicoOsAtual) {
      setTerceirizados((atuais) =>
        atuais.map((item, i) =>
          i === index
            ? {
                ...item,
                nome,
                servico: servicoOsAtual.nome,
                custo: formatarComissaoComTipo(
                  "%",
                  form.repeticao ? linhaTabela.valorRepeticao : linhaTabela.valor
                ),
              }
            : item
        )
      );
      return;
    }
    setTerceirizados((atuais) =>
      atuais.map((item, i) =>
        i === index
          ? {
              ...item,
              nome,
              custo: formatarComissaoComTipo("%", "0,00"),
            }
          : item
      )
    );
  }

  useEffect(() => {
    setTerceirizados((atuais) => {
      let changed = false;
      const atualizados = atuais.map((item) => {
        if (!item.nome.trim()) return item;
        const opcao = opcoesTerceirizados.find((terceirizado) => terceirizado.nome === item.nome);
        if (!opcao) return item;
        const custo = comissaoTerceirizadoCadastroOs(opcao);
        if (item.custo === custo) return item;
        changed = true;
        return { ...item, custo };
      });
      return changed ? atualizados : atuais;
    });
  }, [form.repeticao, opcoesTerceirizados]);

  const previews = useMemo(
    () =>
      arquivos.map((arquivo) => ({
        file: arquivo,
        url: URL.createObjectURL(arquivo),
        isImage: arquivo.type.startsWith("image/"),
        isVideo: arquivo.type.startsWith("video/"),
      })),
    [arquivos]
  );

  useEffect(() => {
    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [previews]);

  function toggleDente(dente: string) {
    setDentes((current) =>
      current.includes(dente)
        ? current.filter((item) => item !== dente)
        : [...current, dente]
    );
  }

  function dentesPorDenticao(tipo: TipoDenticao = tipoDenticao) {
    return tipo === "deciduos"
      ? { superiores: dentesDeciduosSuperiores, inferiores: dentesDeciduosInferiores }
      : { superiores: dentesSuperiores, inferiores: dentesInferiores };
  }

  function tipoDenticaoFromDentes(valores: string[]) {
    return tipoDenticaoFromNumerosDentes(valores);
  }

  function trocarTipoDenticao(tipo: TipoDenticao) {
    setTipoDenticao(tipo);
    setDentes([]);
  }

  function selecionarArcada(arcada: "sup" | "inf") {
    const { superiores, inferiores } = dentesPorDenticao();
    const linha = arcada === "sup" ? superiores : inferiores;
    setDentes((current) => {
      const todosSelecionados = linha.every((dente) => current.includes(dente));
      if (todosSelecionados) return current.filter((dente) => !linha.includes(dente));
      return Array.from(new Set([...current, ...linha]));
    });
  }

  function dentesFromResumo(resumo: string, tipo: TipoDenticao = tipoDenticao) {
    const { superiores, inferiores } = dentesPorDenticao(tipo);
    const partes = resumo.split(",").map((parte) => parte.trim()).filter(Boolean);
    return Array.from(
      new Set(
        partes.flatMap((parte) => {
          if (parte === "SUP") return superiores;
          if (parte === "INF") return inferiores;
          return /^\d+$/.test(parte) ? [parte] : [];
        })
      )
    );
  }

  function numeroDenteServico() {
    const { superiores, inferiores } = dentesPorDenticao();
    const todosSuperiores = superiores.every((dente) => dentes.includes(dente));
    const todosInferiores = inferiores.every((dente) => dentes.includes(dente));
    const superioresExtras = dentes.filter((dente) => !superiores.includes(dente));
    const inferioresExtras = dentes.filter((dente) => !inferiores.includes(dente));
    const partes = [
      todosSuperiores ? "SUP" : "",
      todosInferiores ? "INF" : "",
      ...(!todosSuperiores ? dentes.filter((dente) => superiores.includes(dente)) : []),
      ...(!todosInferiores ? dentes.filter((dente) => inferiores.includes(dente)) : []),
    ].filter(Boolean);

    if (todosSuperiores && todosInferiores) return "SUP, INF";
    if (todosSuperiores && superioresExtras.length === inferiores.length) return "SUP, INF";
    if (todosInferiores && inferioresExtras.length === superiores.length) return "SUP, INF";
    return partes.length ? partes.join(", ") : "-";
  }

  function quantidadeDentesSelecionados() {
    return dentes.length || 1;
  }

  function modeloEtapa(nome: string) {
    return modelosEtapas.find((etapa) => etapa.nome === nome);
  }

  function setorDaEtapa(nome: string) {
    const modelo = modeloEtapa(nome);
    if (!modelo?.setor) return null;
    const setor = setorCadastroPorNome(modelo.setor, setoresCadastrados);
    return {
      nome: setor?.nome || modelo.setor,
      cor: corSetorPorNome(modelo.setor, setoresCadastrados),
    };
  }

  function aplicarSetorOs(setor: string) {
    const nome = setor.trim();
    setForm((current) =>
      current.setorOs === nome ? current : { ...current, setorOs: nome }
    );
    if (!nome) return;
    setEtapas((atuais) =>
      atuais.map((etapa) => (etapa.setor === nome ? etapa : { ...etapa, setor: nome }))
    );
  }

  function prazoCalculadoEtapa(nome: string) {
    const modelo = modeloEtapa(nome);
    if (!modelo?.prazoDias?.trim()) return "";
    return prazoVencimentoEtapaOs(form.dataLancamento, modelo.prazoDias);
  }

  function selecionarEtapaOs(index: number, nomeEtapa: string) {
    if (nomeEtapa) {
      const duplicata = etapas.findIndex((item, i) => i !== index && item.nome === nomeEtapa);
      if (duplicata >= 0) {
        setEtapas((atuais) => atuais.filter((_, i) => i !== index));
        return;
      }
    }
    const modelo = modeloEtapa(nomeEtapa);
    const prazoAuto = nomeEtapa ? prazoCalculadoEtapa(nomeEtapa) : "";
    setEtapas((atuais) =>
      atuais.map((item, i) => {
        if (i !== index) return item;
        const proxima: EtapaOsForm = {
          ...item,
          nome: nomeEtapa,
          setor: modelo?.setor || item.setor || "",
          prazo: prazoAuto || (nomeEtapa ? item.prazo : ""),
        };
        return item.responsavel.trim() ? sincronizarComissaoEtapa(proxima) : proxima;
      })
    );
  }

  useEffect(() => {
    if (modelosEtapas.length === 0) return;
    setEtapas((atuais) => {
      if (atuais.length === 0) return atuais;
      let mudou = false;
      const proximas = atuais.map((etapa, index) => {
        if (!etapa.nome.trim()) return etapa;
        const isEntrada = index === 0 || /^entrada$/i.test(nomeEtapaSemSetor(etapa.nome));
        if (isEntrada && form.dataLancamento.trim()) {
          const hora = form.horaLaboratorio.trim();
          const prazoAuto = hora
            ? `${form.dataLancamento.trim()} ${hora}`
            : form.dataLancamento.trim();
          if (etapa.prazo === prazoAuto) return etapa;
          mudou = true;
          return { ...etapa, prazo: prazoAuto };
        }
        const prazoAuto = prazoCalculadoEtapa(etapa.nome);
        if (!prazoAuto || etapa.prazo === prazoAuto) return etapa;
        mudou = true;
        return { ...etapa, prazo: prazoAuto };
      });
      return mudou ? proximas : atuais;
    });
  }, [form.dataLancamento, form.horaLaboratorio, modelosEtapas]);


  function tempoCalculadoEtapa(nome: string) {
    const modelo = modeloEtapa(nome);
    const tempoMedio = Number(modelo?.tempoMedio || 0);
    if (!tempoMedio) return "";

    const porElemento = modelo?.calculoPorElemento?.toLowerCase() === "sim";
    const tempo = porElemento ? tempoMedio * quantidadeDentesSelecionados() : tempoMedio;
    return `${tempo} min`;
  }

  function partesPrazoEtapaOs(prazo: string) {
    const partes = prazo.trim().split(/\s+/).filter(Boolean);
    const data =
      partes.find((parte) => /^\d{2}\/\d{2}\/\d{4}$/.test(parte)) ||
      (partes[0] && /^\d{2}\/\d{2}\/\d{4}$/.test(partes[0]) ? partes[0] : "");
    const horaBruta = partes.find((parte) => /^\d{1,2}:\d{2}$/.test(parte));
    return { data, hora: horaBruta || "00:00" };
  }

  function atualizarPrazoEtapaOs(index: number, data: string, hora: string) {
    const prazo = montarPrazoEtapaOs(data, hora || "00:00");
    setEtapas((atuais) =>
      atuais.map((item, i) => (i === index ? { ...item, prazo } : item))
    );
  }

  function percentualComissaoEtapaOs(
    servico: ServicoTabelaPrecoOs | undefined,
    nomeResponsavel: string
  ) {
    if (!nomeResponsavel.trim()) return 0;
    const linhaServico = servico?.comissoesColaboradores?.find(
      (item) => item.nome.trim() === nomeResponsavel.trim()
    );
    if (linhaServico) {
      const bruto = form.repeticao ? linhaServico.valorRepeticao : linhaServico.valor;
      return parseMoney(bruto || "0");
    }
    const cadastro = colaboradoresOpcoes.find((item) => item.nome === nomeResponsavel);
    if (!cadastro) return 0;
    return parseMoney(comissaoColaboradorCadastro(cadastro));
  }

  function formatComissaoReaisInput(value: string) {
    const centavos = Number(String(value).replace(/\D/g, "")) || 0;
    const amount = centavos / 100;
    return amount.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function valorBaseComissaoEtapaOs(
    etapa: Pick<EtapaOsForm, "nome">,
    servico = servicoOsAtual
  ) {
    return valorMonetarioEtapaServico(servico, etapa.nome);
  }

  function valoresComissaoPadraoEtapa(
    etapa: Pick<EtapaOsForm, "nome" | "responsavel">,
    servico = servicoOsAtual
  ) {
    const pctNumero = percentualComissaoEtapaOs(servico, etapa.responsavel);
    const base = valorBaseComissaoEtapaOs(etapa, servico);
    const reaisNum = (base * pctNumero) / 100;
    return {
      comissaoReais: formatComissaoReaisInput(String(Math.round(reaisNum * 100))),
    };
  }

  function sincronizarComissaoEtapa(etapa: EtapaOsForm, servico = servicoOsAtual): EtapaOsForm {
    const padrao = valoresComissaoPadraoEtapa(etapa, servico);
    return {
      ...etapa,
      comissaoReais: padrao.comissaoReais,
    };
  }

  function atualizarComissaoReaisEtapa(index: number, valorDigitado: string) {
    const comissaoReais = formatComissaoReaisInput(valorDigitado);
    setEtapas((atuais) =>
      atuais.map((item, i) => (i === index ? { ...item, comissaoReais } : item))
    );
  }

  useEffect(() => {
    setEtapas((atuais) => {
      if (atuais.length === 0) return atuais;
      let mudou = false;
      const proximas = atuais.map((etapa) => {
        if (!etapa.responsavel.trim() || !etapa.nome.trim()) return etapa;
        const padrao = valoresComissaoPadraoEtapa(etapa);
        if (etapa.comissaoReais === padrao.comissaoReais) return etapa;
        mudou = true;
        return { ...etapa, comissaoReais: padrao.comissaoReais };
      });
      return mudou ? proximas : atuais;
    });
  }, [form.repeticao, servicoOsAtual]);

  function rotuloSetorEtapa(etapa: { nome: string; setor: string }) {
    return etapa.setor.trim() || setorDaEtapa(etapa.nome)?.nome || "Setor não informado";
  }

  function dentesSelecionadosResumo() {
    const resumo = numeroDenteServico();
    return resumo === "-" ? "" : resumo;
  }

  function renderDentesSelecionados() {
    const resumo = dentesSelecionadosResumo();
    if (!resumo) return <span className="font-normal text-slate-600">Nenhum dente selecionado</span>;

    return (
      <span className="inline-flex flex-wrap items-center gap-1">
        {resumo.split(", ").map((parte) =>
          parte === "SUP" || parte === "INF" ? (
            <span key={parte} className="rounded bg-emerald-500 px-2 py-1 text-[11px] font-bold text-white">
              {parte}
            </span>
          ) : (
            <span key={parte} className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-emerald-500 px-1.5 text-[10px] font-bold text-white">
              {parte}
            </span>
          )
        )}
      </span>
    );
  }

  function toothButton(dente: string, arcada: "sup" | "inf") {
    const selected = dentes.includes(dente);

    return (
      <button
        key={dente}
        type="button"
        onClick={() => toggleDente(dente)}
        className={`group flex w-7 flex-col items-center gap-0.5 rounded px-0.5 py-1 transition ${
          selected
            ? "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
            : "text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800"
        }`}
        title={`Dente ${dente}`}
      >
        <ImagemDente
          numero={dente}
          tipo={tipoDenticao}
          selecionado={selected}
          className={arcada === "inf" ? "order-2" : ""}
        />
        <span
          className={`text-[11px] leading-none ${
            selected ? "font-bold text-emerald-600" : "text-slate-500"
          }`}
        >
          {dente}
        </span>
      </button>
    );
  }

  function produtoFromItem(item: ItemAdicionado) {
    const nome = item.servico.replace(/^Produto:\s*/i, "").trim();
    return (
      produtosOpcoesOs.find(
        (produto) => produto.id === item.produtoId || produto.nome === nome
      ) || produtos.find((produto) => produto.id === item.produtoId || produto.nome === nome)
    );
  }

  function selecionarItem(item: ItemAdicionado) {
    if (!editId) return;

    const quantidade = Number(item.quantidade || 1) || 1;
    const unitario = item.valor / quantidade;
    const produto = produtoFromItem(item);
    const categoriaServico = item.servico.startsWith("Produto:")
      ? ""
      : categoriaDoServicoNaTabela(categoriasTabelaPreco, item.servico) ||
        categoriaDoServico(item.servico);
    const dentesItemExplicitos = item.numeroDente
      .split(",")
      .map((dente) => dente.trim())
      .filter((dente) => /^\d+$/.test(dente));
    const denticaoItem = tipoDenticaoFromDentes(dentesItemExplicitos);
    const ehProdutoOuTransporte =
      itemExibeBadgeTransporte(item) ||
      item.servico.startsWith("Produto:") ||
      Boolean(item.produtoId);

    setItemSelecionadoId(item.id);
    setTipoDenticao(denticaoItem);
    setDentes(dentesFromResumo(item.numeroDente, denticaoItem));
    const tipoDesc =
      item.descontoTipo || (item.desconto?.startsWith("R$") ? "valor" : "percentual");
    const descontoResolvido = ehProdutoOuTransporte
      ? item.desconto && !/^0|^R\$ 0/.test(item.desconto.trim())
        ? item.desconto
        : descontoZeradoPorTipo(tipoDesc)
      : descontoItemResolvidoParaValor(
          unitario,
          item.desconto,
          descontoGeralDoClienteSelecionado().desconto,
          tipoDesc
        );
    setForm((current) => ({
      ...current,
      categoria: categoriaServico || current.categoria,
      escala: normalizarEscalaOs(categoriasTabelaCompleta, item.categoria),
      tipoProtese: item.servico.startsWith("Produto:") ? current.tipoProtese : item.servico,
      quantidade: item.quantidade || "1",
      valor: unitario.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
      desconto: descontoResolvido,
      descontoTipo: item.descontoTipo || (item.desconto?.startsWith("R$") ? "valor" : "percentual"),
      cor: item.corDente === "-" ? "" : item.corDente,
      situacao: item.situacao || current.situacao,
      urgente: Boolean(item.urgente),
      repeticao: Boolean(item.repeticao),
    }));

    if (itemExibeBadgeTransporte(item)) {
      setProdutosOs([]);
      setForm((current) => ({
        ...current,
        categoria: categoriaServico || current.categoria,
        tipoProtese: item.servico,
        quantidade: item.quantidade || "1",
        valor: unitario.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
        desconto: descontoResolvido,
        descontoTipo: item.descontoTipo || "percentual",
      }));
      return;
    }

    if (item.servico.startsWith("Produto:") || item.produtoId) {
      setAbaServico("produtos");
      setForm((current) => ({ ...current, categoria: "" }));
      setProdutosOs([
        {
          produtoId: produto?.id || item.produtoId || "",
          quantidade: item.quantidade || "1",
          valorUnitario: unitario.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
          valor: item.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
          observacao: item.observacao || nomeExibicaoItemOs(item),
        },
      ]);
      return;
    }

    setProdutosOs([]);
    const servicoItem = buscarServicoNaTabela(categoriasTabelaPreco, item.servico);
    const etapasDoItem = item.etapasServico?.length
      ? item.etapasServico
      : servicoItem && servicoTemEtapasNaTabela(servicoItem)
        ? etapasIniciaisFormParaOsServico(
            servicoItem,
            modelosEtapas,
            form.dataLancamento,
            form.horaLaboratorio
          )
        : [];
    setEtapas(
      etapasDoItem.map((etapa) => {
        const base: EtapaOsForm = {
          ...etapa,
          setor: etapa.setor || modeloEtapa(etapa.nome)?.setor || "",
        };
        if (etapa.comissaoReais) return base;
        return sincronizarComissaoEtapa(base);
      })
    );
    const setorItem = setorResponsavelDasEtapas(
      etapasDoItem.map((etapa) => ({
        nome: etapa.nome,
        setor: etapa.setor || modeloEtapa(etapa.nome)?.setor || "",
      })),
      modelosEtapas
    );
    if (setorItem) {
      setForm((current) =>
        current.setorOs === setorItem ? current : { ...current, setorOs: setorItem }
      );
    }

    if (servicoItem) {
      setColaboradores((atuais) =>
        atuais.length > 0
          ? atuais
          : servicoTemComissoesColaboradoresNaTabela(servicoItem)
            ? colaboradoresIniciaisFormParaOsServico(servicoItem, form.repeticao)
            : atuais
      );
      setTerceirizados((atuais) =>
        atuais.length > 0
          ? atuais
          : servicoTemComissoesTerceirizadosNaTabela(servicoItem)
            ? terceirizadosIniciaisFormParaOsServico(
                servicoItem,
                servicoItem.valor * Number(item.quantidade || 1),
                form.repeticao
              )
            : atuais
      );
    }

    if (etapasDoItem.length > 0) {
      setAbaServico("etapas");
    } else if (servicoItem && servicoTemComissoesColaboradoresNaTabela(servicoItem)) {
      setAbaServico("colaboradores");
    } else if (servicoItem && servicoTemComissoesTerceirizadosNaTabela(servicoItem)) {
      setAbaServico("terceirizados");
    }
  }

  function tipoItemAdicionado(item: ItemAdicionado) {
    if (item.servico.startsWith("Produto:") || item.produtoId) return "produto" as const;
    if (itemExibeBadgeTransporte(item)) return "transporte" as const;
    return "servico" as const;
  }

  function itemSelecionadoAtual() {
    if (!itemSelecionadoId) return null;
    return itensAdicionados.find((item) => item.id === itemSelecionadoId) || null;
  }

  function itemAdicionadoEquivalente(a: ItemAdicionado, b: ItemAdicionado) {
    return (
      a.servico === b.servico &&
      (a.categoria || "") === (b.categoria || "") &&
      a.numeroDente === b.numeroDente &&
      a.corDente === b.corDente &&
      a.quantidade === b.quantidade &&
      Math.abs(a.valor - b.valor) < 0.01 &&
      (a.descontoTipo || "") === (b.descontoTipo || "") &&
      (a.desconto || "") === (b.desconto || "") &&
      (a.situacao || "") === (b.situacao || "") &&
      Boolean(a.urgente) === Boolean(b.urgente) &&
      Boolean(a.repeticao) === Boolean(b.repeticao) &&
      (a.observacao || "") === (b.observacao || "") &&
      (a.produtoId || "") === (b.produtoId || "")
    );
  }

  function temAlteracoesPendentesItemOs() {
    const item = itemSelecionadoAtual();
    if (!item) return false;
    const doFormulario = itemUnicoDoFormulario(item);
    if (!doFormulario) return false;
    return !itemAdicionadoEquivalente(item, doFormulario);
  }

  function itemUnicoDoFormulario(itemBase: ItemAdicionado): ItemAdicionado | null {
    const numeroDente = numeroDenteServico();
    const valorUnitario = parseCurrency(form.valor);
    const desconto = descontoFormularioParaValorUn(
      valorUnitario,
      form.descontoTipo,
      form.desconto,
      descontoGeralDoClienteSelecionado().desconto
    );
    const descontoCampos = { descontoTipo: form.descontoTipo, desconto };
    const flagsUrgencia = { urgente: form.urgente, repeticao: form.repeticao };
    const tipo = tipoItemAdicionado(itemBase);

    if (tipo === "produto") {
      const produtoOs = produtosOs.filter(
        (produto) =>
          produto.produtoId || produto.observacao?.trim() || parseCurrency(produto.valor) > 0
      )[0];
      if (!produtoOs) return null;
      const produto =
        produtosOpcoesOs.find((p) => p.id === produtoOs.produtoId) ||
        produtos.find((p) => p.id === produtoOs.produtoId);
      const nomeProduto = produto?.nome || produtoOs.observacao?.trim() || "Produto";
      const quantidade = produtoOs.quantidade || "1";
      return {
        id: itemBase.id,
        servico: `Produto: ${nomeProduto}`,
        categoria: "",
        numeroDente: "-",
        corDente: "-",
        quantidade,
        valor: valorTotalLinhaProdutoOsLinha(produtoOs),
        ...descontoCampos,
        produtoId: produtoOs.produtoId || undefined,
        observacao: produtoOs.observacao,
        ...flagsUrgencia,
      };
    }

    if (tipo === "transporte") {
      const nomeCampo = form.tipoProtese.trim();
      const nome = /^(transporte|frete)\s*:/i.test(nomeCampo)
        ? nomeCampo.replace(/^(transporte|frete)\s*:/i, "").trim()
        : nomeExibicaoItemOs(itemBase);
      if (!nome) return null;
      const quantidade = form.quantidade || "1";
      return {
        id: itemBase.id,
        servico: /^(transporte|frete)\s*:/i.test(nomeCampo) ? nomeCampo : `Transporte: ${nome}`,
        categoria: form.categoria,
        numeroDente: "-",
        corDente: "-",
        quantidade,
        valor: parseCurrency(form.valor) * Number(quantidade || 1),
        ...descontoCampos,
        ...flagsUrgencia,
      };
    }

    const nomeServico = form.tipoProtese.trim();
    if (!nomeServico || /^(transporte|frete)\s*:/i.test(nomeServico)) return null;
    return {
      id: itemBase.id,
      servico: nomeServico,
      categoria: form.escala,
      numeroDente,
      corDente: form.cor || "-",
      quantidade: form.quantidade || "1",
      valor: parseCurrency(form.valor) * Number(form.quantidade || 1),
      ...descontoCampos,
      situacao: form.situacao,
      etapasServico: capturarEtapasParaServico(nomeServico),
      ...flagsUrgencia,
    };
  }

  function itensDoFormulario() {
    const itemSelecionado = itemSelecionadoAtual();
    if (itemSelecionado) {
      const atualizado = itemUnicoDoFormulario(itemSelecionado);
      return atualizado ? [atualizado] : [];
    }

    const numeroDente = numeroDenteServico();
    const valorUnitario = parseCurrency(form.valor);
    const desconto = descontoFormularioParaValorUn(
      valorUnitario,
      form.descontoTipo,
      form.desconto,
      descontoGeralDoClienteSelecionado().desconto
    );
    const descontoCampos = { descontoTipo: form.descontoTipo, desconto };
    const flagsUrgencia = { urgente: form.urgente, repeticao: form.repeticao };

    const montarTransporte = (nome: string, quantidade: string, valorStr: string): ItemAdicionado => ({
      id: `${Date.now()}-transporte`,
      servico: /^(transporte|frete)\s*:/i.test(nome) ? nome : `Transporte: ${nome.trim()}`,
      categoria: form.categoria,
      numeroDente: "-",
      corDente: "-",
      quantidade,
      valor: parseCurrency(valorStr) * Number(quantidade || 1),
      ...descontoCampos,
      ...flagsUrgencia,
    });

    const itensTransporte: ItemAdicionado[] = [];
    if (/^(transporte|frete)\s*:/i.test(form.tipoProtese.trim())) {
      const nome = form.tipoProtese.replace(/^(transporte|frete)\s*:/i, "").trim();
      itensTransporte.push(montarTransporte(nome, form.quantidade || "1", form.valor));
    }

    const produtosSelecionados = produtosOs.filter(
      (produto) => produto.produtoId || produto.observacao?.trim() || parseCurrency(produto.valor) > 0
    );

    const itensProdutos = produtosSelecionados.map((produtoOs, index) => {
      const produto =
        produtosOpcoesOs.find((item) => item.id === produtoOs.produtoId) ||
        produtos.find((item) => item.id === produtoOs.produtoId);
      const nomeProduto = produto?.nome || produtoOs.observacao?.trim() || "Produto";
      const quantidade = produtoOs.quantidade || "1";

      return {
        id: `${Date.now()}-produto-${index}`,
        servico: `Produto: ${nomeProduto}`,
        categoria: "",
        numeroDente: "-",
        corDente: "-",
        quantidade,
        valor: valorTotalLinhaProdutoOsLinha(produtoOs),
        ...descontoCampos,
        produtoId: produtoOs.produtoId || undefined,
        observacao: produtoOs.observacao,
        ...flagsUrgencia,
      };
    });

    const nomeServico = form.tipoProtese.trim();
    const isTransporteNoCampoServico = /^(transporte|frete)\s*:/i.test(nomeServico);
    const isProdutoNoCampoServico = /^produto:\s*/i.test(nomeServico);
    const itemServico: ItemAdicionado | null =
      nomeServico && !isTransporteNoCampoServico
        ? {
            id: `${Date.now()}-servico`,
            servico: nomeServico,
            categoria: form.escala,
            numeroDente: isProdutoNoCampoServico ? "-" : numeroDente,
            corDente: isProdutoNoCampoServico ? "-" : form.cor || "-",
            quantidade: form.quantidade || "1",
            valor: parseCurrency(form.valor) * Number(form.quantidade || 1),
            ...descontoCampos,
            produtoId: isProdutoNoCampoServico ? form.produtoId || undefined : undefined,
            situacao: isProdutoNoCampoServico ? undefined : form.situacao,
            etapasServico: isProdutoNoCampoServico
              ? undefined
              : capturarEtapasParaServico(nomeServico),
            ...flagsUrgencia,
          }
        : null;

    const resultado: ItemAdicionado[] = [];
    if (itemServico) resultado.push(itemServico);
    resultado.push(...itensProdutos, ...itensTransporte);
    return resultado;
  }

  const produtosOsSelecionados = () =>
    produtosOs.filter(
      (produto) => produto.produtoId || produto.observacao?.trim() || parseCurrency(produto.valor) > 0
    );

  const exigeCamposServicoForm = itensAdicionados.length === 0 && !itemSelecionadoId;

  function temEtapaPreenchida() {
    return etapas.some(
      (etapa) =>
        etapa.nome.trim() || etapa.responsavel.trim() || etapa.prazo.trim() || etapa.observacao.trim()
    );
  }

  function temColaboradorPreenchido() {
    return colaboradores.some((item) => item.nome.trim() || item.comissao.trim() || item.etapa.trim());
  }

  function temTerceirizadoPreenchido() {
    return terceirizados.some((item) => item.nome.trim() || item.servico.trim() || item.custo.trim());
  }

  function temConteudoParaAdicionar() {
    const itemEdicao = itemSelecionadoAtual();
    if (itemEdicao) {
      const tipo = tipoItemAdicionado(itemEdicao);
      if (tipo === "produto") return produtosOsSelecionados().length > 0;
      if (tipo === "transporte") return Boolean(form.tipoProtese.trim());
      return Boolean(form.tipoProtese.trim());
    }
    if (produtosOsSelecionados().length > 0) return true;
    if (form.tipoProtese.trim()) return true;
    if (temEtapaPreenchida()) return true;
    if (temColaboradorPreenchido()) return true;
    if (temTerceirizadoPreenchido()) return true;
    return false;
  }

  function classeAbaOs(aba: "etapas" | "produtos" | "colaboradores" | "terceirizados") {
    return abaServico === aba
      ? "rounded px-3 py-2 text-xs font-medium bg-primary-600 text-white shadow"
      : "px-1 py-2 text-xs font-medium text-slate-700 hover:text-primary-700";
  }

  function adicionarLinhaProduto() {
    setAbaServico("produtos");
    setProdutosOs((atuais) => [...atuais, produtoOsLinhaVazio()]);
  }

  function adicionarLinhaEtapa() {
    setAbaServico("etapas");
    const ultima = etapas[etapas.length - 1];
    if (ultima && !ultima.nome.trim() && !ultima.responsavel.trim() && !ultima.prazo.trim()) return;
    setEtapas((atuais) => [
      ...atuais,
      {
        nome: "",
        setor: "",
        responsavel: "",
        prazo: "",
        observacao: "",
        comissaoReais: "0,00",
      },
    ]);
  }

  function adicionarLinhaColaborador() {
    setAbaServico("colaboradores");
    const ultima = colaboradores[colaboradores.length - 1];
    if (ultima && !ultima.nome.trim() && !ultima.comissao.trim() && !ultima.etapa.trim()) return;
    setColaboradores((atuais) => [...atuais, { nome: "", comissao: "", etapa: "" }]);
  }

  function comissaoColaboradorCadastro(cadastro: ColaboradorListagem) {
    return comissaoColaboradorCadastroOs(cadastro);
  }

  function selecionarColaboradorOs(index: number, nome: string) {
    if (nome) {
      const duplicata = colaboradores.findIndex((item, i) => i !== index && item.nome === nome);
      if (duplicata >= 0) {
        setColaboradores((atuais) => atuais.filter((_, i) => i !== index));
        return;
      }
    }
    const comissaoTabela = comissaoColaboradorNaTabelaServico(servicoOsAtual, nome, form.repeticao);
    const cadastro = colaboradoresOpcoes.find((item) => item.nome === nome);
    setColaboradores((atuais) =>
      atuais.map((item, i) =>
        i === index
          ? {
              ...item,
              nome,
              comissao: comissaoTabela
                ? formatarComissaoComTipo("%", comissaoTabela)
                : cadastro
                  ? comissaoColaboradorCadastroOs(cadastro)
                  : formatarComissaoComTipo("%", "0,00"),
            }
          : item
      )
    );
  }

  function adicionarLinhaTerceirizado() {
    setAbaServico("terceirizados");
    setTerceirizados((atuais) => [...atuais, { nome: "", servico: "", custo: "" }]);
  }

  function capturarEtapasParaServico(nomeServico: string, etapasForm = etapas) {
    return etapasFormParaItemServico(
      nomeServico,
      etapasForm,
      categoriasTabelaPreco,
      modelosEtapas,
      { somentePreenchidasNoForm: true }
    );
  }

  function anexarEtapasServicoAoItem(item: ItemAdicionado): ItemAdicionado {
    if (tipoItemAdicionado(item) !== "servico") return item;
    return {
      ...item,
      etapasServico: capturarEtapasParaServico(item.servico),
    };
  }

  function prepararItensParaSalvarOs(itens: ItemAdicionado[]): ItemAdicionado[] {
    const servicos = itens.filter((item) => tipoItemAdicionado(item) === "servico");
    return itens.map((item) => {
      if (tipoItemAdicionado(item) !== "servico") return item;
      if (item.etapasServico !== undefined) return item;
      if (servicos.length === 1 && servicos[0]?.id === item.id) {
        return anexarEtapasServicoAoItem(item);
      }
      return { ...item, etapasServico: [] };
    });
  }

  function limparFormularioServicoAposAdicionar() {
    setTipoDenticao("permanente");
    setDentes([]);
    setProdutosOs([]);
    setAbaServico("etapas");
    setEtapas([]);
    setIndiceEtapaAtual(0);
    setColaboradores([]);
    setTerceirizados([]);
    setForm((current) => ({
      ...current,
      produtoId: "",
      tipoProtese: "",
      categoria: "",
      quantidade: "1",
      valor: "R$ 0,00",
      descontoTipo: descontoGeralDoClienteSelecionado(current.clienteId).descontoTipo,
      desconto: descontoZeradoPorTipo(
        descontoGeralDoClienteSelecionado(current.clienteId).descontoTipo
      ),
      escala: "",
      cor: "",
      urgente: false,
      repeticao: false,
    }));
  }

  function movimentosEstoqueDaOs(osId: string, itens: ItemAdicionado[]): MovimentoEstoque[] {
    const cliente = clientes.find((item) => item.id === form.clienteId);
    return itens
      .filter((item) => item.produtoId)
      .map((item) => ({
        produtoId: item.produtoId || "",
        quantidade: parseQuantidadeEstoque(item.quantidade || 1),
        tipo: "saida" as const,
        origem: "os" as const,
        referencia: osId,
        numeroOs: form.numeroOs ? Number(form.numeroOs) : undefined,
        pacienteNome: form.pacienteNome.trim() || undefined,
        clienteNome: cliente?.nome || undefined,
        responsavel: `OS ${form.numeroOs || osId}`,
        setor: "Produção",
        observacao: item.servico,
        data: new Date().toISOString(),
      }))
      .filter((movimento) => movimento.produtoId && movimento.quantidade > 0);
  }

  function limparSelecaoItem() {
    setItemSelecionadoId(null);
    limparFormularioServicoAposAdicionar();
  }

  async function uploadArquivosSelecionados(): Promise<ArquivoOs[]> {
    const bloqueio = mensagemBloqueioUpload();
    if (bloqueio && (arquivos.length > 0 || anexosUpload.enviando)) {
      const { notificarArmazenamentoCheio } = await import(
        "@/lib/uploads-erro-armazenamento"
      );
      notificarArmazenamentoCheio();
      anexosUpload.limpar();
      if (fileInputRef.current) fileInputRef.current.value = "";
      throw new Error(bloqueio);
    }
    try {
      return await anexosUpload.aguardar();
    } catch (err) {
      anexosUpload.limpar();
      if (fileInputRef.current) fileInputRef.current.value = "";
      throw err;
    }
  }

  function adicionarArquivosSelecionados(event: React.ChangeEvent<HTMLInputElement>) {
    const selecionados = Array.from(event.target.files || []);
    if (!selecionados.length) return;
    setErroLimiteMbAnexos(null);

    const bloqueio = mensagemBloqueioUpload();
    if (bloqueio) {
      void import("@/lib/uploads-erro-armazenamento").then(({ notificarArmazenamentoCheio }) =>
        notificarArmazenamentoCheio()
      );
      event.target.value = "";
      return;
    }

    const existentes = new Set(
      arquivos.map((arquivo) => `${arquivo.name}-${arquivo.size}-${arquivo.lastModified}`)
    );
    const novos = selecionados.filter(
      (arquivo) => !existentes.has(`${arquivo.name}-${arquivo.size}-${arquivo.lastModified}`)
    );
    const paraAdicionar: File[] = [];
    let bytesAcumulados = bytesArquivosOs(arquivos);
    for (const arquivo of novos) {
      if (bytesAcumulados + arquivo.size > LIMITE_BYTES_TOTAL_ANEXOS_OS) {
        setErroLimiteMbAnexos(
          t("producao.os.campo.erroLimiteMb", { limiteMb: LIMITE_MB_TOTAL_ANEXOS_OS })
        );
        break;
      }
      paraAdicionar.push(arquivo);
      bytesAcumulados += arquivo.size;
    }
    if (!paraAdicionar.length) {
      event.target.value = "";
      return;
    }
    if (!podeEnviarArquivos(paraAdicionar)) {
      void import("@/lib/uploads-erro-armazenamento").then(({ notificarArmazenamentoCheio }) =>
        notificarArmazenamentoCheio()
      );
      event.target.value = "";
      return;
    }
    anexosUpload.adicionar(paraAdicionar);
    event.target.value = "";
  }

  function abrirModalImpressaoAposSalvar(
    trabalho: {
      id: string;
      numeroOs: number;
      segmentoFaturamento?: string | null;
      instrucoes?: string | null;
      tipoProtese?: string | null;
    },
    multiplosSegmentos: boolean
  ) {
    setImprimirOsAposSalvar({
      trabalho: {
        id: trabalho.id,
        numeroOs: trabalho.numeroOs,
        segmentoFaturamento: trabalho.segmentoFaturamento,
        instrucoes: trabalho.instrucoes,
        tipoProtese: trabalho.tipoProtese ?? form.tipoProtese,
      },
      multiplosSegmentos,
    });
  }

  async function fecharModalImpressaoAposSalvar() {
    const eraNovaOs = !editId;
    setImprimirOsAposSalvar(null);
    if (eraNovaOs) {
      await resetarFormularioNovaOs();
    }
  }

  async function resetarFormularioNovaOs() {
    const nextOs = await fetch("/api/trabalhos/next-os")
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null);

    setDentes([]);
    anexosUpload.limpar();
    setAnexosExistentes([]);
    setMateriaisSelecionados([]);
    setMaterialQuantidades({});
    setMaterialAberto(false);
    setBuscaMaterial("");
    setNovoMaterial("");
    setTipoDenticao("permanente");
    setAbaServico("etapas");
    setEtapas([]);
    setProdutosOs([]);
    setColaboradores([]);
    setTerceirizados([]);
    setItensAdicionados([]);
    setItemSelecionadoId(null);
    setAvisoAdicionarServico("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    setForm({
      numeroOs: nextOs?.numeroOs ? String(nextOs.numeroOs) : "",
      osExterna: "",
      clienteId: "",
      pacienteNome: "",
      prioridadeOs: "media" as PrioridadeOsForm,
      setorOs: "",
      casoUrgente: "",
      dentista: "",
      caixa: "",
      materialEnviado: "",
      produtoId: "",
      tipoProtese: "",
      categoria: "",
      quantidade: "1",
      valor: "R$ 0,00",
      descontoTipo: "percentual",
      desconto: "0,00",
      dataLancamento: new Date().toLocaleDateString("pt-BR"),
      dataLaboratorio: "",
      horaLaboratorio: "",
      dataDentista: "",
      horaDentista: "",
      escala: "",
      cor: "",
      situacao: "producao",
      urgente: false,
      repeticao: false,
      instrucoes: "",
      observacoes: "",
    });
  }

  function adicionarServico() {
    const pendentes = [
      !form.clienteId ? "cliente" : "",
      !form.pacienteNome.trim() ? "paciente" : "",
    ].filter(Boolean);

    if (!temConteudoParaAdicionar()) {
      pendentes.push("serviço, produto, etapa, colaborador ou terceirizado");
    }

    const adicionaServicoPelaCategoria =
      Boolean(form.tipoProtese.trim()) && !/^(transporte|frete)\s*:/i.test(form.tipoProtese.trim());
    if (!editId && !form.categoria && adicionaServicoPelaCategoria) {
      pendentes.push("categoria");
    }

    if (pendentes.length) {
      setMostrarAlertasObrigatorios(true);
      setAvisoAdicionarServico(`Preencha os campos obrigatórios: ${pendentes.join(", ")}.`);
      return;
    }

    setAvisoAdicionarServico("");

    const selectedId = itemSelecionadoId;
    const novosItens = itensDoFormulario();

    if (novosItens.length > 0) {
      setItensAdicionados((atuais) => {
        if (!selectedId) return [...atuais, ...novosItens];
        const indexSelecionado = atuais.findIndex((item) => item.id === selectedId);
        if (indexSelecionado < 0) return atuais;
        const itemAtualizado = novosItens[0];
        if (!itemAtualizado) return atuais;
        const atualizados = [...atuais];
        atualizados[indexSelecionado] = { ...itemAtualizado, id: selectedId };
        return atualizados;
      });
    }

    setItemSelecionadoId(null);
    limparFormularioServicoAposAdicionar();
  }

  function itensComMarcadoresAtualizados() {
    if (!editId || itensAdicionados.length === 0) return itensAdicionados;
    const alvoId = itemSelecionadoId || itensAdicionados[0]?.id;

    return itensAdicionados.map((item) =>
      item.id === alvoId
        ? { ...item, urgente: form.urgente, repeticao: form.repeticao }
        : item
    );
  }

  function escalaOsParaSalvar(itens: ItemAdicionado[]) {
    const itemServico = itens.find((item) => tipoItemAdicionado(item) === "servico");
    return itemServico?.categoria?.trim() || "";
  }

  function formatarLinhaItem(item: ItemAdicionado) {
    const incluirCategoria =
      item.categoria?.trim() && tipoItemAdicionado(item) === "servico";
    return `Item adicionado: ${item.servico} - dentes ${item.numeroDente} - cor ${item.corDente} - qtd ${item.quantidade} - valor ${item.valor.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    })}${incluirCategoria ? ` - categoria ${item.categoria}` : ""}${trechoDescontoLinhaItemOs(item)}${
      itemUsaCamposOdontologicos(item) && item.situacao ? ` - situação ${item.situacao}` : ""
    }${item.produtoId ? ` - produtoId ${item.produtoId}` : ""}${item.urgente ? " - urgente" : ""}${item.repeticao ? " - repetição" : ""}${item.observacao ? ` - obs ${item.observacao}` : ""}`;
  }

  function valorItens(itens: ItemAdicionado[]) {
    return itens.reduce(
      (sum, item) => sum + valorComDesconto(item.valor, item.descontoTipo, item.desconto),
      0
    );
  }

  async function mensagemErroApi(res: Response, padrao: string) {
    try {
      const data = await res.json();
      if (typeof data?.error === "string" && data.error.trim()) return data.error;
    } catch {
      /* resposta não-JSON */
    }
    return padrao;
  }

  function etapasParaInstrucoes() {
    const prazoGeral = form.dataLaboratorio.trim();
    let lista = deduplicarEtapas(
      etapas.map((etapa, indice) => ({
        indice,
        nome: etapa.nome,
        responsavel: etapa.responsavel,
        prazo: etapa.prazo,
        observacao: etapa.observacao,
      }))
    );
    if (prazoGeral && lista.length > 0) {
      const ultima = lista[lista.length - 1];
      if (!ultima.prazo.trim()) {
        lista = [...lista.slice(0, -1), { ...ultima, prazo: prazoGeral }];
      }
    }
    return lista
      .map((etapa) =>
        formatarLinhaEtapaComTempo(etapa, tempoCalculadoEtapa(etapa.nome) || undefined)
      )
      .filter(Boolean)
      .join("\n");
  }

  function montarCorpoInstrucoes(arquivosEnviados: ArquivoOs[]) {
    const urlsExistentes = new Set(anexosExistentes.map((anexo) => anexo.url));
    const todosAnexos = [
      ...anexosExistentes,
      ...arquivosEnviados.filter((anexo) => !urlsExistentes.has(anexo.url)),
    ];
    const corpo = [
      instrucoesTextoLivre(form.instrucoes),
      form.materialEnviado ? `Material enviado: ${form.materialEnviado}` : "",
      linhaOsExterna(form.osExterna),
      form.caixa ? `Caixa: ${form.caixa}` : "",
      form.dentista ? `Dentista: ${form.dentista}` : "",
      form.prioridadeOs ? linhaPrioridadeOs(form.prioridadeOs) : "",
      form.setorOs ? linhaSetorOs(form.setorOs) : "",
      form.casoUrgente ? `Caso odontológico: ${form.casoUrgente}` : "",
      ...linhasInstrucaoPrazosOs(form),
      etapasParaInstrucoes(),
      deduplicarColaboradores(colaboradores)
        .filter((colaborador) => colaborador.nome.trim())
        .map((colaborador) => formatarLinhaColaborador(colaborador))
        .filter(Boolean)
        .join("\n"),
      terceirizados
        .filter((terceiro) => terceiro.nome || terceiro.servico || terceiro.custo)
        .map(
          (terceiro) =>
            `Terceirizado ${terceiro.nome || "-"}: ${terceiro.servico || "serviço"}${
              terceiro.custo ? ` - custo ${terceiro.custo}` : ""
            }`
        )
        .join("\n"),
      anexosParaLinhasInstrucoes(todosAnexos),
    ]
      .filter(Boolean)
      .join("\n");
    if (/origem entrada:/i.test(corpo)) return corpo;
    if (origemEntradaEhCliente(corpo, form.observacoes)) {
      return [linhaOrigemEntradaOs("Cliente"), corpo].filter(Boolean).join("\n");
    }
    return [
      linhaOrigemEntradaOs(nomeUsuarioSessao || "Usuario"),
      corpo,
    ]
      .filter(Boolean)
      .join("\n");
  }

  function linhasEtapasParaItemServico(item: ItemAdicionado) {
    const fonte =
      item.etapasServico !== undefined
        ? item.etapasServico
        : capturarEtapasParaServico(item.servico);
    const prazoGeral = form.dataLaboratorio.trim();
    let lista = deduplicarEtapas(
      fonte.map((etapa, indice) => ({
        indice,
        nome: etapa.nome,
        responsavel: etapa.responsavel,
        prazo: etapa.prazo,
        observacao: etapa.observacao,
      }))
    );
    if (prazoGeral && lista.length === 1 && !lista[0]?.prazo.trim()) {
      const ultima = lista[lista.length - 1];
      lista = [{ ...ultima, prazo: prazoGeral }];
    }
    return lista
      .map((etapa) =>
        formatarLinhaEtapaComTempo(etapa, tempoCalculadoEtapa(etapa.nome) || undefined)
      )
      .filter(Boolean)
      .join("\n");
  }

  function montarInstrucoesSegmento(
    itens: ItemAdicionado[],
    corpoComum: string,
    segmento: SegmentoFaturamento = "servico",
    linhasEtapasServico?: string
  ) {
    const servicoUnico = segmento === "servico" && itens.length === 1;
    let corpo =
      segmento === "servico" ? corpoComum : removerComplementosOsDoCorpo(corpoComum);
    if (servicoUnico && linhasEtapasServico !== undefined) {
      corpo = removerComplementosOsDoCorpo(corpo);
      corpo = [corpo, linhasEtapasServico].filter(Boolean).join("\n");
    }
    const linhas = itens.map(formatarLinhaItem).join("\n");
    return [corpo, linhas].filter(Boolean).join("\n");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (salvando) return;
    const faltaPaciente = !form.pacienteNome.trim();
    const faltaCliente = !form.clienteId;
    const faltaCategoria = exigeCamposServicoForm && !editId && !form.categoria.trim();
    const faltaServico = exigeCamposServicoForm && !valorSelectServico();
    if (faltaPaciente || faltaCliente || faltaCategoria || faltaServico) {
      setMostrarAlertasObrigatorios(true);
      return;
    }
    setMostrarAlertasObrigatorios(false);

    if (!editId) {
      const cliente = clientes.find((item) => item.id === form.clienteId);
      const bloqueio = clienteBloqueadoNovaOsPorSaldoDevedor(
        form.clienteId,
        lancamentosResumoOs(),
        cliente?.observacoes
      );
      if (bloqueio.bloqueado) {
        alert(mensagemBloqueioSaldoDevedorOs(bloqueio));
        return;
      }
    }

    if (!editId && itensAdicionados.length === 0) {
      setAvisoAdicionarServico(
        temConteudoParaAdicionar()
          ? "Clique em + Adicionar Serviço para incluir o serviço na lista antes de salvar."
          : "Adicione ao menos um serviço ou produto clicando em + Adicionar Serviço."
      );
      return;
    }

    if (itemSelecionadoId && temAlteracoesPendentesItemOs()) {
      setAvisoAdicionarServico("Clique em Atualizar Item Selecionado antes de salvar.");
      return;
    }

    if (!itemSelecionadoId && temConteudoParaAdicionar()) {
      setAvisoAdicionarServico(
        editId
          ? "Clique em + Adicionar Serviço antes de salvar."
          : "Clique em + Adicionar Serviço para incluir o serviço na lista antes de salvar."
      );
      return;
    }

    setAvisoAdicionarServico("");
    setSalvando(true);
    let arquivosEnviados: ArquivoOs[] = [];
    try {
      arquivosEnviados = await uploadArquivosSelecionados();
    } catch (err) {
      setSalvando(false);
      const { tratarErroUploadArmazenamento } = await import(
        "@/lib/uploads-erro-armazenamento"
      );
      anexosUpload.limpar();
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (!tratarErroUploadArmazenamento(err)) {
        alert(err instanceof Error ? err.message : "Não foi possível enviar os arquivos.");
      }
      return;
    }
    if (arquivosEnviados.length > 0) {
      anexosUpload.limpar();
      if (fileInputRef.current) fileInputRef.current.value = "";
      setAnexosExistentes((atuais) => {
        const urls = new Set(atuais.map((anexo) => anexo.url));
        const merged = [...atuais];
        for (const anexo of arquivosEnviados) {
          if (!urls.has(anexo.url)) merged.push(anexo);
        }
        return merged;
      });
    }
    const itensParaSalvar = prepararItensParaSalvarOs([...itensAdicionados]);

    if (itensParaSalvar.length === 0) {
      setSalvando(false);
      alert("Adicione ao menos um serviço ou produto em Itens Adicionados.");
      return;
    }
    const corpoComum = montarCorpoInstrucoes(arquivosEnviados);
    const blocosSalvar = planejarBlocosSalvarOs(itensParaSalvar);
    const dividir = blocosSalvar.length > 1 || deveDividirOs(itensParaSalvar);

    const dataPrevistaIso = brDateToIso(form.dataLaboratorio || form.dataDentista);
    const dentesResumo = dentesSelecionadosResumo();
    /** PUT: null limpa campos no banco; POST: omitir vazios (API não aceita null em .optional()). */
    const payloadPutCompartilhado = {
      dentes: dentesResumo || null,
      cor: form.cor || null,
      material: form.materialEnviado || null,
      dataPrevista: dataPrevistaIso ?? null,
      observacoes: form.observacoes ?? null,
    };
    const payloadPostCompartilhado = bodyTrabalhoSemNull({
      ...(dentesResumo ? { dentes: dentesResumo } : {}),
      ...(form.cor ? { cor: form.cor } : {}),
      ...(form.materialEnviado ? { material: form.materialEnviado } : {}),
      ...(dataPrevistaIso ? { dataPrevista: dataPrevistaIso } : {}),
      ...(form.observacoes ? { observacoes: form.observacoes } : {}),
    });

    async function salvarSegmentoExistente(
      id: string,
      segmento: SegmentoFaturamento,
      itens: ItemAdicionado[],
      opts?: {
        segmentoFaturamento?: SegmentoFaturamento;
        linhasEtapasServico?: string;
        tipoProtese?: string;
        dentes?: string | null;
      }
    ) {
      const item = itens[0];
      const dentes =
        opts?.dentes !== undefined
          ? opts.dentes
          : segmento === "servico" &&
              itens.length === 1 &&
              item?.numeroDente &&
              item.numeroDente !== "-"
            ? item.numeroDente
            : payloadPutCompartilhado.dentes;

      return fetch(`/api/trabalhos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payloadPutCompartilhado,
          status: statusTrabalhoParaSalvar(itens, form.situacao),
          dentes,
          ...(opts?.segmentoFaturamento
            ? { segmentoFaturamento: opts.segmentoFaturamento }
            : {}),
          escala: escalaOsParaSalvar(itens) || null,
          tipoProtese:
            opts?.tipoProtese ?? tituloSegmentoOs(itens, segmento, form.tipoProtese),
          valor: valorItens(itens),
          instrucoes:
            montarInstrucoesSegmento(
              itens,
              corpoComum,
              segmento,
              opts?.linhasEtapasServico
            ) || null,
        }),
      });
    }

    if (editId) {
      const registros = grupoOsRegistros.length
        ? grupoOsRegistros
        : [{ id: editId, segmentoFaturamento: "servico" as SegmentoFaturamento }];

      if (dividir) {
        const idsUsados = new Set<string>();
        let meta = metaGrupoOsEdicao;

        if (!meta?.pacienteId) {
          const idsProbe = new Set<string>();
          const precisaCriarSegmento = blocosSalvar.some((bloco) => {
            const { reg } = buscarRegistroParaBlocoSalvar(registros, bloco, idsProbe);
            if (reg) {
              idsProbe.add(reg.id);
              return false;
            }
            return true;
          });
          if (precisaCriarSegmento) {
            const completo = await fetch(`/api/trabalhos/${editId}`).then((r) => r.json());
            meta = {
              clienteId: completo.clienteId,
              pacienteId: completo.pacienteId,
              numeroOs: completo.numeroOs,
              grupoOsId: completo.grupoOsId || completo.id,
              dataEntrada: completo.dataEntrada,
            };
          }
        }

        const promessas: Promise<Response>[] = [];

        for (const bloco of blocosSalvar) {
          const { reg, migrarSegmento } = buscarRegistroParaBlocoSalvar(
            registros,
            bloco,
            idsUsados
          );
          const servicoUnico =
            bloco.segmento === "servico" && bloco.itens.length === 1;
          const linhasEtapas = servicoUnico
            ? linhasEtapasParaItemServico(bloco.itens[0])
            : undefined;
          const tipoProtese = servicoUnico
            ? tituloTrabalhoServicoItem(bloco.itens[0])
            : tituloSegmentoOs(bloco.itens, bloco.segmento, form.tipoProtese);
          const dentesItem =
            servicoUnico && bloco.itens[0].numeroDente !== "-"
              ? bloco.itens[0].numeroDente
              : null;

          if (reg) {
            idsUsados.add(reg.id);
            promessas.push(
              salvarSegmentoExistente(reg.id, bloco.segmento, bloco.itens, {
                segmentoFaturamento: migrarSegmento,
                linhasEtapasServico: linhasEtapas,
                tipoProtese,
                dentes: dentesItem ?? payloadPutCompartilhado.dentes,
              })
            );
            continue;
          }

          if (!meta?.pacienteId) continue;

          promessas.push(
            fetch("/api/trabalhos", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(
                bodyTrabalhoSemNull({
                  ...payloadPostCompartilhado,
                  status: statusTrabalhoParaSalvar(bloco.itens, form.situacao),
                  clienteId: meta.clienteId,
                  pacienteId: meta.pacienteId,
                  numeroOs: meta.numeroOs,
                  grupoOsId: meta.grupoOsId,
                  segmentoFaturamento: bloco.segmento,
                  tipoProtese,
                  dataEntrada: dataEntradaParaApi(meta.dataEntrada),
                  dentes: dentesItem || undefined,
                  escala: escalaOsParaSalvar(bloco.itens) || undefined,
                  valor: valorItens(bloco.itens),
                  instrucoes: montarInstrucoesSegmento(
                    bloco.itens,
                    corpoComum,
                    bloco.segmento,
                    linhasEtapas
                  ),
                })
              ),
            })
          );
        }

        const respostas = await Promise.all(promessas);
        const falha = respostas.find((res) => !res.ok);
        setSalvando(false);
        if (!falha) {
          const idEstoque = editIdPreferidoGrupo(registros) || editId;
          const regPrincipal = registros.find((r) => r.id === idEstoque) || registros[0];
          abrirModalImpressaoAposSalvar(
            {
              id: idEstoque,
              numeroOs: Number(form.numeroOs) || 0,
              segmentoFaturamento: regPrincipal?.segmentoFaturamento,
              instrucoes: regPrincipal?.instrucoes,
              tipoProtese: form.tipoProtese,
            },
            grupoOsTemMultiplosSegmentos(
              blocosSalvar.map((b) => ({ segmentoFaturamento: b.segmento }))
            )
          );
          window.setTimeout(() => {
            void persistirEtapaAtualFormOs(idEstoque);
            sincronizarMovimentosOs(idEstoque, movimentosEstoqueDaOs(idEstoque, itensParaSalvar));
            notificarTrabalhosAtualizados({ trabalhoId: idEstoque });
          }, 0);
        } else {
          alert(await mensagemErroApi(falha, "Não foi possível salvar a edição da OS."));
        }
      } else {
        const blocoUnico = blocosSalvar[0];
        const segmentoUnico = blocoUnico?.segmento ?? "servico";
        const { reg } = buscarRegistroParaBlocoSalvar(
          registros,
          blocoUnico ?? { segmento: segmentoUnico, itens: itensParaSalvar },
          new Set()
        );
        const alvo = reg || registros[0];
        const itensUnicos = blocoUnico?.itens ?? itensParaSalvar;
        const servicoUnico =
          segmentoUnico === "servico" && itensUnicos.length === 1;
        const res = await salvarSegmentoExistente(alvo.id, segmentoUnico, itensUnicos, {
          linhasEtapasServico: servicoUnico
            ? linhasEtapasParaItemServico(itensUnicos[0])
            : undefined,
          tipoProtese: servicoUnico
            ? tituloTrabalhoServicoItem(itensUnicos[0])
            : undefined,
          dentes:
            servicoUnico && itensUnicos[0].numeroDente !== "-"
              ? itensUnicos[0].numeroDente
              : undefined,
        });
        setSalvando(false);
        if (res.ok) {
          abrirModalImpressaoAposSalvar(
            {
              id: alvo.id,
              numeroOs: Number(form.numeroOs) || 0,
              segmentoFaturamento: segmentoUnico,
              instrucoes: alvo.instrucoes,
              tipoProtese: form.tipoProtese,
            },
            false
          );
          window.setTimeout(() => {
            void persistirEtapaAtualFormOs(alvo.id, alvo.instrucoes);
            sincronizarMovimentosOs(alvo.id, movimentosEstoqueDaOs(alvo.id, itensParaSalvar));
            notificarTrabalhosAtualizados({ trabalhoId: alvo.id });
          }, 0);
        } else {
          alert(await mensagemErroApi(res, "Não foi possível salvar a edição da OS."));
        }
      }
      return;
    }

    const pacienteRes = await fetch("/api/pacientes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: form.pacienteNome.trim(),
        clienteId: form.clienteId,
      }),
    });

    if (!pacienteRes.ok) {
      setSalvando(false);
      alert("Não foi possível cadastrar o paciente.");
      return;
    }

    const paciente = await pacienteRes.json();

    const criarPayload = (
      segmento: SegmentoFaturamento,
      itens: ItemAdicionado[],
      extras?: { numeroOs?: number; grupoOsId?: string }
    ) => {
      const servicoUnico = segmento === "servico" && itens.length === 1;
      const item = itens[0];
      return {
        clienteId: form.clienteId,
        pacienteId: paciente.id,
        segmentoFaturamento: segmento,
        tipoProtese: servicoUnico
          ? tituloTrabalhoServicoItem(item)
          : tituloSegmentoOs(itens, segmento, form.tipoProtese),
        dentes:
          servicoUnico && item.numeroDente !== "-"
            ? item.numeroDente
            : dentesSelecionadosResumo(),
        cor: form.cor,
        material: form.materialEnviado,
        escala: escalaOsParaSalvar(itens),
        dataEntrada: brDateToIso(form.dataLancamento) || undefined,
        dataPrevista: brDateToIso(form.dataLaboratorio || form.dataDentista) || undefined,
        valor: valorItens(itens),
        status: statusTrabalhoParaSalvar(itens, form.situacao),
        observacoes: form.observacoes,
        instrucoes: montarInstrucoesSegmento(
          itens,
          corpoComum,
          segmento,
          servicoUnico ? linhasEtapasParaItemServico(item) : undefined
        ),
        ...extras,
      };
    };

    let trabalhoPrincipal: { id: string; numeroOs: number; grupoOsId?: string | null } | null = null;

    if (dividir) {
      let numeroOs: number | undefined;
      let grupoOsId: string | undefined;

      for (const bloco of blocosSalvar) {
        const res = await fetch("/api/trabalhos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            bodyTrabalhoSemNull(
              criarPayload(bloco.segmento, bloco.itens, {
                numeroOs,
                grupoOsId,
              })
            )
          ),
        });
        if (!res.ok) {
          setSalvando(false);
          const rotulo =
            bloco.segmento === "servico"
              ? bloco.itens.length > 1
                ? "serviços"
                : "serviço"
              : bloco.segmento === "produto"
                ? "produtos"
                : "transporte";
          alert(
            await mensagemErroApi(
              res,
              trabalhoPrincipal
                ? `A OS principal foi criada, mas não foi possível criar a parte de ${rotulo}.`
                : `Não foi possível criar a OS de ${rotulo}.`
            )
          );
          return;
        }
        const criado = await res.json();
        if (!trabalhoPrincipal) {
          trabalhoPrincipal = criado;
          numeroOs = criado.numeroOs;
          grupoOsId = criado.grupoOsId || criado.id;
        }
      }
    } else {
      const blocoUnico = blocosSalvar[0];
      const segmento: SegmentoFaturamento = blocoUnico?.segmento ?? "servico";
      const itensUnicos = blocoUnico?.itens ?? itensParaSalvar;
      const res = await fetch("/api/trabalhos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyTrabalhoSemNull(criarPayload(segmento, itensUnicos))),
      });
      if (!res.ok) {
        setSalvando(false);
        alert(await mensagemErroApi(res, "Não foi possível criar a OS."));
        return;
      }
      trabalhoPrincipal = await res.json();
    }

    setSalvando(false);
    if (trabalhoPrincipal) {
      const osSalva = trabalhoPrincipal;
      abrirModalImpressaoAposSalvar(
        {
          id: osSalva.id,
          numeroOs: osSalva.numeroOs,
          segmentoFaturamento: blocosSalvar[0]?.segmento ?? "servico",
          tipoProtese: form.tipoProtese,
        },
        grupoOsTemMultiplosSegmentos(
          blocosSalvar.map((b) => ({ segmentoFaturamento: b.segmento }))
        )
      );
      window.setTimeout(() => {
        void persistirEtapaAtualFormOs(osSalva.id);
        notificarTrabalhosAtualizados({ trabalhoId: osSalva.id });
        sincronizarMovimentosOs(
          osSalva.id,
          movimentosEstoqueDaOs(osSalva.id, itensParaSalvar)
        );
      }, 0);
    }
  }

  function renderItensAdicionados() {
    return (
      <div className="mt-4 rounded border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-3 text-center">
          <span className="font-medium text-slate-600 dark:text-slate-300">{t("producao.os.itens.titulo")}</span>
        </div>
        <div className="mb-2 flex justify-end text-[11px] text-slate-600 dark:text-slate-300">
          <span>
            {t("producao.os.itens.totalServicos")}{" "}
            {totalItensOs.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <th className="px-3 py-2 text-left font-medium uppercase">{t("producao.os.tabela.servicoProduto")}</th>
                <th className="px-3 py-2 text-left font-medium uppercase">{t("producao.os.tabela.numeroDente")}</th>
                <th className="px-3 py-2 text-left font-medium uppercase">{t("producao.os.tabela.corDente")}</th>
                <th className="px-3 py-2 text-left font-medium uppercase">{t("producao.os.tabela.quantidade")}</th>
                <th className="px-3 py-2 text-left font-medium uppercase">{t("producao.os.tabela.desc")}</th>
                <th className="px-3 py-2 text-left font-medium uppercase">{t("producao.os.tabela.situacao")}</th>
                <th className="px-3 py-2 text-left font-medium uppercase">{t("producao.os.tabela.valor")}</th>
                <th className="px-3 py-2 text-center font-medium uppercase">{t("common.opcoes")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {itensAdicionados.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-5 text-center text-slate-400 dark:text-slate-400">
                    {t("producao.os.itens.vazio")}
                  </td>
                </tr>
              )}
              {itensAdicionados.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => {
                    if (editId) selecionarItem(item);
                  }}
                  className={`${editId ? "cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800" : ""} odd:bg-slate-50/60 dark:odd:bg-slate-800/40 ${
                    itemSelecionadoId === item.id
                      ? "bg-blue-100 ring-1 ring-blue-300 dark:bg-blue-950/50 dark:ring-blue-700"
                      : ""
                  }`}
                >
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-200">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{nomeExibicaoItemOs(item)}</span>
                      {item.urgente && (
                        <span className="text-[10px] font-extrabold uppercase tracking-wide text-red-800">
                          {t("producao.os.badge.urgente")}
                        </span>
                      )}
                      {item.repeticao && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-orange-100 px-1.5 text-[10px] font-extrabold text-orange-700">
                          R
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                    {itemUsaCamposOdontologicos(item) ? exibirTexto(item.numeroDente) : ""}
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                    {itemUsaCamposOdontologicos(item) ? exibirTexto(item.corDente) : ""}
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{item.quantidade}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{formatarDescontoItemOs(item)}</td>
                  <td className="px-3 py-2">
                    {itemExibeBadgeProduto(item) ? (
                      <span className="inline-flex items-center rounded-full bg-slate-600 px-2.5 py-1 text-[10px] font-semibold text-white">
                        {t("producao.os.badge.produto")}
                      </span>
                    ) : itemExibeBadgeTransporte(item) ? (
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
                        {t("producao.os.badge.transporte")}
                      </span>
                    ) : (
                      <span
                        className={`rounded px-2 py-1 text-[10px] font-semibold ${
                          STATUS_TRABALHO[item.situacao || ""]?.color || "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                        }`}
                      >
                        {labelStatusTrabalho(t, item.situacao) || item.situacao || "-"}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-700 dark:text-slate-200">
                    {valorLiquidoItemOs(item).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setItensAdicionados((atuais) =>
                          atuais.filter((atual) => atual.id !== item.id)
                        );
                        if (itemSelecionadoId === item.id) setItemSelecionadoId(null);
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded text-red-500 hover:bg-red-50"
                      title="Excluir item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const pacienteBloqueado = osTemServicoAdicionado(itensAdicionados);

  return (
    <div className="space-y-4 text-xs text-slate-700 dark:text-slate-200">
      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <span>{t("nav.producao")}</span>
        <span>/</span>
        <span className="font-medium text-slate-700 dark:text-slate-200">{t("nav.os")}</span>
      </div>

      <form
        noValidate
        onSubmit={submit}
        className="rounded border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="border-b border-slate-100 bg-slate-50 px-4 py-3 text-center dark:border-slate-700 dark:bg-slate-800">
          <h1 className="text-sm font-medium text-slate-700 dark:text-slate-100">
            {editId
              ? t("producao.os.tituloEditar", { numeroOs: form.numeroOs })
              : t("producao.os.titulo")}
          </h1>
        </div>

        <section className="grid gap-3 p-4 md:grid-cols-5">
          {editId ? (
            <Input
              label={t("producao.os.campo.dataLancamento")}
              value={form.dataLancamento}
              readOnly
            />
          ) : (
            dateField(t("producao.os.campo.dataLancamento"), "dataLancamento")
          )}
          <Input label={t("producao.os.campo.numeroOs")} value={form.numeroOs || t("producao.os.campo.gerando")} readOnly />
          <Input
            label={t("producao.os.campo.osExterna")}
            value={form.osExterna}
            onChange={(e) => setForm({ ...form, osExterna: e.target.value })}
          />
          <Input label={t("producao.os.campo.caixa")} value={form.caixa} onChange={(e) => setForm({ ...form, caixa: e.target.value })} />
          <div className="space-y-1">
            <Input
              label={requiredLabel(
                t("producao.os.campo.paciente"),
                mostrarAlertasObrigatorios && !form.pacienteNome.trim()
              )}
              error={
                mostrarAlertasObrigatorios && !form.pacienteNome.trim()
                  ? "Campo obrigatório"
                  : undefined
              }
              value={form.pacienteNome}
              onChange={(e) => {
                if (pacienteBloqueado) return;
                setForm({ ...form, pacienteNome: e.target.value });
              }}
              placeholder={t("producao.os.campo.pacientePlaceholder")}
              required
              disabled={pacienteBloqueado}
              className={pacienteBloqueado ? classeCampoCabecalhoOsBloqueado : undefined}
            />
            {pacienteBloqueado ? (
              <p className="text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400">
                {t("producao.os.cabecalho.bloqueado")}
              </p>
            ) : null}
            {!editId && avisoPacienteDuplicado?.numerosOs.length ? (
              <p className="rounded bg-red-600 px-2 py-1 text-[15px] font-medium leading-snug text-white">
                {t("producao.os.duplicataPaciente", {
                  numeros: avisoPacienteDuplicado.numerosOs.join(", "),
                })}
              </p>
            ) : null}
          </div>
          <div className="space-y-1">
            <SelectPesquisavel
              label={requiredLabel(
                t("producao.os.campo.cliente"),
                mostrarAlertasObrigatorios && !form.clienteId
              )}
              error={
                mostrarAlertasObrigatorios && !form.clienteId ? "Campo obrigatório" : undefined
              }
              value={form.clienteId}
              onChange={aplicarConfiguracaoCliente}
              placeholder={t("common.selecione")}
              required
              options={clientes.map((cliente) => ({
                value: cliente.id,
                label: cliente.nome,
              }))}
            />
            {form.clienteId ? (
              <p className="text-[12px] font-medium leading-snug text-[#4a90d9]">
                {t("producao.os.campo.tabelaUtilizada")}{" "}
                <span className="font-semibold">{tabelaPrecoSelecionada}</span>
              </p>
            ) : null}
            {bloqueioSaldoDevedorOs?.bloqueado ? (
              <p className="flex items-start gap-1.5 text-[12px] font-medium leading-snug text-red-600">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {mensagemBloqueioSaldoDevedorOs(bloqueioSaldoDevedorOs)}
              </p>
            ) : null}
          </div>
          <Input label={t("producao.os.campo.casoClinico")} value={form.casoUrgente} onChange={(e) => setForm({ ...form, casoUrgente: e.target.value })} />
          <Input
            label={t("producao.os.campo.dentista")}
            value={form.dentista}
            onChange={(e) => setForm({ ...form, dentista: e.target.value })}
            placeholder={t("producao.os.campo.dentistaPlaceholder")}
          />
          <div className="relative space-y-2 md:col-span-3">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              {t("producao.os.campo.material")}
            </label>
            <div className="rounded border border-slate-300 bg-white p-2 shadow-sm dark:border-slate-600 dark:bg-slate-950">
              {materiaisSelecionados.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {materiaisSelecionados.map((material) => (
                    <span
                      key={material}
                      className="inline-flex items-center rounded bg-blue-600 px-2 py-1 text-[10px] font-semibold text-white"
                    >
                      {materialQuantidades[material] || 1} {material}
                    </span>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setMaterialAberto((aberto) => !aberto)}
                className="flex w-full items-center justify-center gap-2 rounded border border-slate-500 bg-slate-100 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Tag className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                {t("producao.os.campo.selecioneMateriais")}
                <span className="text-slate-400">⌄</span>
              </button>
            </div>
            {materialAberto && (
              <div className="absolute left-0 z-30 mt-1 w-full rounded border border-slate-300 bg-white p-4 shadow-xl dark:border-slate-600 dark:bg-slate-900">
                <div className="mb-4 grid gap-3 md:grid-cols-[1fr_auto_auto]">
                  <Input
                    value={buscaMaterial}
                    onChange={(e) => setBuscaMaterial(e.target.value)}
                    placeholder="Procurar"
                    className="h-8"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setBuscaMaterial("");
                      setMateriaisSelecionados([]);
                      setMaterialQuantidades({});
                      setForm((current) => ({ ...current, materialEnviado: "" }));
                    }}
                    className="rounded border border-slate-300 px-3 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Limpar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNovoMaterial(buscaMaterial);
                      setModalMaterialAberto(true);
                    }}
                    className="rounded border border-emerald-300 px-3 text-xs text-emerald-700 hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                  >
                    + Material na Lista
                  </button>
                </div>
                <div className="max-h-80 space-y-1 overflow-auto pr-2">
                  {materiaisFiltrados.map((material) => {
                    const selecionado = materiaisSelecionados.includes(material);
                    return (
                      <div key={material} className="grid grid-cols-[1fr_minmax(160px,260px)] items-center gap-4 rounded px-1 py-1 text-xs text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800">
                        <label className="flex min-w-0 flex-1 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selecionado}
                            onChange={() => toggleMaterial(material)}
                            className="h-4 w-4 accent-blue-600"
                          />
                          <span className="truncate">{material}</span>
                        </label>
                        <div className="grid grid-cols-[32px_1fr_32px] items-center overflow-hidden rounded border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-950">
                          <button
                            type="button"
                            disabled={!selecionado}
                            onClick={() => alterarQuantidadeMaterial(material, -1)}
                            className="h-6 border-r border-slate-200 text-slate-600 disabled:opacity-40 dark:border-slate-600 dark:text-slate-300"
                          >
                            -
                          </button>
                          <span className="text-center text-xs">{materialQuantidades[material] || 1}</span>
                          <button
                            type="button"
                            disabled={!selecionado}
                            onClick={() => alterarQuantidadeMaterial(material, 1)}
                            className="h-6 border-l border-slate-200 text-slate-600 disabled:opacity-40 dark:border-slate-600 dark:text-slate-300"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {materiaisFiltrados.length === 0 && (
                    <p className="py-3 text-center text-xs text-slate-400 dark:text-slate-400">
                      Nenhum material encontrado.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <Select
            label={t("producao.os.campo.prioridade")}
            value={form.prioridadeOs}
            onChange={(e) =>
              setForm({
                ...form,
                prioridadeOs: (e.target.value || "media") as PrioridadeOsForm,
              })
            }
          >
            <option value="alta">{t("producao.os.prioridade.alta")}</option>
            <option value="media">{t("producao.os.prioridade.media")}</option>
            <option value="baixa">{t("producao.os.prioridade.baixa")}</option>
          </Select>
          <Select
            label={t("producao.os.campo.setor")}
            value={form.setorOs}
            onChange={(e) => aplicarSetorOs(e.target.value)}
          >
            <option value="">{t("producao.os.campo.setorPlaceholder")}</option>
            {setoresCadastrados.map((setor) => (
              <option key={setor.id || setor.nome} value={setor.nome}>
                {setor.nome}
              </option>
            ))}
            {form.setorOs &&
            !setoresCadastrados.some((setor) => setor.nome === form.setorOs) ? (
              <option value={form.setorOs}>{form.setorOs}</option>
            ) : null}
          </Select>

          <div className="flex flex-col gap-3 md:col-span-5 lg:flex-row lg:items-end">
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPT_ANEXOS_OS}
              multiple
              className="hidden"
              disabled={
                galeriaEsgotada ||
                bytesArquivosOs(arquivos) >= LIMITE_BYTES_TOTAL_ANEXOS_OS
              }
              onChange={adicionarArquivosSelecionados}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={
                galeriaEsgotada ||
                bytesArquivosOs(arquivos) >= LIMITE_BYTES_TOTAL_ANEXOS_OS
              }
              className="shrink-0 rounded border border-slate-300 px-3 py-2 text-slate-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ImageUp className="mr-2 inline h-4 w-4" />{" "}
              {t("producao.os.campo.imagensVideos", {
                atual: arquivos.length,
                mb: formatarMbUsados(bytesArquivosOs(arquivos)),
                limiteMb: LIMITE_MB_TOTAL_ANEXOS_OS,
              })}
            </button>
            {galeriaEsgotada ? (
              <p className="text-[11px] text-red-600">{mensagemBloqueioUpload()}</p>
            ) : null}
            {erroLimiteMbAnexos ? (
              <p className="text-[11px] text-red-600">{erroLimiteMbAnexos}</p>
            ) : null}
            <div className="min-w-0 flex-1">
              <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t("producao.os.campo.observacaoInterna")}
              </label>
              <textarea
                value={form.observacoes}
                onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                placeholder={t("producao.os.campo.observacaoPlaceholder")}
                rows={2}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-400"
              />
            </div>
          </div>
          {arquivos.length > 0 && (
            <div className="md:col-span-5 rounded border border-emerald-200 bg-emerald-50 p-3 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
              <p className="mb-2 font-medium">
                {t("producao.os.campo.arquivos", {
                  atual: arquivos.length,
                  mb: formatarMbUsados(bytesArquivosOs(arquivos)),
                  limiteMb: LIMITE_MB_TOTAL_ANEXOS_OS,
                })}
              </p>
              <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-5">
                {previews.map((preview, index) => (
                  <div
                    key={`${preview.file.name}-${preview.file.size}`}
                    className="relative overflow-hidden rounded border border-emerald-100 bg-white shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => anexosUpload.removerIndice(index)}
                      className="absolute right-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-red-600 shadow hover:bg-red-50"
                      title="Excluir imagem ou vídeo"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    {preview.isImage && (
                      <Image
                        src={preview.url}
                        alt={preview.file.name}
                        width={240}
                        height={160}
                        unoptimized
                        className="h-24 w-full object-cover"
                      />
                    )}
                    {preview.isVideo && (
                      <video
                        src={preview.url}
                        controls
                        className="h-24 w-full bg-black object-cover"
                      />
                    )}
                    {!preview.isImage && !preview.isVideo && (
                      <div className="flex h-24 items-center justify-center text-slate-400">
                        Arquivo
                      </div>
                    )}
                    <div className="truncate px-2 py-1 text-[11px] text-slate-600">
                      {preview.file.name}
                      {anexosUpload.enviando ? " · enviando…" : ""}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="border-t border-slate-100 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60">
          <h2 className="mb-4 text-center text-base font-medium text-slate-700 dark:text-slate-100">
            {form.categoria ? rotulosItemOs.secao : t("producao.os.secao.servico")}
          </h2>
          <div className="rounded border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
            {itemSelecionadoId && (
              <div className="mb-3 flex items-center justify-between rounded border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
                <span>Item selecionado para edição. Altere os campos abaixo e clique em Atualizar Item Selecionado.</span>
                <button
                  type="button"
                  onClick={limparSelecaoItem}
                  className="rounded border border-blue-200 bg-white px-2 py-1 text-blue-700 hover:bg-blue-100 dark:border-blue-700 dark:bg-slate-900 dark:text-blue-200 dark:hover:bg-blue-950/50"
                >
                  Cancelar edição
                </button>
              </div>
            )}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-5">
                <label className="flex cursor-pointer flex-col items-start gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  <span>{t("producao.os.campo.urgente")}</span>
                  <span
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition ${
                      form.urgente ? "bg-red-700" : "bg-slate-200 dark:bg-slate-600"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={form.urgente}
                      onChange={(e) => setForm({ ...form, urgente: e.target.checked })}
                      className="peer sr-only"
                    />
                    <span
                      className={`absolute left-1 h-4 w-4 rounded-full bg-white shadow transition ${
                        form.urgente ? "translate-x-5" : ""
                      }`}
                    />
                  </span>
                </label>
                <label className="flex cursor-pointer flex-col items-start gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  <span>Repetição</span>
                  <span
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition ${
                      form.repeticao ? "bg-orange-300" : "bg-slate-200 dark:bg-slate-600"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={form.repeticao}
                      onChange={(e) => setForm({ ...form, repeticao: e.target.checked })}
                      className="peer sr-only"
                    />
                    <span
                      className={`absolute left-1 h-4 w-4 rounded-full bg-white shadow transition ${
                        form.repeticao ? "translate-x-5" : ""
                      }`}
                    />
                  </span>
                </label>
              </div>
              <div className="flex items-center gap-2 text-sm text-primary-700 dark:text-primary-300">
                <span>{form.categoria ? rotulosItemOs.total : "Total Serviço"}:</span>
              <input
                className="w-40 rounded border border-slate-200 bg-white px-3 py-2 text-right text-slate-700 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"
                value={totalLinhaServico.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                readOnly
              />
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-6">
              <div className="space-y-1">
                <Select
                  label={requiredLabel(
                    "Categoria",
                    mostrarAlertasObrigatorios && exigeCamposServicoForm && !editId && !form.categoria.trim()
                  )}
                  error={
                    mostrarAlertasObrigatorios &&
                    exigeCamposServicoForm &&
                    !editId &&
                    !form.categoria.trim()
                      ? "Campo obrigatório"
                      : undefined
                  }
                  value={form.categoria}
                  onChange={(e) => selecionarCategoriaServico(e.target.value)}
                  required={exigeCamposServicoForm && !editId}
                  disabled={categoriasTabelaPreco.length === 0}
                >
                  <option value="">
                    {categoriasTabelaPreco.length === 0
                      ? "Cadastre categorias na Tabela de Preços"
                      : "Selecione uma Categoria"}
                  </option>
                  {categoriasTabelaPreco.map((categoria) => (
                    <option key={categoria.id} value={categoria.nome}>
                      {categoria.nome}
                    </option>
                  ))}
                </Select>
              </div>
              <Select
                label={requiredLabel(
                  form.categoria ? rotulosItemOs.item : "Serviço",
                  mostrarAlertasObrigatorios && exigeCamposServicoForm && !valorSelectServico()
                )}
                error={
                  mostrarAlertasObrigatorios && exigeCamposServicoForm && !valorSelectServico()
                    ? "Campo obrigatório"
                    : undefined
                }
                value={valorSelectServico()}
                onChange={(e) => selecionarServicoTabela(e.target.value)}
                required={exigeCamposServicoForm}
                disabled={!form.categoria}
              >
                <option value="">
                  {!form.categoria
                    ? "Selecione uma categoria"
                    : itensDaCategoria.length === 0
                      ? rotulosItemOs.vazio
                      : rotulosItemOs.placeholder}
                </option>
                {itensDaCategoria.map((item) => (
                  <option key={item.id} value={item.nome}>
                    {item.nome}
                  </option>
                ))}
              </Select>
              <QuantidadeStepperOs
                modo={t(chaveRotuloTipoCobranca(tipoCobrancaOs))}
                value={form.quantidade}
                manual={quantidadeManualOs}
                onChange={(quantidade) => setForm({ ...form, quantidade })}
              />
              <Input
                label={t("producao.os.campo.valorUn")}
                selectOnFocus
                value={form.valor}
                onChange={(e) => {
                  const valor = formatCurrencyInput(e.target.value);
                  const valorNumero = parseCurrency(valor);
                  const descontoCliente = descontoGeralDoClienteSelecionado();
                  setForm({
                    ...form,
                    valor,
                    desconto: descontoFormularioParaValorUn(
                      valorNumero,
                      form.descontoTipo,
                      form.desconto,
                      descontoCliente.desconto
                    ),
                  });
                }}
              />
              <div className="space-y-1">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Desc.</label>
                <div className="flex overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20 dark:border-slate-600 dark:bg-slate-950">
                  <select
                    value={form.descontoTipo}
                    onChange={(e) => {
                      const descontoTipo = e.target.value;
                      const descontoCliente = descontoGeralDoClienteSelecionado();
                      const valorNumero = parseCurrency(form.valor);
                      setForm({
                        ...form,
                        descontoTipo,
                        desconto:
                          valorNumero <= 0.009
                            ? descontoZeradoPorTipo(descontoTipo)
                            : descontoTipo === "valor"
                              ? "R$ 0,00"
                              : descontoCliente.desconto,
                      });
                    }}
                    className="w-14 border-r border-slate-300 bg-white px-2 text-sm text-slate-600 focus:outline-none dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200"
                  >
                    <option value="percentual">%</option>
                    <option value="valor">$</option>
                  </select>
                  <input
                    value={form.desconto}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        desconto:
                          form.descontoTipo === "valor"
                            ? formatCurrencyInput(e.target.value)
                            : formatPercentInput(e.target.value),
                      })
                    }
                    placeholder={form.descontoTipo === "valor" ? "R$ 0,00" : "0,00"}
                    className="w-full px-3 py-2 text-sm outline-none"
                    {...propsInputComSelecaoAoFocar({})}
                  />
                </div>
              </div>
              <Select label={t("producao.os.tabela.situacao")} value={form.situacao} onChange={(e) => setForm({ ...form, situacao: e.target.value })}>
                {Object.keys(STATUS_TRABALHO).map((key) => (
                  <option key={key} value={key}>{labelStatusTrabalho(t, key)}</option>
                ))}
              </Select>

              {dateField(t("producao.os.campo.prazoLaboratorio"), "dataLaboratorio")}
              <Input label={t("producao.os.campo.horaLaboratorio")} type="time" value={form.horaLaboratorio} onChange={(e) => setForm({ ...form, horaLaboratorio: e.target.value })} />
              {dateField(t("producao.os.campo.prazoDentista"), "dataDentista")}
              <Input label={t("producao.os.campo.horaDentista")} type="time" value={form.horaDentista} onChange={(e) => setForm({ ...form, horaDentista: e.target.value })} />
              <EscalaCorCamposOs
                escala={form.escala}
                cor={form.cor}
                onEscalaChange={(valor) => setForm({ ...form, escala: valor })}
                onCorChange={(valor) => setForm({ ...form, cor: valor })}
                categoriasTabela={categoriasTabelaCompleta}
                nomeTabelaPreco={tabelaPrecoSelecionada}
                onTabelaPrecoAlterada={recarregarTabelaPrecoOs}
              />
            </div>

            {tipoItemCategoriaOs === "servico" && (
            <div className="mt-5 text-center">
              <div className="mb-2 text-[11px] text-slate-500 dark:text-slate-400">Selecione os dentes do trabalho</div>
              <div className="mb-3 flex justify-center gap-5 text-[11px] text-slate-600 dark:text-slate-300">
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    name="tipoDenticao"
                    checked={tipoDenticao === "permanente"}
                    onChange={() => trocarTipoDenticao("permanente")}
                    className="h-3.5 w-3.5 accent-blue-500"
                  />
                  Permanente
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    name="tipoDenticao"
                    checked={tipoDenticao === "deciduos"}
                    onChange={() => trocarTipoDenticao("deciduos")}
                    className="h-3.5 w-3.5 accent-blue-500"
                  />
                  Decíduos
                </label>
              </div>
              <div className="mx-auto max-w-3xl rounded bg-white px-3 py-2 dark:bg-slate-950">
                <div className="flex items-end justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => selecionarArcada("sup")}
                    className="mb-1 rounded bg-slate-500 px-2 py-1 text-[11px] font-bold text-white hover:bg-primary-600"
                    title="Selecionar todos os dentes superiores"
                  >
                    SUP
                  </button>
                  <div className="flex flex-wrap justify-center gap-0.5 border-b border-dashed border-slate-300 pb-1">
                    {dentesPorDenticao().superiores.map((dente) => toothButton(dente, "sup"))}
                  </div>
                </div>
                <div className="flex items-start justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => selecionarArcada("inf")}
                    className="mt-1 rounded bg-slate-500 px-2 py-1 text-[11px] font-bold text-white hover:bg-primary-600"
                    title="Selecionar todos os dentes inferiores"
                  >
                    INF
                  </button>
                  <div className="flex flex-wrap justify-center gap-0.5 pt-1">
                    {dentesPorDenticao().inferiores.map((dente) => toothButton(dente, "inf"))}
                  </div>
                </div>
              </div>
            </div>
            )}

            <div className="mt-5">
              {tipoItemCategoriaOs === "servico" && (
                <div className="mb-3 text-left text-[11px] font-semibold text-emerald-600">
                  Dentes Selecionados:{" "}
                  {renderDentesSelecionados()}
                </div>
              )}
              <div className="mb-5">
                <Textarea
                  label="Observações / Instruções técnicas"
                  value={form.instrucoes}
                  onChange={(e) => setForm({ ...form, instrucoes: e.target.value })}
                  placeholder="Descreva todos os detalhes do trabalho, ajustes, material, cor, acabamento, prova, entrega..."
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setAbaServico("etapas")}
                  className={classeAbaOs("etapas")}
                >
                  {t("producao.os.aba.etapas")}
                </button>
                <button
                  type="button"
                  onClick={() => setAbaServico("produtos")}
                  className={classeAbaOs("produtos")}
                >
                  {t("producao.os.aba.produtos")}
                </button>
                <button
                  type="button"
                  onClick={() => setAbaServico("colaboradores")}
                  className={classeAbaOs("colaboradores")}
                >
                  {t("producao.os.aba.colaboradores")}
                </button>
                <button
                  type="button"
                  onClick={() => setAbaServico("terceirizados")}
                  className={classeAbaOs("terceirizados")}
                >
                  {t("producao.os.aba.terceirizados")}
                </button>
              </div>

              <div
                className={`mt-3 rounded border border-slate-200 p-3 text-left dark:border-slate-700 ${
                  abaServico === "etapas"
                    ? "bg-white dark:bg-slate-900"
                    : "bg-slate-50 dark:bg-slate-800/40"
                }`}
              >
                {abaServico === "etapas" && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-800">Etapas</span>
                      <BotaoMelhorHorarioIa
                          excetoTrabalhoId={editId || undefined}
                          contexto={{
                            dataLancamento: form.dataLancamento,
                            paciente: form.pacienteNome,
                            cliente:
                              clientes.find((item) => item.id === form.clienteId)?.nome || "",
                            dentista: form.dentista,
                            servico: servicoOsAtual?.nome || form.tipoProtese,
                            dentes: dentes.join(", "),
                            quantidadeDentes: quantidadeDentesSelecionados(),
                            observacoes: form.instrucoes,
                            casoClinico: form.casoUrgente,
                            urgente: form.urgente,
                            repeticao: form.repeticao,
                            prioridade: form.prioridadeOs,
                            prazoTabelaDias: servicoOsAtual?.prazo,
                            prazoDentistaDias: servicoOsAtual?.prazoDentista,
                            etapas: etapas
                              .filter((etapa) => etapa.nome.trim())
                              .map((etapa) => ({
                                nome: nomeEtapaSemSetor(etapa.nome),
                                setor: etapa.setor || setorDaEtapa(etapa.nome)?.nome || "",
                                minutos: tempoMinutosEtapa(tempoCalculadoEtapa(etapa.nome)),
                              })),
                          }}
                          onAplicar={(plano) => {
                            setForm((current) => ({
                              ...current,
                              dataLaboratorio: plano.prazoLaboratorio.data,
                              horaLaboratorio: plano.prazoLaboratorio.hora,
                              dataDentista: plano.prazoDentista.data,
                              horaDentista: plano.prazoDentista.hora || current.horaDentista,
                            }));
                            setEtapas((atuais) => prazosEtapasDoPlano(atuais, plano));
                          }}
                      />
                    </div>

                    {!servicoTemEtapasNaTabela(servicoOsAtual) ? (
                      <p className="text-[11px] text-slate-500">
                        {servicoOsAtual
                          ? `Nenhuma etapa cadastrada na tabela de preços do serviço ${servicoOsAtual.nome}.`
                          : "Selecione um serviço com etapas cadastradas na tabela de preços."}
                      </p>
                    ) : exibeLinhasEtapasOs ? (
                    <div className="max-h-[min(420px,52vh)] space-y-3 overflow-y-auto overflow-x-hidden pr-1">
                      {avisoEtapa ? (
                        <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                          {avisoEtapa}
                        </div>
                      ) : null}
                      {etapas.map((etapa, index) => {
                        if (!etapa.nome.trim()) return null;
                        const { data: dataEtapa, hora: horaEtapa } = partesPrazoEtapaOs(etapa.prazo);
                        const setorRotulo = rotuloSetorEtapa(etapa);
                        const situacao = situacaoEtapaServico(index, indiceEtapaAtual);
                        return (
                          <div
                            key={`${etapa.nome}-${index}`}
                            className={cn(
                              "rounded border bg-white p-3 shadow-sm",
                              situacao === "atual"
                                ? "border-primary-500 ring-1 ring-primary-200"
                                : "border-slate-200"
                            )}
                          >
                            <div className="mb-3 flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    atualizarSituacaoEtapaOs(
                                      index,
                                      situacaoEtapaAposClique(situacao)
                                    )
                                  }
                                  className="flex min-w-0 items-center gap-1.5 text-left"
                                >
                                  <span className="text-sm font-semibold text-slate-800">
                                    {nomeEtapaSemSetor(etapa.nome)}
                                  </span>
                                  <Info
                                    className="h-4 w-4 shrink-0 text-primary-600"
                                    aria-hidden
                                  />
                                </button>
                                <BadgeCliqueSituacaoEtapa
                                  situacao={situacao}
                                  onClick={() =>
                                    atualizarSituacaoEtapaOs(
                                      index,
                                      situacaoEtapaAposClique(situacao)
                                    )
                                  }
                                />
                              </div>
                              <span className="text-xs font-medium text-primary-600">{setorRotulo}</span>
                            </div>

                            <div className="grid items-end gap-3 md:grid-cols-[minmax(9rem,1fr)_minmax(6rem,0.75fr)_minmax(12rem,1.6fr)_minmax(9rem,1.1fr)_auto]">
                              <div>
                                <label className="mb-1 block text-[11px] font-medium text-slate-600">
                                  Prazo
                                </label>
                                <div className="flex items-center gap-2 rounded border border-slate-300 bg-white px-2 py-0.5">
                                  <input
                                    type="checkbox"
                                    className="h-4 w-4 shrink-0 accent-primary-600"
                                    aria-label={`Confirmar prazo de ${nomeEtapaSemSetor(etapa.nome)}`}
                                  />
                                  <CampoDataBr
                                    value={dataEtapa}
                                    onChange={(data) =>
                                      atualizarPrazoEtapaOs(index, data, horaEtapa)
                                    }
                                    placeholder="dd/mm/aaaa"
                                    className="min-w-0 flex-1 space-y-0"
                                    inputClassName="h-8 border-0 px-1 py-1 pr-8 shadow-none focus:ring-0"
                                    iconPosition="right"
                                    forceClose={calendarioEtapaAberto !== index}
                                    onCalendarOpenChange={(open) =>
                                      setCalendarioEtapaAberto(open ? index : null)
                                    }
                                  />
                                </div>
                              </div>

                              <CampoHoraBr
                                label="Hora"
                                value={horaEtapa}
                                onChange={(hora) =>
                                  atualizarPrazoEtapaOs(index, dataEtapa, hora)
                                }
                                placeholder="00:00"
                                inputClassName="h-10 py-2"
                              />

                              <Select
                                label="Colaborador"
                                value={etapa.responsavel}
                                onChange={(e) =>
                                  setEtapas((atuais) =>
                                    atuais.map((item, i) =>
                                      i === index
                                        ? sincronizarComissaoEtapa({
                                            ...item,
                                            responsavel: e.target.value,
                                          })
                                        : item
                                    )
                                  )
                                }
                              >
                                <option value="">Selecione um colaborador</option>
                                {etapa.responsavel &&
                                  !colaboradorEstaExcluido({ nome: etapa.responsavel }) &&
                                  !colaboradoresOpcoes.some(
                                    (colaborador) => colaborador.nome === etapa.responsavel
                                  ) && (
                                    <option value={etapa.responsavel}>{etapa.responsavel}</option>
                                  )}
                                {colaboradoresOpcoes
                                  .filter((colaborador) => !colaboradorEstaExcluido(colaborador))
                                  .map((colaborador) => (
                                  <option key={colaborador.id} value={colaborador.nome}>
                                    {colaborador.nome}
                                  </option>
                                ))}
                              </Select>

                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-slate-600">
                                  Valor Comissão
                                </label>
                                <div className="flex h-10 overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
                                  <span className="flex w-10 shrink-0 items-center justify-center border-r border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                                    R$
                                  </span>
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={etapa.comissaoReais || "0,00"}
                                    onChange={(e) =>
                                      atualizarComissaoReaisEtapa(index, e.target.value)
                                    }
                                    className="h-full w-full bg-transparent px-3 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-primary-500/20"
                                    {...propsInputComSelecaoAoFocar({})}
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setEtapas((atuais) => atuais.filter((_, i) => i !== index));
                                  if (index < indiceEtapaAtual) {
                                    setIndiceEtapaAtual(indiceEtapaAtual - 1);
                                  } else if (index === indiceEtapaAtual) {
                                    setIndiceEtapaAtual(
                                      Math.min(indiceEtapaAtual, Math.max(0, etapas.length - 2))
                                    );
                                  }
                                }}
                                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded bg-red-500 text-white hover:bg-red-600"
                                title="Excluir etapa"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    ) : null}
                  </div>
                )}

                {abaServico === "produtos" && (
                  <div className="space-y-3">
                    <span className="text-sm font-semibold text-slate-800">Produtos</span>
                    {produtosOs.map((produtoOs, index) => (
                      <div
                        key={`${produtoOs.produtoId}-${index}`}
                        className="grid gap-3 rounded border border-slate-200 bg-white p-3 md:grid-cols-[1.4fr_0.7fr_1fr_1fr_auto]"
                      >
                        <Select
                          label="Produto cadastrado"
                          value={produtoOs.produtoId}
                          onChange={(e) => {
                            const produto = produtosOpcoesOs.find(
                              (item) => item.id === e.target.value
                            );

                            setProdutosOs((atuais) =>
                              atuais.map((item, i) =>
                                i === index
                                  ? atualizarProdutoOsLinhaSelecao(item, produto, e.target.value)
                                  : item
                              )
                            );
                          }}
                        >
                          <option value="">Selecione um produto</option>
                          {produtoOs.produtoId &&
                            !produtosOpcoesOs.some(
                              (produto) => produto.id === produtoOs.produtoId
                            ) && (
                              <option value={produtoOs.produtoId}>
                                {produtoFromItem({
                                  id: "",
                                  servico: `Produto: ${produtoOs.observacao || produtoOs.produtoId}`,
                                  numeroDente: "-",
                                  corDente: "-",
                                  quantidade: "1",
                                  valor: 0,
                                  produtoId: produtoOs.produtoId,
                                })?.nome || produtoOs.produtoId}
                              </option>
                            )}
                          {produtosOpcoesOs.map((produto) => (
                            <option key={produto.id} value={produto.id}>
                              {produto.nome} -{" "}
                              {produto.valor.toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}
                            </option>
                          ))}
                        </Select>
                        <Input
                          label="Quantidade"
                          type="number"
                          min="1"
                          value={produtoOs.quantidade}
                          onChange={(e) =>
                            setProdutosOs((atuais) =>
                              atuais.map((item, i) =>
                                i === index
                                  ? atualizarProdutoOsLinhaQuantidade(item, e.target.value)
                                  : item
                              )
                            )
                          }
                        />
                        <Input
                          label="Valor"
                          selectOnFocus
                          value={produtoOs.valor}
                          onChange={(e) => {
                            const valor = formatCurrencyInput(e.target.value);
                            setProdutosOs((atuais) =>
                              atuais.map((item, i) =>
                                i === index ? { ...item, valor } : item
                              )
                            );
                            if (index === 0) setForm({ ...form, valor });
                          }}
                        />
                        <Input
                          label="Observação"
                          value={produtoOs.observacao}
                          onChange={(e) =>
                            setProdutosOs((atuais) =>
                              atuais.map((item, i) =>
                                i === index ? { ...item, observacao: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Lote, marca ou detalhe"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const proximos = produtosOs.filter((_, i) => i !== index);
                            setProdutosOs(proximos);
                            if (index === 0) {
                              setForm({
                                ...form,
                                produtoId: "",
                              });
                            }
                          }}
                          className="mt-6 inline-flex h-10 items-center justify-center rounded border border-red-200 px-3 text-red-600 hover:bg-red-50"
                          title="Excluir produto"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                      <div className="md:grid md:grid-cols-[1.4fr_0.7fr_1fr_1fr_auto] md:gap-3">
                      <button
                        type="button"
                        onClick={adicionarLinhaProduto}
                        className="inline-flex w-fit items-center rounded border border-sky-400 bg-white px-3 py-1.5 text-xs font-medium text-sky-600 hover:bg-sky-50"
                      >
                        + Adicionar Campo Produto
                      </button>
                      </div>
                  </div>
                )}

                {abaServico === "colaboradores" && (
                  <div className="space-y-3">
                    <span className="text-sm font-semibold text-slate-800">
                      Colaboradores / Comissões
                    </span>
                    {colaboradores.map((colaborador, index) => (
                      <div
                        key={`${colaborador.nome}-${index}`}
                        className="grid gap-3 rounded border border-slate-200 bg-white p-3 md:grid-cols-[1fr_1fr_1fr_auto]"
                      >
                        <Select
                          label="Colaborador"
                          value={colaborador.nome}
                          onChange={(e) => selecionarColaboradorOs(index, e.target.value)
                          }
                        >
                          <option value="">Selecione um colaborador</option>
                          {colaborador.nome &&
                            !colaboradorEstaExcluido({ nome: colaborador.nome }) &&
                            !colaboradoresOpcoes.some((c) => c.nome === colaborador.nome) && (
                              <option value={colaborador.nome}>{colaborador.nome}</option>
                            )}
                          {colaboradoresOpcoes
                            .filter((opcao) => !colaboradorEstaExcluido(opcao))
                            .map((opcao) => (
                            <option key={opcao.id} value={opcao.nome}>
                              {opcao.nome}
                            </option>
                          ))}
                        </Select>
                        <CampoValorComissaoReadonly
                          {...exibicaoComissaoColaboradorCalculadaOs(colaborador)}
                        />
                          <Input
                            label="Observação"
                            value={colaborador.etapa}
                            onChange={(e) =>
                              setColaboradores((atuais) =>
                                atuais.map((item, i) =>
                                  i === index ? { ...item, etapa: e.target.value } : item
                                )
                              )
                            }
                            placeholder="Observação"
                          />
                        <button
                          type="button"
                          onClick={() => {
                            const proximos = colaboradores.filter((_, i) => i !== index);
                            setColaboradores(proximos);
                          }}
                          className="mt-6 inline-flex h-10 items-center justify-center rounded border border-red-200 px-3 text-red-600 hover:bg-red-50"
                          title="Excluir colaborador"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                      <div className="md:grid md:grid-cols-[1fr_1fr_1fr_auto] md:gap-3">
                      <button
                        type="button"
                        onClick={adicionarLinhaColaborador}
                        className="inline-flex w-fit items-center rounded border border-sky-400 bg-white px-3 py-1.5 text-xs font-medium text-sky-600 hover:bg-sky-50"
                      >
                        + Adicionar Campo Colaborador
                      </button>
                      </div>
                  </div>
                )}

                {abaServico === "terceirizados" && (
                  <div className="space-y-3">
                    <span className="text-sm font-semibold text-slate-800">
                      Serviços Terceirizados / Comissões
                    </span>
                    {terceirizados.map((terceiro, index) => (
                      <div
                        key={`${terceiro.nome}-${index}`}
                        className="grid gap-3 rounded border border-slate-200 bg-white p-3 md:grid-cols-[1fr_1fr_1fr_auto]"
                      >
                        <Select
                          label="Terceirizado"
                          value={terceiro.nome}
                          onChange={(e) => selecionarTerceirizado(index, e.target.value)}
                        >
                          <option value="">Selecione um terceirizado</option>
                          {terceiro.nome &&
                            !opcoesTerceirizados.some((c) => c.nome === terceiro.nome) && (
                              <option value={terceiro.nome}>{terceiro.nome}</option>
                            )}
                          {opcoesTerceirizados.map((opcao) => (
                            <option key={opcao.id} value={opcao.nome}>
                              {opcao.nome}
                              {opcao.origem === "prestador" ? " - Prestador" : " - Fornecedor"}
                            </option>
                          ))}
                        </Select>
                        <Input
                          label="Serviço"
                          value={terceiro.servico}
                          onChange={(e) =>
                            setTerceirizados((atuais) =>
                              atuais.map((item, i) =>
                                i === index ? { ...item, servico: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Serviço terceirizado"
                        />
                        <CampoValorComissaoReadonly
                          {...exibicaoComissaoDeTexto(terceiro.custo)}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const proximos = terceirizados.filter((_, i) => i !== index);
                            setTerceirizados(proximos);
                          }}
                          className="mt-6 inline-flex h-10 items-center justify-center rounded border border-red-200 px-3 text-red-600 hover:bg-red-50"
                          title="Excluir serviço terceirizado"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                      <div className="md:grid md:grid-cols-[1fr_1fr_1fr_auto] md:gap-3">
                      <button
                        type="button"
                        onClick={adicionarLinhaTerceirizado}
                        className="inline-flex w-fit items-center rounded border border-sky-400 bg-white px-3 py-1.5 text-xs font-medium text-sky-600 hover:bg-sky-50"
                      >
                        + Adicionar Campo Terceirizado
                      </button>
                      </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={adicionarServico}
                className={`mt-4 flex w-full items-center justify-center gap-2 rounded px-3 py-2 text-xs font-medium text-white shadow-sm ${
                  avisoAdicionarServico
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-emerald-500 hover:bg-emerald-600"
                }`}
              >
                {avisoAdicionarServico ? <AlertTriangle className="h-4 w-4" /> : null}
                {avisoAdicionarServico || (itemSelecionadoId ? t("producao.os.btn.atualizarItem") : t("producao.os.btn.adicionarServico"))}
              </button>

              {renderItensAdicionados()}
            </div>
          </div>
        </section>

        <div className="flex justify-end gap-2 border-t border-slate-100 p-4 dark:border-slate-700">
          <Button type="button" variant="outline" onClick={() => router.push(hrefAppNaSessao(window.location.pathname, "/app/producao/controle"))}>
            {t("common.cancelar")}
          </Button>
          <Button type="submit" disabled={salvando || Boolean(bloqueioSaldoDevedorOs?.bloqueado)}>
            {salvando ? <Plus className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {salvando
              ? t("common.salvando")
              : editId
                ? t("producao.os.btn.salvarAlteracoes")
                : t("producao.os.btn.salvarOrdem")}
          </Button>
        </div>
      </form>

      <Modal
        open={modalMaterialAberto}
        onClose={() => setModalMaterialAberto(false)}
        title={t("producao.os.modal.cadastrarMaterial")}
        size="sm"
      >
        <div className="space-y-4 text-[11px] text-slate-600">
          <Input
            label="Material"
            value={novoMaterial}
            onChange={(event) => setNovoMaterial(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void adicionarMaterial();
              }
            }}
            placeholder="Digite o nome do material"
            autoFocus
          />
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" size="sm" onClick={() => void adicionarMaterial()}>
              Cadastrar Material
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setModalMaterialAberto(false)}>
              Fechar
            </Button>
          </div>
        </div>
      </Modal>

      <ImprimirOsModal
        open={!!imprimirOsAposSalvar}
        onClose={() => void fecharModalImpressaoAposSalvar()}
        trabalho={imprimirOsAposSalvar?.trabalho ?? null}
        multiplosSegmentos={imprimirOsAposSalvar?.multiplosSegmentos ?? false}
        permitirSomenteItem={false}
      />
    </div>
  );
}
