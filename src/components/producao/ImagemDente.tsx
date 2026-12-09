import { urlImagemDente } from "@/lib/dentes-imagens";
import { cn } from "@/lib/utils";

type Props = {
  numero: string;
  tipo: "permanente" | "deciduos";
  selecionado?: boolean;
  className?: string;
};

/** Desenho do dente empacotado no build. O bitmap e grande o bastante para o Chrome pintar mesmo com o zoom da pagina. */
export function ImagemDente({ numero, tipo, selecionado, className }: Props) {
  const url = urlImagemDente(numero, tipo);
  return (
    <span
      role="img"
      aria-label={`Dente ${numero}`}
      className={cn("odontograma-dente", selecionado && "is-selecionado", className)}
    >
      <img src={url} alt="" width={64} height={96} draggable={false} />
    </span>
  );
}
