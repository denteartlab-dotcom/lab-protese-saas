import {
  normalizarOsModelo1Layout,
  type OsModelo1Layout,
} from "@/lib/os-modelo1-layout";
import {
  normalizarOsModelo2Layout,
  type OsModelo2Layout,
} from "@/lib/os-modelo2-layout";
import {
  normalizarOsModelo3Layout,
  type OsModelo3Layout,
} from "@/lib/os-modelo3-layout";
import {
  normalizarOsModelo4Layout,
  type OsModelo4Layout,
} from "@/lib/os-modelo4-layout";
import {
  normalizarOsModelo5Layout,
  type OsModelo5Layout,
} from "@/lib/os-modelo5-layout";
import { mesclarConfigAposBusca } from "@/lib/mesclar-config-servidor";
import {
  persistirArmazenamentoImediato,
  readStorage,
  writeStorage,
} from "@/lib/persisted-storage";

export const CONFIG_OS_STORAGE_KEY = "labProteseConfiguracoesOs";
export const CONFIG_OS_ATUALIZADA_EVENT = "lab-config-os-atualizada";

/** Migração única: modelos A4 1–3 sem moldura até o usuário marcar “Bordas”. */
const MIGRATION_BORDA_DESLIGADA_KEY = "labProteseOsBordaDesligada_v3";

function desligarBordaModelosA4(cfg: ConfiguracoesOs): ConfiguracoesOs {
  return {
    ...cfg,
    layoutModelo1: { ...cfg.layoutModelo1, exibirBordas: false },
    layoutModelo2: { ...cfg.layoutModelo2, exibirBordas: false },
    layoutModelo3: { ...cfg.layoutModelo3, exibirBordas: false },
  };
}

/** Aplica padrão sem borda nos modelos 1, 2 e 3 (uma vez por navegador). */
export function aplicarMigracaoBordaDesligadaModelos123(
  cfg: ConfiguracoesOs
): { config: ConfiguracoesOs; alterou: boolean } {
  if (typeof window === "undefined") {
    return { config: cfg, alterou: false };
  }
  if (readStorage<string | null>(MIGRATION_BORDA_DESLIGADA_KEY, null) === "1") {
    return { config: cfg, alterou: false };
  }
  writeStorage(MIGRATION_BORDA_DESLIGADA_KEY, "1");
  return { config: desligarBordaModelosA4(cfg), alterou: true };
}

export type ModeloOsId =
  | "modelo1"
  | "modelo2"
  | "modelo3"
  | "modelo4"
  | "modelo5"
  | "modelo6"
  | "modelo7"
  | "modelo8"
  | "modelo9";

export type FormatoImpressaoModeloOs = "a4" | "termica";

export const MODELOS_OS_IDS: ModeloOsId[] = [
  "modelo1",
  "modelo2",
  "modelo3",
  "modelo4",
  "modelo5",
  "modelo6",
  "modelo7",
  "modelo8",
  "modelo9",
];

export const MODELOS_OS: Array<{ id: ModeloOsId; nome: string }> = [
  { id: "modelo1", nome: "Modelo 1 - (Produção)" },
  { id: "modelo2", nome: "Modelo 2 - (Produção)" },
  { id: "modelo3", nome: "Modelo 3 - (Comprovante de Entrega)" },
  {
    id: "modelo4",
    nome: "Modelo 4 - (Impressora térmica 80mm - Epson T20)",
  },
  {
    id: "modelo5",
    nome: "Modelo 5 - (Comprovante de Entrega - Impressora térmica 80mm - Epson T20)",
  },
  {
    id: "modelo6",
    nome: "Modelo 6 - (Impressora térmica 58mm)",
  },
  {
    id: "modelo7",
    nome: "Modelo 7 - (Comprovante de Entrega - Impressora térmica 58mm)",
  },
  {
    id: "modelo8",
    nome: "Modelo 8 - (Impressora térmica 48mm)",
  },
  {
    id: "modelo9",
    nome: "Modelo 9 - (Comprovante de Entrega - Impressora térmica 48mm)",
  },
];

export const ROTAS_MODELO_OS: Record<ModeloOsId, string> = {
  modelo1: "/app/configuracoes/os/modelo1",
  modelo2: "/app/configuracoes/os/modelo2",
  modelo3: "/app/configuracoes/os/modelo3",
  modelo4: "/app/configuracoes/os/modelo4",
  modelo5: "/app/configuracoes/os/modelo5",
  modelo6: "/app/configuracoes/os/modelo6",
  modelo7: "/app/configuracoes/os/modelo7",
  modelo8: "/app/configuracoes/os/modelo8",
  modelo9: "/app/configuracoes/os/modelo9",
};

