"use client";

import { quantidadeNumericaOs } from "@/lib/tipo-cobranca-servico";

/** Quantidade da OS: rótulo Qtd e o tipo de cobrança em azul, como na referência. */
export function QuantidadeStepperOs({
  modo,
  value,
  manual,
  onChange,
}: {
  modo: string;
  value: string;
  manual: boolean;
  onChange: (quantidade: string) => void;
}) {
  const atual = quantidadeNumericaOs(value);
  const exibicao = value.trim() === "" && !manual ? "0" : String(atual);

  function ajustar(delta: number) {
    if (!manual) return;
    const proxima = Math.max(1, atual + delta);
    onChange(String(proxima));
  }

  return (
    <div className="space-y-1">
      <div className="block text-sm font-medium text-slate-700 dark:text-slate-300">Qtd</div>
      <div className="flex h-10 items-center rounded-lg border border-slate-300 bg-white shadow-sm dark:border-slate-600 dark:bg-slate-950">
        <button
          type="button"
          onClick={() => ajustar(-1)}
          disabled={!manual || atual <= 1}
          className="flex h-full w-8 items-center justify-center text-lg leading-none text-slate-500 hover:text-slate-800 disabled:cursor-default disabled:opacity-40 dark:text-slate-300 dark:hover:text-white"
          aria-label="Diminuir quantidade"
        >
          −
        </button>
        <span className="min-w-0 flex-1 text-center text-sm font-medium tabular-nums text-slate-800 dark:text-slate-100">
          {exibicao}
        </span>
        <button
          type="button"
          onClick={() => ajustar(1)}
          disabled={!manual}
          className="flex h-full w-8 items-center justify-center text-lg leading-none text-slate-500 hover:text-slate-800 disabled:cursor-default disabled:opacity-40 dark:text-slate-300 dark:hover:text-white"
          aria-label="Aumentar quantidade"
        >
          +
        </button>
      </div>
      <div className="rounded-md bg-[#2b6cb0]/10 px-1.5 py-0.5 text-center text-[11px] font-semibold leading-tight text-[#2b6cb0] dark:bg-sky-400/15 dark:text-sky-300">
        {modo}
      </div>
    </div>
  );
}
