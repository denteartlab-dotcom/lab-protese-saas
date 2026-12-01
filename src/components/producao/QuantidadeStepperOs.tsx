"use client";

import { quantidadeNumericaOs } from "@/lib/tipo-cobranca-servico";

/** Quantidade da OS no formato − valor +, com o rótulo do tipo de cobrança. */
export function QuantidadeStepperOs({
  label,
  value,
  manual,
  onChange,
}: {
  label: string;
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
      <div className="flex min-h-5 items-end justify-center text-center text-[11px] font-medium leading-tight text-slate-500 dark:text-slate-400">
        {label}
      </div>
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
    </div>
  );
}
