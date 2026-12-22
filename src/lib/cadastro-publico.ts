/**
 * Cadastro público de novos laboratórios.
 * false = /cadastro e a API pública ficam fechados.
 * O caminho privado abaixo continua aberto para quem souber o link.
 */
export const CADASTRO_PUBLICO_ABERTO = false;

/** Link secreto de cadastro. Não publicar no login nem na home. */
export const CADASTRO_PRIVADO_CAMINHO = "/fcy1o2js8l4rmqx9vdwk";
export const CADASTRO_PRIVADO_COOKIE = "lab-protese-cadastro-acesso";
export const CADASTRO_PRIVADO_TOKEN = "fcy1o2js8l4rmqx9vdwk";

export function cadastroPublicoAberto() {
  return CADASTRO_PUBLICO_ABERTO;
}

export function caminhoCadastroPrivado(pathname: string) {
  return (
    pathname === CADASTRO_PRIVADO_CAMINHO ||
    pathname.startsWith(`${CADASTRO_PRIVADO_CAMINHO}/`)
  );
}

export function cookieCadastroPrivadoValido(cookieHeader: string | null) {
  if (!cookieHeader) return false;
  for (const parte of cookieHeader.split(";")) {
    const [chave, ...resto] = parte.trim().split("=");
    if (chave === CADASTRO_PRIVADO_COOKIE && resto.join("=") === CADASTRO_PRIVADO_TOKEN) {
      return true;
    }
  }
  return false;
}

export function cadastroPermitidoNaRequisicao(cookieHeader: string | null) {
  return cadastroPublicoAberto() || cookieCadastroPrivadoValido(cookieHeader);
}
