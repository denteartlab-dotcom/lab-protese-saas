import { NextResponse } from "next/server";
import { z } from "zod";
import { modoUploadStorage, faltamCredenciaisGoogleDrive } from "@/lib/upload-arquivo-server";
import {
  googleDriveUploadsRemote,
  uploadUsaGoogleDrive,
} from "@/lib/upload-google-drive-storage";
import { googleDriveUploadsConfigurado } from "@/lib/google-drive-uploads";
import { reagendarBackupAutomaticoEmpresa } from "@/lib/backup-automatico";
import {
  backupAutomaticoHabilitadoNoServidor,
  fusoBackupAutomatico,
  nomeArquivoBackupAutomatico,
} from "@/lib/backup-automatico-servidor";
import {
  calcularProximoBackupEm,
  carregarConfigBackupAutomatico,
  formatarDataBackup,
  formatarHorarioFixoBackupAutomatico,
  salvarConfigBackupAutomatico,
  type BackupAutomaticoConfig,
} from "@/lib/backup-automatico-config";
import {
  caminhoDriveEmpresa,
  garantirPastaDriveEmpresa,
  statusGoogleDriveBackup,
  textoStatusUploadDrive,
} from "@/lib/backup-google-drive";
import { exigirProprietario } from "@/lib/exigir-proprietario";
import { runWithTenantContext } from "@/lib/db";

export const dynamic = "force-dynamic";

const schemaSalvar = z.object({
  ativo: z.boolean(),
  diaSemana: z.number().int().min(0).max(6).nullable(),
});

function hospedagemVercel() {
  return process.env.VERCEL === "1";
}

