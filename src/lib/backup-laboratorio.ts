import { mkdir, writeFile } from "fs/promises";
import path from "path";
import type { Prisma } from "@prisma/client";
import { executarComTenant } from "@/lib/db";
import type { PrismaAppClient } from "@/lib/prisma-tenant";
import { resolverDadosUploadImport, UPLOADS_ZIP_PREFIX } from "@/lib/backup-zip";
import { chaveJsonStoreTenant } from "@/lib/json-store-tenant";
import { uploadUsaBancoDados } from "@/lib/upload-arquivo-server";
import {
  caminhoPastaUploads,
  garantirPastasUploadEmpresa,
  normalizarSlugPastaUploads,
} from "@/lib/uploads-armazenamento-server";

/** Cliente Prisma da app (com extensão RLS). */
type PrismaDb = PrismaAppClient;

export const BACKUP_FORMAT_VERSION = 2;
export const BACKUP_APP_ID = "lab-protese-saas";

export type BackupLaboratorioPayload = {
  version: typeof BACKUP_FORMAT_VERSION;
  exportedAt: string;
  app: typeof BACKUP_APP_ID;
  empresaId: string;
  empresaSlug: string;
  empresaNome: string;
  data: Record<string, unknown[]>;
};

const TABELAS_IMPORTACAO = [
  "CobrancaAsaas",
  "NfseEmissao",
  "MovimentacaoConta",
  "ExtratoMovimentacao",
  "Lancamento",
  "HistoricoEtapa",
  "Trabalho",
  "Paciente",
  "Orcamento",
  "LogAuditoria",
  "ArquivoUpload",
  "ContaBancaria",
  "Cliente",
  "Produto",
  "JsonStore",
  "SequenciaNumerica",
  "User",
] as const;

function serializarValor(valor: unknown): unknown {
  if (valor instanceof Date) return valor.toISOString();
  if (typeof valor === "bigint") return valor.toString();
  if (Array.isArray(valor)) return valor.map(serializarValor);
  if (valor !== null && typeof valor === "object") {
    return Object.fromEntries(
      Object.entries(valor as Record<string, unknown>).map(([k, v]) => [
        k,
        serializarValor(v),
      ])
    );
  }
  return valor;
}

function normalizarLinhaImport(row: Record<string, unknown>) {
  const out: Record<string, unknown> = { ...row };
  for (const [k, v] of Object.entries(out)) {
    if (v === null || v === undefined) continue;
    if (typeof v === "boolean") continue;
    if (
      typeof v === "string" &&
      /^(createdAt|updatedAt|data|excluidoEm|nascimento|dataEntrada|dataPrevista|dataEntrega|dataAlteracao|dataResposta|dataEntrada|dataSaida)$/.test(
        k
      ) &&
      /^\d{4}-\d{2}-\d{2}/.test(v)
    ) {
      out[k] = new Date(v.includes("T") ? v : `${v.replace(" ", "T")}Z`);
    }
  }
  return out;
}

async function carregarEmpresaBackup(
  prisma: Prisma.TransactionClient,
  empresaId: string
) {
  const empresa = await prisma.empresa.findUnique({
    where: { id: empresaId },
    select: { id: true, slug: true, nome: true, status: true },
  });
  if (!empresa) throw new Error("EMPRESA_NAO_ENCONTRADA");
  return empresa;
}

export async function exportarBackupEmpresa(
  _prisma: PrismaDb,
  empresaId: string
): Promise<BackupLaboratorioPayload> {
  // Uma transação só: cada consulta separada reabria o RLS e o envio ao Drive
  // ficava minutos parado antes de começar.
  return executarComTenant(
    empresaId,
    (tx) => montarBackupEmpresa(tx, empresaId),
    { maxWait: 15_000, timeout: 300_000 }
  );
}

