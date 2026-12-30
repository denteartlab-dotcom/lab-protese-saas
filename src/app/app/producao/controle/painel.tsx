"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { carregarJsonCache } from "@/lib/cache-listas-sessao";
import {
  AlertTriangle,
  Camera,
  Edit3,
  Eye,
  ImageUp,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import {
  ControleProducaoFiltrosLista,
  ControleProducaoToolbar,
} from "@/components/ControleProducaoToolbar";
import { CabecalhoFormularioOs } from "@/components/producao/CabecalhoFormularioOs";
import { AgendaOsDetalheExpandido } from "@/components/producao/AgendaOsDetalheExpandido";
import { EscalaCorCamposOs } from "@/components/producao/EscalaCorCamposOs";
import { EtapasControleCelula } from "@/components/producao/EtapasControleCelula";
import {
  EtapasOsEditor,
  etapasFormParaLinhasInstrucoes,
  etapasOsLinhaParaForm,
  type EtapaOsFormLinha,
} from "@/components/producao/EtapasOsEditor";
import { ConfirmacaoExclusaoModal } from "@/components/ConfirmacaoExclusaoModal";
import { useI18n } from "@/components/i18n-provider";
import { ImprimirOsModal } from "@/components/ImprimirOsModal";
import {
  buscarRegistroParaBlocoSalvar,
  classificarItemOs,
  editIdPreferidoGrupo,
  grupoOsIdOf,
  deveDividirOs,
  formatarDescontoItemOs,
  osTemMultiplosItensImpressao,
  itemExibeBadgeProduto,
  itemExibeBadgeTransporte,
  itemUsaCamposOdontologicos,
  nomeExibicaoItemOs,
  parseDescontoTipoLinhaItem,
  planejarBlocosSalvarOs,
  segmentoEfetivoTrabalho,
  situacaoExibicaoTrabalho,
  statusTrabalhoParaSalvar,
  tituloSegmentoOs,
  tituloTrabalhoServicoItem,
  trechoDescontoLinhaItemOs,
  valorLiquidoItemOs,
  deveExibirTrabalhoNoControleProducao,
  expandirControleProducaoComServicoDoGrupo,
  trabalhosDoMesmoGrupoOsId,
  type RegistroGrupoOs,
  type SegmentoFaturamento,
} from "@/lib/trabalho-os-segmento";
import { bodyTrabalhoSemNull } from "@/lib/trabalho-api-body";
import { corrigirMojibakeUtf8 } from "@/lib/corrigir-mojibake-utf8";
import { ConfiguracaoListaGear } from "@/components/listagem/ConfiguracaoListaGear";
import { Button, CampoDataBr, Input, Select, SelectPesquisavel, Textarea } from "@/components/ui";
import { parseCurrencyBr } from "@/lib/cliente-financeiro";
import {
  aplicarRepresentanteEmColaboradoresOs,
  aplicarRepresentanteEmEtapasOs,
  nomeRepresentanteColaboradorCliente,
} from "@/lib/cliente-representante";
import { brShortToIso, parseBrDate } from "@/lib/datas-br";
import type { PlanoHorarioOs } from "@/lib/ia-melhor-horario-os";
import { dataEntradaParaApi } from "@/lib/os-data-criacao";
import { propsInputComSelecaoAoFocar } from "@/lib/input-selecao";
import {
  calcularDatasPrazoServico,
  completarPrazosOsComTabela,
  linhasInstrucaoPrazosOs,
  nomeServicoParaPrazo,
  prazosAoSelecionarServico,
  prazosSalvosNasInstrucoes,
  servicoComPrazoPorNomes,
} from "@/lib/prazos-servico";
import {
  buscarServicoNaTabela,
  carregarDadosTabelaPrecoOs,
  categoriaDoServicoNaTabela,
  colaboradoresIniciaisFormParaOsServico,
  comissaoColaboradorNaTabelaServico,
  comissoesColaboradoresDoServico,
  comissoesTerceirizadosDoServico,
  encontrarChaveTabelaPreco,
  etapasFormParaItemServico,
  etapasIniciaisFormParaOsServico,
  normalizarEscalaOs,
  categoriasSelecionaveisNaOs,
  servicosDaCategoriaTabela,
  servicosSelecionaveisNaOs,
  servicoTemComissoesColaboradoresNaTabela,
  servicoTemComissoesTerceirizadosNaTabela,
  servicoTemEtapasNaTabela,
  terceirizadosIniciaisFormParaOsServico,
  type CategoriaTabelaPrecoOs,
} from "@/lib/tabela-precos-os";
import {
  normalizarTipoCobrancaServico,
  quantidadeNumericaOs,
  quantidadeTextoPorTipoCobranca,
  rotuloTipoCobrancaServico,
  tipoCobrancaPermiteQuantidadeManual,
} from "@/lib/tipo-cobranca-servico";
import { QuantidadeStepperOs } from "@/components/producao/QuantidadeStepperOs";
import {
  carregarColaboradoresListagem,
  colaboradorEstaExcluido,
  COLABORADORES_ATUALIZADOS_EVENT,
  type ColaboradorListagem,
} from "@/lib/colaboradores-listagem";
import { comissaoCadastroColaborador, calcularComissaoSobreServicos, formatarComissaoCalculadaExibicao } from "@/lib/colaborador-remuneracao";
import {
  carregarEtapasCadastro,
  colaboradoresParaExibicaoControle,
  deduplicarColaboradores,
  deduplicarTerceirizados,
  exibirComissaoPercentual,
  formatarComissaoPercentInput,
  formatarComissaoComTipo,
  exibicaoComissaoDeTexto,
  formatarLinhaColaborador,
  formatarLinhaEtapa,
  nomeEtapaSemSetor,
  parseComplementosInstrucoesGrupo,
  substituirTextoLivreInstrucoes,
  textoObservacaoServico,
  parseEtapasInstrucoes,
  removerComplementosOsDoCorpo,
  resumoColaboradorControle,
  tipoComissaoDeTexto,
  type ColaboradorOsLinha,
  type EtapaCadastro,
  type TerceirizadoOsLinha,
} from "@/lib/etapas-os";
import {
  filtrarTrabalhosAtrasados,
  filtrarTrabalhosVencendoPeriodo,
  type TipoPrazoProducao,
} from "@/lib/controle-producao-prazos";
import { linhaAgendaGrupoDeTrabalhos } from "@/lib/agenda-producao-grupo";
import { BarraConfigListagem } from "@/components/listagem/BarraConfigListagem";
import { useListagemPaginada } from "@/hooks/use-listagem-paginada";
import {
  compararDataIso,
  compararNumero,
  compararTextoBr,
} from "@/lib/listagem-config";
import { readStorage, writeStorage } from "@/lib/persisted-storage";
import { FINANCEIRO_ATUALIZADO_EVENT } from "@/lib/financeiro-events";
import {
  clienteAusenteOuInativoPermiteExcluirOsFaturada,
  grupoOsEstaFaturado,
  MENSAGEM_OS_FATURADA_NAO_EXCLUI,
  type LancamentoFaturaOs,
} from "@/lib/os-faturamento";
import {
  anexosFromGrupoTrabalhos,
  extrairRotuloOrigemEntradaLinha,
  linhaOrigemEntradaOs,
  origemEntradaEhCliente,
  rotuloOrigemEntradaDeTexto,
} from "@/lib/os-anexos";
import {
  anexosParaLinhasInstrucoes,
  clienteDescontoGeralDeObservacoes,
  clienteDescontoGeralTipoDeObservacoes,
  clienteTabelaPrecoDeObservacoes,
  descontoFormularioParaValorUn,
  descontoItemComFallbackCliente,
  descontoItemResolvidoParaValor,
  descontoZeradoPorTipo,
  linhaInstrucaoOs,
  montarCorpoCabecalhoInstrucoes,
} from "@/lib/cabecalho-os-form";
import { extrairOsExterna } from "@/lib/os-externa";
import {
  aplicarControleEntregaAposMudancaStatus,
  type TrabalhoParaControleEntrega,
} from "@/lib/controle-entregas-automatico-cliente";
import { STATUS_ENTREGUE_CLIENTE } from "@/lib/entrega-trabalho-sync-cliente";
import { extrairSituacaoItemLinha, normalizarChaveStatusOs } from "@/lib/status-os";
import {
  parsePrioridadeOsInstrucoes,
  type PrioridadeOsForm,
} from "@/lib/prioridade-os";
import { parseSetorOsInstrucoes, setorResponsavelDasEtapas, setorResponsavelOs } from "@/lib/setor-os";
import {
  carregarSetoresCadastro,
  estiloBadgeSetor,
  type SetorCadastro,
} from "@/lib/setores-cadastro";
import { ARMAZENAMENTO_LAB_PRONTO_EVENT } from "@/lib/armazenamento-laboratorio";
import { notificarTrabalhosAtualizados } from "@/lib/trabalhos-events";
import { notificarFinanceiroAtualizado } from "@/lib/financeiro-events";
import {
  excluirUploadPorUrl,
} from "@/lib/uploads-armazenamento";
import { useArmazenamentoGaleria } from "@/hooks/use-armazenamento-galeria";
import { useUploadAnexosOs } from "@/hooks/use-upload-anexos-os";
import {
  DENTES_DECIDUOS_INFERIORES,
  DENTES_DECIDUOS_SUPERIORES,
  tipoDenticaoFromNumerosDentes,
} from "@/lib/dentes-imagens";
import { ImagemDente } from "@/components/producao/ImagemDente";
import { cn, exibirTexto, formatCurrency, formatDate, STATUS_TRABALHO } from "@/lib/utils";
import { labelStatusTrabalho } from "@/lib/i18n/status-trabalho-i18n";
import {
  etapasConcluidasModulo,
  indiceEtapaAtualDeConcluidas,
  persistirEtapaAtualOs,
} from "@/lib/modulo-producao-etapas";
import {
  contextoEtapasModuloOsGrupo,
  flagsUrgenciaTrabalho,
  itensDaOsModulo,
} from "@/lib/modulo-producao-os";
import { removerMarcacaoUrgenteInstrucoes } from "@/lib/urgencia-cliente-util";
import {
  OPCOES_TIPO_REPETICAO_OS,
  tipoRepeticaoIncluiEtapa,
  tipoRepeticaoIncluiProduto,
  tipoRepeticaoIncluiServico,
  type TipoRepeticaoOs,
} from "@/lib/tipo-repeticao-os";

type CampoOrdenacaoControle = "numeroOs" | "dataEntrada" | "cliente" | "paciente";

type Trabalho = {
  id: string;
  numeroOs: number;
  clienteId?: string;
  pacienteId?: string;
  segmentoFaturamento?: string | null;
  grupoOsId?: string | null;
  tipoProtese: string;
  dentes?: string | null;
  cor?: string | null;
  material?: string | null;
  escala?: string | null;
  status: string;
  valor: number;
  dataEntrada: string;
  dataPrevista?: string | null;
  dataEntrega?: string | null;
  observacoes?: string | null;
  instrucoes?: string | null;
  origemEntradaLabel?: string | null;
  cliente?: {
    id?: string;
    nome?: string | null;
    cro?: string | null;
    observacoes?: string | null;
    ativo?: boolean | null;
  };
  paciente?: { id?: string; nome?: string | null };
};

type DadosPostGrupoOs = {
  clienteId: string;
  pacienteId: string;
  numeroOs: number;
  grupoOsId: string;
  dataEntrada: string;
};

function dadosPostGrupoOsDeTrabalho(trabalho: Trabalho): DadosPostGrupoOs | null {
  const clienteId = trabalho.clienteId || trabalho.cliente?.id;
  const pacienteId = trabalho.pacienteId || trabalho.paciente?.id;
  if (!clienteId || !pacienteId) return null;
  return {
    clienteId,
    pacienteId,
    numeroOs: trabalho.numeroOs,
    grupoOsId: trabalho.grupoOsId || trabalho.id,
    dataEntrada: trabalho.dataEntrada,
  };
}

function aplicarMudancaStatusLocal(
  lista: Trabalho[],
  trabalho: Trabalho,
  patch: Pick<Trabalho, "status"> & Partial<Pick<Trabalho, "dataPrevista" | "observacoes" | "instrucoes">>
) {
  const statusMudou = patch.status !== trabalho.status;

  return lista.map((item) => {
    if (item.id !== trabalho.id) return item;
    const atualizado = { ...item, ...patch };
    if (statusMudou && flagsUrgenciaTrabalho(item).urgente) {
      atualizado.instrucoes = removerMarcacaoUrgenteInstrucoes(atualizado.instrucoes);
    }
    return atualizado;
  });
}

const OPCOES_ORDENACAO_CONTROLE = [
  { valor: "numeroOs" as const, label: "Num OS" },
  { valor: "dataEntrada" as const, label: "Entrada" },
  { valor: "cliente" as const, label: "Cliente" },
  { valor: "paciente" as const, label: "Paciente" },
];

const FORNECEDORES_STORAGE_KEY = "labProteseFornecedores";
const PRESTADORES_STORAGE_KEY = "labProtesePrestadores";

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

const COMPARADORES_CONTROLE: Record<
  CampoOrdenacaoControle,
  (a: Trabalho, b: Trabalho) => number
> = {
  numeroOs: (a, b) => compararNumero(a.numeroOs, b.numeroOs),
  dataEntrada: (a, b) => compararDataIso(a.dataEntrada, b.dataEntrada),
  cliente: (a, b) => compararTextoBr(clienteNome(a), clienteNome(b)),
  paciente: (a, b) => compararTextoBr(pacienteNome(a), pacienteNome(b)),
};

type EditForm = {
  clienteId: string;
  pacienteNome: string;
  pacienteId: string;
  dataLancamento: string;
  osExterna: string;
  caixa: string;
  casoUrgente: string;
  prioridadeOs: PrioridadeOsForm;
  setorOs: string;
  dentista: string;
  categoria: string;
  tipoProtese: string;
  dentes: string;
  escala: string;
  cor: string;
  material: string;
  status: string;
  valor: string;
  quantidade: string;
  descontoTipo: string;
  desconto: string;
  dataPrevista: string;
  dataLaboratorio: string;
  horaLaboratorio: string;
  dataDentista: string;
  horaDentista: string;
  observacoes: string;
  /** Texto digitado só para o serviço em edição (vai em ` - obs ` na linha do item). */
  observacaoServico: string;
  /** Corpo das instruções da OS sem linhas de itens (preservado ao gravar). */
  instrucoesCorpo: string;
  urgente: boolean;
  repeticao: boolean;
  /** Marcação manual de repetição para relatório de prejuízo (registrada ao salvar). */
  tipoRepeticaoOs: TipoRepeticaoOs;
};

type ClienteCatalogo = {
  id: string;
  nome: string;
  observacoes?: string | null;
  representanteColaboradorId?: string | null;
  endereco?: string | null;
  cidade?: string | null;
  uf?: string | null;
  cep?: string | null;
};

function itemComDescontoRealControle(
  item: EditItem,
  clienteId: string | undefined,
  clientesCatalogo: ClienteCatalogo[],
  trabalho?: Trabalho | null
): EditItem {
  if (classificarItemOs(item) !== "servico") return item;
  const cliente = descontoGeralClienteControle(clienteId, clientesCatalogo, trabalho);
  const digitos = (item.desconto || "").replace(/[^\d]/g, "");
  const itemZerado = !digitos || digitos === "000";
  if (!itemZerado) return item;
  return {
    ...item,
    desconto: descontoItemComFallbackCliente(item.desconto, cliente.desconto),
    descontoTipo: cliente.descontoTipo,
  };
}

function descontoGeralClienteControle(
  clienteId: string | undefined,
  clientesCatalogo: ClienteCatalogo[],
  trabalho?: Trabalho | null
) {
  if (!clienteId) {
    return { desconto: "0,00", descontoTipo: "percentual" as const };
  }
  const observacoes =
    clientesCatalogo.find((item) => item.id === clienteId)?.observacoes ||
    trabalho?.cliente?.observacoes;
  const descontoTipo = clienteDescontoGeralTipoDeObservacoes(observacoes);
  const desconto =
    clienteDescontoGeralDeObservacoes(observacoes) ||
    (descontoTipo === "valor" ? "R$ 0,00" : "0,00");
  return { desconto, descontoTipo };
}

type EtapaOsItemEdicao = EtapaOsFormLinha;

type AbaServicoEdicao = "etapas" | "produtos" | "colaboradores" | "terceiros";
type PainelEdicaoItem = "servico" | "produto" | "transporte";

type ProdutoCadastro = { id: string; nome: string; valor: number };
type ProdutoOsEdicao = {
  produtoId: string;
  quantidade: string;
  valorUnitario: string;
  valor: string;
  observacao: string;
};

function valorUnitarioProdutoOs(produtoOs: ProdutoOsEdicao) {
  return parseCurrencyBr(produtoOs.valorUnitario || produtoOs.valor || "R$ 0,00");
}

function valorTotalLinhaProdutoOs(produtoOs: ProdutoOsEdicao) {
  const qtd = Number(produtoOs.quantidade || 1) || 1;
  return valorUnitarioProdutoOs(produtoOs) * qtd;
}

function produtoOsVazio(): ProdutoOsEdicao {
  return {
    produtoId: "",
    quantidade: "1",
    valorUnitario: "R$ 0,00",
    valor: "R$ 0,00",
    observacao: "",
  };
}

function atualizarProdutoOsQuantidade(item: ProdutoOsEdicao, quantidade: string): ProdutoOsEdicao {
  const qtd = Number(quantidade) || 1;
  return {
    ...item,
    quantidade,
    valor: formatCurrency(valorUnitarioProdutoOs(item) * qtd),
  };
}

function atualizarProdutoOsSelecao(
  item: ProdutoOsEdicao,
  produto: ProdutoCadastro | undefined,
  produtoId: string
): ProdutoOsEdicao {
  const qtd = Number(item.quantidade || 1) || 1;
  const unit = produto?.valor ?? valorUnitarioProdutoOs(item);
  const valorUnitario = formatCurrency(unit);
  return {
    ...item,
    produtoId,
    valorUnitario,
    valor: formatCurrency(unit * qtd),
    observacao: produto?.nome || item.observacao,
  };
}

function atualizarProdutoOsValorTotal(item: ProdutoOsEdicao, totalStr: string): ProdutoOsEdicao {
  const qtd = Number(item.quantidade || 1) || 1;
  const total = parseCurrencyBr(formatCurrencyInputControle(totalStr));
  return {
    ...item,
    valor: formatCurrency(total),
    valorUnitario: formatCurrency(total / qtd),
  };
}

function escalaOsParaSalvarControle(itens: EditItem[]) {
  const itemServico = itens.find((item) => classificarItemOs(item) === "servico");
  return itemServico?.categoria?.trim() || "";
}

function valorItensControle(itens: EditItem[]) {
  return itens.reduce(
    (sum, item) => sum + valorComDescontoControle(item.valor, item.descontoTipo, item.desconto),
    0
  );
}

function montarLinhasComplementosOs(
  colaboradores: ColaboradorOsLinha[],
  terceirizados: TerceirizadoOsLinha[]
) {
  const linhasColaboradores = deduplicarColaboradores(colaboradores)
    .filter((colaborador) => colaborador.nome.trim())
    .map((colaborador) => formatarLinhaColaborador(colaborador))
    .filter(Boolean);
  const linhasTerceirizados = deduplicarTerceirizados(terceirizados)
    .filter((terceiro) => terceiro.nome.trim() || terceiro.servico.trim() || terceiro.custo.trim())
    .map(
      (terceiro) =>
        `Terceirizado ${terceiro.nome || "-"}: ${terceiro.servico || "serviço"}${
          terceiro.custo ? ` - custo ${terceiro.custo}` : ""
        }`
    );
  return [...linhasColaboradores, ...linhasTerceirizados].join("\n");
}

function montarInstrucoesSegmentoControle(
  itens: EditItem[],
  corpoSemEtapas: string,
  linhasEtapas: string,
  segmento: SegmentoFaturamento,
  linhasComplementos?: string
) {
  let corpo: string;
  if (segmento === "servico") {
    const base =
      linhasEtapas || linhasComplementos
        ? removerComplementosOsDoCorpo(corpoSemEtapas)
        : corpoSemEtapas;
    corpo = [base, linhasEtapas, linhasComplementos].filter(Boolean).join("\n");
  } else {
    corpo = removerComplementosOsDoCorpo(corpoSemEtapas);
  }
  const linhas = itens.map(formatarLinhaItemEdicao).join("\n");
  return [corpo, linhas].filter(Boolean).join("\n");
}

function parsePercentualControle(value = "") {
  return Number(value.replace("%", "").replace(/\./g, "").replace(",", ".")) || 0;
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

function carregarOpcoesTerceirizadosControle(): TerceirizadoOpcao[] {
  try {
    const fornecedores = readStorage<TerceirizadoStorage[]>(FORNECEDORES_STORAGE_KEY, []);
    const prestadores = readStorage<TerceirizadoStorage[]>(PRESTADORES_STORAGE_KEY, []);
    const fornecedoresAtivos: TerceirizadoOpcao[] = Array.isArray(fornecedores)
      ? fornecedores
          .filter((item) => item?.nome?.trim())
          .map((item) => ({
            id: item.id || item.nome || "",
            nome: item.nome!.trim(),
            origem: "fornecedor" as const,
            valorComissao: item.valorComissao,
            valorComissaoRepeticao: item.valorComissaoRepeticao,
            tipoServico: item.tipoServico,
          }))
      : [];
    const prestadoresAtivos: TerceirizadoOpcao[] = Array.isArray(prestadores)
      ? prestadores
          .filter((item) => item?.nome?.trim())
          .map((item) => ({
            id: item.id || item.nome || "",
            nome: item.nome!.trim(),
            origem: "prestador" as const,
            valorComissao: item.valorComissao,
            valorComissaoRepeticao: item.valorComissaoRepeticao,
            tipoServico: item.tipoServico,
          }))
      : [];
    return [...prestadoresAtivos, ...fornecedoresAtivos];
  } catch {
    return [];
  }
}

type EditItem = {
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
  urgente?: boolean;
  repeticao?: boolean;
  produtoId?: string;
  observacao?: string;
  /** Etapas preenchidas para este serviço (uma OS com vários serviços). */
  etapasServico?: EtapaOsItemEdicao[];
};

function etapasServicoDeRegistroGrupo(
  item: EditItem,
  grupo: Trabalho[],
  categorias: CategoriaTabelaPrecoOs[],
  modelos: EtapaCadastro[],
  dataLancamento: string,
  horaLaboratorio: string
): EtapaOsItemEdicao[] {
  const nomeItem = item.servico.trim().toLowerCase();
  const registro =
    grupo.find(
      (t) =>
        segmentoEfetivoTrabalho(t) === "servico" &&
        (t.tipoProtese || "").trim().toLowerCase() === nomeItem
    ) ||
    grupo.find((t) => segmentoEfetivoTrabalho(t) === "servico");
  if (!registro) return [];

  const servico = buscarServicoNaTabela(categorias, item.servico);
  if (!servico || !servicoTemEtapasNaTabela(servico)) return [];

  const complementos = parseComplementosInstrucoesGrupo([registro.instrucoes || ""]);
  let etapasForm = etapasOsLinhaParaForm(complementos.etapas).filter((etapa) => etapa.nome.trim());

  if (etapasForm.length === 0) {
    etapasForm = etapasIniciaisFormParaOsServico(
      servico,
      modelos,
      dataLancamento,
      horaLaboratorio
    );
  }

  return etapasForm.map((etapa) => ({
    ...etapa,
    setor: etapa.setor || modelos.find((modelo) => modelo.nome === etapa.nome)?.setor || "",
  }));
}

function formatCurrencyInputControle(value: string) {
  const centavos = Number(String(value).replace(/\D/g, "")) || 0;
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatPercentInputControle(value: string) {
  const amount = Number(value.replace(/\D/g, "")) / 100;
  return amount.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function valorComDescontoControle(valor: number, descontoTipo?: string, desconto?: string) {
  if (!Number.isFinite(valor) || valor <= 0.009) {
    return 0;
  }
  const descontoTexto = desconto || "0,00";
  const descontoValor =
    descontoTipo === "valor" || descontoTexto.trim().startsWith("R$")
      ? parseCurrencyBr(descontoTexto)
      : valor *
        (Math.min(Math.max(Number(descontoTexto.replace(",", ".") || 0), 0), 100) / 100);

  return Math.max(valor - descontoValor, 0);
}

function formatarLinhaItemEdicao(item: EditItem) {
  const incluirCategoria = item.categoria?.trim() && itemUsaCamposOdontologicos(item);
  return `Item adicionado: ${item.servico} - dentes ${item.numeroDente} - cor ${item.corDente} - qtd ${item.quantidade} - valor ${item.valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  })}${incluirCategoria ? ` - categoria ${item.categoria}` : ""}${trechoDescontoLinhaItemOs(item)}${
    itemUsaCamposOdontologicos(item) && item.situacao ? ` - situação ${item.situacao}` : ""
  }${
    item.produtoId ? ` - produtoId ${item.produtoId}` : ""
  }${item.urgente ? " - urgente" : ""}${item.repeticao ? " - repetição" : ""}${
    item.observacao ? ` - obs ${item.observacao}` : ""
  }`;
}

function tipoPainelEdicaoItem(item: EditItem): PainelEdicaoItem {
  const tipo = classificarItemOs(item);
  if (tipo === "produto") return "produto";
  if (tipo === "transporte") return "transporte";
  return "servico";
}

function TextareaObservacaoInterna({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-slate-700">{label}</label>
      <textarea
        ref={ref}
        rows={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-none overflow-hidden rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
        style={{ minHeight: "2.5rem" }}
      />
    </div>
  );
}

type StatusForm = {
  status: string;
  dataPrevista: string;
  observacoes: string;
  instrucoes: string;
};

type AnexoOs = {
  name: string;
  type: string;
  url: string;
};

function dateToInput(date: string | null | undefined) {
  if (!date) return "";
  return new Date(date).toISOString().slice(0, 10);
}

function clienteNome(trabalho: Trabalho) {
  return trabalho.cliente?.nome || "";
}

function pacienteNome(trabalho: Trabalho) {
  return trabalho.paciente?.nome || "";
}

function caixaOs(trabalho: Trabalho) {
  const line = (trabalho.instrucoes || "")
    .split("\n")
    .find((item) => item.trim().startsWith("Caixa:"));
  return line?.replace(/^Caixa:\s*/i, "").trim() || "";
}

function osBadge(numeroOs: number) {
  return (
    <span className="inline-flex min-w-9 items-center justify-center rounded bg-red-100 px-2 py-1 text-[13px] font-bold text-red-700">
      {numeroOs}
    </span>
  );
}

function CelulaSituacaoControle({
  trabalho,
  primeiroItem,
  onEditarStatus,
  onMarcarEntregueCliente,
}: {
  trabalho: Trabalho;
  primeiroItem?: ReturnType<typeof parseItens>[number];
  onEditarStatus: () => void;
  onMarcarEntregueCliente?: () => void;
}) {
  const { t } = useI18n();
  const exibicao = situacaoExibicaoTrabalho(trabalho, primeiroItem);

  if (exibicao.kind === "produto") {
    return (
      <span className="inline-flex items-center rounded-full bg-slate-600 px-2.5 py-1 text-[10px] font-semibold text-white">
        {t("producao.os.badge.produto")}
      </span>
    );
  }

  if (exibicao.kind === "transporte") {
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
        {t("producao.os.badge.transporte")}
      </span>
    );
  }

  const statusChave = normalizarChaveStatusOs(trabalho.status);

  return (
    <div className="flex flex-wrap items-center gap-1">
      <button
        type="button"
        onClick={onEditarStatus}
        className={`rounded px-2 py-1 text-[10px] font-semibold ${STATUS_TRABALHO[statusChave]?.color || "bg-slate-100 text-slate-700"}`}
        title={t("producao.controle.filtro.situacao")}
      >
        {labelStatusTrabalho(t, statusChave)}
      </button>
      {statusChave === "saiu_entrega" && onMarcarEntregueCliente ? (
        <button
          type="button"
          onClick={onMarcarEntregueCliente}
          className="rounded border border-emerald-300 bg-white px-2 py-1 text-[9px] font-semibold text-emerald-800 hover:bg-emerald-50"
          title="Marcar como entregue ao cliente"
        >
          Entregar
        </button>
      ) : null}
    </div>
  );
}

function parseMoney(value: string) {
  const normalized = value
    .replace(/[^\d,.-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  return Number(normalized) || 0;
}

function parseItens(trabalho: Trabalho): EditItem[] {
  const lines = (trabalho.instrucoes || "").split("\n");
  const itens = lines
    .map((rawLine, index) => {
      const line = corrigirMojibakeUtf8(rawLine);
      const match = line.match(
        /^Item adicionado:\s*(.*?)\s*-\s*dentes\s*(.*?)\s*-\s*cor\s*(.*?)\s*-\s*qtd\s*(.*?)\s*-\s*valor\s*(.*)$/i
      );
      if (!match) return null;
      return {
        id: `${trabalho.id}-item-${index}`,
        servico: match[1]?.trim() || trabalho.tipoProtese,
        categoria:
          line.match(/ - categoria (.*?)(?: - desc| - situação| - produtoId| - urgente| - repetição| - repeticao| - obs|$)/i)?.[1]?.trim() ||
          trabalho.escala ||
          "",
        numeroDente: match[2]?.trim() || trabalho.dentes || "-",
        corDente: match[3]?.trim() || trabalho.cor || "-",
        quantidade: match[4]?.trim() || "1",
        valor: parseMoney(
          line.match(/ - valor (.*?)(?: - categoria| - desc| - situação| - produtoId| - urgente| - repetição| - repeticao| - obs|$)/i)?.[1] ||
            match[5] ||
            ""
        ),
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
        observacao: line.match(/ - obs (.*)$/i)?.[1]?.trim() || "",
        urgente: / - urgente(?: -|$)/i.test(line),
        repeticao: / - repetição(?: -|$)| - repeticao(?: -|$)/i.test(line),
      };
    })
    .filter(Boolean) as EditItem[];

  if (itens.length > 0) return itens;

  return [
    {
      id: `${trabalho.id}-principal`,
      servico: trabalho.tipoProtese,
      numeroDente: trabalho.dentes || "-",
      corDente: trabalho.cor || "-",
      quantidade: "1",
      valor: trabalho.valor || 0,
      urgente: false,
      repeticao: false,
    },
  ];
}

function ServicoComMarcadores({ item }: { item: EditItem }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span>{nomeExibicaoItemOs(item)}</span>
      {item.urgente && (
        <span className="text-[10px] font-extrabold uppercase tracking-wide text-red-800">
          URGENTE
        </span>
      )}
      {item.repeticao && (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-orange-100 px-1.5 text-[10px] font-extrabold text-orange-700">
          R
        </span>
      )}
    </div>
  );
}

function instrucoesSemAnexos(instrucoes?: string | null) {
  return (instrucoes || "")
    .split("\n")
    .filter((line) => !line.trim().startsWith("Arquivo anexado:") && !line.trim().startsWith("Arquivos anexados:"))
    .join("\n");
}

function instrucoesCorpoSemItens(instrucoes?: string | null) {
  return instrucoesSemAnexos(instrucoes)
    .split("\n")
    .filter((line) => !line.trim().startsWith("Item adicionado:"))
    .join("\n")
    .trim();
}

function instrucoesCorpoSemEtapas(corpo: string) {
  return corpo
    .split("\n")
    .filter((line) => !/^Etapa\s+/i.test(line.trim()))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function complementosEdicaoTrabalho(trabalho: Trabalho, todos: Trabalho[]) {
  const grupo = trabalhosDoMesmoGrupoOsId(trabalho, todos);
  const textos =
    grupo.length > 1
      ? grupo.map((item) => item.instrucoes || "")
      : [instrucoesConsolidadas(trabalho, todos)];
  return parseComplementosInstrucoesGrupo(textos);
}

function chaveGrupoOs(trabalho: Trabalho) {
  return trabalho.grupoOsId || trabalho.id;
}

function instrucoesConsolidadas(trabalho: Trabalho, trabalhos: Trabalho[]) {
  const grupo = trabalhos.filter((item) => chaveGrupoOs(item) === chaveGrupoOs(trabalho));
  if (grupo.length <= 1) return trabalho.instrucoes || "";
  return grupo
    .map((item) => item.instrucoes || "")
    .filter(Boolean)
    .join("\n");
}

const dentesSuperiores = ["18", "17", "16", "15", "14", "13", "12", "11", "21", "22", "23", "24", "25", "26", "27", "28"];
const dentesInferiores = ["48", "47", "46", "45", "44", "43", "42", "41", "31", "32", "33", "34", "35", "36", "37", "38"];
const dentesDeciduosSuperiores = [...DENTES_DECIDUOS_SUPERIORES];
const dentesDeciduosInferiores = [...DENTES_DECIDUOS_INFERIORES];

type TipoDenticao = "permanente" | "deciduos";

function dentesPorDenticaoControle(tipo: TipoDenticao) {
  return tipo === "deciduos"
    ? { superiores: dentesDeciduosSuperiores, inferiores: dentesDeciduosInferiores }
    : { superiores: dentesSuperiores, inferiores: dentesInferiores };
}

function tipoDenticaoFromDentesControle(valores: string[]): TipoDenticao {
  return tipoDenticaoFromNumerosDentes(valores);
}

function dentesFromResumoControle(resumo: string, tipo: TipoDenticao = "permanente") {
  const { superiores, inferiores } = dentesPorDenticaoControle(tipo);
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

function numeroDenteResumoControle(dentes: string[], tipo: TipoDenticao) {
  const { superiores, inferiores } = dentesPorDenticaoControle(tipo);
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
  return partes.length ? partes.join(", ") : "";
}

function renderDentesSelecionadosControle(resumo: string) {
  if (!resumo.trim()) {
    return <span className="font-normal text-slate-600">Nenhum dente selecionado</span>;
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {resumo.split(", ").map((parte) =>
        parte === "SUP" || parte === "INF" ? (
          <span key={parte} className="rounded bg-emerald-500 px-2 py-1 text-[11px] font-bold text-white">
            {parte}
          </span>
        ) : (
          <span
            key={parte}
            className="inline-flex h-5 min-w-5 items-center justify-center rounded bg-emerald-500 px-1.5 text-[10px] font-bold text-white"
          >
            {parte}
          </span>
        )
      )}
    </span>
  );
}

function itemIdEtapasControle(
  trabalho: Pick<
    Trabalho,
    | "id"
    | "numeroOs"
    | "tipoProtese"
    | "valor"
    | "status"
    | "instrucoes"
    | "dataEntrada"
    | "dataPrevista"
  >,
  editItemId?: string | null
) {
  const itens = itensDaOsModulo({
    id: trabalho.id,
    numeroOs: trabalho.numeroOs,
    tipoProtese: trabalho.tipoProtese,
    valor: trabalho.valor ?? 0,
    status: trabalho.status,
    instrucoes: trabalho.instrucoes,
    dataEntrada: trabalho.dataEntrada,
    dataPrevista: trabalho.dataPrevista,
  });
  if (editItemId) {
    const hit = itens.find((item) => item.id === editItemId);
    if (hit) return hit.id;
  }
  return (
    itens.find((item) => item.tipo === "trabalho")?.id ??
    itens[0]?.id ??
    `${trabalho.id}-principal`
  );
}

export default function ControlePage() {
  const { t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editarIdUrl = searchParams.get("editar");
  const retornoAgenda = searchParams.get("from") === "agenda";
  const embedAgenda = searchParams.get("embed") === "1";
  const painelInicial = searchParams.get("painel");
  const prazoInicial: TipoPrazoProducao =
    searchParams.get("prazo") === "dentista" ? "dentista" : "lab";
  const diaVencendo = searchParams.get("dia") || "hoje";
  const painelDestaque = searchParams.get("destaque");
  const [trabalhos, setTrabalhos] = useState<Trabalho[]>([]);
  const [busca, setBusca] = useState("");
  const statusUrl = searchParams.get("status");
  const [status, setStatus] = useState(
    statusUrl && statusUrl !== "todos" ? statusUrl : "todos"
  );
  const [cliente, setCliente] = useState("");
  const [dataEntrada, setDataEntrada] = useState("");
  const [osAberta, setOsAberta] = useState<string | null>(null);
  const [editando, setEditando] = useState<Trabalho | null>(null);
  const [form, setForm] = useState<EditForm | null>(null);
  const [editItems, setEditItems] = useState<EditItem[]>([]);
  const [itemSelecionadoId, setItemSelecionadoId] = useState<string | null>(null);
  const [abaServicoEdicao, setAbaServicoEdicao] = useState<AbaServicoEdicao>("etapas");
  const [tipoDenticao, setTipoDenticao] = useState<TipoDenticao>("permanente");
  const [dentesEdicao, setDentesEdicao] = useState<string[]>([]);
  const [painelEdicaoItem, setPainelEdicaoItem] = useState<PainelEdicaoItem>("servico");
  const [adicionandoServico, setAdicionandoServico] = useState(false);
  const [produtosCadastro, setProdutosCadastro] = useState<ProdutoCadastro[]>([]);
  const [produtosOs, setProdutosOs] = useState<ProdutoOsEdicao[]>([]);
  const [grupoOsRegistros, setGrupoOsRegistros] = useState<RegistroGrupoOs[]>([]);
  const [etapasEdicao, setEtapasEdicao] = useState<EtapaOsFormLinha[]>([]);
  const [indiceEtapaAtualEdicao, setIndiceEtapaAtualEdicao] = useState(0);
  const [colaboradoresEdicao, setColaboradoresEdicao] = useState<
    { nome: string; comissao: string; etapa: string }[]
  >([]);
  const [terceirizadosEdicao, setTerceirizadosEdicao] = useState<
    { nome: string; servico: string; custo: string }[]
  >([]);
  const [colaboradoresOpcoes, setColaboradoresOpcoes] = useState<ColaboradorListagem[]>([]);
  const [opcoesTerceirizados, setOpcoesTerceirizados] = useState<TerceirizadoOpcao[]>([]);
  const [categoriasPorTabelaPreco, setCategoriasPorTabelaPreco] = useState<
    Record<string, CategoriaTabelaPrecoOs[]>
  >({});
  const [categoriasTabelaPreco, setCategoriasTabelaPreco] = useState<CategoriaTabelaPrecoOs[]>([]);
  const [lancamentosFatura, setLancamentosFatura] = useState<LancamentoFaturaOs[]>([]);

  const painelEdicaoVisivel = Boolean(itemSelecionadoId || adicionandoServico);
  const modelosEtapasOs = useMemo(() => carregarEtapasCadastro(), [editando]);
  const [setoresCadastrados, setSetoresCadastrados] = useState<SetorCadastro[]>([]);

  useEffect(() => {
    function carregarSetores() {
      try {
        setSetoresCadastrados(carregarSetoresCadastro());
      } catch {
        setSetoresCadastrados([]);
      }
    }
    carregarSetores();
    window.addEventListener("storage", carregarSetores);
    window.addEventListener("focus", carregarSetores);
    window.addEventListener(ARMAZENAMENTO_LAB_PRONTO_EVENT, carregarSetores);
    return () => {
      window.removeEventListener("storage", carregarSetores);
      window.removeEventListener("focus", carregarSetores);
      window.removeEventListener(ARMAZENAMENTO_LAB_PRONTO_EVENT, carregarSetores);
    };
  }, []);

  const linhasComplementosEdicao = useMemo(
    () => montarLinhasComplementosOs(colaboradoresEdicao, terceirizadosEdicao),
    [colaboradoresEdicao, terceirizadosEdicao]
  );

  const osFaturada = useMemo(() => {
    if (!editando) return false;
    return grupoOsEstaFaturado(editando, trabalhos, lancamentosFatura);
  }, [editando, trabalhos, lancamentosFatura]);

  function trabalhoGrupoFaturado(trabalho: Trabalho) {
    return grupoOsEstaFaturado(trabalho, trabalhos, lancamentosFatura);
  }

  function bloqueiaExclusaoOsFaturada(
    trabalho: Trabalho,
    lancamentos: LancamentoFaturaOs[] = lancamentosFatura
  ) {
    if (!grupoOsEstaFaturado(trabalho, trabalhos, lancamentos)) return false;
    return !clienteAusenteOuInativoPermiteExcluirOsFaturada(trabalho.cliente);
  }

  async function atualizarLancamentosFatura() {
    try {
      let lista = lancamentosFatura;
      await carregarJsonCache<{ lancamentos?: LancamentoFaturaOs[] }>(
        "/api/financeiro?tipo=receita",
        (data) => {
          lista = Array.isArray(data?.lancamentos) ? data.lancamentos : [];
          setLancamentosFatura(lista);
        },
        { forcar: true }
      );
      return lista;
    } catch {
      return lancamentosFatura;
    }
  }

  const servicosDaCategoriaEdicao = useMemo(
    () => servicosSelecionaveisNaOs(servicosDaCategoriaTabela(categoriasTabelaPreco, form?.categoria || "")),
    [categoriasTabelaPreco, form?.categoria]
  );

  const servicoOsAtualEdicao = useMemo(() => {
    const nome = form?.tipoProtese?.trim() || "";
    if (!nome || /^(transporte|frete|produto)\s*:/i.test(nome)) return undefined;
    return buscarServicoNaTabela(categoriasTabelaPreco, nome);
  }, [form?.tipoProtese, categoriasTabelaPreco]);

  const comissoesColaboradoresServicoEdicao = useMemo(
    () => comissoesColaboradoresDoServico(servicoOsAtualEdicao),
    [servicoOsAtualEdicao]
  );

  const comissoesTerceirizadosServicoEdicao = useMemo(
    () => comissoesTerceirizadosDoServico(servicoOsAtualEdicao),
    [servicoOsAtualEdicao]
  );
  const exibeLinhasEtapasEdicao = Boolean(
    servicoOsAtualEdicao &&
      servicoTemEtapasNaTabela(servicoOsAtualEdicao) &&
      etapasEdicao.some((etapa) => etapa.nome.trim())
  );
  const [anexoAberto, setAnexoAberto] = useState<AnexoOs | null>(null);
  const [osExcluindo, setOsExcluindo] = useState<Trabalho | null>(null);
  const [avisoExclusaoOs, setAvisoExclusaoOs] = useState<string | null>(null);
  const [statusEditando, setStatusEditando] = useState<Trabalho | null>(null);
  const [mostrarObsInterna, setMostrarObsInterna] = useState(false);
  const [statusForm, setStatusForm] = useState<StatusForm>({
    status: "",
    dataPrevista: "",
    observacoes: "",
    instrucoes: "",
  });
  const [filtroProdutos, setFiltroProdutos] = useState(false);
  const [filtroFichasSemServicos, setFiltroFichasSemServicos] = useState(false);
  const [imprimirOs, setImprimirOs] = useState<Trabalho | null>(null);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [avisoConfirmarItem, setAvisoConfirmarItem] = useState("");
  const [erroModalEdicao, setErroModalEdicao] = useState("");
  const [clientesCatalogo, setClientesCatalogo] = useState<ClienteCatalogo[]>([]);
  const [anexosEdicao, setAnexosEdicao] = useState<AnexoOs[]>([]);
  const anexosUploadEdicao = useUploadAnexosOs((novos) => {
    setAnexosEdicao((atuais) => {
      const urls = new Set(atuais.map((anexo) => anexo.url));
      const merged = [...atuais];
      for (const anexo of novos) {
        if (!urls.has(anexo.url)) merged.push(anexo);
      }
      return merged;
    });
  });
  const arquivosEdicao = anexosUploadEdicao.pendentes;

  function dadosControleEntrega(
    trabalho: Trabalho,
    extras?: { clienteId?: string; tipoProtese?: string }
  ): TrabalhoParaControleEntrega {
    const clienteId = extras?.clienteId || trabalho.clienteId || trabalho.cliente?.id;
    const catalogo = clienteId
      ? clientesCatalogo.find((item) => item.id === clienteId)
      : undefined;
    return {
      id: trabalho.id,
      numeroOs: trabalho.numeroOs,
      tipoProtese: extras?.tipoProtese || trabalho.tipoProtese,
      valor: trabalho.valor,
      cliente: {
        nome: catalogo?.nome || trabalho.cliente?.nome,
        observacoes: catalogo?.observacoes ?? trabalho.cliente?.observacoes,
        endereco: catalogo?.endereco,
        cidade: catalogo?.cidade,
        uf: catalogo?.uf,
        cep: catalogo?.cep,
      },
    };
  }
  const { mensagemBloqueioUpload } = useArmazenamentoGaleria();
  const editarUrlAbertoRef = useRef(false);
  const prazosEdicaoAplicadosRef = useRef("");

  async function load() {
    const params = new URLSearchParams();
    if (busca) params.set("q", busca);
    if (status && status !== "todos") params.set("status", status);
    const dataIso = brShortToIso(dataEntrada);
    if (dataIso) params.set("dataEntrada", dataIso);
    try {
      await carregarJsonCache<Trabalho[]>(`/api/trabalhos?${params.toString()}`, (data) => {
        setTrabalhos(Array.isArray(data) ? data : []);
      });
    } catch {
      /* mantém a lista já aberta */
    }
  }

  useEffect(() => {
    if (embedAgenda) return;
    const timer = window.setTimeout(load, 250);
    return () => window.clearTimeout(timer);
  }, [busca, status, dataEntrada, embedAgenda]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const produtosSalvo =
        readStorage<string | null>("labProteseControleProdutos", null) ??
        readStorage<string | null>("labProteseControleProdutor", null);
      setFiltroProdutos(produtosSalvo === "1");
      setFiltroFichasSemServicos(
        readStorage<string | null>("labProteseControleFichasSemServicos", null) === "1"
      );
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (painelInicial === "vencendo" || painelInicial === "atrasados") {
      setStatus("todos");
    } else if (statusUrl && statusUrl !== "todos") {
      setStatus(statusUrl);
    }
  }, [painelInicial, statusUrl]);

  const filtrados = useMemo(() => {
    let lista = trabalhos.filter((trabalho) =>
      cliente ? clienteNome(trabalho) === cliente : true
    );
    if (painelInicial === "vencendo") {
      lista = filtrarTrabalhosVencendoPeriodo(lista, prazoInicial, diaVencendo);
    } else if (painelInicial === "atrasados") {
      lista = filtrarTrabalhosAtrasados(lista, prazoInicial);
    }

    const filtrosControle = { filtroProdutos, filtroFichasSemServicos };
    const baseGrupo = trabalhos.filter((t) =>
      cliente ? clienteNome(t) === cliente : true
    );

    lista = lista.filter((trabalho) => {
      const primeiroItem = parseItens(trabalho)[0];
      const grupo = trabalhosDoMesmoGrupoOsId(trabalho, baseGrupo);
      return deveExibirTrabalhoNoControleProducao(
        trabalho,
        grupo,
        filtrosControle,
        primeiroItem
      );
    });

    return expandirControleProducaoComServicoDoGrupo(lista, baseGrupo, filtrosControle);
  }, [
    trabalhos,
    cliente,
    painelInicial,
    prazoInicial,
    diaVencendo,
    filtroProdutos,
    filtroFichasSemServicos,
  ]);

  const listagem = useListagemPaginada<Trabalho, CampoOrdenacaoControle>({
    storageKey: "controle-producao",
    itens: filtrados,
    padrao: {
      ordenarPor: "numeroOs",
      direcao: "desc",
      porPagina: 50,
    },
    comparadores: COMPARADORES_CONTROLE,
  });

  const gruposPorNumeroOs = useMemo(() => {
    const mapa = new Map<number, Trabalho[]>();
    for (const t of trabalhos) {
      const lista = mapa.get(t.numeroOs) ?? [];
      lista.push(t);
      mapa.set(t.numeroOs, lista);
    }
    return mapa;
  }, [trabalhos]);

  useEffect(() => {
    if (searchParams.get("imprimir") !== "1") return;
    const timer = window.setTimeout(() => window.print(), 600);
    return () => window.clearTimeout(timer);
  }, [searchParams]);

  useEffect(() => {
    if (!painelDestaque || trabalhos.length === 0) return;
    const alvo = trabalhos.find((t) => t.id === painelDestaque);
    if (alvo) setOsAberta(alvo.id);
  }, [painelDestaque, trabalhos]);

  useEffect(() => {
    if (!editarIdUrl || editarUrlAbertoRef.current) return;
    let cancelado = false;

    void (async () => {
      try {
        const res = await fetch(`/api/trabalhos/${editarIdUrl}`);
        if (!res.ok || cancelado) return;
        const data = await res.json();
        const grupo: Trabalho[] =
          Array.isArray(data.grupo) && data.grupo.length > 0 ? data.grupo : [data];
        setTrabalhos((atual) =>
          embedAgenda
            ? grupo
            : (() => {
                const ids = new Set(grupo.map((item) => item.id));
                return [...atual.filter((item) => !ids.has(item.id)), ...grupo];
              })()
        );
        const alvo = grupo.find((item) => item.id === editarIdUrl) ?? grupo[0];
        if (!alvo || cancelado) return;
        editarUrlAbertoRef.current = true;
        abrirEdicao(alvo, grupo);
      } catch {
        if (embedAgenda && !cancelado && typeof window !== "undefined") {
          window.parent.postMessage({ type: "agenda-os-edit-close" }, "*");
        }
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [embedAgenda, editarIdUrl]);

  useEffect(() => {
    let cancelado = false;
    function carregarFaturas() {
      let aplicou = false;
      void carregarJsonCache<{ lancamentos?: LancamentoFaturaOs[] }>(
        "/api/financeiro?tipo=receita",
        (data) => {
          if (cancelado) return;
          aplicou = true;
          setLancamentosFatura(Array.isArray(data?.lancamentos) ? data.lancamentos : []);
        }
      ).catch(() => {
        if (!cancelado && !aplicou) setLancamentosFatura([]);
      });
    }
    carregarFaturas();
    window.addEventListener(FINANCEIRO_ATUALIZADO_EVENT, carregarFaturas);
    return () => {
      cancelado = true;
      window.removeEventListener(FINANCEIRO_ATUALIZADO_EVENT, carregarFaturas);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const dados = carregarDadosTabelaPrecoOs();
      if (Object.keys(dados.categoriasPorTabela).length > 0) {
        setCategoriasPorTabelaPreco(dados.categoriasPorTabela);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const tabelaPrecoSelecionada = useMemo(() => {
    const clienteId = form?.clienteId || editando?.clienteId || editando?.cliente?.id || "";
    const observacoesCliente =
      clientesCatalogo.find((item) => item.id === clienteId)?.observacoes ||
      editando?.cliente?.observacoes;
    const tabelaDoCliente = clienteId ? clienteTabelaPrecoDeObservacoes(observacoesCliente) : "";
    const chaveCliente = encontrarChaveTabelaPreco(categoriasPorTabelaPreco, tabelaDoCliente);
    if (chaveCliente) return chaveCliente;
    const primeiraComItens = Object.entries(categoriasPorTabelaPreco).find(
      ([, categorias]) => categoriasSelecionaveisNaOs(categorias).length > 0
    )?.[0];
    return primeiraComItens || Object.keys(categoriasPorTabelaPreco)[0] || "Tabela Principal";
  }, [form?.clienteId, editando, clientesCatalogo, categoriasPorTabelaPreco]);

  useEffect(() => {
    const categorias = categoriasPorTabelaPreco[tabelaPrecoSelecionada] || [];
    setCategoriasTabelaPreco(categoriasSelecionaveisNaOs(categorias));
  }, [categoriasPorTabelaPreco, tabelaPrecoSelecionada]);

  const categoriasCompletasTabela = useMemo(
    () => categoriasPorTabelaPreco[tabelaPrecoSelecionada] || [],
    [categoriasPorTabelaPreco, tabelaPrecoSelecionada]
  );

  function recarregarTabelaPrecoControle() {
    const dados = carregarDadosTabelaPrecoOs();
    if (Object.keys(dados.categoriasPorTabela).length > 0) {
      setCategoriasPorTabelaPreco(dados.categoriasPorTabela);
    }
  }

  useEffect(() => {
    if (!editando) return;
    let produtosAplicados = false;
    void carregarJsonCache<ProdutoCadastro[]>("/api/produtos", (data) => {
      produtosAplicados = true;
      setProdutosCadastro(Array.isArray(data) ? data : []);
    }).catch(() => {
      if (!produtosAplicados) setProdutosCadastro([]);
    });
    setColaboradoresOpcoes(carregarColaboradoresListagem());
    setOpcoesTerceirizados(carregarOpcoesTerceirizadosControle());
    const aoAtualizarColaboradores = () =>
      setColaboradoresOpcoes(carregarColaboradoresListagem());
    window.addEventListener(COLABORADORES_ATUALIZADOS_EVENT, aoAtualizarColaboradores);
    return () =>
      window.removeEventListener(COLABORADORES_ATUALIZADOS_EVENT, aoAtualizarColaboradores);
  }, [editando]);

  const editIdPorGrupo = useMemo(() => {
    const mapa = new Map<string, string>();
    const porGrupo = new Map<string, Trabalho[]>();
    for (const trabalho of trabalhos) {
      const chave = trabalho.grupoOsId || trabalho.id;
      const lista = porGrupo.get(chave) || [];
      lista.push(trabalho);
      porGrupo.set(chave, lista);
    }
    porGrupo.forEach((grupo, chave) => {
      mapa.set(chave, editIdPreferidoGrupo(grupo) || grupo[0].id);
    });
    return mapa;
  }, [trabalhos]);

  function editIdTrabalho(trabalho: Trabalho) {
    return editIdPorGrupo.get(trabalho.grupoOsId || trabalho.id) || trabalho.id;
  }

  const totalServicoEdicao = useMemo(() => {
    if (!form) return 0;
    const usandoCamposProduto = painelEdicaoItem === "produto" || abaServicoEdicao === "produtos";
    if (usandoCamposProduto && produtosOs[0]) {
      return valorTotalLinhaProdutoOs(produtosOs[0]);
    }
    const subtotal = parseCurrencyBr(form.valor) * quantidadeNumericaOs(form.quantidade);
    return valorComDescontoControle(subtotal, form.descontoTipo, form.desconto);
  }, [form, painelEdicaoItem, abaServicoEdicao, produtosOs]);

  const tipoCobrancaEdicao = normalizarTipoCobrancaServico(
    form ? buscarServicoNaTabela(categoriasTabelaPreco, form.tipoProtese)?.tipoCobranca : "manual"
  );
  const quantidadeManualEdicao =
    painelEdicaoItem !== "servico" || tipoCobrancaPermiteQuantidadeManual(tipoCobrancaEdicao);

  useEffect(() => {
    if (!form || quantidadeManualEdicao) return;
    const listas = dentesPorDenticaoControle(tipoDenticao);
    const quantidade = quantidadeTextoPorTipoCobranca(
      tipoCobrancaEdicao,
      dentesEdicao,
      listas.superiores,
      listas.inferiores
    );
    setForm((atual) =>
      atual && atual.quantidade !== quantidade ? { ...atual, quantidade } : atual
    );
  }, [dentesEdicao, tipoDenticao, tipoCobrancaEdicao, quantidadeManualEdicao, form?.tipoProtese]);

  useEffect(() => {
    if (!form || quantidadeManualEdicao || !itemSelecionadoId || painelEdicaoItem !== "servico") {
      return;
    }
    const qtd = quantidadeNumericaOs(form.quantidade);
    const valor = parseCurrencyBr(form.valor) * qtd;
    const numeroDente = form.dentes || "-";
    setEditItems((atuais) => {
      const item = atuais.find((entry) => entry.id === itemSelecionadoId);
      if (!item || classificarItemOs(item) !== "servico") return atuais;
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
    form?.quantidade,
    form?.valor,
    form?.dentes,
    itemSelecionadoId,
    quantidadeManualEdicao,
    painelEdicaoItem,
  ]);

  const totalItensEdicao = useMemo(
    () =>
      editItems.reduce((sum, item) => {
        const real = itemComDescontoRealControle(
          item,
          form?.clienteId || editando?.clienteId,
          clientesCatalogo,
          editando
        );
        return sum + valorComDescontoControle(real.valor, real.descontoTipo, real.desconto);
      }, 0),
    [editItems, form?.clienteId, editando, clientesCatalogo]
  );

  const previewRepeticaoOs = useMemo(() => {
    if (!form?.tipoRepeticaoOs) return null;
    const tipo = form.tipoRepeticaoOs;
    const partes: string[] = [];
    if (tipoRepeticaoIncluiEtapa(tipo)) {
      const nome = etapasEdicao[indiceEtapaAtualEdicao]?.nome;
      partes.push(
        `Etapa repetida: ${nomeEtapaSemSetor(nome || "") || "—"}`
      );
    }
    if (tipoRepeticaoIncluiProduto(tipo)) {
      const valor = editItems
        .filter((item) => classificarItemOs(item) === "produto")
        .reduce(
          (sum, item) =>
            sum + valorComDescontoControle(item.valor, item.descontoTipo, item.desconto),
          0
        );
      partes.push(`Prejuízo de produtos: ${formatCurrency(valor)}`);
    }
    if (tipoRepeticaoIncluiServico(tipo)) {
      const valor = editItems
        .filter((item) => classificarItemOs(item) === "servico")
        .reduce(
          (sum, item) =>
            sum + valorComDescontoControle(item.valor, item.descontoTipo, item.desconto),
          0
        );
      partes.push(`Prejuízo do serviço: ${formatCurrency(valor)}`);
    }
    return partes.join(" · ");
  }, [form?.tipoRepeticaoOs, etapasEdicao, indiceEtapaAtualEdicao, editItems]);

  useEffect(() => {
    if (!editando || !form) return;
    setTerceirizadosEdicao((atuais) => {
      let changed = false;
      const atualizados = atuais.map((item) => {
        if (!item.nome.trim()) return item;
        const opcao = opcoesTerceirizados.find((terceirizado) => terceirizado.nome === item.nome);
        if (!opcao) return item;
        const custo = comissaoTerceirizadoCadastroControle(opcao);
        if (item.custo === custo) return item;
        changed = true;
        return { ...item, custo };
      });
      return changed ? atualizados : atuais;
    });
  }, [form?.repeticao, opcoesTerceirizados, editando]);

  useEffect(() => {
    if (!editando) return;
    setColaboradoresEdicao((atuais) => {
      if (atuais.length === 0) return atuais;
      let mudou = false;
      const proximos = atuais.map((item) => {
        if (!item.nome.trim()) return item;
        const comissaoTabela = comissaoColaboradorNaTabelaServico(
          servicoOsAtualEdicao,
          item.nome,
          Boolean(form?.repeticao)
        );
        const cadastro = colaboradoresOpcoes.find((c) => c.nome === item.nome);
        const comissao = comissaoTabela
          ? formatarComissaoComTipo("%", comissaoTabela)
          : cadastro
            ? comissaoColaboradorCadastroControle(cadastro)
            : formatarComissaoComTipo("%", "0,00");
        if (item.comissao === comissao) return item;
        mudou = true;
        return { ...item, comissao };
      });
      return mudou ? proximos : atuais;
    });
  }, [editando, form?.repeticao, servicoOsAtualEdicao, colaboradoresOpcoes]);

  useEffect(() => {
    if (!editando || !servicoOsAtualEdicao) return;
    if (!servicoTemComissoesTerceirizadosNaTabela(servicoOsAtualEdicao)) return;
    setTerceirizadosEdicao((atuais) => {
      if (atuais.length === 0) return atuais;
      let mudou = false;
      const proximos = atuais.map((item) => {
        const linha = comissoesTerceirizadosServicoEdicao.find(
          (terceiro) => terceiro.nome.trim() === item.nome.trim()
        );
        if (!linha) return item;
        const opcao = opcoesTerceirizados.find((terceirizado) => terceirizado.nome === item.nome);
        if (opcao) return item;
        const custo = formatarComissaoComTipo(
          "%",
          form?.repeticao ? linha.valorRepeticao : linha.valor
        );
        if (item.custo === custo) return item;
        mudou = true;
        return { ...item, custo };
      });
      return mudou ? proximos : atuais;
    });
  }, [
    editando,
    form?.repeticao,
    servicoOsAtualEdicao,
    comissoesTerceirizadosServicoEdicao,
    opcoesTerceirizados,
  ]);

  const clientes = Array.from(
    new Set(trabalhos.map(clienteNome).filter(Boolean))
  );

  useEffect(() => {
    if (!editando) return;
    let clientesAplicados = false;
    void carregarJsonCache<ClienteCatalogo[]>("/api/clientes", (data) => {
      clientesAplicados = true;
      setClientesCatalogo(Array.isArray(data) ? data : []);
    }).catch(() => {
      if (!clientesAplicados) setClientesCatalogo([]);
    });
  }, [editando]);

  useEffect(() => {
    if (!editando) return;
    setEditItems((atuais) => {
      let mudou = false;
      const proximos = atuais.map((item) => {
        const real = itemComDescontoRealControle(
          item,
          form?.clienteId || editando.clienteId,
          clientesCatalogo,
          editando
        );
        if (real.desconto !== item.desconto || real.descontoTipo !== item.descontoTipo) {
          mudou = true;
        }
        return real;
      });
      return mudou ? proximos : atuais;
    });
  }, [editando, form?.clienteId, clientesCatalogo]);

  useEffect(() => {
    if (!editando || !form?.clienteId || itemSelecionadoId) return;
    if (painelEdicaoItem === "produto" || painelEdicaoItem === "transporte") return;
    const { desconto, descontoTipo } = descontoGeralClienteControle(
      form.clienteId,
      clientesCatalogo,
      editando
    );
    setForm((atual) => {
      if (!atual) return atual;
      const nextDesconto = descontoFormularioParaValorUn(
        parseCurrencyBr(atual.valor),
        descontoTipo,
        desconto,
        desconto
      );
      if (atual.desconto === nextDesconto && atual.descontoTipo === descontoTipo) {
        return atual;
      }
      return { ...atual, descontoTipo, desconto: nextDesconto };
    });
  }, [editando, form?.clienteId, clientesCatalogo, itemSelecionadoId, painelEdicaoItem]);

  useEffect(() => {
    if (!editando) {
      prazosEdicaoAplicadosRef.current = "";
      return;
    }
    if (prazosEdicaoAplicadosRef.current === editando.id) return;
    if (categoriasTabelaPreco.length === 0) return;
    const servico = servicoComPrazoPorNomes(
      [form?.tipoProtese, ...editItems.map((item) => item.servico), editando.tipoProtese],
      (nome) => buscarServicoNaTabela(categoriasTabelaPreco, nome)
    );
    if (!servico && editItems.length === 0 && !form?.tipoProtese && !editando.tipoProtese) return;
    prazosEdicaoAplicadosRef.current = editando.id;
    if (!servico) return;
    setForm((atual) => {
      if (!atual) return atual;
      const completos = completarPrazosOsComTabela({
        atuais: {
          dataLaboratorio: atual.dataLaboratorio,
          horaLaboratorio: atual.horaLaboratorio,
          dataDentista: atual.dataDentista,
          horaDentista: atual.horaDentista,
        },
        servico,
        dataBase: parseBrDate(atual.dataLancamento) || new Date(),
      });
      if (
        completos.dataLaboratorio === atual.dataLaboratorio &&
        completos.dataDentista === atual.dataDentista
      ) {
        return atual;
      }
      return {
        ...atual,
        dataLaboratorio: completos.dataLaboratorio,
        dataDentista: completos.dataDentista,
        dataPrevista: brShortToIso(completos.dataLaboratorio) || atual.dataPrevista,
      };
    });
  }, [editando, editItems, categoriasTabelaPreco, form?.tipoProtese]);

  function formVazioEdicao(trabalho: Trabalho, todos: Trabalho[] = trabalhos): EditForm {
    const complementos = complementosEdicaoTrabalho(trabalho, todos);
    const instrucoesTexto = instrucoesConsolidadas(trabalho, todos);
    const corpo = instrucoesCorpoSemEtapas(
      instrucoesCorpoSemItens(instrucoesTexto)
    );
    const dataLancamento = formatDate(trabalho.dataEntrada);
    const salvos = prazosSalvosNasInstrucoes(instrucoesTexto);
    const prevista = formatDate(trabalho.dataPrevista);
    const prazos = completarPrazosOsComTabela({
      atuais: salvos,
      servico: servicoComPrazoPorNomes([trabalho.tipoProtese], (nome) =>
        buscarServicoNaTabela(categoriasTabelaPreco, nome)
      ),
      dataBase: parseBrDate(dataLancamento) || new Date(),
      dataPrevistaLaboratorio: /^\d{2}\/\d{2}\/\d{4}$/.test(prevista) ? prevista : "",
    });
    return {
      clienteId: trabalho.clienteId || trabalho.cliente?.id || "",
      pacienteNome: trabalho.paciente?.nome || "",
      pacienteId: trabalho.pacienteId || trabalho.paciente?.id || "",
      dataLancamento,
      osExterna: extrairOsExterna(instrucoesTexto),
      caixa: caixaOs(trabalho) || linhaInstrucaoOs(instrucoesTexto, "Caixa:"),
      casoUrgente:
        linhaInstrucaoOs(instrucoesTexto, "Caso odontológico:") ||
        linhaInstrucaoOs(instrucoesTexto, "Caso clínico:"),
      prioridadeOs: parsePrioridadeOsInstrucoes(instrucoesTexto) || "media",
      setorOs:
        parseSetorOsInstrucoes(instrucoesTexto) ||
        setorResponsavelDasEtapas(complementos.etapas, carregarEtapasCadastro()),
      dentista:
        linhaInstrucaoOs(instrucoesTexto, "Dentista:") ||
        linhaInstrucaoOs(instrucoesTexto, "Dentista convidado:"),
      categoria: "",
      tipoProtese: trabalho.tipoProtese,
      dentes: trabalho.dentes || "",
      escala: normalizarEscalaOs(categoriasCompletasTabela, trabalho.escala),
      cor: trabalho.cor || "",
      material: trabalho.material || "",
      status: normalizarChaveStatusOs(trabalho.status),
      valor: (trabalho.valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      }),
      quantidade: "1",
      descontoTipo: "percentual",
      desconto: "0,00",
      dataPrevista: brShortToIso(prazos.dataLaboratorio) || dateToInput(trabalho.dataPrevista),
      dataLaboratorio: prazos.dataLaboratorio,
      horaLaboratorio: prazos.horaLaboratorio,
      dataDentista: prazos.dataDentista,
      horaDentista: prazos.horaDentista,
      observacoes: trabalho.observacoes || "",
      observacaoServico: "",
      instrucoesCorpo: complementos.textoLivre || corpo,
      urgente: false,
      repeticao: false,
      tipoRepeticaoOs: "",
    };
  }

  function valorSelectServicoEdicao() {
    if (!form) return "";
    const texto = form.tipoProtese.trim();
    if (/^(transporte|frete)\s*:/i.test(texto)) {
      return texto.replace(/^(transporte|frete)\s*:/i, "").trim();
    }
    return texto;
  }

  function prazosDoServicoEdicao(nomeServico: string) {
    const servico = buscarServicoNaTabela(categoriasTabelaPreco, nomeServico);
    const base =
      parseBrDate(form?.dataLancamento || formatDate(editando?.dataEntrada)) || new Date();
    return servico ? calcularDatasPrazoServico(servico, base) : { dataLaboratorio: "", dataDentista: "" };
  }

  function selecionarCategoriaServicoEdicao(categoriaNome: string) {
    setForm((atual) =>
      atual
        ? {
            ...atual,
            categoria: categoriaNome,
            tipoProtese: "",
            valor: "R$ 0,00",
          }
        : atual
    );
  }

  function selecionarServicoTabelaEdicao(servicoRef: string) {
    if (!form) return;
    if (!servicoRef) {
      setForm((atual) =>
        atual
          ? { ...atual, tipoProtese: "", valor: "R$ 0,00" }
          : atual
      );
      return;
    }

    const servico = buscarServicoNaTabela(categoriasTabelaPreco, servicoRef);
    if (!servico) return;

    const valorFmt = servico.valor.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
    });

    if (servico.tipo === "transporte") {
      setForm((atual) =>
        atual
          ? {
              ...atual,
              tipoProtese: `Transporte: ${servico.nome}`,
              valor: valorFmt,
              quantidade: "1",
            }
          : atual
      );
      return;
    }

    const prazos = prazosDoServicoEdicao(servico.nome);
    const etapasIniciais = servicoTemEtapasNaTabela(servico)
      ? etapasIniciaisFormParaOsServico(
          servico,
          modelosEtapasOs,
          form.dataLancamento,
          form.horaLaboratorio
        ).map((etapa) => ({
          ...etapa,
          setor: etapa.setor || modelosEtapasOs.find((m) => m.nome === etapa.nome)?.setor || "",
        }))
      : [];
    const setorServico = setorResponsavelDasEtapas(etapasIniciais, modelosEtapasOs);
    setForm((atual) => {
      if (!atual) return atual;
      const datas = prazosAoSelecionarServico(atual, prazos);
      return {
        ...atual,
        tipoProtese: servico.nome,
        valor: valorFmt,
        quantidade: quantidadeTextoPorTipoCobranca(
          normalizarTipoCobrancaServico(servico.tipoCobranca),
          dentesEdicao,
          dentesPorDenticaoControle(tipoDenticao).superiores,
          dentesPorDenticaoControle(tipoDenticao).inferiores,
          "1"
        ),
        ...datas,
        dataPrevista: brShortToIso(datas.dataLaboratorio) || atual.dataPrevista,
        ...(setorServico ? { setorOs: setorServico } : {}),
      };
    });
    if (etapasIniciais.length) {
      const cliente = clientesCatalogo.find((item) => item.id === form.clienteId);
      const nomeRep = nomeRepresentanteColaboradorCliente(cliente, colaboradoresOpcoes);
      setEtapasEdicao(
        nomeRep ? aplicarRepresentanteEmEtapasOs(etapasIniciais, nomeRep) : etapasIniciais
      );
      setIndiceEtapaAtualEdicao(0);
      setAbaServicoEdicao("etapas");
    } else {
      setEtapasEdicao([]);
      setIndiceEtapaAtualEdicao(0);
    }
    if (servicoTemComissoesColaboradoresNaTabela(servico)) {
      const cols = colaboradoresIniciaisFormParaOsServico(servico, Boolean(form.repeticao));
      const cliente = clientesCatalogo.find((item) => item.id === form.clienteId);
      const nomeRep = nomeRepresentanteColaboradorCliente(cliente, colaboradoresOpcoes);
      setColaboradoresEdicao(
        nomeRep
          ? aplicarRepresentanteEmColaboradoresOs(
              cols,
              nomeRep,
              servico,
              Boolean(form.repeticao),
              colaboradoresOpcoes
            )
          : cols
      );
    }
    if (servicoTemComissoesTerceirizadosNaTabela(servico)) {
      setTerceirizadosEdicao(
        terceirizadosIniciaisFormParaOsServico(
          servico,
          servico.valor * (Number(form.quantidade || 1) || 1),
          Boolean(form.repeticao)
        )
      );
    }
  }

  function fecharEdicaoOs() {
    setAvisoConfirmarItem("");
    setErroModalEdicao("");
    setEditando(null);
    setForm(null);
    setEditItems([]);
    setGrupoOsRegistros([]);
    setItemSelecionadoId(null);
    setAbaServicoEdicao("etapas");
    setPainelEdicaoItem("servico");
    setAdicionandoServico(false);
    setProdutosOs([]);
    setEtapasEdicao([]);
    setIndiceEtapaAtualEdicao(0);
    setColaboradoresEdicao([]);
    setTerceirizadosEdicao([]);
    setColaboradoresOpcoes([]);
    setOpcoesTerceirizados([]);
    setTipoDenticao("permanente");
    setDentesEdicao([]);
    setLancamentosFatura([]);
    anexosUploadEdicao.limpar();
    setAnexosEdicao([]);
    if (embedAgenda && typeof window !== "undefined") {
      window.parent.postMessage({ type: "agenda-os-edit-close" }, "*");
      return;
    }
    if (retornoAgenda) {
      router.push("/app/producao/agenda");
    }
  }

  function sincronizarIndiceEtapaAtualEdicao(
    trabalho: Trabalho,
    totalEtapas: number,
    editItemId?: string | null
  ) {
    if (totalEtapas <= 0) {
      setIndiceEtapaAtualEdicao(0);
      return;
    }
    const chave = `${trabalho.id}:${itemIdEtapasControle(trabalho, editItemId)}`;
    const concluidas = etapasConcluidasModulo(chave);
    setIndiceEtapaAtualEdicao(indiceEtapaAtualDeConcluidas(concluidas, totalEtapas));
  }

  async function persistirEtapaAtualEdicaoOs() {
    if (!editando || etapasEdicao.length === 0) return;
    const itemServico = itemSelecionadoId
      ? editItems.find(
          (item) => item.id === itemSelecionadoId && classificarItemOs(item) === "servico"
        )
      : editItems.find((item) => classificarItemOs(item) === "servico");
    const registroServico =
      grupoOsRegistros.find((item) => (item.segmentoFaturamento || "servico") === "servico") ||
      grupoOsRegistros[0];
    const trabalhoRef: Trabalho = {
      ...editando,
      id: registroServico?.id ?? editando.id,
      instrucoes: registroServico?.instrucoes ?? editando.instrucoes,
      tipoProtese: registroServico?.tipoProtese ?? editando.tipoProtese,
    };
    await persistirEtapaAtualOs({
      trabalhoId: trabalhoRef.id,
      itemId: itemIdEtapasControle(trabalhoRef, itemServico?.id ?? itemSelecionadoId),
      indiceAtual: indiceEtapaAtualEdicao,
      totalEtapas: etapasEdicao.length,
    });
  }

  function valorItensPorSegmentoEdicao(segmento: "produto" | "servico") {
    return editItems
      .filter((item) => classificarItemOs(item) === segmento)
      .reduce(
        (sum, item) =>
          sum + valorComDescontoControle(item.valor, item.descontoTipo, item.desconto),
        0
      );
  }

  function descricaoItensPorSegmentoEdicao(segmento: "produto" | "servico") {
    return editItems
      .filter((item) => classificarItemOs(item) === segmento)
      .map((item) => nomeExibicaoItemOs(item))
      .filter(Boolean)
      .join(", ");
  }

  async function registrarRepeticaoManualEdicaoOs() {
    if (!editando || !form?.tipoRepeticaoOs) return;

    const tipo = form.tipoRepeticaoOs;
    const itemServico = itemSelecionadoId
      ? editItems.find(
          (item) => item.id === itemSelecionadoId && classificarItemOs(item) === "servico"
        )
      : editItems.find((item) => classificarItemOs(item) === "servico");
    const registroServico =
      grupoOsRegistros.find((item) => (item.segmentoFaturamento || "servico") === "servico") ||
      grupoOsRegistros[0];
    const trabalhoRef: Trabalho = {
      ...editando,
      id: registroServico?.id ?? editando.id,
      instrucoes: registroServico?.instrucoes ?? editando.instrucoes,
      tipoProtese: registroServico?.tipoProtese ?? editando.tipoProtese,
    };

    const res = await fetch("/api/historico-etapas/registrar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        trabalhoId: trabalhoRef.id,
        itemId: itemIdEtapasControle(trabalhoRef, itemServico?.id ?? itemSelecionadoId),
        tipoRepeticao: tipo,
        indiceEtapaAtual: indiceEtapaAtualEdicao,
        valorProdutos: tipoRepeticaoIncluiProduto(tipo)
          ? valorItensPorSegmentoEdicao("produto")
          : undefined,
        valorServico: tipoRepeticaoIncluiServico(tipo)
          ? valorItensPorSegmentoEdicao("servico")
          : undefined,
        descricaoProdutos: tipoRepeticaoIncluiProduto(tipo)
          ? descricaoItensPorSegmentoEdicao("produto")
          : undefined,
        descricaoServico: tipoRepeticaoIncluiServico(tipo)
          ? descricaoItensPorSegmentoEdicao("servico")
          : undefined,
      }),
    });

    if (!res.ok) {
      console.error("[controle] registrar repetição manual");
    }
  }

  function carregarComplementosNaEdicao(trabalho: Trabalho) {
    const complementos = complementosEdicaoTrabalho(trabalho, trabalhos);
    setColaboradoresEdicao(
      complementos.colaboradores.map((item) => ({
        nome: item.nome,
        comissao: formatarComissaoComTipo(tipoComissaoDeTexto(item.comissao), item.comissao),
        etapa: item.etapa,
      }))
    );
    setTerceirizadosEdicao(
      complementos.terceirizados.map((item) => ({
        nome: item.nome,
        servico: item.servico,
        custo: item.custo,
      }))
    );
  }

  function comissaoColaboradorCadastroControle(cadastro: ColaboradorListagem) {
    const tipoRaw = form?.repeticao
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
      Boolean(form?.repeticao)
    );
    return formatarComissaoComTipo(tipo, bruto);
  }

  /** Base da comissão: só o serviço atual (nunca produto nem transporte). */
  function valorBaseComissaoColaboradorEdicao() {
    if (painelEdicaoItem === "servico" && form) {
      const subtotal = parseCurrencyBr(form.valor) * quantidadeNumericaOs(form.quantidade);
      return valorComDescontoControle(subtotal, form.descontoTipo, form.desconto);
    }
    const servicoSelecionado = itemSelecionadoId
      ? editItems.find(
          (item) => item.id === itemSelecionadoId && classificarItemOs(item) === "servico"
        )
      : undefined;
    const servico =
      servicoSelecionado ||
      editItems.find((item) => classificarItemOs(item) === "servico");
    if (!servico) return 0;
    return valorComDescontoControle(servico.valor, servico.descontoTipo, servico.desconto);
  }

  function exibicaoComissaoColaboradorCalculada(colaborador: {
    nome: string;
    comissao: string;
  }) {
    const cadastro = colaboradoresOpcoes.find((item) => item.nome === colaborador.nome);
    const comissaoTabela = comissaoColaboradorNaTabelaServico(
      servicoOsAtualEdicao,
      colaborador.nome,
      Boolean(form?.repeticao)
    );
    let tipo: "%" | "R$" = tipoComissaoDeTexto(colaborador.comissao);
    let taxa = colaborador.comissao;
    if (comissaoTabela) {
      tipo = "%";
      taxa = comissaoTabela;
    } else if (cadastro) {
      const tipoRaw = form?.repeticao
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
        Boolean(form?.repeticao)
      );
    }
    const calculado = calcularComissaoSobreServicos(
      valorBaseComissaoColaboradorEdicao(),
      taxa,
      tipo
    );
    return {
      tipo: "R$" as const,
      valor: formatarComissaoCalculadaExibicao(calculado),
    };
  }

  function comissaoTerceirizadoCadastroControle(opcao: TerceirizadoOpcao) {
    const raw = form?.repeticao ? opcao.valorComissaoRepeticao : opcao.valorComissao;
    const tipo = tipoComissaoDeTexto(raw);
    return formatarComissaoComTipo(tipo, raw || "0,00");
  }

  function selecionarColaboradorEdicao(index: number, nome: string) {
    if (nome) {
      const duplicata = colaboradoresEdicao.findIndex((item, i) => i !== index && item.nome === nome);
      if (duplicata >= 0) {
        setColaboradoresEdicao((atuais) => atuais.filter((_, i) => i !== index));
        return;
      }
    }
    const comissaoTabela = comissaoColaboradorNaTabelaServico(
      servicoOsAtualEdicao,
      nome,
      Boolean(form?.repeticao)
    );
    const cadastro = colaboradoresOpcoes.find((item) => item.nome === nome);
    setColaboradoresEdicao((atuais) =>
      atuais.map((item, i) =>
        i === index
          ? {
              ...item,
              nome,
              comissao: comissaoTabela
                ? formatarComissaoComTipo("%", comissaoTabela)
                : cadastro
                  ? comissaoColaboradorCadastroControle(cadastro)
                  : formatarComissaoComTipo("%", "0,00"),
            }
          : item
      )
    );
  }

  function adicionarLinhaColaboradorEdicao() {
    setAbaServicoEdicao("colaboradores");
    const ultima = colaboradoresEdicao[colaboradoresEdicao.length - 1];
    if (ultima && !ultima.nome.trim() && !ultima.comissao.trim() && !ultima.etapa.trim()) return;
    setColaboradoresEdicao((atuais) => [...atuais, { nome: "", comissao: "", etapa: "" }]);
  }

  function selecionarTerceirizadoEdicao(index: number, nome: string) {
    const opcao = opcoesTerceirizados.find((item) => item.nome === nome);
    setTerceirizadosEdicao((atuais) =>
      atuais.map((item, i) =>
        i === index
          ? {
              ...item,
              nome,
              servico: opcao?.tipoServico || item.servico,
              custo: opcao
                ? comissaoTerceirizadoCadastroControle(opcao)
                : formatarComissaoComTipo("%", "0,00"),
            }
          : item
      )
    );
  }

  function adicionarLinhaTerceirizadoEdicao() {
    setAbaServicoEdicao("terceiros");
    setTerceirizadosEdicao((atuais) => [...atuais, { nome: "", servico: "", custo: "" }]);
  }

  function carregarEtapasNaEdicao(trabalho: Trabalho) {
    const servico = buscarServicoNaTabela(
      categoriasTabelaPreco,
      form?.tipoProtese?.trim() || trabalho.tipoProtese
    );
    if (!servico || !servicoTemEtapasNaTabela(servico)) {
      setEtapasEdicao([]);
      sincronizarIndiceEtapaAtualEdicao(trabalho, 0, itemSelecionadoId);
      return;
    }
    const complementos = complementosEdicaoTrabalho(trabalho, trabalhos);
    const modelos = carregarEtapasCadastro();
    const etapasForm = etapasOsLinhaParaForm(complementos.etapas).map((etapa) => ({
      ...etapa,
      setor: modelos.find((m) => m.nome === etapa.nome)?.setor || "",
    }));
    setEtapasEdicao(etapasForm);
    sincronizarIndiceEtapaAtualEdicao(trabalho, etapasForm.length, itemSelecionadoId);
  }

  function capturarEtapasParaServicoEdicao(
    nomeServico: string,
    etapasForm = etapasEdicao
  ): EtapaOsItemEdicao[] {
    return etapasFormParaItemServico(
      nomeServico,
      etapasForm,
      categoriasTabelaPreco,
      modelosEtapasOs,
      { somentePreenchidasNoForm: true }
    );
  }

  function etapasEdicaoAtivaParaItem(item: EditItem) {
    if (etapasEdicao.length === 0) return false;
    if (itemSelecionadoId === item.id) return true;
    const servicos = editItems.filter((entry) => classificarItemOs(entry) === "servico");
    return servicos.length === 1 && servicos[0]?.id === item.id;
  }

  function etapasFonteItemControle(item: EditItem): EtapaOsItemEdicao[] {
    if (etapasEdicaoAtivaParaItem(item)) return etapasEdicao;
    if (item.etapasServico?.length) return item.etapasServico;
    if (!editando) return [];
    const grupo = trabalhosDoMesmoGrupoOsId(editando, trabalhos);
    return etapasServicoDeRegistroGrupo(
      item,
      grupo,
      categoriasTabelaPreco,
      modelosEtapasOs,
      form?.dataLancamento || formatDate(editando.dataEntrada),
      form?.horaLaboratorio || ""
    );
  }

  function linhasEtapasItemControle(item: EditItem) {
    const fonte = etapasFonteItemControle(item);
    const filtradas = etapasFormParaItemServico(
      item.servico,
      fonte,
      categoriasTabelaPreco,
      modelosEtapasOs,
      etapasEdicaoAtivaParaItem(item) ? undefined : { somentePreenchidasNoForm: true }
    );
    const dentesItem = dentesFromResumoControle(
      item.numeroDente === "-" ? "" : item.numeroDente
    );
    return etapasFormParaLinhasInstrucoes(filtradas, {
      prazoGeral: form?.dataLaboratorio,
      quantidadeDentes: dentesItem.length || 1,
    });
  }

  function carregarEtapasDoItemServico(item: EditItem, trabalhoRef?: Trabalho) {
    const base = trabalhoRef ?? editando;
    if (!base) return [];
    const dataLanc = form?.dataLancamento || formatDate(base.dataEntrada);
    const horaLab = form?.horaLaboratorio || "";
    const servicoItem = buscarServicoNaTabela(categoriasTabelaPreco, item.servico);
    if (!servicoItem || !servicoTemEtapasNaTabela(servicoItem)) {
      setEtapasEdicao([]);
      sincronizarIndiceEtapaAtualEdicao(base, 0, item.id);
      return [];
    }
    const grupo = trabalhosDoMesmoGrupoOsId(base, trabalhos);
    const etapasDoItem = item.etapasServico?.length
      ? item.etapasServico
      : etapasServicoDeRegistroGrupo(
          item,
          grupo,
          categoriasTabelaPreco,
          modelosEtapasOs,
          dataLanc,
          horaLab
        );
    const etapasCarregadas =
      etapasDoItem.length > 0
        ? etapasDoItem
        : etapasIniciaisFormParaOsServico(servicoItem, modelosEtapasOs, dataLanc, horaLab).map(
            (etapa) => ({
              ...etapa,
              setor: etapa.setor || modelosEtapasOs.find((m) => m.nome === etapa.nome)?.setor || "",
            })
          );
    setEtapasEdicao(etapasCarregadas);
    sincronizarIndiceEtapaAtualEdicao(base, etapasCarregadas.length, item.id);
    return etapasCarregadas;
  }

  function persistirEtapasNoItemAtual() {
    if (!itemSelecionadoId || painelEdicaoItem !== "servico") return;
    const item = editItems.find((entry) => entry.id === itemSelecionadoId);
    if (!item || classificarItemOs(item) !== "servico") return;
    const etapasCapturadas = capturarEtapasParaServicoEdicao(item.servico);
    setEditItems((itens) =>
      itens.map((entry) =>
        entry.id === itemSelecionadoId ? { ...entry, etapasServico: etapasCapturadas } : entry
      )
    );
  }

  function prepararItensParaSalvarControle(itens: EditItem[]): EditItem[] {
    const servicos = itens.filter((item) => classificarItemOs(item) === "servico");
    return itens.map((item) => {
      if (classificarItemOs(item) !== "servico") return item;
      if (item.id === itemSelecionadoId && painelEdicaoItem === "servico") {
        return {
          ...item,
          etapasServico: capturarEtapasParaServicoEdicao(item.servico),
        };
      }
      if (item.etapasServico !== undefined) return item;
      if (servicos.length === 1 && servicos[0]?.id === item.id) {
        return {
          ...item,
          etapasServico: capturarEtapasParaServicoEdicao(item.servico),
        };
      }
      return { ...item, etapasServico: [] };
    });
  }

  function classeAbaEdicao(aba: AbaServicoEdicao) {
    return abaServicoEdicao === aba
      ? "rounded px-3 py-2 text-xs font-medium bg-primary-600 text-white shadow"
      : "px-1 py-2 text-xs font-medium text-slate-700 hover:text-primary-700";
  }

  function sincronizarDentesNoFormulario(dentes: string[], tipo: TipoDenticao = tipoDenticao) {
    const resumo = numeroDenteResumoControle(dentes, tipo);
    setDentesEdicao(dentes);
    setForm((atual) => (atual ? { ...atual, dentes: resumo } : atual));
  }

  function toggleDenteEdicao(dente: string) {
    setDentesEdicao((atual) => {
      const prox = atual.includes(dente) ? atual.filter((d) => d !== dente) : [...atual, dente];
      const resumo = numeroDenteResumoControle(prox, tipoDenticao);
      setForm((f) => (f ? { ...f, dentes: resumo } : f));
      return prox;
    });
  }

  function selecionarArcadaEdicao(arcada: "sup" | "inf") {
    const { superiores, inferiores } = dentesPorDenticaoControle(tipoDenticao);
    const linha = arcada === "sup" ? superiores : inferiores;
    setDentesEdicao((atual) => {
      const todosSelecionados = linha.every((dente) => atual.includes(dente));
      const prox = todosSelecionados
        ? atual.filter((dente) => !linha.includes(dente))
        : Array.from(new Set([...atual, ...linha]));
      const resumo = numeroDenteResumoControle(prox, tipoDenticao);
      setForm((f) => (f ? { ...f, dentes: resumo } : f));
      return prox;
    });
  }

  function trocarTipoDenticaoEdicao(tipo: TipoDenticao) {
    setTipoDenticao(tipo);
    sincronizarDentesNoFormulario([], tipo);
  }

  function abrirEdicao(trabalho: Trabalho, trabalhosFonte?: Trabalho[]) {
    const lista = trabalhosFonte ?? trabalhos;
    const idAlvo = editIdTrabalho(trabalho);
    const alvo = lista.find((item) => item.id === idAlvo) || trabalho;
    const grupo = trabalhosDoMesmoGrupoOsId(alvo, lista);
    const dataLanc = formatDate(alvo.dataEntrada);
    const itens = grupo.flatMap((t) => parseItens(t)).map((item) => {
      if (classificarItemOs(item) !== "servico" || item.etapasServico?.length) return item;
      const etapas = etapasServicoDeRegistroGrupo(
        item,
        grupo,
        categoriasTabelaPreco,
        modelosEtapasOs,
        dataLanc,
        ""
      );
      return etapas.length > 0 ? { ...item, etapasServico: etapas } : item;
    });
    setGrupoOsRegistros(
      grupo.map((item) => ({
        id: item.id,
        segmentoFaturamento: (item.segmentoFaturamento || "servico") as SegmentoFaturamento,
        instrucoes: item.instrucoes,
        tipoProtese: item.tipoProtese,
      }))
    );
    const dentesIniciais = dentesFromResumoControle(alvo.dentes || "");
    const denticaoInicial = tipoDenticaoFromDentesControle(dentesIniciais);
    setEditando(alvo);
    setEditItems(itens);
    setItemSelecionadoId(null);
    setAbaServicoEdicao("etapas");
    setPainelEdicaoItem("servico");
    setAdicionandoServico(false);
    setProdutosOs([]);
    setTipoDenticao(denticaoInicial);
    setDentesEdicao(dentesIniciais);
    const formInicial = formVazioEdicao(alvo, lista);
    const { desconto, descontoTipo } = descontoGeralClienteControle(
      formInicial.clienteId,
      clientesCatalogo,
      alvo
    );
    setForm({
      ...formInicial,
      dentes: numeroDenteResumoControle(dentesIniciais, denticaoInicial),
      descontoTipo,
      desconto,
    });
    setAnexosEdicao(anexosFromGrupoTrabalhos(grupo));
    anexosUploadEdicao.limpar();
    const primeiroServico = itens.find((item) => classificarItemOs(item) === "servico");
    carregarComplementosNaEdicao(alvo);
    if (primeiroServico) {
      carregarEtapasDoItemServico(primeiroServico, alvo);
    } else {
      carregarEtapasNaEdicao(alvo);
    }

    if (primeiroServico && trabalhoGrupoFaturado(alvo)) {
      setItemSelecionadoId(primeiroServico.id);
      setPainelEdicaoItem("servico");
      setAbaServicoEdicao("colaboradores");
    }
  }

  function abrirAbaComissoesEdicao(aba: "colaboradores" | "terceiros") {
    if (!itemSelecionadoId && !adicionandoServico) {
      const primeiroServico = editItems.find((item) => classificarItemOs(item) === "servico");
      if (primeiroServico) {
        selecionarItemEdicao(primeiroServico);
      }
    }
    setPainelEdicaoItem("servico");
    setAbaServicoEdicao(aba);
  }

  function selecionarItemEdicao(item: EditItem) {
    persistirEtapasNoItemAtual();
    const painel = tipoPainelEdicaoItem(item);
    setAdicionandoServico(false);
    setItemSelecionadoId(item.id);
    setPainelEdicaoItem(painel);
    const qtd = Number(item.quantidade || 1) || 1;
    const unitario = item.valor / qtd;

    if (painel === "produto") {
      setAbaServicoEdicao("produtos");
      const nomeProduto = nomeExibicaoItemOs(item);
      const produto = produtosCadastro.find(
        (p) => p.id === item.produtoId || p.nome === nomeProduto
      );
      setProdutosOs([
        {
          produtoId: produto?.id || item.produtoId || "",
          quantidade: item.quantidade || "1",
          valorUnitario: formatCurrency(unitario || 0),
          valor: formatCurrency(item.valor),
          observacao: item.observacao || nomeProduto,
        },
      ]);
      setForm((atual) => ({
        ...(atual || formVazioEdicao(editando!)),
        quantidade: item.quantidade || "1",
        valor: formatCurrency(item.valor),
        urgente: Boolean(item.urgente),
        repeticao: Boolean(item.repeticao),
        observacaoServico: "",
      }));
      return;
    }

    if (painel === "transporte") {
      setProdutosOs([]);
      setForm((atual) => ({
        ...(atual || formVazioEdicao(editando!)),
        tipoProtese: item.servico,
        quantidade: item.quantidade || "1",
        valor: unitario.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
        urgente: Boolean(item.urgente),
        repeticao: Boolean(item.repeticao),
        observacaoServico: "",
      }));
      return;
    }

    setAbaServicoEdicao("etapas");
    setProdutosOs([]);
    const etapasCarregadas = carregarEtapasDoItemServico(item);
    const setorItem = setorResponsavelDasEtapas(etapasCarregadas, modelosEtapasOs);
    const servicoItem = buscarServicoNaTabela(categoriasTabelaPreco, item.servico);
    if (servicoItem) {
      setColaboradoresEdicao((atuais) =>
        atuais.length > 0
          ? atuais
          : servicoTemComissoesColaboradoresNaTabela(servicoItem)
            ? colaboradoresIniciaisFormParaOsServico(servicoItem, Boolean(form?.repeticao))
            : atuais
      );
      setTerceirizadosEdicao((atuais) =>
        atuais.length > 0
          ? atuais
          : servicoTemComissoesTerceirizadosNaTabela(servicoItem)
            ? terceirizadosIniciaisFormParaOsServico(
                servicoItem,
                servicoItem.valor * qtd,
                Boolean(form?.repeticao)
              )
            : atuais
      );
    }
    const resumoDentes = item.numeroDente === "-" ? "" : item.numeroDente;
    const dentesItem = dentesFromResumoControle(resumoDentes);
    const denticaoItem = tipoDenticaoFromDentesControle(dentesItem);
    setTipoDenticao(denticaoItem);
    setDentesEdicao(dentesItem);
    const descontoItem = item.desconto || "0,00";
    const descontoTipoItem =
      item.descontoTipo || (descontoItem.startsWith("R$") ? "valor" : "percentual");
    const descontoResolvido =
      classificarItemOs(item) !== "servico"
        ? descontoZeradoPorTipo(descontoTipoItem)
        : descontoItemResolvidoParaValor(
            unitario,
            descontoItem,
            descontoGeralClienteControle(
              form?.clienteId || editando!.clienteId,
              clientesCatalogo,
              editando
            ).desconto,
            descontoTipoItem
          );
    setForm((atual) => ({
      ...(atual || formVazioEdicao(editando!)),
      categoria: categoriaDoServicoNaTabela(categoriasTabelaPreco, item.servico) || "",
      escala: normalizarEscalaOs(categoriasCompletasTabela, item.categoria || editando!.escala),
      tipoProtese: item.servico,
      dentes: numeroDenteResumoControle(dentesItem, denticaoItem) || resumoDentes,
      cor: item.corDente === "-" ? "" : item.corDente,
      quantidade: item.quantidade || "1",
      valor: unitario.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
      descontoTipo: item.descontoTipo || (descontoItem.startsWith("R$") ? "valor" : "percentual"),
      desconto: descontoResolvido,
      status: normalizarChaveStatusOs(item.situacao || editando!.status),
      urgente: Boolean(item.urgente),
      repeticao: Boolean(item.repeticao),
      observacaoServico: item.observacao || "",
      ...(setorItem ? { setorOs: setorItem } : {}),
    }));
  }

  function itemEdicaoEquivalente(a: EditItem, b: EditItem) {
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

  function temAlteracoesPendentesItemEdicao() {
    if (!itemSelecionadoId || !form) return false;
    const base = editItems.find((item) => item.id === itemSelecionadoId);
    if (!base) return false;
    const atualizado = montarItemEdicaoAtual();
    if (!atualizado) return false;
    return !itemEdicaoEquivalente(base, atualizado);
  }

  function formularioNovoServicoPendente() {
    if (!adicionandoServico || !form) return false;
    return Boolean(form.tipoProtese.trim()) || dentesEdicao.length > 0;
  }

  function montarItemEdicaoAtual(): EditItem | null {
    if (!itemSelecionadoId || !form) return null;
    const base = editItems.find((item) => item.id === itemSelecionadoId);
    if (!base) return null;

    if (painelEdicaoItem === "produto") {
      const produtoOs = produtosOs[0];
      if (!produtoOs) return null;
      const produto = produtosCadastro.find((p) => p.id === produtoOs.produtoId);
      const nome = produto?.nome || produtoOs.observacao?.trim() || "Produto";
      const quantidade = produtoOs.quantidade || "1";
      return {
        ...base,
        servico: `Produto: ${nome}`,
        numeroDente: "-",
        corDente: "-",
        quantidade,
        valor: valorTotalLinhaProdutoOs(produtoOs),
        produtoId: produtoOs.produtoId || undefined,
        observacao: produtoOs.observacao,
        urgente: form.urgente,
        repeticao: form.repeticao,
      };
    }

    if (painelEdicaoItem === "transporte") {
      const nomeCampo = form.tipoProtese.trim();
      const nome = /^(transporte|frete)\s*:/i.test(nomeCampo)
        ? nomeCampo
        : `Transporte: ${nomeExibicaoItemOs({ servico: nomeCampo })}`;
      const quantidade = form.quantidade || "1";
      const valorLinha = parseCurrencyBr(form.valor) * (Number(quantidade) || 1);
      return {
        ...base,
        servico: nome,
        numeroDente: "-",
        corDente: "-",
        quantidade,
        valor: valorLinha,
        urgente: form.urgente,
        repeticao: form.repeticao,
      };
    }

    const qtd = quantidadeNumericaOs(form.quantidade);
    const valorUnitario = parseCurrencyBr(form.valor);
    const itemAtual = itemSelecionadoId
      ? editItems.find((i) => i.id === itemSelecionadoId)
      : null;
    const aplicarDescontoCliente =
      !itemAtual || classificarItemOs(itemAtual) === "servico";
    const descontoCliente = descontoGeralClienteControle(
      form.clienteId,
      clientesCatalogo,
      editando
    );
    const desconto = aplicarDescontoCliente
      ? descontoFormularioParaValorUn(
          valorUnitario,
          form.descontoTipo,
          form.desconto,
          descontoCliente.desconto
        )
      : descontoZeradoPorTipo(form.descontoTipo);
    const nomeServico = form.tipoProtese;
    return {
      ...base,
      servico: nomeServico,
      categoria: form.escala,
      numeroDente: form.dentes || "-",
      corDente: form.cor || "-",
      quantidade: form.quantidade || "1",
      valor: valorUnitario * qtd,
      descontoTipo: form.descontoTipo,
      desconto,
      situacao: form.status,
      urgente: form.urgente,
      repeticao: form.repeticao,
      observacao: form.observacaoServico.trim() || undefined,
      etapasServico: capturarEtapasParaServicoEdicao(nomeServico),
    };
  }

  function aplicarFormularioAoItemSelecionado() {
    if (!itemSelecionadoId || !form) return;
    const atualizado = montarItemEdicaoAtual();
    if (!atualizado) return;
    setEditItems((itens) =>
      itens.map((item) => (item.id === itemSelecionadoId ? atualizado : item))
    );
    setAvisoConfirmarItem("");
  }

  function novoItemProdutoEdicao(): EditItem | null {
    const produtoOs = produtosOs[0];
    if (!produtoOs?.produtoId && !produtoOs?.observacao?.trim()) return null;
    const produto = produtosCadastro.find((p) => p.id === produtoOs.produtoId);
    const nome = produto?.nome || produtoOs.observacao?.trim() || "Produto";
    const quantidade = produtoOs.quantidade || "1";
    return {
        id: `${Date.now()}`,
      servico: `Produto: ${nome}`,
      numeroDente: "-",
      corDente: "-",
      quantidade,
      valor: valorTotalLinhaProdutoOs(produtoOs),
      produtoId: produtoOs.produtoId || undefined,
      observacao: produtoOs.observacao,
    };
  }

  function novoItemTransporteEdicao(): EditItem | null {
    if (!form || !form.tipoProtese.trim()) return null;
    const quantidade = form.quantidade || "1";
    const nome = /^(transporte|frete)\s*:/i.test(form.tipoProtese.trim())
      ? form.tipoProtese.trim()
      : `Transporte: ${form.tipoProtese.trim()}`;
    return {
      id: `${Date.now()}`,
      servico: nome,
      numeroDente: "-",
      corDente: "-",
      quantidade,
      valor: parseCurrencyBr(form.valor || "R$ 0,00") * (Number(quantidade) || 1),
    };
  }

  function confirmarEdicaoItem() {
    if (osFaturada) return;
    const limparAvisoItem = () => setAvisoConfirmarItem("");
    if (itemSelecionadoId) {
      const itemSelecionado = editItems.find((item) => item.id === itemSelecionadoId);
      const selecionadoEhServico = itemSelecionado
        ? classificarItemOs(itemSelecionado) === "servico"
        : false;

      // Fluxo pedido: com serviço selecionado, lançar produto cria NOVO item.
      if (selecionadoEhServico && abaServicoEdicao === "produtos") {
        const novoProduto = novoItemProdutoEdicao();
        if (!novoProduto) return;
        setEditItems((atuais) => [...atuais, novoProduto]);
        selecionarItemEdicao(novoProduto);
        limparAvisoItem();
        return;
      }

      // Fluxo pedido: com serviço selecionado, lançar transporte cria NOVO item.
      const transporteNoFormulario =
        painelEdicaoItem === "transporte" ||
        (form ? /^(transporte|frete)\s*:/i.test(form.tipoProtese.trim()) : false);
      if (selecionadoEhServico && transporteNoFormulario) {
        const novoTransporte = novoItemTransporteEdicao();
        if (!novoTransporte) return;
        setEditItems((atuais) => [...atuais, novoTransporte]);
        selecionarItemEdicao(novoTransporte);
        limparAvisoItem();
        return;
      }

      aplicarFormularioAoItemSelecionado();
      return;
    }
    if (adicionandoServico && painelEdicaoItem === "servico" && abaServicoEdicao === "produtos") {
      const novo = novoItemProdutoEdicao();
      if (!novo) return;
      setEditItems((atuais) => [...atuais, novo]);
      resetFormularioServicoEdicao();
      limparAvisoItem();
      return;
    }
    if (!form) return;
    if (adicionandoServico && painelEdicaoItem === "servico") {
      if (!form.tipoProtese.trim() && dentesEdicao.length === 0) return;
      const quantidade = form.quantidade || "1";
      const valorUnitario = parseCurrencyBr(form.valor);
      const descontoCliente = descontoGeralClienteControle(
        form.clienteId,
        clientesCatalogo,
        editando
      );
      const desconto = descontoFormularioParaValorUn(
        valorUnitario,
        form.descontoTipo,
        form.desconto,
        descontoCliente.desconto
      );
      const nomeServico = form.tipoProtese.trim() || "Novo serviço";
      const novo: EditItem = {
        id: `${Date.now()}`,
        servico: nomeServico,
        categoria: form.escala,
        numeroDente: form.dentes || "-",
        corDente: form.cor || "-",
        quantidade,
        valor: valorUnitario * (Number(quantidade) || 1),
        descontoTipo: form.descontoTipo,
        desconto,
        situacao: form.status,
        urgente: form.urgente,
        repeticao: form.repeticao,
        observacao: form.observacaoServico.trim() || undefined,
        etapasServico: capturarEtapasParaServicoEdicao(nomeServico),
      };
      setEditItems((atuais) => [...atuais, novo]);
      resetFormularioServicoEdicao();
      limparAvisoItem();
      return;
    }
    if (painelEdicaoItem === "produto") {
      const novo = novoItemProdutoEdicao();
      if (!novo) return;
      setEditItems((atuais) => [...atuais, novo]);
      selecionarItemEdicao(novo);
      limparAvisoItem();
      return;
    }
    if (painelEdicaoItem === "transporte") {
      const novo = novoItemTransporteEdicao();
      if (!novo) return;
      setEditItems((atuais) => [...atuais, novo]);
      selecionarItemEdicao(novo);
      limparAvisoItem();
    }
  }

  function resetFormularioServicoEdicao() {
    if (!editando || !form) return;
    setItemSelecionadoId(null);
    setAdicionandoServico(false);
    setPainelEdicaoItem("servico");
    setAbaServicoEdicao("etapas");
    setProdutosOs([]);
    setTipoDenticao("permanente");
    setDentesEdicao([]);
    setEtapasEdicao([]);
    setColaboradoresEdicao([]);
    setTerceirizadosEdicao([]);
    const { desconto, descontoTipo } = descontoGeralClienteControle(
      form.clienteId,
      clientesCatalogo,
      editando
    );
    const base = formVazioEdicao(editando, trabalhos);
    setForm({
      ...base,
      clienteId: form.clienteId,
      pacienteNome: form.pacienteNome,
      pacienteId: form.pacienteId,
      dataLancamento: form.dataLancamento,
      osExterna: form.osExterna,
      caixa: form.caixa,
      casoUrgente: form.casoUrgente,
      dentista: form.dentista,
      material: form.material,
      observacoes: form.observacoes,
      instrucoesCorpo: form.instrucoesCorpo,
      tipoRepeticaoOs: form.tipoRepeticaoOs,
      status: form.status,
      dataLaboratorio: form.dataLaboratorio || base.dataLaboratorio,
      horaLaboratorio: form.horaLaboratorio || base.horaLaboratorio,
      dataDentista: form.dataDentista || base.dataDentista,
      horaDentista: form.horaDentista || base.horaDentista,
      dataPrevista: brShortToIso(form.dataLaboratorio) || form.dataPrevista || base.dataPrevista,
      categoria: "",
      tipoProtese: "",
      dentes: "",
      escala: "",
      cor: "",
      quantidade: "1",
      valor: "R$ 0,00",
      descontoTipo,
      desconto: descontoZeradoPorTipo(descontoTipo),
      observacaoServico: "",
      urgente: false,
      repeticao: false,
    });
  }

  function abrirAdicionarServico() {
    if (!editando || osFaturada) return;
    setAdicionandoServico(true);
    setItemSelecionadoId(null);
    setPainelEdicaoItem("servico");
    setAbaServicoEdicao("etapas");
    setProdutosOs([]);
    setTipoDenticao("permanente");
    setDentesEdicao([]);
    const { desconto, descontoTipo } = descontoGeralClienteControle(
      form?.clienteId || editando.clienteId || editando.cliente?.id,
      clientesCatalogo,
      editando
    );
    const base = form ? form : formVazioEdicao(editando, trabalhos);
    const recalculado = formVazioEdicao(editando, trabalhos);
    setForm({
      ...recalculado,
      dataLaboratorio: base.dataLaboratorio || recalculado.dataLaboratorio,
      horaLaboratorio: base.horaLaboratorio || recalculado.horaLaboratorio,
      dataDentista: base.dataDentista || recalculado.dataDentista,
      horaDentista: base.horaDentista || recalculado.horaDentista,
      dataPrevista:
        brShortToIso(base.dataLaboratorio) || base.dataPrevista || recalculado.dataPrevista,
      categoria: "",
      tipoProtese: "",
      dentes: "",
      escala: "",
      cor: "",
        quantidade: "1",
      valor: "R$ 0,00",
      descontoTipo,
      desconto: descontoZeradoPorTipo(descontoTipo),
      observacaoServico: "",
      urgente: false,
      repeticao: false,
    });
  }

  function limparSelecaoItemEdicao() {
    setItemSelecionadoId(null);
    setAdicionandoServico(false);
    setPainelEdicaoItem("servico");
    setProdutosOs([]);
    setAbaServicoEdicao("etapas");
    if (!editando) return;
    const dentesIniciais = dentesFromResumoControle(editando.dentes || "");
    const denticaoInicial = tipoDenticaoFromDentesControle(dentesIniciais);
    setTipoDenticao(denticaoInicial);
    setDentesEdicao(dentesIniciais);
    setForm({
      ...formVazioEdicao(editando, trabalhos),
      dentes: numeroDenteResumoControle(dentesIniciais, denticaoInicial),
    });
    carregarEtapasNaEdicao(editando);
  }

  async function uploadArquivosEdicaoSelecionados(): Promise<AnexoOs[]> {
    const bloqueio = mensagemBloqueioUpload();
    if (bloqueio && (arquivosEdicao.length > 0 || anexosUploadEdicao.enviando)) {
      const { notificarArmazenamentoCheio } = await import(
        "@/lib/uploads-erro-armazenamento"
      );
      notificarArmazenamentoCheio();
      anexosUploadEdicao.limpar();
      throw new Error(bloqueio);
    }
    return anexosUploadEdicao.aguardar();
  }

  async function sincronizarCabecalhoMetaEdicao() {
    if (!editando || !form) return;

    if (
      form.clienteId &&
      form.clienteId !== (editando.clienteId || editando.cliente?.id || "")
    ) {
      const grupo = trabalhosDoMesmoGrupoOsId(editando, trabalhos);
      await Promise.all(
        grupo.map((item) =>
          fetch(`/api/trabalhos/${item.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ clienteId: form.clienteId }),
          })
        )
      );
    }

    const pacienteId = form.pacienteId || editando.pacienteId || editando.paciente?.id || "";
    const nomeAtual = editando.paciente?.nome || "";
    if (pacienteId && form.pacienteNome.trim() && form.pacienteNome.trim() !== nomeAtual) {
      await fetch(`/api/pacientes/${pacienteId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: form.pacienteNome.trim(),
          ...(form.clienteId ? { clienteId: form.clienteId } : {}),
        }),
      });
      return;
    }

    if (!pacienteId && form.pacienteNome.trim() && form.clienteId) {
      const criado = await fetch("/api/pacientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: form.pacienteNome.trim(),
          clienteId: form.clienteId,
        }),
      }).then((res) => (res.ok ? res.json() : null));

      if (criado?.id) {
        const grupo = trabalhosDoMesmoGrupoOsId(editando, trabalhos);
        await Promise.all(
          grupo.map((item) =>
            fetch(`/api/trabalhos/${item.id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ pacienteId: criado.id }),
            })
          )
        );
      }
    }
  }

  function corpoCabecalhoEdicaoAtual(anexosExtras: AnexoOs[] = []) {
    if (!form) return "";
    const todosAnexos = [...anexosEdicao, ...anexosExtras];
    const vistos = new Set<string>();
    const anexosUnicos = todosAnexos.filter((anexo) => {
      if (!anexo.url || vistos.has(anexo.url)) return false;
      vistos.add(anexo.url);
      return true;
    });
    const corpo = [
      montarCorpoCabecalhoInstrucoes(
        form.instrucoesCorpo,
        {
          caixa: form.caixa,
          osExterna: form.osExterna,
          dentista: form.dentista,
          casoUrgente: form.casoUrgente,
          material: form.material,
          prioridadeOs: form.prioridadeOs,
          setorOs: form.setorOs,
        },
        anexosParaLinhasInstrucoes(anexosUnicos)
      ),
      ...linhasInstrucaoPrazosOs(form),
    ]
      .filter(Boolean)
      .join("\n");
    if (/origem entrada:/i.test(corpo)) return corpo;
    const rotuloExistente = extrairRotuloOrigemEntradaLinha(
      editando?.instrucoes,
      editando?.observacoes,
      form.instrucoesCorpo,
      form.observacoes
    );
    if (rotuloExistente) {
      return [linhaOrigemEntradaOs(rotuloExistente), corpo].filter(Boolean).join("\n");
    }
    if (
      origemEntradaEhCliente(
        corpo,
        form.observacoes,
        editando?.instrucoes,
        editando?.observacoes
      )
    ) {
      return [linhaOrigemEntradaOs("Cliente"), corpo].filter(Boolean).join("\n");
    }
    return corpo;
  }

  async function salvarEdicao() {
    if (!editando || !form || salvandoEdicao) return;

    if (!osFaturada) {
      if (formularioNovoServicoPendente()) {
        setAvisoConfirmarItem("Clique em + Adicionar Serviço antes de gravar.");
        return;
      }
      if (temAlteracoesPendentesItemEdicao()) {
        setAvisoConfirmarItem("Clique em Atualizar Item Selecionado antes de gravar.");
        return;
      }
    }
    setAvisoConfirmarItem("");
    setErroModalEdicao("");

    setSalvandoEdicao(true);
    try {
    let anexosNovos: AnexoOs[] = [];
    try {
      anexosNovos = await uploadArquivosEdicaoSelecionados();
    } catch (err) {
      const { tratarErroUploadArmazenamento } = await import(
        "@/lib/uploads-erro-armazenamento"
      );
      anexosUploadEdicao.limpar();
      if (!tratarErroUploadArmazenamento(err)) {
        setErroModalEdicao(
          err instanceof Error ? err.message : "Não foi possível enviar os arquivos."
        );
      }
      setSalvandoEdicao(false);
      return;
    }
    anexosUploadEdicao.limpar();
    await sincronizarCabecalhoMetaEdicao();
    const corpoCabecalho = corpoCabecalhoEdicaoAtual(anexosNovos);

    if (osFaturada) {
      const registros =
        grupoOsRegistros.length > 0
          ? grupoOsRegistros
          : [
              {
                id: editando.id,
                segmentoFaturamento: (editando.segmentoFaturamento ||
                  "servico") as SegmentoFaturamento,
                instrucoes: editando.instrucoes,
                tipoProtese: editando.tipoProtese,
              },
            ];
      const servicoReg =
        registros.find((item) => (item.segmentoFaturamento || "servico") === "servico") ||
        registros[0];
      const instrucoesAtual = servicoReg.instrucoes || "";
      const corpoBase = removerComplementosOsDoCorpo(
        instrucoesCorpoSemItens(corpoCabecalho || instrucoesSemAnexos(instrucoesAtual))
      );
      const etapasLinhas = parseEtapasInstrucoes(instrucoesAtual)
        .map((etapa) => formatarLinhaEtapa(etapa))
        .filter(Boolean)
        .join("\n");
      const corpoComComplementos = [corpoBase, etapasLinhas, linhasComplementosEdicao]
        .filter(Boolean)
        .join("\n");
      const itensServico = editItems.filter((item) => classificarItemOs(item) === "servico");
      const itensGravar = itensServico.length > 0 ? itensServico : editItems;
      const instrucoes = montarInstrucoesSegmentoControle(
        itensGravar,
        corpoComComplementos,
        "",
        "servico"
      );
      const res = await fetch(`/api/trabalhos/${servicoReg.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          observacoes: form.observacoes ?? null,
          instrucoes: instrucoes || null,
          valor: valorItensControle(itensGravar),
        }),
      });
      if (!res.ok) {
        setErroModalEdicao("Não foi possível gravar observação e comissões.");
        return;
      }
      fecharEdicaoOs();
      void load();
      return;
    }

    const itensSalvar = prepararItensParaSalvarControle([...editItems]);
    if (itensSalvar.length === 0) {
      setErroModalEdicao("Adicione ao menos um serviço, produto ou transporte antes de gravar.");
      return;
    }

    const blocosSalvar = planejarBlocosSalvarOs(itensSalvar);
    const dividir = blocosSalvar.length > 1 || deveDividirOs(itensSalvar);
    const corpoSemEtapas = instrucoesCorpoSemEtapas(corpoCabecalho);
    const dataPrevistaIso = brShortToIso(form.dataLaboratorio) || form.dataPrevista || null;

    const payloadPutCompartilhado = {
      dentes: form.dentes || null,
      cor: form.cor || null,
      material: form.material || null,
      dataPrevista: dataPrevistaIso,
      observacoes: form.observacoes ?? null,
    };

    const payloadPostCompartilhado = bodyTrabalhoSemNull({
      status: form.status,
      ...(form.dentes ? { dentes: form.dentes } : {}),
      ...(form.cor ? { cor: form.cor } : {}),
      ...(form.material ? { material: form.material } : {}),
      ...(dataPrevistaIso ? { dataPrevista: dataPrevistaIso } : {}),
      ...(form.observacoes ? { observacoes: form.observacoes } : {}),
    });

    async function salvarSegmentoExistente(
      id: string,
      segmento: SegmentoFaturamento,
      itens: EditItem[],
      opts?: {
        segmentoFaturamento?: SegmentoFaturamento;
        linhasEtapas?: string;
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
          ...(segmento === "servico"
            ? { status: statusTrabalhoParaSalvar(itens, form!.status) }
            : {}),
          dentes,
          ...(opts?.segmentoFaturamento
            ? { segmentoFaturamento: opts.segmentoFaturamento }
            : {}),
          escala: escalaOsParaSalvarControle(itens) || null,
          tipoProtese:
            opts?.tipoProtese ?? tituloSegmentoOs(itens, segmento, form!.tipoProtese),
          valor: valorItensControle(itens),
          instrucoes:
            montarInstrucoesSegmentoControle(
              itens,
              corpoSemEtapas,
              opts?.linhasEtapas ??
                (itens.length === 1 && classificarItemOs(itens[0]) === "servico"
                  ? linhasEtapasItemControle(itens[0])
                  : etapasFormParaLinhasInstrucoes(etapasEdicao, {
                      prazoGeral: form!.dataLaboratorio,
                      quantidadeDentes: dentesEdicao.length || 1,
                    })),
              segmento,
              segmento === "servico" ? linhasComplementosEdicao : undefined
            ) || null,
        }),
      });
    }

    const registros =
      grupoOsRegistros.length > 0
        ? grupoOsRegistros
        : [
            {
              id: editando.id,
              segmentoFaturamento: (editando.segmentoFaturamento ||
                "servico") as SegmentoFaturamento,
              instrucoes: editando.instrucoes,
              tipoProtese: editando.tipoProtese,
            },
          ];

    const promessas: Promise<Response>[] = [];
    const idsUsados = new Set<string>();

    if (dividir) {
      let dadosPost = dadosPostGrupoOsDeTrabalho(editando);

      if (!dadosPost) {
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
          const completo = await fetch(`/api/trabalhos/${editando.id}`).then((r) => r.json());
          dadosPost = dadosPostGrupoOsDeTrabalho(completo);
        }
      }

      for (const bloco of blocosSalvar) {
        const { reg, migrarSegmento } = buscarRegistroParaBlocoSalvar(
          registros,
          bloco,
          idsUsados
        );
        const servicoUnico =
          bloco.segmento === "servico" && bloco.itens.length === 1;
        const linhasEtapas = servicoUnico
          ? linhasEtapasItemControle(bloco.itens[0])
          : "";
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
              linhasEtapas,
              tipoProtese,
              dentes: dentesItem ?? payloadPutCompartilhado.dentes,
            })
          );
          continue;
        }

        if (!dadosPost) continue;

        promessas.push(
          fetch("/api/trabalhos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(
              bodyTrabalhoSemNull({
                ...payloadPostCompartilhado,
                clienteId: dadosPost.clienteId,
                pacienteId: dadosPost.pacienteId,
                numeroOs: dadosPost.numeroOs,
                grupoOsId: dadosPost.grupoOsId,
                segmentoFaturamento: bloco.segmento,
                ...(bloco.segmento === "servico"
                  ? { status: statusTrabalhoParaSalvar(bloco.itens, form.status) }
                  : {}),
                tipoProtese,
                dataEntrada: dataEntradaParaApi(dadosPost.dataEntrada),
                dentes: dentesItem || undefined,
                escala: escalaOsParaSalvarControle(bloco.itens) || undefined,
                valor: valorItensControle(bloco.itens),
                instrucoes: montarInstrucoesSegmentoControle(
                  bloco.itens,
                  corpoSemEtapas,
                  linhasEtapas,
                  bloco.segmento,
                  bloco.segmento === "servico" ? linhasComplementosEdicao : undefined
                ),
              })
            ),
          })
        );
      }
    } else {
      const blocoUnico = blocosSalvar[0];
      const segmentoUnico = blocoUnico?.segmento ?? "servico";
      const { reg } = buscarRegistroParaBlocoSalvar(
        registros,
        blocoUnico ?? { segmento: segmentoUnico, itens: itensSalvar },
        new Set()
      );
      const alvo = reg || registros[0];
      const itensUnicos = blocoUnico?.itens ?? itensSalvar;
      const servicoUnico =
        segmentoUnico === "servico" && itensUnicos.length === 1;
      if (alvo) {
        idsUsados.add(alvo.id);
        promessas.push(
          salvarSegmentoExistente(alvo.id, segmentoUnico, itensUnicos, {
            linhasEtapas: servicoUnico
              ? linhasEtapasItemControle(itensUnicos[0])
              : undefined,
            tipoProtese: servicoUnico
              ? tituloTrabalhoServicoItem(itensUnicos[0])
              : undefined,
            dentes:
              servicoUnico && itensUnicos[0].numeroDente !== "-"
                ? itensUnicos[0].numeroDente
                : undefined,
          })
        );
      }
    }

    const respostas = await Promise.all(promessas);
    const falha = respostas.find((res) => !res.ok);
    if (falha) {
      setErroModalEdicao("Não foi possível salvar a OS. Verifique os dados e tente novamente.");
      return;
    }

    // Remove segmentos órfãos (serviço/produto/transporte removidos na edição).
    const idsOrfaos = registros
      .map((r) => r.id)
      .filter((id) => id && !idsUsados.has(id));
    if (idsOrfaos.length > 0) {
      const exclusoes = await Promise.all(
        idsOrfaos.map((id) =>
          fetch(`/api/trabalhos/${id}?somenteEste=1`, { method: "DELETE" })
        )
      );
      if (exclusoes.some((res) => !res.ok)) {
        setErroModalEdicao(
          "A OS foi gravada, mas um item removido não pôde ser excluído. Atualize a lista e tente novamente."
        );
        void load();
        return;
      }
    }

    const repetir = Boolean(form?.tipoRepeticaoOs);
    const mudouStatus = Boolean(editando && form && form.status !== editando.status);
    const statusAnterior = editando?.status;
    const statusNovo = form?.status;
    const dadosEntrega =
      mudouStatus && editando && form
        ? dadosControleEntrega(editando, {
            clienteId: form.clienteId,
            tipoProtese: form.tipoProtese,
          })
        : null;
    const trabalhoAvisado = editando.id;
    void persistirEtapaAtualEdicaoOs();
    if (repetir) void registrarRepeticaoManualEdicaoOs();
    fecharEdicaoOs();
    void load();
    window.setTimeout(() => {
      if (mudouStatus && statusAnterior && statusNovo && dadosEntrega) {
        aplicarControleEntregaAposMudancaStatus(statusAnterior, statusNovo, dadosEntrega);
      }
      notificarTrabalhosAtualizados({ trabalhoId: trabalhoAvisado });
      notificarFinanceiroAtualizado();
    }, 0);
    } finally {
      setSalvandoEdicao(false);
    }
  }

  function adicionarLinhaProdutoEdicao() {
    setProdutosOs((atuais) => [...atuais, produtoOsVazio()]);
  }

  function removerItemEdicao(id: string) {
    if (osFaturada) return;
    setEditItems((atuais) => atuais.filter((item) => item.id !== id));
    if (itemSelecionadoId === id) {
      limparSelecaoItemEdicao();
    }
  }

  async function atualizarStatus(trabalho: Trabalho, novoStatus: string) {
    const statusAnterior = trabalho.status;
    setTrabalhos((atuais) =>
      aplicarMudancaStatusLocal(atuais, trabalho, { status: novoStatus })
    );

    const res = await fetch(`/api/trabalhos/${trabalho.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: novoStatus }),
    });

    if (!res.ok) {
      load();
    } else {
      aplicarControleEntregaAposMudancaStatus(
        statusAnterior,
        novoStatus,
        dadosControleEntrega(trabalho)
      );
      notificarTrabalhosAtualizados({ trabalhoId: trabalho.id });
      notificarFinanceiroAtualizado();
    }
  }

  function abrirStatusRapido(trabalho: Trabalho) {
    const observacaoInterna = (trabalho.observacoes || "").trim();
    setMostrarObsInterna(Boolean(observacaoInterna));
    setStatusEditando(trabalho);
    setStatusForm({
      status: normalizarChaveStatusOs(trabalho.status),
      dataPrevista: dateToInput(trabalho.dataPrevista),
      observacoes: observacaoInterna,
      instrucoes: textoObservacaoServico(trabalho.instrucoes),
    });
  }

  async function salvarStatusRapido() {
    if (!statusEditando) return;

    const refTrabalho = statusEditando;
    const statusAnterior = refTrabalho.status;
    const novoStatus = statusForm.status;
    const instrucoesSalvas = substituirTextoLivreInstrucoes(
      refTrabalho.instrucoes,
      statusForm.instrucoes
    );

    setTrabalhos((atuais) => {
      const statusMudou = statusForm.status !== statusEditando.status;

      return atuais.map((item) => {
        if (item.id !== statusEditando.id) return item;
        const atualizado = {
          ...item,
          status: statusForm.status,
          dataPrevista: statusForm.dataPrevista || null,
          observacoes: statusForm.observacoes,
          instrucoes: instrucoesSalvas,
        };
        if (statusMudou && flagsUrgenciaTrabalho(item).urgente) {
          atualizado.instrucoes = removerMarcacaoUrgenteInstrucoes(atualizado.instrucoes);
        }
        return atualizado;
      });
    });

    const res = await fetch(`/api/trabalhos/${statusEditando.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: statusForm.status,
        dataPrevista: statusForm.dataPrevista || null,
        observacoes: statusForm.observacoes,
        instrucoes: instrucoesSalvas,
      }),
    });

    setStatusEditando(null);
    if (!res.ok) {
      load();
    } else {
      aplicarControleEntregaAposMudancaStatus(
        statusAnterior,
        novoStatus,
        dadosControleEntrega(refTrabalho)
      );
      notificarTrabalhosAtualizados({ trabalhoId: refTrabalho.id });
      notificarFinanceiroAtualizado();
    }
  }

  async function confirmarExclusaoOs() {
    const trabalho = osExcluindo;
    if (!trabalho) return;
    const lancamentosAtuais = await atualizarLancamentosFatura();
    if (bloqueiaExclusaoOsFaturada(trabalho, lancamentosAtuais)) {
      setOsExcluindo(null);
      setAvisoExclusaoOs(MENSAGEM_OS_FATURADA_NAO_EXCLUI);
      return;
    }
    const id = trabalho.id;
    setOsExcluindo(null);
    setTrabalhos((lista) => lista.filter((item) => item.id !== id));
    try {
      const res = await fetch(`/api/trabalhos/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAvisoExclusaoOs(
          typeof data.error === "string" ? data.error : MENSAGEM_OS_FATURADA_NAO_EXCLUI
        );
        void load();
        return;
      }
      void load();
      notificarTrabalhosAtualizados({ trabalhoId: id });
      notificarFinanceiroAtualizado();
    } catch {
      setAvisoExclusaoOs("Não foi possível excluir a ordem de serviço.");
      void load();
    }
  }

  return (
    <div className={embedAgenda ? "" : "space-y-3 text-[11px] text-slate-700"}>
      {!embedAgenda && (
      <>
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span>{t("nav.producao")}</span>
        <span>/</span>
        <span className="font-medium text-slate-700">{t("nav.controleProducao")}</span>
      </div>

      <div className="rounded border border-slate-200 bg-white px-2 py-3 shadow-sm">
        <ControleProducaoToolbar viewAtiva="lista" somenteNavegacao />

        <div className="grid min-w-0 grid-cols-1 items-start gap-2 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="min-w-0">
          <Select
            label={t("producao.controle.filtro.situacao")}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              listagem.setPagina(1);
            }}
          >
            <option value="todos">{t("common.todos")}</option>
            {Object.keys(STATUS_TRABALHO).map((key) => (
                <option key={key} value={key}>
                  {labelStatusTrabalho(t, key)}
                </option>
            ))}
          </Select>
            <ControleProducaoFiltrosLista
              produtos={filtroProdutos}
              fichasSemServicos={filtroFichasSemServicos}
              onProdutosChange={(valor) => {
                setFiltroProdutos(valor);
                listagem.atualizarExtraRascunho("mostrarProdutosTransportes", valor);
                listagem.setPagina(1);
              }}
              onFichasSemServicosChange={(valor) => {
                setFiltroFichasSemServicos(valor);
                listagem.setPagina(1);
              }}
              configLista={
                <ConfiguracaoListaGear
                  variante="controle"
                  aberto={listagem.configAberto}
                  onToggle={() => {
                    if (listagem.configAberto) {
                      listagem.fecharConfig();
                      return;
                    }
                    listagem.atualizarRascunho({
                      extras: { mostrarProdutosTransportes: filtroProdutos },
                    });
                    listagem.abrirConfig();
                  }}
                  onFechar={listagem.fecharConfig}
                  rascunho={listagem.rascunho}
                  opcoesOrdenacao={OPCOES_ORDENACAO_CONTROLE}
                  onAlterarOrdenarPor={(valor) => listagem.atualizarRascunho({ ordenarPor: valor })}
                  onAlterarDirecao={(direcao) => listagem.atualizarRascunho({ direcao })}
                  onAlterarPorPagina={(porPagina) => listagem.atualizarRascunho({ porPagina })}
                  extras={[
                    {
                      chave: "mostrarProdutosTransportes",
                      label: t("producao.filtro.mostrarProdutosTransportes"),
                    },
                  ]}
                  onAlterarExtra={(chave, valor) => {
                    listagem.atualizarExtraRascunho(chave, valor);
                    if (chave === "mostrarProdutosTransportes") setFiltroProdutos(valor);
                  }}
                  onGravar={() => {
                    const mostrar =
                      listagem.rascunho.extras?.mostrarProdutosTransportes ?? filtroProdutos;
                    setFiltroProdutos(mostrar);
                    if (typeof window !== "undefined") {
                      writeStorage("labProteseControleProdutos", mostrar ? "1" : "0");
                    }
                    listagem.gravarConfig();
                  }}
                />
              }
            />
          </div>
          <div className="min-w-0">
            <CampoDataBr
              label={t("producao.controle.filtro.dataLancamento")}
              value={dataEntrada}
              onChange={(valor) => {
                setDataEntrada(valor);
                listagem.setPagina(1);
              }}
              placeholder="dd/mm/aaaa"
            />
          </div>
          <div className="min-w-0">
            <SelectPesquisavel
              label={t("producao.controle.filtro.cliente")}
              value={cliente}
              onChange={(valor) => {
                setCliente(valor);
                listagem.setPagina(1);
              }}
              placeholder={t("common.todos")}
              permitirLimpar
              options={clientes.map((nome) => ({ value: nome, label: nome }))}
            />
          </div>
          <div className="min-w-0">
            <label
              htmlFor="controle-producao-busca"
              className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {t("producao.controle.filtro.buscar")}
            </label>
            <div className="flex min-w-0 items-stretch gap-2">
              <div className="min-w-0 flex-1 overflow-hidden">
                <Input
                  id="controle-producao-busca"
                  value={busca}
                  onChange={(e) => {
                    setBusca(e.target.value);
                    listagem.setPagina(1);
                  }}
                  placeholder={t("producao.controle.filtro.buscarPlaceholder")}
                  className="min-w-0"
                />
              </div>
              <Button className="shrink-0 self-stretch px-3" size="sm" onClick={load}>
                <Search className="h-4 w-4" />
                {t("common.buscar")}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <BarraConfigListagem
        ocultarGear
        pagina={listagem.pagina}
        totalPaginas={listagem.totalPaginas}
        onPagina={listagem.setPagina}
        totalItens={listagem.totalItens}
        configAberto={false}
        onToggleConfig={() => undefined}
        onFecharConfig={() => undefined}
        rascunho={listagem.rascunho}
        opcoesOrdenacao={OPCOES_ORDENACAO_CONTROLE}
        onAlterarOrdenarPor={() => undefined}
        onAlterarDirecao={() => undefined}
        onAlterarPorPagina={() => undefined}
        onGravarConfig={() => undefined}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.os")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.caixa")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.entrada")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.qtd")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.servico")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.cliente")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.dentista")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.paciente")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.origemEntrada")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.colaborador")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.etapas")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.setor")}</th>
                <th className="px-2 py-2 text-left font-semibold uppercase">{t("producao.controle.tabela.situacao")}</th>
                <th className="px-2 py-2 text-center font-semibold uppercase">{t("common.opcoes")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {listagem.itensPagina.map((trabalho) => {
                const primeiroItem = parseItens(trabalho)[0];
                const exibicaoLinha = situacaoExibicaoTrabalho(trabalho, primeiroItem);
                const linhaProdutoOuTransporte =
                  exibicaoLinha.kind === "produto" || exibicaoLinha.kind === "transporte";
                const grupoOs = gruposPorNumeroOs.get(trabalho.numeroOs) ?? [trabalho];
                const grupoModulo = grupoOs.map((registro) => ({
                  id: registro.id,
                  numeroOs: registro.numeroOs,
                  tipoProtese: registro.tipoProtese,
                  valor: registro.valor ?? 0,
                  status: registro.status,
                  instrucoes: registro.instrucoes,
                  dataEntrada: registro.dataEntrada,
                  dataPrevista: registro.dataPrevista,
                  segmentoFaturamento: registro.segmentoFaturamento,
                }));
                // Mesma chave/etapas do Módulo TV (arrastar coluna atualiza este progresso).
                const contextoEtapas = contextoEtapasModuloOsGrupo(grupoModulo);
                const complementosOs = parseComplementosInstrucoesGrupo(
                  grupoOs.map((registro) => registro.instrucoes || "")
                );
                const etapasOs = linhaProdutoOuTransporte
                  ? []
                  : servicoTemEtapasNaTabela(
                        buscarServicoNaTabela(categoriasTabelaPreco, trabalho.tipoProtese)
                      )
                    ? contextoEtapas.etapas
                    : [];
                const colaboradoresOs = colaboradoresParaExibicaoControle(
                  complementosOs.colaboradores,
                  etapasOs
                );
                const resumoColaborador = resumoColaboradorControle(colaboradoresOs);
                return (
                <Fragment key={trabalho.id}>
                  <tr className="hover:bg-slate-50">
                    <td className="px-2 py-2">{osBadge(trabalho.numeroOs)}</td>
                    <td className="px-2 py-2">{caixaOs(trabalho)}</td>
                    <td className="px-2 py-2">{formatDate(trabalho.dataEntrada)}</td>
                    <td className="px-2 py-2">{primeiroItem?.quantidade || "1"}</td>
                    <td className="px-2 py-2">
                      <ServicoComMarcadores item={primeiroItem || {
                        id: `${trabalho.id}-principal`,
                        servico: trabalho.tipoProtese,
                        numeroDente: trabalho.dentes || "",
                        corDente: trabalho.cor || "",
                        quantidade: "1",
                        valor: trabalho.valor || 0,
                      }} />
                    </td>
                    <td className="px-2 py-2">{clienteNome(trabalho)}</td>
                    <td className="px-2 py-2">{exibirTexto(trabalho.cliente?.cro)}</td>
                    <td className="px-2 py-2">{pacienteNome(trabalho)}</td>
                    <td className="px-2 py-2">
                      {trabalho.origemEntradaLabel ||
                        rotuloOrigemEntradaDeTexto(
                          trabalho.instrucoes,
                          trabalho.observacoes
                        )}
                    </td>
                    <td
                      className="max-w-[160px] truncate px-2 py-2"
                      title={
                        resumoColaborador
                          ? t("producao.controle.colaboradoresTooltip")
                          : undefined
                      }
                    >
                      {resumoColaborador}
                    </td>
                    <td
                      className="max-w-[200px] px-2 py-2 align-top"
                      title={
                        etapasOs.length
                          ? t("producao.controle.etapasTooltip")
                          : undefined
                      }
                    >
                      <EtapasControleCelula
                        etapas={etapasOs}
                        trabalhoId={contextoEtapas.trabalhoId}
                        itemId={contextoEtapas.itemId}
                      />
                    </td>
                    <td className="px-2 py-2">
                      {(() => {
                        const nomeSetor = setorResponsavelOs(
                          grupoOs
                            .map(
                              (registro) =>
                                `${registro.instrucoes || ""}\n${registro.observacoes || ""}`
                            )
                            .join("\n"),
                          modelosEtapasOs
                        );
                        if (!nomeSetor) return "—";
                        return (
                          <span
                            className="inline-flex max-w-full truncate rounded px-2 py-0.5 text-[10px] font-medium leading-tight"
                            style={estiloBadgeSetor(nomeSetor, setoresCadastrados)}
                            title={nomeSetor}
                          >
                            {nomeSetor}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-2 py-2">
                      <CelulaSituacaoControle
                        trabalho={trabalho}
                        primeiroItem={primeiroItem}
                        onEditarStatus={() => abrirStatusRapido(trabalho)}
                        onMarcarEntregueCliente={() =>
                          void atualizarStatus(trabalho, STATUS_ENTREGUE_CLIENTE)
                        }
                      />
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex justify-center gap-1 text-slate-500">
                        <button
                          type="button"
                          onClick={() => setOsAberta(osAberta === trabalho.id ? null : trabalho.id)}
                          title={t("producao.controle.acao.verDetalhes")}
                          className="rounded p-1 hover:bg-slate-100 hover:text-primary-700"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => abrirEdicao(trabalho)}
                          title={t("producao.controle.acao.editar")}
                          className="rounded p-1 hover:bg-slate-100 hover:text-primary-700"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setImprimirOs(trabalho)}
                          title={t("producao.controle.acao.imprimir")}
                          className="rounded p-1 hover:bg-slate-100 hover:text-primary-700"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void (async () => {
                              const lancamentosAtuais = await atualizarLancamentosFatura();
                              if (bloqueiaExclusaoOsFaturada(trabalho, lancamentosAtuais)) {
                                setAvisoExclusaoOs(MENSAGEM_OS_FATURADA_NAO_EXCLUI);
                                return;
                              }
                              setOsExcluindo(trabalho);
                            })();
                          }}
                          title={t("producao.controle.acao.excluir")}
                          className="rounded p-1 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {osAberta === trabalho.id && (
                    <tr>
                      <td colSpan={14} className="bg-slate-50 p-0">
                        <AgendaOsDetalheExpandido
                          linha={linhaAgendaGrupoDeTrabalhos(trabalho, trabalhos)}
                          anexoAberto={anexoAberto}
                          onAnexoAberto={setAnexoAberto}
                          onAdicionarImagem={() => abrirEdicao(trabalho)}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
                );
              })}
              {listagem.totalItens === 0 && (
                <tr>
                  <td colSpan={14} className="px-4 py-8 text-center text-slate-400">
                    {t("producao.controle.vazioNenhumaOs")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </BarraConfigListagem>

      <ConfirmacaoExclusaoModal
        open={!!osExcluindo}
        titulo={t("producao.controle.excluirOs.titulo")}
        mensagem={t("producao.controle.excluirOs.mensagem")}
        aviso={t("producao.controle.excluirOs.aviso")}
        onClose={() => setOsExcluindo(null)}
        onConfirm={confirmarExclusaoOs}
      />

      <ConfirmacaoExclusaoModal
        open={!!avisoExclusaoOs}
        modo="alerta"
        titulo={t("producao.controle.excluirOs.titulo")}
        mensagem={avisoExclusaoOs || ""}
        onClose={() => setAvisoExclusaoOs(null)}
        onConfirm={() => setAvisoExclusaoOs(null)}
      />

      </>
      )}

      {statusEditando && !embedAgenda && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-auto rounded bg-white p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-sm font-semibold text-slate-700">
                {t("producao.controle.alteracaoRapida")}
              </h2>
              <button
                type="button"
                onClick={() => setStatusEditando(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                x
              </button>
            </div>

            <div className="space-y-3">
              <Select
                label={t("producao.controle.filtro.situacao")}
                value={statusForm.status}
                onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
              >
                {Object.entries(STATUS_TRABALHO).map(([key, value]) => (
                  <option key={key} value={key}>{labelStatusTrabalho(t, key)}</option>
                ))}
              </Select>

              <div className="grid gap-3 md:grid-cols-2">
                <Input
                  label={t("producao.controle.protocolo")}
                  value={String(statusEditando.numeroOs)}
                  readOnly
                />
                <Input
                  label={t("producao.controle.dataDisponibilidade")}
                  type="date"
                  value={statusForm.dataPrevista}
                  onChange={(e) => setStatusForm({ ...statusForm, dataPrevista: e.target.value })}
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <Input
                  label={t("producao.os.campo.prazoLaboratorio")}
                  type="date"
                  value={statusForm.dataPrevista}
                  onChange={(e) => setStatusForm({ ...statusForm, dataPrevista: e.target.value })}
                />
                <Input label={t("producao.os.campo.horaLaboratorio")} type="time" />
              </div>

              {mostrarObsInterna ? (
                <Textarea
                  label={t("producao.controle.observacoesInternasTecnicas")}
                  value={statusForm.observacoes}
                  onChange={(e) => setStatusForm({ ...statusForm, observacoes: e.target.value })}
                />
              ) : null}
              <Textarea
                label={t("producao.controle.observacoesServico")}
                value={statusForm.instrucoes}
                onChange={(e) => setStatusForm({ ...statusForm, instrucoes: e.target.value })}
              />

              <div className="space-y-2 pt-2">
                <Button className="w-full" onClick={salvarStatusRapido}>
                  {t("producao.controle.gravar")}
                </Button>
                <Button variant="outline" className="w-full" onClick={() => setStatusEditando(null)}>
                  {t("common.fechar")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editando && form && (
        <div
          className={
            embedAgenda
              ? "modal-fixed-os fixed inset-0 z-50 flex flex-col bg-white"
              : "modal-fixed-os fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 md:p-4"
          }
        >
          <div
            className={
              embedAgenda
                ? "flex h-full w-full flex-col overflow-hidden bg-white"
                : "flex max-h-[88vh] w-full max-w-[1200px] flex-col overflow-hidden rounded border border-slate-200 bg-white shadow-xl"
            }
          >
            <div className="relative shrink-0 border-b border-slate-100 px-4 py-3 text-center">
              <h1 className="text-sm font-medium text-slate-900">
                {embedAgenda
                  ? "Editar Agenda"
                  : `Editar Ordem de Serviço ${editando.numeroOs}`}
              </h1>
              <button
                type="button"
                onClick={fecharEdicaoOs}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-lg text-slate-400 hover:text-slate-700"
                aria-label="Fechar"
              >
                ×
              </button>
            </div>
            {erroModalEdicao ? (
              <div
                role="alert"
                className="shrink-0 border-b border-red-200 bg-red-50 px-4 py-2 text-xs leading-relaxed text-red-800"
              >
                {erroModalEdicao}
              </div>
            ) : null}

            <div className="min-h-0 flex-1 overflow-y-auto text-xs text-slate-700">
              <CabecalhoFormularioOs
                value={{
                  dataLancamento: form.dataLancamento,
                  numeroOs: String(editando.numeroOs),
                  osExterna: form.osExterna,
                  caixa: form.caixa,
                  casoUrgente: form.casoUrgente,
                  pacienteNome: form.pacienteNome,
                  clienteId: form.clienteId,
                  prioridadeOs: form.prioridadeOs,
                  setorOs: form.setorOs,
                  dentista: form.dentista,
                  material: form.material,
                  observacoes: form.observacoes,
                }}
                onChange={(patch) => {
                  if (patch.setorOs !== undefined) {
                    const setor = (patch.setorOs || "").trim();
                    setEtapasEdicao((prev) =>
                      prev.map((etapa) =>
                        etapa.setor === setor ? etapa : { ...etapa, setor }
                      )
                    );
                  }
                  setForm((atual) => {
                    if (!atual) return atual;
                    const next = { ...atual, ...patch };
                    if (
                      patch.dataLancamento &&
                      patch.dataLancamento !== atual.dataLancamento
                    ) {
                      const nome = nomeServicoParaPrazo([
                        next.tipoProtese,
                        ...editItems.map((item) => item.servico),
                        editando.tipoProtese,
                      ]);
                      const servicoPrazo = nome
                        ? buscarServicoNaTabela(categoriasTabelaPreco, nome)
                        : undefined;
                      if (servicoPrazo) {
                        const datas = prazosAoSelecionarServico(
                          next,
                          calcularDatasPrazoServico(
                            servicoPrazo,
                            parseBrDate(patch.dataLancamento) || new Date()
                          )
                        );
                        next.dataLaboratorio = datas.dataLaboratorio;
                        next.dataDentista = datas.dataDentista;
                        next.dataPrevista =
                          brShortToIso(datas.dataLaboratorio) || next.dataPrevista;
                      }
                    }
                    if (patch.clienteId && patch.clienteId !== atual.clienteId) {
                      const cliente = clientesCatalogo.find(
                        (item) => item.id === patch.clienteId
                      );
                      const observacoes = cliente?.observacoes;
                      next.descontoTipo = "percentual";
                      next.desconto = clienteDescontoGeralDeObservacoes(observacoes) || "0,00";
                      const nomeRep = nomeRepresentanteColaboradorCliente(
                        cliente,
                        colaboradoresOpcoes
                      );
                      if (nomeRep) {
                        setEtapasEdicao((prev) =>
                          aplicarRepresentanteEmEtapasOs(prev, nomeRep)
                        );
                        setColaboradoresEdicao((prev) =>
                          aplicarRepresentanteEmColaboradoresOs(
                            prev,
                            nomeRep,
                            undefined,
                            Boolean(next.repeticao),
                            colaboradoresOpcoes
                          )
                        );
                      }
                    }
                    return next;
                  });
                }}
                clientes={clientesCatalogo}
                anexosExistentes={anexosEdicao}
                onRemoverAnexoExistente={(anexo) => {
                  setAnexosEdicao((atuais) =>
                    atuais.filter(
                      (item) => item.url !== anexo.url || item.name !== anexo.name
                    )
                  );
                  if (anexo.url) void excluirUploadPorUrl(anexo.url);
                }}
                arquivosNovos={arquivosEdicao}
                onArquivosNovosChange={anexosUploadEdicao.definirPendentes}
                desabilitado={osFaturada}
                observacaoEditavel
              />

              <section className="grid gap-2 border-t border-slate-100 px-4 py-3 md:grid-cols-2">
                <Select
                  label="Repetição (etapa / produto / serviço)"
                  value={form.tipoRepeticaoOs}
                  onChange={(e) => {
                    const tipoRepeticaoOs = e.target.value as TipoRepeticaoOs;
                    setForm((atual) =>
                      atual
                        ? {
                            ...atual,
                            tipoRepeticaoOs,
                            repeticao:
                              tipoRepeticaoIncluiServico(tipoRepeticaoOs) || atual.repeticao,
                          }
                        : atual
                    );
                  }}
                  disabled={osFaturada}
                >
                  {OPCOES_TIPO_REPETICAO_OS.map((opcao) => (
                    <option key={opcao.value || "nenhuma"} value={opcao.value}>
                      {opcao.label}
                    </option>
                  ))}
                </Select>
                {previewRepeticaoOs ? (
                  <p className="self-end text-[11px] leading-relaxed text-amber-800">
                    Ao salvar: {previewRepeticaoOs}
                  </p>
                ) : (
                  <p className="self-end text-[11px] text-slate-400">
                    Selecione o tipo de repetição para registrar no relatório de prejuízo.
                  </p>
                )}
              </section>

              <section
                className={cn(
                  "border-t border-slate-100 bg-slate-50/50 p-4",
                  osFaturada && "relative"
                )}
              >
                {osFaturada && (
                  <div className="mb-3 rounded-sm border border-red-200 bg-red-50 px-3 py-2.5 text-[11px] leading-relaxed text-red-800">
                    <span className="mr-2 inline-flex rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      Faturado
                    </span>
                    Esta ordem de serviço já foi faturada em{" "}
                    <strong>Contas a Receber</strong>. Os serviços estão bloqueados para edição,
                    mas você ainda pode alterar <strong>observação interna</strong> e{" "}
                    <strong>comissões</strong> (colaboradores e terceirizados).
              </div>
                )}
                <div
                  className={cn(
                    "rounded border border-slate-200 bg-white p-3",
                    osFaturada && "pointer-events-none select-none opacity-55"
                  )}
                >
                  <p className="mb-3 text-center text-sm font-medium text-slate-600">
                    Serviços/Produtos Adicionados
                  </p>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={abrirAdicionarServico}
                      disabled={osFaturada}
                      className="inline-flex items-center gap-1 rounded border border-primary-400 bg-white px-3 py-1.5 text-xs font-medium text-primary-700 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Adicionar Serviço
              </button>
                    <span className="text-[11px] text-slate-600">
                      Total Serviços: {formatCurrency(totalItensEdicao)}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-[11px]">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                          <th className="px-3 py-2 text-left font-semibold uppercase">Selecionado</th>
                          <th className="px-3 py-2 text-left font-semibold uppercase">Serviço/Produto</th>
                          <th className="px-3 py-2 text-left font-semibold uppercase">Número Dente</th>
                          <th className="px-3 py-2 text-left font-semibold uppercase">Cor Dente</th>
                          <th className="px-3 py-2 text-left font-semibold uppercase">Quantidade</th>
                          <th className="px-3 py-2 text-left font-semibold uppercase">Valor</th>
                          <th className="px-3 py-2 text-center font-semibold uppercase">Opções</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {editItems.length === 0 && (
                          <tr>
                            <td colSpan={7} className="px-3 py-5 text-center text-slate-400">
                              Nenhum serviço adicionado. Clique em Adicionar Serviço ou selecione uma linha.
                            </td>
                          </tr>
                        )}
                        {editItems.map((item) => (
                          <tr
                            key={item.id}
                            onClick={() => selecionarItemEdicao(item)}
                            className={`cursor-pointer transition-colors hover:bg-slate-50 ${
                              itemSelecionadoId === item.id ? "bg-[#FFE5D4]" : ""
                            }`}
                          >
                            <td className="px-3 py-2 text-center">
                              {itemSelecionadoId === item.id ? (
                                <span className="text-sm font-semibold text-slate-600">✓</span>
                              ) : null}
                            </td>
                            <td className="px-3 py-2 text-slate-700">
                              <ServicoComMarcadores item={item} />
                            </td>
                            <td className="px-3 py-2 text-slate-600">
                              {itemUsaCamposOdontologicos(item)
                                ? exibirTexto(item.numeroDente)
                                : ""}
                            </td>
                            <td className="px-3 py-2 text-slate-600">
                              {itemUsaCamposOdontologicos(item) ? exibirTexto(item.corDente) : ""}
                            </td>
                            <td className="px-3 py-2 text-slate-600">{item.quantidade}</td>
                            <td className="px-3 py-2 text-slate-700">
                              {formatCurrency(
                                valorLiquidoItemOs(
                                  itemComDescontoRealControle(
                                    item,
                                    form?.clienteId || editando?.clienteId,
                                    clientesCatalogo,
                                    editando
                                  )
                                )
                              )}
                            </td>
                            <td className="px-3 py-2 text-center">
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  removerItemEdicao(item.id);
                                }}
                                className="rounded p-1 text-red-500 hover:bg-red-50"
                                title="Excluir serviço"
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
            </section>

              {painelEdicaoVisivel && (
              <section className="border-t border-slate-100 bg-slate-50/50 p-4">
                <div className="rounded border border-slate-200 bg-white p-4">
                  {(painelEdicaoItem === "servico" || adicionandoServico) && (
                    <>
                    <div
                      className={cn(
                        osFaturada &&
                          abaServicoEdicao !== "colaboradores" &&
                          abaServicoEdicao !== "terceiros" &&
                          "pointer-events-none select-none opacity-55"
                      )}
                    >
                    <div className="mb-3 flex flex-wrap items-center gap-3">
                      <span className="text-[11px] text-slate-500">
                        Data Lançamento:{" "}
                        <span className="font-medium text-slate-700">
                          {formatDate(editando.dataEntrada)}
                        </span>
                      </span>
                      {osFaturada && (
                        <span className="rounded bg-red-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Faturado
                        </span>
                      )}
              </div>
                    <h3 className="mb-4 text-center text-base font-medium text-slate-700">Serviço</h3>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex gap-5">
                        <label className="flex cursor-pointer flex-col items-start gap-1 text-[10px] font-medium text-slate-500">
                          <span>Urgente</span>
                          <span
                            className={`relative inline-flex h-5 w-10 items-center rounded-full transition ${
                              form.urgente ? "bg-red-700" : "bg-slate-200"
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
                        <label className="flex cursor-pointer flex-col items-start gap-1 text-[10px] font-medium text-slate-500">
                          <span>Repetição</span>
                          <span
                            className={`relative inline-flex h-5 w-10 items-center rounded-full transition ${
                              form.repeticao ? "bg-orange-300" : "bg-slate-200"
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
                      <div className="flex items-center gap-2 text-sm text-primary-700">
                        <span>Total Serviço:</span>
                        <input
                          className="w-40 rounded border border-slate-200 px-3 py-2 text-right text-slate-700"
                          value={formatCurrency(totalServicoEdicao)}
                          readOnly
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-6">
                      <Select
                        label="Categoria"
                        value={form.categoria}
                        onChange={(e) => selecionarCategoriaServicoEdicao(e.target.value)}
                        disabled={categoriasTabelaPreco.length === 0}
                      >
                        <option value="">
                          {categoriasTabelaPreco.length === 0
                            ? "Cadastre categorias na Tabela de Preços"
                            : "Selecione uma Categoria"}
                        </option>
                        {categoriasSelecionaveisNaOs(categoriasTabelaPreco).map((categoria) => (
                          <option key={categoria.id} value={categoria.nome}>
                            {categoria.nome}
                          </option>
                        ))}
                        {form.categoria &&
                          !categoriasTabelaPreco.some((c) => c.nome === form.categoria) && (
                            <option value={form.categoria}>{form.categoria}</option>
                          )}
                </Select>
                <Select
                  label="Serviço"
                        value={valorSelectServicoEdicao()}
                        onChange={(e) => selecionarServicoTabelaEdicao(e.target.value)}
                        disabled={!form.categoria}
                      >
                        <option value="">
                          {!form.categoria
                            ? "Selecione uma categoria"
                            : servicosDaCategoriaEdicao.length === 0
                              ? "Nenhum serviço nesta categoria"
                              : "Selecione um Serviço"}
                        </option>
                        {valorSelectServicoEdicao() &&
                          !servicosDaCategoriaEdicao.some(
                            (s) => s.nome === valorSelectServicoEdicao()
                          ) && (
                            <option value={valorSelectServicoEdicao()}>
                              {valorSelectServicoEdicao()}
                            </option>
                          )}
                        {servicosDaCategoriaEdicao.map((servico) => (
                          <option key={servico.id} value={servico.nome}>
                            {servico.nome}
                            {servico.tipo === "transporte" ? " (Transporte)" : ""}
                          </option>
                  ))}
                </Select>
                <QuantidadeStepperOs
                  modo={rotuloTipoCobrancaServico(tipoCobrancaEdicao)}
                  value={form.quantidade}
                  manual={quantidadeManualEdicao}
                  onChange={(quantidade) => setForm({ ...form, quantidade })}
                />
                <Input
                        label="Valor Un."
                        selectOnFocus
                  value={form.valor}
                        onChange={(e) => {
                          const valor = formatCurrencyInputControle(e.target.value);
                          const valorNumero = parseCurrencyBr(valor);
                          const descontoCliente = descontoGeralClienteControle(
                            form.clienteId,
                            clientesCatalogo,
                            editando
                          );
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
                        <label className="block text-sm font-medium text-slate-700">Desc.</label>
                        <div className="flex overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20">
                          <select
                            value={form.descontoTipo}
                            onChange={(e) => {
                              const descontoTipo = e.target.value;
                              const descontoCliente = descontoGeralClienteControle(
                                form.clienteId,
                                clientesCatalogo,
                                editando
                              );
                              const valorNumero = parseCurrencyBr(form.valor);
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
                            className="w-14 border-r border-slate-300 bg-white px-2 text-sm text-slate-600 focus:outline-none"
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
                                    ? formatCurrencyInputControle(e.target.value)
                                    : formatPercentInputControle(e.target.value),
                              })
                            }
                            placeholder={form.descontoTipo === "valor" ? "R$ 0,00" : "0,00"}
                            className="w-full px-3 py-2 text-sm outline-none"
                            {...propsInputComSelecaoAoFocar({})}
                          />
              </div>
                      </div>
                      <Select
                        label="Situação"
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                      >
                  {Object.entries(STATUS_TRABALHO).map(([key, value]) => (
                          <option key={key} value={key}>
                            {value.label}
                          </option>
                  ))}
                </Select>
                      <CampoDataBr
                        label="Prazo Laboratório"
                        value={form.dataLaboratorio}
                        onChange={(value) =>
                          setForm({
                            ...form,
                            dataLaboratorio: value,
                            dataPrevista: brShortToIso(value) || form.dataPrevista,
                          })
                        }
                      />
                <Input
                        label="Hora Laboratório"
                        type="time"
                        value={form.horaLaboratorio}
                        onChange={(e) => setForm({ ...form, horaLaboratorio: e.target.value })}
                      />
                      <CampoDataBr
                        label="Prazo Dentista"
                        value={form.dataDentista}
                        onChange={(value) => setForm({ ...form, dataDentista: value })}
                />
                <Input
                        label="Hora Dentista"
                        type="time"
                        value={form.horaDentista}
                        onChange={(e) => setForm({ ...form, horaDentista: e.target.value })}
                      />
                      <EscalaCorCamposOs
                        escala={form.escala}
                        cor={form.cor}
                        onEscalaChange={(valor) => setForm({ ...form, escala: valor })}
                        onCorChange={(valor) => setForm({ ...form, cor: valor })}
                        categoriasTabela={categoriasCompletasTabela}
                        nomeTabelaPreco={tabelaPrecoSelecionada}
                        onTabelaPrecoAlterada={recarregarTabelaPrecoControle}
                />
              </div>

              <div className="mt-5 text-center">
                <div className="mb-2 text-[11px] text-slate-500">Selecione os dentes do trabalho</div>
                      <div className="mb-3 flex justify-center gap-5 text-[11px] text-slate-600">
                        <label className="inline-flex cursor-pointer items-center gap-1.5">
                          <input
                            type="radio"
                            name="tipoDenticaoControle"
                            checked={tipoDenticao === "permanente"}
                            onChange={() => trocarTipoDenticaoEdicao("permanente")}
                            className="h-3.5 w-3.5 accent-blue-500"
                          />
                          Permanente
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-1.5">
                          <input
                            type="radio"
                            name="tipoDenticaoControle"
                            checked={tipoDenticao === "deciduos"}
                            onChange={() => trocarTipoDenticaoEdicao("deciduos")}
                            className="h-3.5 w-3.5 accent-blue-500"
                          />
                          Decíduos
                        </label>
                      </div>
                <div className="mx-auto max-w-3xl rounded bg-white px-3 py-2">
                  <div className="flex items-end justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => selecionarArcadaEdicao("sup")}
                            className="mb-1 rounded bg-slate-500 px-2 py-1 text-[11px] font-bold text-white hover:bg-primary-600"
                          >
                            SUP
                          </button>
                    <div className="flex flex-wrap justify-center gap-0.5 border-b border-dashed border-slate-300 pb-1">
                            {dentesPorDenticaoControle(tipoDenticao).superiores.map((dente) => {
                              const selected = dentesEdicao.includes(dente);
                              return (
                                <button
                          key={dente}
                                  type="button"
                                  onClick={() => toggleDenteEdicao(dente)}
                                  className={`group flex w-7 flex-col items-center gap-0.5 rounded px-0.5 py-1 transition ${
                                    selected
                                      ? "bg-emerald-500/15 text-emerald-700"
                                      : "text-slate-500 hover:bg-slate-50"
                                  }`}
                                >
                                  <ImagemDente
                                    numero={dente}
                                    tipo={tipoDenticao}
                                    selecionado={selected}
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
                            })}
                    </div>
                  </div>
                  <div className="flex items-start justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => selecionarArcadaEdicao("inf")}
                            className="mt-1 rounded bg-slate-500 px-2 py-1 text-[11px] font-bold text-white hover:bg-primary-600"
                          >
                            INF
                          </button>
                    <div className="flex flex-wrap justify-center gap-0.5 pt-1">
                            {dentesPorDenticaoControle(tipoDenticao).inferiores.map((dente) => {
                              const selected = dentesEdicao.includes(dente);
                              return (
                                <button
                          key={dente}
                                  type="button"
                                  onClick={() => toggleDenteEdicao(dente)}
                                  className={`group flex w-7 flex-col items-center gap-0.5 rounded px-0.5 py-1 transition ${
                                    selected
                                      ? "bg-emerald-500/15 text-emerald-700"
                                      : "text-slate-500 hover:bg-slate-50"
                                  }`}
                                >
                                  <ImagemDente
                                    numero={dente}
                                    tipo={tipoDenticao}
                                    selecionado={selected}
                                    className="order-2"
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
                            })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-3 text-left text-[11px] font-semibold text-emerald-600">
                        Dentes Selecionados: {renderDentesSelecionadosControle(form.dentes)}
                </div>
                      <div className="mb-5">
                        <Textarea
                          label="Observação Serviço"
                          value={form.observacaoServico}
                          onChange={(e) =>
                            setForm({ ...form, observacaoServico: e.target.value })
                          }
                          placeholder="Descreva todos os detalhes do trabalho, ajustes, material, cor, acabamento, prova, entrega..."
                          className="min-h-16"
                        />
              </div>
                    </div>
                    </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPainelEdicaoItem("servico");
                            setAbaServicoEdicao("etapas");
                          }}
                          className={classeAbaEdicao("etapas")}
                        >
                  Etapas
                </button>
                        <button
                          type="button"
                          onClick={() => setAbaServicoEdicao("produtos")}
                          className={classeAbaEdicao("produtos")}
                        >
                          {abaServicoEdicao === "produtos" ? "Produtos" : "PRODUTOS"}
                </button>
                        <button
                          type="button"
                          onClick={() => abrirAbaComissoesEdicao("colaboradores")}
                          className={classeAbaEdicao("colaboradores")}
                        >
                  Colaboradores / Comissões
                </button>
                        <button
                          type="button"
                          onClick={() => abrirAbaComissoesEdicao("terceiros")}
                          className={classeAbaEdicao("terceiros")}
                        >
                  Serviços Terceirizados / Comissões
                </button>
              </div>
                      <div
                        className={cn(
                          "mt-3 rounded border border-slate-200 p-3 text-left",
                          abaServicoEdicao === "etapas" ? "bg-white" : "bg-slate-50",
                          osFaturada &&
                            abaServicoEdicao !== "colaboradores" &&
                            abaServicoEdicao !== "terceiros" &&
                            "pointer-events-none select-none opacity-55"
                        )}
                      >
                        {abaServicoEdicao === "etapas" && (
                          <EtapasOsEditor
                            etapas={etapasEdicao}
                            onChange={(etapas) => {
                              setEtapasEdicao(etapas);
                              const setor = setorResponsavelDasEtapas(
                                etapas,
                                modelosEtapasOs
                              );
                              if (!setor) return;
                              setForm((atual) =>
                                atual && atual.setorOs !== setor
                                  ? { ...atual, setorOs: setor }
                                  : atual
                              );
                            }}
                            quantidadeDentes={dentesEdicao.length || 1}
                            dataLancamento={editando ? formatDate(editando.dataEntrada) : ""}
                            horaLaboratorio={form?.horaLaboratorio || ""}
                            desabilitado={osFaturada}
                            servico={servicoOsAtualEdicao}
                            repeticao={Boolean(form?.repeticao)}
                            indiceEtapaAtual={indiceEtapaAtualEdicao}
                            onIndiceEtapaAtualChange={setIndiceEtapaAtualEdicao}
                            exibirLinhas={exibeLinhasEtapasEdicao}
                            excetoTrabalhoId={editando.id}
                            contextoIa={{
                              paciente: form?.pacienteNome || "",
                              cliente:
                                clientesCatalogo.find((item) => item.id === form?.clienteId)
                                  ?.nome ||
                                editando.cliente?.nome ||
                                "",
                              dentista: form?.dentista || "",
                              dentes: form?.dentes || editando.dentes || "",
                              quantidadeDentes: dentesEdicao.length || 1,
                              observacoes: form?.observacoes || "",
                              casoClinico: form?.casoUrgente || "",
                              urgente: Boolean(form?.urgente),
                              repeticao: Boolean(form?.repeticao),
                              prioridade: form?.prioridadeOs || "",
                            }}
                            onAplicarPlanoIa={(plano: PlanoHorarioOs) => {
                              setForm((atual) =>
                                atual
                                  ? {
                                      ...atual,
                                      dataLaboratorio: plano.prazoLaboratorio.data,
                                      horaLaboratorio: plano.prazoLaboratorio.hora,
                                      dataDentista: plano.prazoDentista.data,
                                      horaDentista:
                                        plano.prazoDentista.hora || atual.horaDentista,
                                      dataPrevista:
                                        brShortToIso(plano.prazoLaboratorio.data) ||
                                        atual.dataPrevista,
                                    }
                                  : atual
                              );
                            }}
                          />
                        )}
                        {abaServicoEdicao === "produtos" && (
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
                                    const produto = produtosCadastro.find(
                                      (item) => item.id === e.target.value
                                    );
                                    setProdutosOs((atuais) =>
                                      atuais.map((item, i) =>
                                        i === index
                                          ? atualizarProdutoOsSelecao(item, produto, e.target.value)
                                          : item
                                      )
                                    );
                                  }}
                                >
                                  <option value="">Selecione um produto</option>
                                  {produtosCadastro.map((produto) => (
                                    <option key={produto.id} value={produto.id}>
                                      {produto.nome} - {formatCurrency(produto.valor)}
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
                                          ? atualizarProdutoOsQuantidade(item, e.target.value)
                                          : item
                                      )
                                    )
                                  }
                                />
                                <Input
                                  label="Valor"
                                  selectOnFocus
                                  value={produtoOs.valor}
                                  onChange={(e) =>
                                    setProdutosOs((atuais) =>
                                      atuais.map((item, i) =>
                                        i === index
                                          ? atualizarProdutoOsValorTotal(item, e.target.value)
                                          : item
                                      )
                                    )
                                  }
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
                                  onClick={() =>
                                    setProdutosOs((atuais) => atuais.filter((_, i) => i !== index))
                                  }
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
                                onClick={adicionarLinhaProdutoEdicao}
                                className="inline-flex w-fit items-center rounded border border-sky-400 bg-white px-3 py-1.5 text-xs font-medium text-sky-600 hover:bg-sky-50"
                              >
                                + Adicionar Campo Produto
                              </button>
                              </div>
                </div>
                        )}
                        {abaServicoEdicao === "colaboradores" && (
                          <div className="space-y-3">
                            <span className="text-sm font-semibold text-slate-800">
                              Colaboradores / Comissões
                            </span>
                            {colaboradoresEdicao.map((colaborador, index) => (
                              <div
                                key={`${colaborador.nome}-${index}`}
                                className="grid gap-3 rounded border border-slate-200 bg-white p-3 md:grid-cols-[1fr_1fr_1fr_auto]"
                              >
                                {colaboradoresOpcoes.length > 0 ? (
                                  <Select
                                    label="Colaborador"
                                    value={colaborador.nome}
                                    onChange={(e) =>
                                      selecionarColaboradorEdicao(index, e.target.value)
                                    }
                                  >
                                    <option value="">Selecione um colaborador</option>
                                    {colaborador.nome &&
                                      !colaboradorEstaExcluido({ nome: colaborador.nome }) &&
                                      !colaboradoresOpcoes.some(
                                        (c) => c.nome === colaborador.nome
                                      ) && (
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
                                ) : (
                                  <Input
                                    label="Colaborador"
                                    value={colaborador.nome}
                                    onChange={(e) =>
                                      selecionarColaboradorEdicao(index, e.target.value)
                                    }
                                    placeholder="Nome do colaborador"
                                  />
                                )}
                                <CampoValorComissaoReadonly
                                  {...exibicaoComissaoColaboradorCalculada(colaborador)}
                                />
                                  <Input
                                    label="Observação"
                                    value={colaborador.etapa}
                                    onChange={(e) =>
                                      setColaboradoresEdicao((atuais) =>
                                        atuais.map((item, i) =>
                                          i === index ? { ...item, etapa: e.target.value } : item
                                        )
                                      )
                                    }
                                    placeholder="Observação"
                                  />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setColaboradoresEdicao((atuais) =>
                                      atuais.filter((_, i) => i !== index)
                                    )
                                  }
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
                                onClick={adicionarLinhaColaboradorEdicao}
                                className="inline-flex w-fit items-center rounded border border-sky-400 bg-white px-3 py-1.5 text-xs font-medium text-sky-600 hover:bg-sky-50"
                              >
                                + Adicionar Campo Colaborador
                              </button>
                              </div>
                </div>
                        )}
                        {abaServicoEdicao === "terceiros" && (
                          <div className="space-y-3">
                            <span className="text-sm font-semibold text-slate-800">
                              Serviços Terceirizados / Comissões
                            </span>
                            {terceirizadosEdicao.map((terceiro, index) => (
                              <div
                                key={`${terceiro.nome}-${index}`}
                                className="grid gap-3 rounded border border-slate-200 bg-white p-3 md:grid-cols-[1fr_1fr_1fr_auto]"
                              >
                                {opcoesTerceirizados.length > 0 ? (
                                  <Select
                                    label="Terceirizado"
                                    value={terceiro.nome}
                                    onChange={(e) =>
                                      selecionarTerceirizadoEdicao(index, e.target.value)
                                    }
                                  >
                                    <option value="">Selecione um terceirizado</option>
                                    {terceiro.nome &&
                                      !opcoesTerceirizados.some((c) => c.nome === terceiro.nome) && (
                                        <option value={terceiro.nome}>{terceiro.nome}</option>
                                      )}
                                    {opcoesTerceirizados.map((opcao) => (
                                      <option key={opcao.id} value={opcao.nome}>
                                        {opcao.nome}
                                        {opcao.origem === "prestador"
                                          ? " - Prestador"
                                          : " - Fornecedor"}
                                      </option>
                                    ))}
                                  </Select>
                                ) : (
                                  <Input
                                    label="Terceirizado"
                                    value={terceiro.nome}
                                    onChange={(e) =>
                                      selecionarTerceirizadoEdicao(index, e.target.value)
                                    }
                                    placeholder="Nome do prestador ou fornecedor"
                                  />
                                )}
                                <Input
                                  label="Serviço"
                                  value={terceiro.servico}
                                  onChange={(e) =>
                                    setTerceirizadosEdicao((atuais) =>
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
                                  onClick={() =>
                                    setTerceirizadosEdicao((atuais) =>
                                      atuais.filter((_, i) => i !== index)
                                    )
                                  }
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
                                onClick={adicionarLinhaTerceirizadoEdicao}
                                className="inline-flex w-fit items-center rounded border border-sky-400 bg-white px-3 py-1.5 text-xs font-medium text-sky-600 hover:bg-sky-50"
                              >
                                + Adicionar Campo Terceirizado
                              </button>
                              </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {painelEdicaoItem === "produto" && !adicionandoServico && (
                    <div className="space-y-3">
                      {produtosOs.length === 0 && (
                        <button
                          type="button"
                          onClick={adicionarLinhaProdutoEdicao}
                          className="w-full rounded bg-primary-600 px-3 py-2 text-xs font-medium text-white hover:bg-primary-700"
                        >
                          + Adicionar Produto
                        </button>
                      )}
                      {produtosOs.map((produtoOs, index) => (
                        <div
                          key={`${produtoOs.produtoId}-${index}`}
                          className="grid gap-3 rounded border border-slate-200 bg-white p-3 md:grid-cols-[1.4fr_0.7fr_1fr_1fr_auto]"
                        >
                          <Select
                            label="Produto cadastrado"
                            value={produtoOs.produtoId}
                            onChange={(e) => {
                              const produto = produtosCadastro.find((item) => item.id === e.target.value);
                              setProdutosOs((atuais) =>
                                atuais.map((item, i) =>
                                  i === index
                                    ? atualizarProdutoOsSelecao(item, produto, e.target.value)
                                    : item
                                )
                              );
                            }}
                          >
                            <option value="">Selecione um produto</option>
                            {produtosCadastro.map((produto) => (
                              <option key={produto.id} value={produto.id}>
                                {produto.nome} - {formatCurrency(produto.valor)}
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
                                    ? atualizarProdutoOsQuantidade(item, e.target.value)
                                    : item
                                )
                              )
                            }
                          />
                          <Input
                            label="Valor"
                            selectOnFocus
                            value={produtoOs.valor}
                            onChange={(e) =>
                              setProdutosOs((atuais) =>
                                atuais.map((item, i) =>
                                  i === index
                                    ? atualizarProdutoOsValorTotal(item, e.target.value)
                                    : item
                                )
                              )
                            }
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
                            }}
                            className="mt-6 inline-flex h-10 items-center justify-center rounded border border-red-200 px-3 text-red-600 hover:bg-red-50"
                            title="Excluir produto"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {painelEdicaoItem === "transporte" && (
                    <div className="grid gap-3 md:grid-cols-6">
                      <div className="md:col-span-3">
                        <Input
                          label="Transporte / Frete"
                          value={form.tipoProtese}
                          onChange={(e) => setForm({ ...form, tipoProtese: e.target.value })}
                          placeholder="Ex.: Transporte: Entrega expressa"
                        />
                      </div>
                      <Input
                        label="Qtd"
                        type="number"
                        min="1"
                        value={form.quantidade}
                        onChange={(e) => setForm({ ...form, quantidade: e.target.value })}
                      />
                      <Input
                        label="Valor Un."
                        selectOnFocus
                        value={form.valor}
                        onChange={(e) =>
                          setForm({ ...form, valor: formatCurrencyInputControle(e.target.value) })
                        }
                      />
                      <Select
                        label="Situação"
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                      >
                        {Object.entries(STATUS_TRABALHO).map(([key, value]) => (
                          <option key={key} value={key}>
                            {value.label}
                          </option>
                        ))}
                      </Select>
                      <div className="md:col-span-6 flex items-center gap-2 text-sm text-primary-700">
                        <span>Total:</span>
                        <input
                          className="w-40 rounded border border-slate-200 px-3 py-2 text-right text-slate-700"
                          value={formatCurrency(totalServicoEdicao)}
                          readOnly
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={confirmarEdicaoItem}
                    disabled={osFaturada}
                    className={`mt-4 flex w-full items-center justify-center gap-2 rounded px-3 py-2 text-xs font-medium text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-50 ${
                      avisoConfirmarItem
                        ? "bg-red-600 hover:bg-red-700"
                        : "bg-emerald-500 hover:bg-emerald-600"
                    }`}
                  >
                    {avisoConfirmarItem ? <AlertTriangle className="h-4 w-4" /> : null}
                    {avisoConfirmarItem ||
                      (itemSelecionadoId
                        ? "Atualizar Item Selecionado"
                        : adicionandoServico && abaServicoEdicao === "produtos"
                          ? "+ Adicionar Produto"
                          : painelEdicaoItem === "produto"
                            ? "+ Adicionar Produto"
                            : painelEdicaoItem === "transporte"
                              ? "+ Adicionar Transporte"
                              : "+ Adicionar Serviço")}
                  </button>
            </div>
            </section>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap justify-between gap-2 border-t border-slate-100 bg-white p-4">
              <Button
                type="button"
                variant="outline"
                className="border-red-300 text-red-600 hover:bg-red-50"
                onClick={fecharEdicaoOs}
              >
                Fechar / Cancelar
              </Button>
              <Button
                type="button"
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={salvandoEdicao}
                onClick={salvarEdicao}
              >
                <Save className={cn("h-4 w-4", salvandoEdicao && "animate-spin")} />
                {salvandoEdicao
                  ? "Salvando..."
                  : osFaturada
                    ? "Gravar observação e comissões"
                    : "Gravar Alterações Ordem de Serviço"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {!embedAgenda && (
      <ImprimirOsModal
        open={!!imprimirOs}
        onClose={() => setImprimirOs(null)}
        trabalho={imprimirOs}
        multiplosSegmentos={
          imprimirOs ? osTemMultiplosItensImpressao(trabalhos, imprimirOs.numeroOs) : false
        }
      />
      )}
    </div>
  );
}