function formatarProximoBackup(
  config: Awaited<ReturnType<typeof carregarConfigBackupAutomatico>>,
  fuso: string
) {
  if (!config.ativo) return null;

  let proximoEm = config.proximoBackupEm;
  if (!proximoEm) {
    proximoEm = calcularProximoBackupEm(config, fuso);
  }

  const formatado = formatarDataBackup(proximoEm, fuso);
  if (formatado) return formatado;

  if (!proximoEm) return null;
  try {
    return new Date(proximoEm).toLocaleString("pt-BR", {
      timeZone: fuso,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return null;
  }
}

type MontarStatusOpcoes = {
  /** Config já salva/carregada — evita nova leitura no store. */
  config?: BackupAutomaticoConfig;
  /**
   * Modo rápido para o PUT: não varre pasta de uploads nem lista todos os JSON.
   * Suficiente para refletir ativo/dia/próximo backup na UI.
   */
  leve?: boolean;
};

async function montarStatus(
  empresaId: string,
  slug: string,
  nome: string,
  opcoes?: MontarStatusOpcoes
) {
  const fuso = fusoBackupAutomatico();
  let config = opcoes?.config ?? (await carregarConfigBackupAutomatico(empresaId));
  const leve = opcoes?.leve === true;
  const statusDrive = statusGoogleDriveBackup();
  const caminhoEmpresa = caminhoDriveEmpresa(slug, nome);
  let pastaDriveErro: string | null = null;

  if (!leve) {
    const pastaDrive = await garantirPastaDriveEmpresa({
      empresaId,
      slug,
      nome,
    });
    if (pastaDrive.ok) {
      config = await carregarConfigBackupAutomatico(empresaId);
    } else if (pastaDrive.erro && pastaDrive.erro !== "desativado") {
      pastaDriveErro = pastaDrive.erro;
      console.warn("[backup/automatico] pasta Drive:", pastaDrive.erro);
    }
  }

  const padraoNomeArquivo = nomeArquivoBackupAutomatico(new Date(), fuso);
  const ultimoCaminho =
    config.ultimoUploadDriveArquivo || config.ultimoArquivo || null;
  const ultimoArquivoNome = ultimoCaminho
    ? ultimoCaminho.split("/").pop() || ultimoCaminho
    : null;
  const arquivoExiste = Boolean(ultimoCaminho);

  return {
    config,
    empresaSlug: slug,
    empresaNome: nome,
    servidorHabilitado: backupAutomaticoHabilitadoNoServidor(),
    hospedagemVercel: hospedagemVercel(),
    agendadorInternoAtivo: !hospedagemVercel() && backupAutomaticoHabilitadoNoServidor(),
    pastaPadrao: caminhoEmpresa,
    pastaUploads: `${caminhoEmpresa.replace(/\/backups$/, "")}/uploads`,
    uploadsArquivos: 0,
    onedriveSyncHabilitado: false,
    uploadStorage: modoUploadStorage(),
    onedriveUploadsAtivo: false,
    gdriveUploadsAtivo: uploadUsaGoogleDrive(),
    onedriveUploadsRemote: null,
    gdriveUploadsRemote: uploadUsaGoogleDrive() ? googleDriveUploadsRemote() : null,
    onedriveGraphConfigurado: false,
    gdriveConfigurado: googleDriveUploadsConfigurado(),
    onedriveFaltandoCredenciais: [],
    gdriveFaltandoCredenciais: uploadUsaGoogleDrive()
      ? []
      : faltamCredenciaisGoogleDrive(),
    horarioFixo: formatarHorarioFixoBackupAutomatico(),
    padraoNomeArquivo,
    arquivoPadrao: `${caminhoEmpresa}/${padraoNomeArquivo}`,
    ultimoArquivoNome,
    arquivoExiste,
    fusoHorario: fuso,
    ultimoBackupFormatado: formatarDataBackup(config.ultimoBackupEm, fuso),
    proximoBackupFormatado: formatarProximoBackup(config, fuso),
    googleDrive: {
      ...statusDrive,
      statusUpload: textoStatusUploadDrive(config, fuso),
      pastaEmpresa: config.pastaDriveNome ?? null,
      caminhoEmpresa,
      pastaErro: pastaDriveErro,
    },
  };
}

export async function GET() {
  const auth = await exigirProprietario();
  if (auth.erro) return auth.erro;

  try {
    // Abrir a página não pode criar pasta no Drive: isso segurava o card
    // de backup automático por vários segundos. A pasta é garantida ao salvar
    // ou quando o backup roda.
    return NextResponse.json(
      await montarStatus(
        auth.session!.empresaId,
        auth.session!.empresaSlug,
        auth.session!.empresaNome,
        { leve: true }
      )
    );
  } catch (erro) {
    console.error("[backup/automatico GET]", erro);
    return NextResponse.json(
      { error: "Não foi possível carregar o agendamento." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const auth = await exigirProprietario();
  if (auth.erro) return auth.erro;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const parsed = schemaSalvar.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  try {
    const empresaId = auth.session!.empresaId;
    const slug = auth.session!.empresaSlug;
    const nome = auth.session!.empresaNome;
    const config = await salvarConfigBackupAutomatico(empresaId, parsed.data);
    // Só esta empresa — reagendar todas as ativas deixava o botão Salvar lento.
    await reagendarBackupAutomaticoEmpresa(
      { id: empresaId, slug, nome },
      config
    );

    // Criar a pasta no Drive aqui travava o Salvar (e o pedido caía por timeout).
    // A pasta é criada em segundo plano e de novo quando o backup roda.
    if (config.ativo) {
      void runWithTenantContext(empresaId, () =>
        garantirPastaDriveEmpresa({ empresaId, slug, nome })
      ).catch((erro) => {
        console.warn("[backup/automatico] pasta Drive em segundo plano:", erro);
      });
    }

    return NextResponse.json(
      await montarStatus(empresaId, slug, nome, { config, leve: true })
    );
  } catch (erro) {
    console.error("[backup/automatico PUT]", erro);
    return NextResponse.json(
      { error: "Não foi possível salvar o agendamento." },
      { status: 500 }
    );
  }
}
