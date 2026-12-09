/** PNGs do odontograma empacotados no build, para o desenho nao depender de um endereco que falhe. */
import dente11 from "../../public/dentes/dente-11.png";
import dente12 from "../../public/dentes/dente-12.png";
import dente13 from "../../public/dentes/dente-13.png";
import dente14 from "../../public/dentes/dente-14.png";
import dente15 from "../../public/dentes/dente-15.png";
import dente16 from "../../public/dentes/dente-16.png";
import dente17 from "../../public/dentes/dente-17.png";
import dente18 from "../../public/dentes/dente-18.png";
import dente21 from "../../public/dentes/dente-21.png";
import dente22 from "../../public/dentes/dente-22.png";
import dente23 from "../../public/dentes/dente-23.png";
import dente24 from "../../public/dentes/dente-24.png";
import dente25 from "../../public/dentes/dente-25.png";
import dente26 from "../../public/dentes/dente-26.png";
import dente27 from "../../public/dentes/dente-27.png";
import dente28 from "../../public/dentes/dente-28.png";
import dente31 from "../../public/dentes/dente-31.png";
import dente32 from "../../public/dentes/dente-32.png";
import dente33 from "../../public/dentes/dente-33.png";
import dente34 from "../../public/dentes/dente-34.png";
import dente35 from "../../public/dentes/dente-35.png";
import dente36 from "../../public/dentes/dente-36.png";
import dente37 from "../../public/dentes/dente-37.png";
import dente38 from "../../public/dentes/dente-38.png";
import dente41 from "../../public/dentes/dente-41.png";
import dente42 from "../../public/dentes/dente-42.png";
import dente43 from "../../public/dentes/dente-43.png";
import dente44 from "../../public/dentes/dente-44.png";
import dente45 from "../../public/dentes/dente-45.png";
import dente46 from "../../public/dentes/dente-46.png";
import dente47 from "../../public/dentes/dente-47.png";
import dente48 from "../../public/dentes/dente-48.png";

function srcDe(imagem: { src: string } | string) {
  return typeof imagem === "string" ? imagem : imagem.src;
}

const DESENHOS_DENTES: Record<string, string> = {
  "11": srcDe(dente11),
  "12": srcDe(dente12),
  "13": srcDe(dente13),
  "14": srcDe(dente14),
  "15": srcDe(dente15),
  "16": srcDe(dente16),
  "17": srcDe(dente17),
  "18": srcDe(dente18),
  "21": srcDe(dente21),
  "22": srcDe(dente22),
  "23": srcDe(dente23),
  "24": srcDe(dente24),
  "25": srcDe(dente25),
  "26": srcDe(dente26),
  "27": srcDe(dente27),
  "28": srcDe(dente28),
  "31": srcDe(dente31),
  "32": srcDe(dente32),
  "33": srcDe(dente33),
  "34": srcDe(dente34),
  "35": srcDe(dente35),
  "36": srcDe(dente36),
  "37": srcDe(dente37),
  "38": srcDe(dente38),
  "41": srcDe(dente41),
  "42": srcDe(dente42),
  "43": srcDe(dente43),
  "44": srcDe(dente44),
  "45": srcDe(dente45),
  "46": srcDe(dente46),
  "47": srcDe(dente47),
  "48": srcDe(dente48),
};

/** Decíduo usa o desenho do permanente da mesma posição (51 = 11, 75 = 35, 85 = 45). */
const DENTE_DECIDUO_PARA_PERMANENTE: Record<string, string> = {
  "51": "11",
  "52": "12",
  "53": "13",
  "54": "14",
  "55": "15",
  "61": "21",
  "62": "22",
  "63": "23",
  "64": "24",
  "65": "25",
  "71": "31",
  "72": "32",
  "73": "33",
  "74": "34",
  "75": "35",
  "81": "41",
  "82": "42",
  "83": "43",
  "84": "44",
  "85": "45",
};

export function srcImagemDente(numero: string) {
  const permanente = DENTE_DECIDUO_PARA_PERMANENTE[numero] ?? numero;
  return DESENHOS_DENTES[permanente] ?? `/dentes/dente-${permanente}.png`;
}
