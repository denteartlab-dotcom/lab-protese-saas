import { registrarUploadDriveBackupAutomatico } from "@/lib/backup-automatico-config";
import { atualizarJob } from "@/lib/jobs/store";
import {
  schemaJobBackupServidor,
  type ProgressoBackupJob,
} from "@/lib/backup-job-schema";
import { executarBackupNoServidor } from "@/lib/backup-runner-servidor";
import type { ContextoExecucaoJob } from "@/lib/jobs/types";

export async function manipularJobBackupServidor(ctx: ContextoExecucaoJob) {
  const payload = schemaJobBackupServidor.parse(ctx.payload);

  const reportar = async (progresso: ProgressoBackupJob) => {
    await ctx.reportarProgresso(progresso.percentual);
    await atualizarJob(ctx.jobId, { resultado: progresso });
  };

  let resultado: Awaited<ReturnType<typeof executarBackupNoServidor>>;
  try {
    resultado = await executarBackupNoServidor(
      ctx.empresaId,
      payload.empresaSlug,
      payload.empresaNome,
      reportar
    );
  } catch (erro) {
    const mensagem =
      erro instanceof Error && erro.message.trim()
        ? erro.message.trim()
        : "Não foi possível enviar o backup para o Google Drive.";
    await registrarUploadDriveBackupAutomatico(ctx.empresaId, {
      ultimoUploadDriveErro: mensagem,
    }).catch(() => undefined);
    throw erro;
  }

  const pastaDrive = resultado.drive?.caminhoDrive ?? resultado.destino;

  return {
    fase: "finalizado" as const,
    percentual: 100,
    destino: resultado.destino,
    exportedAt: resultado.exportedAt,
    uploadsArquivos: resultado.uploadsArquivos,
    pastaUploads: pastaDrive,
    pastaPadrao: pastaDrive,
    onedrive: resultado.onedrive,
    drive: resultado.drive,
  };
}
