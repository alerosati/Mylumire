import type { FaceZone } from "../analysis-contract";
import type { Goal } from "./routine";

const references: Record<FaceZone, [string, string, string]> = {
  cabelo_raiz: [
    "Observe a direção dos fios, o volume nas laterais e o acabamento das pontas. A raiz sozinha não mostra o corte inteiro.",
    "Um acabamento cuidado acompanha a textura dos fios e mantém o volume onde você quer.",
    "Experimente uma risca lateral suave. Para preservar o comprimento e dar movimento, considere camadas longas.",
  ],
  sobrancelhas: [
    "Veja onde os fios mudam de direção, do início até a cauda.",
    "Um desenho suave preserva a espessura natural e deixa o início menos marcado.",
    "Penteie o início para cima e o restante em direção às têmporas. Compare com um arco mais reto.",
  ],
  olhos: [
    "Compare o contraste junto aos cílios com o canto externo, em luz de frente.",
    "Para um olhar leve, a transição entre tons fica suave, sem uma borda marcada.",
    "Experimente um traço fino apenas no terço externo, esfumado na direção da sobrancelha.",
  ],
  cilios: [
    "Observe se os fios aparecem separados e em que direção apontam.",
    "Para um efeito de leque, o centro fica definido e os cantos acompanham a curva dos olhos.",
    "Se usar máscara, teste uma camada leve no centro, deixando as pontas externas mais livres.",
  ],
  bochechas: [
    "Vire um pouco o rosto e observe onde a luz reflete nas maçãs.",
    "Para um acabamento natural, a cor se mistura aos poucos com o restante do rosto.",
    "Experimente um toque de blush no alto da maçã e espalhe em direção à têmpora.",
  ],
  labios: [
    "Compare o centro e os cantos. Veja onde a cor e o brilho se concentram.",
    "Para um efeito suave, o contorno acompanha o desenho dos lábios e a cor fica mais intensa no centro.",
    "Teste um bálsamo com cor no centro e espalhe em leves batidas até as bordas.",
  ],
  testa_zona_t: [
    "Compare o reflexo no centro da testa com as laterais. Confira se ele muda quando você troca de luz.",
    "Para um acabamento acetinado, preserve um pouco de luminosidade nas laterais.",
    "Se quiser menos brilho, pressione um lenço apenas no centro, sem esfregar.",
  ],
  nariz: [
    "Veja se a luz forma um ponto intenso ou uma linha difusa no centro.",
    "Para manter a textura visível, prefira uma camada fina de produto junto às laterais.",
    "Se usar maquiagem, suavize o excesso nas dobras com uma esponja limpa.",
  ],
  mandibula: [
    "Observe como o cabelo, a barba ou a gola enquadram a linha do queixo.",
    "Para destacar o contorno, deixe um espaço entre as pontas do cabelo e a gola.",
    "Teste prender uma lateral atrás da orelha ou usar uma gola mais aberta e compare o enquadramento.",
  ],
  barba: [
    "Observe a direção dos fios nas bochechas e o volume abaixo do queixo.",
    "Um acabamento definido mantém uma transição gradual entre as costeletas e a barba.",
    "Penteie no sentido do crescimento. Para mudar o desenho, considere laterais curtas com mais volume no queixo.",
  ],
};
export function styleGuide(zone: FaceZone, goal: Goal) {
  const [look, reference, idea] = references[zone];
  const hair: Record<Goal, string> = {
    routine: idea,
    work: "Teste uma risca lateral e laterais alinhadas. Se preferir cabelo curto, um degradê baixo preserva volume no topo.",
    event:
      "Experimente volume no topo e uma lateral presa. Em fios curtos, teste um acabamento texturizado.",
    natural:
      "Modele com os dedos seguindo o movimento dos fios. Camadas leves podem realçar ondas e cachos.",
    rest: "Experimente deixar a frente livre, com uma faixa ou um penteado baixo e solto.",
  };
  return [look, reference, zone === "cabelo_raiz" ? hair[goal] : idea];
}
export function rankedVoices(voices: SpeechSynthesisVoice[], lang: string) {
  const norm = (s: string) => s.toLowerCase().replaceAll("_", "-");
  const rank = (v: SpeechSynthesisVoice) =>
    (norm(v.lang) === norm(lang) ? 10 : 0) +
    (/natural|neural|enhanced|premium|aprimorada/i.test(v.name) ? 5 : 0) +
    (v.default ? 1 : 0);
  return voices
    .filter((v) => norm(v.lang).split("-")[0] === norm(lang).split("-")[0])
    .sort((a, b) => rank(b) - rank(a));
}