async function montarBackupEmpresa(
  prisma: Prisma.TransactionClient,
  empresaId: string
): Promise<BackupLaboratorioPayload> {
  const empresa = await carregarEmpresaBackup(prisma, empresaId);
  const prefixoTenant = `t:${empresaId}:`;

  const users = await prisma.user.findMany({ where: { empresaId } });
  const sequencias = await prisma.sequenciaNumerica.findMany({ where: { empresaId } });
  const jsonStore = await prisma.jsonStore.findMany({
    where: { key: { startsWith: prefixoTenant } },
  });
  const produtos = await prisma.produto.findMany({ where: { empresaId } });
  const clientes = await prisma.cliente.findMany({ where: { empresaId } });
  const trabalhos = await prisma.trabalho.findMany({ where: { empresaId } });
  const lancamentos = await prisma.lancamento.findMany({ where: { empresaId } });
  const orcamentos = await prisma.orcamento.findMany({ where: { empresaId } });
  const uploads = await prisma.arquivoUpload.findMany({
    where: { empresaId },
    select: {
      id: true,
      empresaId: true,
      pasta: true,
      nome: true,
      mimeType: true,
      tamanho: true,
      storage: true,
      remotePath: true,
      criadoEm: true,
    },
  });
  const contas = await prisma.contaBancaria.findMany({ where: { empresaId } });

  const clienteIds = clientes.map((c) => c.id);
  const lancamentoIds = lancamentos.map((l) => l.id);
  const contaIds = contas.map((c) => c.id);

  const pacientes = clienteIds.length
    ? await prisma.paciente.findMany({ where: { clienteId: { in: clienteIds } } })
    : [];
  const nfse = await prisma.nfseEmissao.findMany({ where: { empresaId } });
  const cobrancas = lancamentoIds.length
    ? await prisma.cobrancaAsaas.findMany({
        where: { lancamentoId: { in: lancamentoIds } },
      })
    : [];
  const logs = await prisma.logAuditoria.findMany({ where: { empresaId } });
  const historico = await prisma.historicoEtapa.findMany({ where: { empresaId } });
  const movimentacoes = contaIds.length
    ? await prisma.movimentacaoConta.findMany({
        where: { contaId: { in: contaIds } },
      })
    : [];
  const extratos = contaIds.length
    ? await prisma.extratoMovimentacao.findMany({
        where: { contaId: { in: contaIds } },
      })
    : [];

  const idsUploadNoBanco = uploads
    .filter((arquivo) => {
      const storage = arquivo.storage || "database";
      return storage === "database" && !arquivo.remotePath;
    })
    .map((arquivo) => arquivo.id);
  const dadosPorUpload = new Map<string, Buffer>();
  for (let i = 0; i < idsUploadNoBanco.length; i += 20) {
    const lote = idsUploadNoBanco.slice(i, i + 20);
    const linhas = await prisma.arquivoUpload.findMany({
      where: { empresaId, id: { in: lote } },
      select: { id: true, dados: true },
    });
    for (const linha of linhas) {
      if (linha.dados && linha.dados.length > 0) {
        dadosPorUpload.set(linha.id, Buffer.from(linha.dados));
      }
    }
  }

  const data: Record<string, unknown[]> = {
    Empresa: [empresa],
    User: users,
    SequenciaNumerica: sequencias,
    JsonStore: jsonStore,
    Produto: produtos,
    Cliente: clientes,
    Paciente: pacientes,
    Trabalho: trabalhos,
    Lancamento: lancamentos,
    NfseEmissao: nfse,
    CobrancaAsaas: cobrancas,
    LogAuditoria: logs,
    Orcamento: orcamentos,
    ArquivoUpload: uploads.map((a) => {
      const dados = dadosPorUpload.get(a.id);
      return {
        ...a,
        dados: dados && dados.length > 0 ? dados.toString("base64") : "",
        storage: a.storage || (dados?.length ? "database" : "gdrive"),
        remotePath: a.remotePath ?? null,
      };
    }),
    ContaBancaria: contas,
    MovimentacaoConta: movimentacoes,
    ExtratoMovimentacao: extratos,
    HistoricoEtapa: historico,
  };

  const serializado = Object.fromEntries(
    Object.entries(data).map(([tabela, linhas]) => [
      tabela,
      linhas.map((linha) => serializarValor(linha) as Record<string, unknown>),
    ])
  );

  return {
    version: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    app: BACKUP_APP_ID,
    empresaId: empresa.id,
    empresaSlug: empresa.slug,
    empresaNome: empresa.nome,
    data: serializado,
  };
}

/** @deprecated Use exportarBackupEmpresa */
export async function exportarBackupLaboratorio(
  prisma: PrismaDb,
  empresaId: string
) {
  return exportarBackupEmpresa(prisma, empresaId);
}

export function validarBackupLaboratorio(
  body: unknown
): BackupLaboratorioPayload | null {
  if (!body || typeof body !== "object") return null;
  const b = body as BackupLaboratorioPayload;
  if (b.version !== BACKUP_FORMAT_VERSION) return null;
  if (b.app !== BACKUP_APP_ID) return null;
  if (!b.empresaId || typeof b.empresaId !== "string") return null;
  if (!b.data || typeof b.data !== "object") return null;
  return b;
}