export type ConfiguracoesOs = {
  modeloPadrao: ModeloOsId;
  duasVias: Record<ModeloOsId, boolean>;
  layoutModelo1: OsModelo1Layout;
  layoutModelo2: OsModelo2Layout;
  layoutModelo3: OsModelo3Layout;
  layoutModelo4: OsModelo4Layout;
  layoutModelo5: OsModelo5Layout;
  layoutModelo6: OsModelo4Layout;
  layoutModelo7: OsModelo5Layout;
  layoutModelo8: OsModelo4Layout;
  layoutModelo9: OsModelo5Layout;
};

export const CONFIG_OS_PADRAO: ConfiguracoesOs = {
  modeloPadrao: "modelo1",
  duasVias: {
    modelo1: false,
    modelo2: false,
    modelo3: false,
    modelo4: false,
    modelo5: false,
    modelo6: false,
    modelo7: false,
    modelo8: false,
    modelo9: false,
  },
  layoutModelo1: normalizarOsModelo1Layout(null),
  layoutModelo2: normalizarOsModelo2Layout(null),
  layoutModelo3: normalizarOsModelo3Layout(null),
  layoutModelo4: normalizarOsModelo4Layout(null),
  layoutModelo5: normalizarOsModelo5Layout(null),
  layoutModelo6: normalizarOsModelo4Layout(null),
  layoutModelo7: normalizarOsModelo5Layout(null),
  layoutModelo8: normalizarOsModelo4Layout(null),
  layoutModelo9: normalizarOsModelo5Layout(null),
};

const MODELOS_TERMICOS = new Set<ModeloOsId>([
  "modelo4",
  "modelo5",
  "modelo6",
  "modelo7",
  "modelo8",
  "modelo9",
]);

export function formatoPorModeloOs(id: ModeloOsId): FormatoImpressaoModeloOs {
  return MODELOS_TERMICOS.has(id) ? "termica" : "a4";
}

/** Largura da bobina do modelo térmico. Os demais modelos não usam folha térmica. */
export function larguraMmPorModeloOs(id: string) {
  if (id === "modelo4" || id === "modelo5") return 80;
  if (id === "modelo6" || id === "modelo7") return 58;
  if (id === "modelo8" || id === "modelo9") return 48;
  return 80;
}

export function nomeModeloOs(id: ModeloOsId): string {
  return MODELOS_OS.find((m) => m.id === id)?.nome ?? id;
}

/** Modelos disponíveis no modal de impressão para o formato escolhido. */
export function modelosOsPorFormato(formato: FormatoImpressaoModeloOs): ModeloOsId[] {
  return MODELOS_OS_IDS.filter((id) => formatoPorModeloOs(id) === formato);
}

/** Modelo padrão da config, ou o primeiro do formato se o padrão for de outro formato. */
export function modeloPadraoParaFormato(
  cfg: ConfiguracoesOs,
  formato: FormatoImpressaoModeloOs
): ModeloOsId {
  const lista = modelosOsPorFormato(formato);
  if (lista.includes(cfg.modeloPadrao)) return cfg.modeloPadrao;
  return lista[0] ?? cfg.modeloPadrao;
}

export function normalizarConfiguracoesOs(
  valor?: Partial<ConfiguracoesOs> | null
): ConfiguracoesOs {
  if (!valor || typeof valor !== "object") {
    return {
      modeloPadrao: CONFIG_OS_PADRAO.modeloPadrao,
      duasVias: { ...CONFIG_OS_PADRAO.duasVias },
      layoutModelo1: normalizarOsModelo1Layout(null),
      layoutModelo2: normalizarOsModelo2Layout(null),
      layoutModelo3: normalizarOsModelo3Layout(null),
      layoutModelo4: normalizarOsModelo4Layout(null),
      layoutModelo5: normalizarOsModelo5Layout(null),
      layoutModelo6: normalizarOsModelo4Layout(null),
      layoutModelo7: normalizarOsModelo5Layout(null),
      layoutModelo8: normalizarOsModelo4Layout(null),
      layoutModelo9: normalizarOsModelo5Layout(null),
    };
  }

  const modeloPadrao = MODELOS_OS_IDS.includes(valor.modeloPadrao as ModeloOsId)
    ? (valor.modeloPadrao as ModeloOsId)
    : CONFIG_OS_PADRAO.modeloPadrao;

  const duasVias = { ...CONFIG_OS_PADRAO.duasVias };
  if (valor.duasVias && typeof valor.duasVias === "object") {
    for (const id of MODELOS_OS_IDS) {
      duasVias[id] = Boolean(valor.duasVias[id]);
    }
  }

  return {
    modeloPadrao,
    duasVias,
    layoutModelo1: normalizarOsModelo1Layout(valor.layoutModelo1),
    layoutModelo2: normalizarOsModelo2Layout(valor.layoutModelo2),
    layoutModelo3: normalizarOsModelo3Layout(valor.layoutModelo3),
    layoutModelo4: normalizarOsModelo4Layout(valor.layoutModelo4),
    layoutModelo5: normalizarOsModelo5Layout(valor.layoutModelo5),
    layoutModelo6: normalizarOsModelo4Layout(valor.layoutModelo6),
    layoutModelo7: normalizarOsModelo5Layout(valor.layoutModelo7),
    layoutModelo8: normalizarOsModelo4Layout(valor.layoutModelo8),
    layoutModelo9: normalizarOsModelo5Layout(valor.layoutModelo9),
  };
}

