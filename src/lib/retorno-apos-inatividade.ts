const RETORNO_APOS_INATIVIDADE_KEY = "labProteseRetornoAposInatividade";

/** Só caminhos internos do app. Evita mandar o login para um site externo. */
export function caminhoRetornoSeguro(valor: string | null | undefined): string {
  if (!valor) return "";
  let texto = valor.trim();
  if (!texto) return "";
  try {
    texto = decodeURIComponent(texto);
  } catch {
    return "";
  }
  if (!texto.startsWith("/") || texto.startsWith("//") || texto.includes("\\")) return "";
  if (texto.includes("://") || texto.includes("@")) return "";

  const semHash = texto.split("#")[0] || "";
  const base = semHash.split("?")[0] || "";
  const permitido =
    base === "/app" ||
    base.startsWith("/app/") ||
    (base.startsWith("/admin-master/") && !base.startsWith("/admin-master/login"));
  if (!permitido) return "";
  return texto;
}

export function guardarRetornoAposInatividade(caminho: string) {
  if (typeof window === "undefined") return;
  const seguro = caminhoRetornoSeguro(caminho);
  if (!seguro) return;
  try {
    window.localStorage.setItem(RETORNO_APOS_INATIVIDADE_KEY, seguro);
  } catch {
    /* armazenamento bloqueado */
  }
}

export function lerRetornoAposInatividade(): string {
  if (typeof window === "undefined") return "";
  try {
    return caminhoRetornoSeguro(window.localStorage.getItem(RETORNO_APOS_INATIVIDADE_KEY));
  } catch {
    return "";
  }
}

export function limparRetornoAposInatividade() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RETORNO_APOS_INATIVIDADE_KEY);
  } catch {
    /* ignore */
  }
}

export function caminhoAtualParaRetorno(): string {
  if (typeof window === "undefined") return "";
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}