export function backupPertenceAEmpresa(
  backup: BackupLaboratorioPayload,
  empresaId: string
) {
  return backup.empresaId === empresaId;
}

async function excluirDadosEmpresa(prisma: PrismaDb, empresaId: string) {
  const prefixoTenant = `t:${empresaId}:`;

  const [lancamentos, clientes, contas] = await Promise.all([
    prisma.lancamento.findMany({
      where: { empresaId },
      select: { id: true },
    }),
    prisma.cliente.findMany({
      where: { empresaId },
      select: { id: true },
    }),
    prisma.contaBancaria.findMany({
      where: { empresaId },
      select: { id: true },
    }),
  ]);

  const lancamentoIds = lancamentos.map((l) => l.id);
  const clienteIds = clientes.map((c) => c.id);
  const contaIds = contas.map((c) => c.id);

  if (lancamentoIds.length) {
    await prisma.cobrancaAsaas.deleteMany({
      where: { lancamentoId: { in: lancamentoIds } },
    });
  }

  await prisma.nfseEmissao.deleteMany({ where: { empresaId } });
  await prisma.historicoEtapa.deleteMany({ where: { empresaId } });
  await prisma.logAuditoria.deleteMany({ where: { empresaId } });

  await prisma.lancamento.deleteMany({ where: { empresaId } });

  await prisma.trabalho.deleteMany({ where: { empresaId } });

  if (clienteIds.length) {
    await prisma.paciente.deleteMany({
      where: { clienteId: { in: clienteIds } },
    });
  }

  await prisma.orcamento.deleteMany({ where: { empresaId } });

  if (contaIds.length) {
    await prisma.movimentacaoConta.deleteMany({
      where: { contaId: { in: contaIds } },
    });
    await prisma.extratoMovimentacao.deleteMany({
      where: { contaId: { in: contaIds } },
    });
  }

  await prisma.arquivoUpload.deleteMany({ where: { empresaId } });
  await prisma.contaBancaria.deleteMany({ where: { empresaId } });
  await prisma.cliente.deleteMany({ where: { empresaId } });
  await prisma.produto.deleteMany({ where: { empresaId } });

  const chavesTenant = await prisma.jsonStore.findMany({
    where: { key: { startsWith: prefixoTenant } },
    select: { key: true },
  });
  if (chavesTenant.length) {
    await prisma.jsonStore.deleteMany({
      where: { key: { in: chavesTenant.map((k) => k.key) } },
    });
  }

  await prisma.sequenciaNumerica.deleteMany({ where: { empresaId } });
  await prisma.user.deleteMany({ where: { empresaId } });
}

async function inserirLinhas(
  prisma: PrismaDb,
  tabela: string,
  linhas: unknown[],
  uploadsZip?: Map<string, Buffer>
) {
  for (const raw of linhas) {
    if (!raw || typeof raw !== "object") continue;
    const row = normalizarLinhaImport(raw as Record<string, unknown>);

    switch (tabela) {
      case "User":
        await prisma.user.create({ data: row as never });
        break;
      case "SequenciaNumerica":
        await prisma.sequenciaNumerica.create({ data: row as never });
        break;
      case "JsonStore":
        await prisma.jsonStore.create({ data: row as never });
        break;
      case "Produto":
        await prisma.produto.create({ data: row as never });
        break;
      case "Cliente":
        await prisma.cliente.create({ data: row as never });
        break;
      case "Paciente":
        await prisma.paciente.create({ data: row as never });
        break;
      case "Trabalho":
        await prisma.trabalho.create({ data: row as never });
        break;
      case "Lancamento":
        await prisma.lancamento.create({ data: row as never });
        break;
      case "NfseEmissao":
        await prisma.nfseEmissao.create({ data: row as never });
        break;
      case "CobrancaAsaas":
        await prisma.cobrancaAsaas.create({ data: row as never });
        break;
      case "LogAuditoria":
        await prisma.logAuditoria.create({ data: row as never });
        break;
      case "Orcamento":
        await prisma.orcamento.create({ data: row as never });
        break;
      case "ArquivoUpload": {
        const dadosZip = uploadsZip?.size
          ? resolverDadosUploadImport(row, uploadsZip)
          : null;
        const dadosB64 = row.dados;
        const dados =
          dadosZip && dadosZip.length > 0
            ? dadosZip
            : typeof dadosB64 === "string" && dadosB64.length > 0
              ? Buffer.from(dadosB64, "base64")
              : null;
        const { dados: _d, ...resto } = row;
        const storage =
          typeof resto.storage === "string" && resto.storage.trim()
            ? String(resto.storage)
            : dados && dados.length > 0
              ? "database"
              : "gdrive";
        await prisma.arquivoUpload.create({
          data: {
            ...resto,
            storage,
            remotePath:
              typeof resto.remotePath === "string" ? resto.remotePath : null,
            dados: storage === "database" ? dados ?? Buffer.alloc(0) : null,
          } as never,
        });
        break;
      }
      case "ContaBancaria":
        await prisma.contaBancaria.create({ data: row as never });
        break;
      case "MovimentacaoConta":
        await prisma.movimentacaoConta.create({ data: row as never });
        break;
      case "ExtratoMovimentacao":
        await prisma.extratoMovimentacao.create({ data: row as never });
        break;
      case "HistoricoEtapa":
        await prisma.historicoEtapa.create({ data: row as never });
        break;
    }
  }
}

