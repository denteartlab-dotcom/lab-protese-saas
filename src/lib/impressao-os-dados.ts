import { formatDate } from "@/lib/utils";
import { idiomaFromConfig, translate } from "@/lib/i18n";
import { labelStatusTrabalho } from "@/lib/i18n/status-trabalho-i18n";
import { prisma, runWithTenantContext } from "@/lib/db";
import {
  alinharDataEntradaGrupoOs,
  dataCriacaoOriginalOs,
  garantirDatasEntradaEmpresaAlinhadas,
} from "@/lib/os-data-criacao";
import { extrairOsExterna } from "@/lib/os-externa";
import {
  segmentoEfetivoTrabalho,
  whereGrupoOs,
  type SegmentoFaturamento,
} from "@/lib/trabalho-os-segmento";
import { telefoneWhatsappCliente } from "@/lib/cliente-observacoes";
import {
  colaboradorParaImpressao,
  etapasPorServicoImpressao,
  instrucoesTextoLivre,
  parseColaboradoresInstrucoes,
  parseEtapasInstrucoes,
} from "@/lib/etapas-os-impressao";
import {
  anexarPrazosServicoPorTrabalho,
  consolidarItensImpressaoOs,
  extrairDataPrazoBr,
  extrairItensImpressaoOs,
  flagsUrgenteRepeticaoInstrucoes,
  ordenarItensImpressao,
} from "@/lib/os-itens-impressao";
import { formatarDentesParaImpressaoOs } from "@/lib/dentes-os-resumo";
import {
  garantirNomeLaboratorioParaImpressao,
} from "@/lib/lab-nome-exibicao";
import { nomeUsuarioParaImpressaoOs } from "@/lib/logs-auditoria";
import { carregarConfigLaboratorioServidor } from "@/lib/lab-config-servidor";
import { carregarConfiguracoesOsServidor } from "@/lib/configuracoes-os-servidor";
import type { ConfigLaboratorio } from "@/lib/configuracoes-lab";
import type { ConfiguracoesOs } from "@/lib/configuracoes-os";
import { resolverDataFinalizadoImpressao } from "@/lib/os-itens-impressao";

export type {
  DadosImpressaoOsPdf,
  OpcoesImpressaoOs,
} from "@/lib/impressao-os-types";
import type { DadosImpressaoOsPdf, OpcoesImpressaoOs } from "@/lib/impressao-os-types";

export type ResultadoImpressaoOs =
  | {
      ok: true;
      dados: DadosImpressaoOsPdf;
      opcoes: OpcoesImpressaoOs;
    }
  | {
      ok: false;
      titulo: string;
      detalhe: string;
      status: number;
    };

const selectTrabalhoImpressao = {
  id: true,
  empresaId: true,
  numeroOs: true,
  segmentoFaturamento: true,
  grupoOsId: true,
  tipoProtese: true,
  dentes: true,
  cor: true,
  material: true,
  escala: true,
  valor: true,
  dataEntrada: true,
  dataPrevista: true,
  dataEntrega: true,
  status: true,
  instrucoes: true,
  updatedAt: true,
  createdAt: true,
  cliente: {
    select: {
      nome: true,
      cro: true,
      telefone: true,
      celular: true,
      email: true,
      endereco: true,
      cidade: true,
      cep: true,
      observacoes: true,
    },
  },
  paciente: { select: { nome: true } },
} as const;

function empty(value?: string | null) {
  return value?.trim() || "";
}

function dateOrEmpty(value?: string | Date | null) {
  if (!value) return "";
  // Não usar toISOString() — desloca o dia em fusos como America/Sao_Paulo.
  return formatDate(value);
}

