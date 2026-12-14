import {
  CONFIG_LAB_PADRAO,
  CONFIG_LAB_STORAGE_KEY,
  prepararConfigParaSalvar,
  type ConfigLaboratorio,
} from "@/lib/configuracoes-lab";
import { normalizarConfigLaboratorio } from "@/lib/configuracoes-lab-parse";
import { garantirNomeLaboratorioParaImpressao } from "@/lib/lab-nome-exibicao";
import { lerJsonStoreTenant } from "@/lib/json-store-tenant";
import { prisma, runWithTenantContext } from "@/lib/db";
import { cache } from "react";
import { aplicarFusoDoPaisLaboratorio } from "@/lib/timezone";

function configLaboratorioPadrao(): ConfigLaboratorio {
  return { ...CONFIG_LAB_PADRAO, tipoPessoa: "Jurídica" };
}

function emBuildProducaoNext() {
  return process.env.NEXT_PHASE === "phase-production-build";
}

const CACHE_LAB_MS = 20_000;
const cacheLab = new Map<string, { expira: number; valor: ConfigLaboratorio }>();

function lembrarConfigLab(empresaId: string, valor: ConfigLaboratorio) {
  cacheLab.set(empresaId, { expira: Date.now() + CACHE_LAB_MS, valor });
  return valor;
}

/**
 * Leitura da config do laboratório (cache por request no RSC).
 * Sem empresaId: sempre padrão vazio — nunca lê o JsonStore global legado,
 * que vazava logo de outro laboratório para contas novas.
 */
export const carregarConfigLaboratorioServidor = cache(
  async function carregarConfigLaboratorioServidor(
    empresaId?: string
  ): Promise<ConfigLaboratorio> {
  if (emBuildProducaoNext()) {
    const padrao = configLaboratorioPadrao();
    aplicarFusoDoPaisLaboratorio(padrao.pais);
    return padrao;
  }

  if (!empresaId?.trim()) {
    const padrao = configLaboratorioPadrao();
    aplicarFusoDoPaisLaboratorio(padrao.pais);
    return padrao;
  }

  const id = empresaId.trim();
  const salvo = cacheLab.get(id);
  if (salvo && salvo.expira > Date.now()) return salvo.valor;

  try {
    // Garante tenant no Postgres (lab_app + RLS) mesmo quando o chamador esqueceu.
    const [parsed, empresa] = await runWithTenantContext(empresaId, () =>
      Promise.all([
        lerJsonStoreTenant<Partial<ConfigLaboratorio>>(empresaId, CONFIG_LAB_STORAGE_KEY),
        prisma.empresa.findUnique({
          where: { id: empresaId },
          select: { nome: true },
        }),
      ])
    );
    if (parsed) {
      const config = normalizarConfigLaboratorio(parsed);
      const pronto = prepararConfigParaSalvar(
        garantirNomeLaboratorioParaImpressao({
          ...config,
          logoDataUrl: config.logoDataUrl?.trim() || "",
        })
      );
      aplicarFusoDoPaisLaboratorio(pronto.pais);
      return lembrarConfigLab(id, pronto);
    }
    if (empresa?.nome?.trim()) {
      const pronto = garantirNomeLaboratorioParaImpressao({
        ...configLaboratorioPadrao(),
        nomeLaboratorio: empresa.nome.trim(),
        logoDataUrl: "",
      });
      aplicarFusoDoPaisLaboratorio(pronto.pais);
      return lembrarConfigLab(id, pronto);
    }
    const padrao = configLaboratorioPadrao();
    aplicarFusoDoPaisLaboratorio(padrao.pais);
    return lembrarConfigLab(id, padrao);
  } catch (err) {
    console.warn(
      "[lab-config] usando padrão (banco indisponível):",
      err instanceof Error ? err.message : err
    );
    return configLaboratorioPadrao();
  }
  }
);