export function aplicarExclusaoDreNoBackup(
  backup: BackupLaboratorioPayload
): BackupLaboratorioPayload {
  const lancamentos = backup.data.Lancamento;
  if (!Array.isArray(lancamentos)) return backup;
  const filtrados = lancamentos.filter((linha) => {
    if (!linha || typeof linha !== "object") return true;
    return (linha as { status?: string }).status !== "pago";
  });
  return {
    ...backup,
    data: {
      ...backup.data,
      Lancamento: filtrados,
    },
  };
}

export type OpcoesImportBackup = {
  /** Não restaura lançamentos pagos (dados que alimentam a D.R.E.). */
  excluirDre?: boolean;
  /** Arquivos da pasta uploads/ dentro de um backup .zip */
  uploadsZip?: Map<string, Buffer>;
  empresaSlug?: string;
};

async function restaurarUploadsDiscoDoZip(
  empresaSlug: string,
  uploads: Map<string, Buffer>
) {
  if (uploadUsaBancoDados() || uploads.size === 0) return;

  const slug = normalizarSlugPastaUploads(empresaSlug);
  await garantirPastasUploadEmpresa(slug);
  const base = caminhoPastaUploads(slug);

  for (const [zipPath, buffer] of uploads) {
    if (!zipPath.startsWith(UPLOADS_ZIP_PREFIX) || buffer.length === 0) continue;
    const relative = zipPath.slice(UPLOADS_ZIP_PREFIX.length);
    const dest = path.join(base, relative);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, buffer);
  }
}

export type ResultadoImportBackup = {
  contagens: Record<string, number>;
};

export async function importarBackupEmpresa(
  prisma: PrismaDb,
  backup: BackupLaboratorioPayload,
  empresaId: string,
  opts: OpcoesImportBackup = {}
): Promise<ResultadoImportBackup> {
  if (!backupPertenceAEmpresa(backup, empresaId)) {
    throw new Error("BACKUP_OUTRA_EMPRESA");
  }

  const payload = opts.excluirDre ? aplicarExclusaoDreNoBackup(backup) : backup;
  const contagens: Record<string, number> = {};

  await prisma.$transaction(
    async (tx) => {
      const db = tx as unknown as PrismaDb;
      await excluirDadosEmpresa(db, empresaId);

      for (const tabela of TABELAS_IMPORTACAO) {
        const linhas = payload.data[tabela];
        if (!Array.isArray(linhas)) {
          contagens[tabela] = 0;
          continue;
        }
        await inserirLinhas(db, tabela, linhas, opts.uploadsZip);
        contagens[tabela] = linhas.length;
      }
    },
    { maxWait: 15_000, timeout: 120_000 }
  );

  if (opts.empresaSlug) {
    await restaurarUploadsDiscoDoZip(opts.empresaSlug, opts.uploadsZip ?? new Map());
  }

  return { contagens };
}

/** @deprecated Use importarBackupEmpresa */
export async function importarBackupLaboratorio(
  prisma: PrismaDb,
  backup: BackupLaboratorioPayload,
  empresaId: string
) {
  return importarBackupEmpresa(prisma, backup, empresaId);
}

export { chaveJsonStoreTenant };
