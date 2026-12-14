"use client";

import dynamic from "next/dynamic";

const Painel = dynamic(() => import("./painel"), { ssr: false });

export default function Pagina() {
  return <Painel />;
}
