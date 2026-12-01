import { urlImagemDente } from "@/lib/dentes-imagens";
import { cn } from "@/lib/utils";

type Props = {
  numero: string;
  tipo: "permanente" | "deciduos";
  className?: string;
};

/** Desenho do dente em public/dentes (ou public/dentes-deciduos). */
export function ImagemDente({ numero, tipo, className }: Props) {
  const url = urlImagemDente(numero, tipo);
  return (
    <span
      role="img"
      aria-label={`Dente ${numero}`}
      className={cn("odontograma-dente", className)}
      style={{ backgroundImage: `url("${url}")` }}
    />
  );
}
