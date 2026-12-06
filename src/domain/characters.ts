import type { IconName } from "../components/Icon";
export type BuiltinCharacterId = "varesa" | "yae" | "raiden";
export type CharacterId = string;
export type Character = {
  id: CharacterId;
  name: string;
  photo?: string;
  custom?: boolean;
  subtitle: string;
  description: string;
  region: string;
  motif: IconName;
  color: string;
  secondary: string;
  background: string;
  detail: string;
  text: string;
  quote: string;
};
export function characterImage(character: Character, portrait = false) {
  return character.custom ? character.photo : `/characters/${character.id}${portrait ? '' : '-avatar'}.png`;
}

export const characters: (Character & { id: BuiltinCharacterId })[] = [
  {
    id: "varesa",
    name: "Varesa",
    subtitle: "UN POQUITO DE DULZURA",
    description: "Un gran corazón, pequeñas aventuras\ny siempre espacio para una merienda.",
    region: "Natlan",
    motif: "cow",
    color: "#F8DCE8",
    secondary: "#F2AFC9",
    background: "#FFF7EF",
    detail: "#B88CA1",
    text: "#493944",
    quote: "Las mejores aventuras empiezan con algo rico.",
  },
  {
    id: "yae",
    name: "Yae Miko",
    subtitle: "ENTRE PÉTALOS Y SECRETOS",
    description: "Una mente curiosa, una sonrisa astuta\ny alguna que otra travesura.",
    region: "Inazuma",
    motif: "flower",
    color: "#F9DDE7",
    secondary: "#DB93B1",
    background: "#FFF1F4",
    detail: "#A85C85",
    text: "#593847",
    quote: "Toda buena historia comienza con un poco de curiosidad.",
  },
  {
    id: "raiden",
    name: "Raiden Shogun",
    subtitle: "UN INSTANTE DE ETERNIDAD",
    description: "Serenidad entre relámpagos.\nIncluso la eternidad necesita una pausa.",
    region: "Inazuma",
    motif: "bolt",
    color: "#E8DDF9",
    secondary: "#B9A0E3",
    background: "#F7F1FF",
    detail: "#73559D",
    text: "#403451",
    quote: "Hay momentos que merecen durar una eternidad.",
  },
];