function linesFrom(instrucoes?: string | null) {
  return (instrucoes || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function lineValue(lines: string[], prefix: string) {
  return lines.find((line) => line.startsWith(prefix))?.replace(prefix, "").trim() || "";
}

function clienteNomeComAbreviacao(
  cliente: NonNullable<
    Awaited<
      ReturnType<typeof prisma.trabalho.findFirst<{ select: typeof selectTrabalhoImpressao }>>
    >
  >["cliente"]
) {
  const nome = empty(cliente?.nome);
  const abreviacao = (cliente?.observacoes || "")
    .split("\n")
    .find((line) => line.startsWith("Abreviação:"))
    ?.replace("Abreviação:", "")
    .trim();

  if (!abreviacao || nome.startsWith(`${abreviacao} `)) return nome;
  return `${abreviacao} ${nome}`;
}

export function searchFlagImpressaoOs(value: string | string[] | undefined) {
  const texto = Array.isArray(value) ? value[0] : value;
  return texto === "1" || texto === "sim" || texto === "true";
}

export function resolverOpcoesImpressaoOs(
  sp: Record<string, string | string[] | undefined>
): OpcoesImpressaoOs {
  const somenteItem = searchFlagImpressaoOs(sp.somenteItem);
  const duasVias = sp.vias === "2" || searchFlagImpressaoOs(sp.duasVias);
  const formatoBruto = String(Array.isArray(sp.formato) ? sp.formato[0] : sp.formato || "a4");
  const formato = formatoBruto === "termica58" ? "termica" : formatoBruto;
  const modeloRaw = String(Array.isArray(sp.modelo) ? sp.modelo[0] : sp.modelo || "");
  const modelosTermica = ["modelo4", "modelo5", "modelo6", "modelo7", "modelo8", "modelo9"];
  const modelo =
    formato === "etiquetas"
      ? ["slk-54x101", "2rle-36x89", "2rlh-28x89", "mrl-20x51"].includes(modeloRaw)
        ? modeloRaw
        : "slk-54x101"
      : formato === "termica"
        ? modelosTermica.includes(modeloRaw)
          ? modeloRaw
          : formatoBruto === "termica58"
            ? "modelo6"
            : "modelo4"
        : modeloRaw === "modelo3" || modeloRaw === "comprovante"
          ? "modelo3"
          : modeloRaw === "modelo2"
            ? "modelo2"
            : "modelo1";
  const segmentoParam = String(Array.isArray(sp.segmento) ? sp.segmento[0] : sp.segmento || "");

  return { somenteItem, duasVias, formato, modelo, segmentoParam };
}

function valorMonetarioSeguro(valor: number) {
  return Number.isFinite(valor) ? valor : 0;
}

function codigoErroPrisma(err: unknown) {
  if (err && typeof err === "object" && "code" in err) {
    return String((err as { code: string }).code);
  }
  return "";
}

export function mensagemErroImpressaoOs(err: unknown) {
  const prismaCode = codigoErroPrisma(err);
  if (prismaCode === "P2022") {
    return "O banco Neon está desatualizado em relação ao sistema. No servidor, na pasta do projeto, execute: npx prisma db push (com DATABASE_URL do Neon no .env).";
  }
  if (prismaCode === "P1001" || prismaCode === "P1017") {
    return "Não foi possível conectar ao banco de dados (Neon). Verifique DATABASE_URL no servidor e tente novamente.";
  }
  if (err instanceof Error) {
    const msg = err.message.trim();
    if (/plain objects|cannot be passed to client components/i.test(msg)) {
      return "Erro ao montar os dados da OS para impressão. Atualize a página (Ctrl+F5) e tente novamente.";
    }
    if (process.env.NODE_ENV === "development") return msg;
    if (msg.length > 0 && msg.length <= 160) return msg;
  }
  return "Não foi possível gerar a requisição. Verifique a conexão com o banco (Neon) e faça um novo deploy no servidor.";
}

function sanitizarItensImpressao(itens: ReturnType<typeof extrairItensImpressaoOs>) {
  return itens.map((item) => ({
    ...item,
    unitario: valorMonetarioSeguro(item.unitario),
  }));
}

/** Garante JSON seguro para o cliente (sem Date, NaN ou undefined). */
export function sanitizarDadosPdfOs<T>(valor: T): T {
  return JSON.parse(
    JSON.stringify(valor, (_chave, item) => {
      if (typeof item === "number" && !Number.isFinite(item)) return 0;
      if (item === undefined) return null;
      return item;
    })
  ) as T;
}

export async function carregarDadosImpressaoOs(params: {
  id: string;
  empresaId: string;
  sp: Record<string, string | string[] | undefined>;
}): Promise<ResultadoImpressaoOs> {
  // Página RSC chama direto com session.empresaId — garante tenant no RLS.
  return runWithTenantContext(params.empresaId, () =>
    carregarDadosImpressaoOsInterno(params)
  );
}

async function carregarDadosImpressaoOsInterno({
  id,
  empresaId,
  sp,
}: {
  id: string;
  empresaId: string;
  sp: Record<string, string | string[] | undefined>;
}): Promise<ResultadoImpressaoOs> {
  const opcoes = resolverOpcoesImpressaoOs(sp);
  const { somenteItem, segmentoParam } = opcoes;

  try {
    await garantirDatasEntradaEmpresaAlinhadas(prisma, empresaId);
  } catch (err) {
    console.warn("[impressao-os] alinhar datas da empresa", err);
  }

  let t: Awaited<
    ReturnType<typeof prisma.trabalho.findFirst<{ select: typeof selectTrabalhoImpressao }>>
  > = null;

  try {
    t = await prisma.trabalho.findFirst({
      where: { id, empresaId },
      select: selectTrabalhoImpressao,
    });
  } catch (err) {
    console.error("imprimir: findFirst", { id, empresaId, err });
    throw err;
  }

  if (!t) {
    return {
      ok: false,
      titulo: "OS não encontrada ou removida.",
      detalhe: "Volte para o Controle de Produção e abra uma OS existente.",
      status: 404,
    };
  }

  type TrabalhoComRelacoes = NonNullable<typeof t>;

  let grupo: TrabalhoComRelacoes[] = [t];
  try {
    grupo = await prisma.trabalho.findMany({
      where: { empresaId, ...whereGrupoOs(t) },
      orderBy: { segmentoFaturamento: "asc" },
      select: selectTrabalhoImpressao,
    });
  } catch (err) {
    console.error("imprimir: grupo OS", { id, empresaId, err });
    grupo = [t];
  }

  const instrucoesGrupo = somenteItem
    ? [t.instrucoes]
    : grupo.length > 0
      ? grupo.map((row) => row.instrucoes)
      : [t.instrucoes];
  const valorGrupo = somenteItem
    ? valorMonetarioSeguro(t.valor)
    : grupo.length > 0
      ? grupo.reduce((sum, row) => sum + valorMonetarioSeguro(row.valor), 0)
      : valorMonetarioSeguro(t.valor);
  const trabalhoServico =
    grupo.find((row) => (row.segmentoFaturamento || "servico") === "servico") || t;

  // Cabeçalho "Data:" = criação original; alinha segmentos desalinhados (todas as OS).
  let dataEntradaOriginal = dataCriacaoOriginalOs(grupo, t);
  try {
    dataEntradaOriginal = await alinharDataEntradaGrupoOs(prisma, grupo);
  } catch (err) {
    console.warn("[impressao-os] alinhar dataEntrada do grupo", err);
  }

  const segmentoSomenteItem: SegmentoFaturamento | null = somenteItem
    ? segmentoParam === "servico" ||
      segmentoParam === "produto" ||
      segmentoParam === "transporte"
      ? segmentoParam
      : segmentoEfetivoTrabalho(t)
    : null;

  const textoInstrucoesGrupo = instrucoesGrupo.filter(Boolean).join("\n");
  const linhas = linesFrom(textoInstrucoesGrupo);
  const prazoLaboratorio = extrairDataPrazoBr(lineValue(linhas, "Data laboratório:"));
  const prazoDentista = extrairDataPrazoBr(lineValue(linhas, "Data dentista:"));
  const statusServico = trabalhoServico.status;

  const escalaPadrao = trabalhoServico.escala ?? t.escala;

  const configLabRaw = await carregarConfigLaboratorioServidor(t.empresaId);
  const configLab = garantirNomeLaboratorioParaImpressao(configLabRaw);
  const configuracoesOs = await carregarConfiguracoesOsServidor(t.empresaId);

  const idsGrupo = grupo.map((row) => row.id);
  const logUsuarioOs = await prisma.logAuditoria.findFirst({
    where: {
      empresaId: t.empresaId,
      categoria: "os",
      tipoAlteracao: { in: ["inclusao", "alteracao"] },
      OR: [
        { numeroOs: t.numeroOs },
        ...(idsGrupo.length > 0 ? [{ trabalhoId: { in: idsGrupo } }] : []),
      ],
    },
    orderBy: { dataAlteracao: "desc" },
    select: { usuarioId: true, usuarioNome: true },
  });
  const usuarioCriou =
    (
      await nomeUsuarioParaImpressaoOs({
        usuarioIdLog: logUsuarioOs?.usuarioId,
        usuarioNomeLog: logUsuarioOs?.usuarioNome,
      })
    ).trim() || "";

  const locale = idiomaFromConfig(configLab);
  const tStatus = (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) =>
    translate(locale, key, params);

  let itens = somenteItem
    ? extrairItensImpressaoOs(
        [t.instrucoes],
        {
          tipoProtese: t.tipoProtese,
          dentes: t.dentes,
          cor: t.cor,
          escala: escalaPadrao,
          valor: valorMonetarioSeguro(t.valor),
        },
        {},
        segmentoSomenteItem
      )
    : consolidarItensImpressaoOs(
        ordenarItensImpressao(
          grupo.flatMap((row) =>
            extrairItensImpressaoOs(
              [row.instrucoes],
              {
                tipoProtese: row.tipoProtese,
                dentes: row.dentes,
                cor: row.cor,
                escala: row.escala ?? escalaPadrao,
                valor: valorMonetarioSeguro(row.valor),
              },
              {},
              segmentoSomenteItem
            )
          )
        )
      );

  itens = anexarPrazosServicoPorTrabalho(
    itens,
    grupo,
    (status) => labelStatusTrabalho(tStatus, status)
  );

  itens = sanitizarItensImpressao(itens);

  const prazoLinhaServico =
    segmentoSomenteItem && segmentoSomenteItem !== "servico"
      ? ""
      : itens.find((item) => item.tipo === "servico")?.notasAbaixo?.[0] || "";
  const materiais = lineValue(linhas, "Material enviado:") || empty(t.material);
  const caixa = lineValue(linhas, "Caixa:");
  const osExterna = extrairOsExterna(textoInstrucoesGrupo);
  const chavePed = lineValue(linhas, "Chave Ped:") || lineValue(linhas, "Chave ped:");
  const colaborador = colaboradorParaImpressao(textoInstrucoesGrupo);
  const dentistaNome =
    lineValue(linhas, "Dentista:") || lineValue(linhas, "Dentista convidado:");
  const observacoesUsuario = somenteItem
    ? instrucoesTextoLivre(t.instrucoes)
    : instrucoesTextoLivre(trabalhoServico.instrucoes);
  const cliente = t.cliente || {
    nome: "",
    cro: "",
    telefone: "",
    celular: "",
    email: "",
    endereco: "",
    cidade: "",
    cep: "",
    observacoes: "",
  };
  const paciente = t.paciente || { nome: "" };
  const nomeCliente = clienteNomeComAbreviacao(cliente);
  const { urgente, repeticao } = flagsUrgenteRepeticaoInstrucoes(
    instrucoesGrupo,
    segmentoSomenteItem
  );

  const etapasPorServico = somenteItem
    ? segmentoEfetivoTrabalho(t) === "servico"
      ? etapasPorServicoImpressao([t], segmentoEfetivoTrabalho)
      : []
    : etapasPorServicoImpressao(grupo, segmentoEfetivoTrabalho);

  const dados = sanitizarDadosPdfOs({
    numeroOs: t.numeroOs,
    usuarioCriou,
    dataEntrada: dateOrEmpty(dataEntradaOriginal),
    status: labelStatusTrabalho(tStatus, t.status),
    cliente: nomeCliente,
    dentista: empty(dentistaNome) || empty(cliente.cro),
    paciente: empty(paciente.nome),
    caixa,
    telefones: telefoneWhatsappCliente(cliente),
    email: empty(cliente.email),
    endereco: [cliente.endereco, cliente.cidade].filter(Boolean).join(" - "),
    cep: empty(cliente.cep),
    valor: valorMonetarioSeguro(valorGrupo),
    prazo: dateOrEmpty(trabalhoServico.dataPrevista),
    prazoLaboratorio,
    prazoDentista,
    materiais,
    observacoes: observacoesUsuario,
    prazoLinhaServico,
    osExterna,
    chavePed,
    finalizado: resolverDataFinalizadoImpressao({
      status: trabalhoServico.status,
      dataEntrega: trabalhoServico.dataEntrega,
      updatedAt: trabalhoServico.updatedAt,
    }),
    colaborador,
    colaboradoresLista: parseColaboradoresInstrucoes(textoInstrucoesGrupo),
    etapasLista: parseEtapasInstrucoes(textoInstrucoesGrupo),
    etapasPorServico,
    etapas: lineValue(linhas, "Etapas:"),
    urgente,
    repeticao,
    producao: labelStatusTrabalho(tStatus, statusServico),
    pecas: formatarDentesParaImpressaoOs(t.dentes || "") || empty(t.dentes),
    obsFicha: "",
    itens,
    configLaboratorio: sanitizarDadosPdfOs(configLab),
    configuracoesOs: sanitizarDadosPdfOs(configuracoesOs),
  });

  return { ok: true, dados, opcoes };
}