export function carregarLayoutModelo9(): OsModelo5Layout {
  return carregarConfiguracoesOs().layoutModelo9;
}

export function carregarLayoutModelo8(): OsModelo4Layout {
  return carregarConfiguracoesOs().layoutModelo8;
}

export function carregarLayoutModelo7(): OsModelo5Layout {
  return carregarConfiguracoesOs().layoutModelo7;
}

export function carregarLayoutModelo6(): OsModelo4Layout {
  return carregarConfiguracoesOs().layoutModelo6;
}

export function carregarLayoutModelo5(): OsModelo5Layout {
  return carregarConfiguracoesOs().layoutModelo5;
}

export function carregarLayoutModelo4(): OsModelo4Layout {
  return carregarConfiguracoesOs().layoutModelo4;
}

export function carregarLayoutModelo3(): OsModelo3Layout {
  return carregarConfiguracoesOs().layoutModelo3;
}

export function carregarLayoutModelo2(): OsModelo2Layout {
  return carregarConfiguracoesOs().layoutModelo2;
}

export function carregarLayoutModelo1(): OsModelo1Layout {
  return carregarConfiguracoesOs().layoutModelo1;
}

function lerConfigOsSalva(): Partial<ConfiguracoesOs> | null {
  if (typeof window === "undefined") return null;
  try {
    const salvo = readStorage<Partial<ConfiguracoesOs> | null>(CONFIG_OS_STORAGE_KEY, null);
    if (!salvo || typeof salvo !== "object") return null;
    return salvo;
  } catch {
    return null;
  }
}

function lerConfigOsDoStorage(): ConfiguracoesOs {
  return normalizarConfiguracoesOs(lerConfigOsSalva());
}

export function carregarConfiguracoesOs(): ConfiguracoesOs {
  if (typeof window === "undefined") return normalizarConfiguracoesOs(null);
  const base = lerConfigOsDoStorage();
  const { config, alterou } = aplicarMigracaoBordaDesligadaModelos123(base);
  if (alterou) {
    writeStorage(CONFIG_OS_STORAGE_KEY, config);
    void persistirConfiguracoesOsServidor(config).catch(() => undefined);
  }
  return config;
}

export function salvarConfiguracoesOs(config: ConfiguracoesOs): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const normalizado = normalizarConfiguracoesOs(config);
  writeStorage(CONFIG_OS_STORAGE_KEY, normalizado);
  window.dispatchEvent(new Event(CONFIG_OS_ATUALIZADA_EVENT));
  return persistirArmazenamentoImediato(CONFIG_OS_STORAGE_KEY, normalizado);
}

/**
 * Lê a config salva no servidor, sem cache de memória.
 * Null quando a rede falha — o chamador fica com o que já tem.
 */
export async function lerConfiguracoesOsDoServidor(): Promise<ConfiguracoesOs | null> {
  try {
    const localAntes = lerConfigOsSalva();
    const res = await fetch(
      `/api/json-store/${encodeURIComponent(CONFIG_OS_STORAGE_KEY)}?fresco=1`,
      { cache: "no-store", credentials: "same-origin" }
    );
    if (!res.ok) return null;
    const remoto = (await res.json()) as Partial<ConfiguracoesOs> | null;
    if (!remoto || typeof remoto !== "object" || Array.isArray(remoto)) return null;
    const mesclado = normalizarConfiguracoesOs(
      mesclarConfigAposBusca(remoto, localAntes, lerConfigOsSalva())
    );
    const { config, alterou } = aplicarMigracaoBordaDesligadaModelos123(mesclado);
    void salvarConfiguracoesOs(config).catch(() => undefined);
    if (alterou) {
      await persistirConfiguracoesOsServidor(config).catch(() => undefined);
    }
    return config;
  } catch {
    return null;
  }
}

export async function sincronizarConfiguracoesOsDoServidor(): Promise<ConfiguracoesOs> {
  const atualizada = await lerConfiguracoesOsDoServidor();
  if (!atualizada) return carregarConfiguracoesOs();
  return atualizada;
}

export async function persistirConfiguracoesOsServidor(
  config: ConfiguracoesOs
): Promise<void> {
  const payload = normalizarConfiguracoesOs(config);
  const res = await fetch(
    `/api/json-store/${encodeURIComponent(CONFIG_OS_STORAGE_KEY)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      credentials: "same-origin",
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      typeof err?.error === "string" ? err.error : "Não foi possível gravar no servidor."
    );
  }
}
