type Carregador = () => Promise<unknown>;

const PAINEIS: { rota: string; carregar: Carregador }[] = [
  { rota: "/app/producao/controle", carregar: () => import("@/app/app/producao/controle/painel") },
  { rota: "/app/producao/os", carregar: () => import("@/app/app/producao/os/painel") },
  { rota: "/app/producao/agenda", carregar: () => import("@/app/app/producao/agenda/painel") },
  { rota: "/app/financeiro", carregar: () => import("@/app/app/financeiro/painel") },
  { rota: "/app/clientes", carregar: () => import("@/app/app/clientes/painel") },
  { rota: "/app/produtos", carregar: () => import("@/app/app/produtos/painel") },
  { rota: "/app/cadastros/tabela-precos", carregar: () => import("@/app/app/cadastros/tabela-precos/painel") },
  { rota: "/app/cadastros/colaboradores", carregar: () => import("@/app/app/cadastros/colaboradores/painel") },
];

let iniciado = false;

/**
 * Baixa e interpreta o JavaScript de cada módulo com a página já aberta,
 * um por vez, para o clique seguinte não esperar a primeira compilação.
 */
export function precarregarPaineis(podeVer: (rota: string) => boolean) {
  if (iniciado || typeof window === "undefined") return;
  iniciado = true;
  const fila = PAINEIS.filter((item) => podeVer(item.rota));
  let indice = 0;

  function proximo() {
    if (indice >= fila.length) return;
    const item = fila[indice];
    indice += 1;
    const baixar = () => {
      void item.carregar().finally(() => {
        window.setTimeout(proximo, 220);
      });
    };
    const ocioso = window.requestIdleCallback;
    if (typeof ocioso === "function") {
      ocioso(() => baixar(), { timeout: 1800 });
    } else {
      window.setTimeout(baixar, 280);
    }
  }

  window.setTimeout(proximo, 900);
}
