/** Listas da sessão: a troca de módulo abre com o último resultado e só busca de novo se estiver velho. */

const TTL_PADRAO_MS = 25_000;

type Entrada = { em: number; dados: unknown };

const memoria = new Map<string, Entrada>();
const emVoo = new Map<string, Promise<unknown>>();

export function invalidarCacheSessao(prefixo: string) {
  for (const chave of memoria.keys()) {
    if (chave.startsWith(prefixo)) memoria.delete(chave);
  }
}

function fresco(chave: string, ttlMs: number) {
  const item = memoria.get(chave);
  return Boolean(item && Date.now() - item.em <= ttlMs);
}

/**
 * Aplica o que já está em memória na hora.
 * Se a lista ainda vale, não chama a rede. Se estiver velha ou vazia, busca e aplica de novo.
 */
export async function carregarJsonCache<T>(
  url: string,
  aplicar: (dados: T) => void,
  opcoes?: { forcar?: boolean; ttlMs?: number }
): Promise<void> {
  const ttlMs = opcoes?.ttlMs ?? TTL_PADRAO_MS;
  const guardado = memoria.get(url);
  if (guardado) aplicar(guardado.dados as T);
  if (!opcoes?.forcar && fresco(url, ttlMs) && guardado) return;

  const existente = emVoo.get(url);
  if (existente) {
    const dados = (await existente) as T;
    aplicar(dados);
    return;
  }

  const pedido = (async () => {
    const res = await fetch(url, { cache: "no-store", credentials: "same-origin" });
    if (!res.ok) throw new Error(String(res.status));
    const dados = (await res.json()) as T;
    memoria.set(url, { em: Date.now(), dados });
    return dados;
  })();

  emVoo.set(url, pedido);
  try {
    const dados = (await pedido) as T;
    aplicar(dados);
  } finally {
    if (emVoo.get(url) === pedido) emVoo.delete(url);
  }
}
