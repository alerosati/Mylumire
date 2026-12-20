// Conteúdo ilustrativo da demonstração. Nunca é associado a uma selfie real.
import type { FaceZone } from "./analysis-contract";
import type { SavedHotspot } from "./store";

export const ZONE_LABELS: Record<FaceZone, string> = {
  testa_zona_t: "Testa e zona T",
  olhos: "Olhos",
  bochechas: "Bochechas",
  labios: "Lábios",
  sobrancelhas: "Sobrancelhas",
  cilios: "Cílios",
  barba: "Barba",
  nariz: "Nariz",
  mandibula: "Mandíbula",
  cabelo_raiz: "Cabelo e raiz",
};

export const EXAMPLE_IMAGE_ASPECT = 3 / 4;

export type ExampleHotspot = SavedHotspot & { observation: string };

export const EXAMPLE_CHECKIN: {
  summary: string;
  hotspots: ExampleHotspot[];
  checklist: { id: string; label: string; zone: FaceZone | null }[];
} = {
  summary:
    "Três pequenos cuidados para hoje: refrescar a zona T, descansar a região dos olhos e hidratar as bochechas. Cada um leva até dois minutos.",
  hotspots: [
    {
      id: "ex-cabelo",
      zone: "cabelo_raiz",
      x: 0.46,
      y: 0.16,
      title: "Movimento no cabelo",
      observation: "Volume no topo",
      tip: "Teste uma lateral presa para destacar a textura no topo.",
      steps: [
        "Separe uma mecha lateral e prenda sem apertar.",
        "Solte alguns fios na frente e compare os dois acabamentos.",
      ],
    },
    {
      id: "ex-testa",
      zone: "testa_zona_t",
      x: 0.5,
      y: 0.245,
      title: "Frescor na zona T",
      observation: "Área que costuma pedir uma limpeza suave ao longo do dia.",
      tip: "Lave o rosto com água morna e sabonete suave, sem esfregar.",
      steps: [
        "Molhe o rosto com água morna.",
        "Espalhe o sabonete suave com as pontas dos dedos por 30 segundos.",
        "Enxágue bem e seque dando leves batidinhas com a toalha.",
      ],
    },
    {
      id: "ex-olhos",
      zone: "olhos",
      x: 0.39,
      y: 0.433,
      title: "Pausa para os olhos",
      observation: "Região delicada, que gosta de toques leves e de descanso.",
      tip: "Feche os olhos e apoie uma compressa fria por dois minutos.",
      steps: [
        "Umedeça um algodão ou pano limpo em água fria.",
        "Feche os olhos e apoie a compressa, sem pressionar.",
        "Respire devagar por dois minutos e retire.",
      ],
    },
    {
      id: "ex-bochechas",
      zone: "bochechas",
      x: 0.63,
      y: 0.516,
      title: "Hidratação leve",
      observation: "Área ampla, boa para aplicar o hidratante com calma.",
      tip: "Aplique uma camada fina de hidratante com movimentos para cima.",
      steps: [
        "Com as mãos limpas, pegue uma pequena quantidade de hidratante.",
        "Distribua em pontos nas bochechas.",
        "Espalhe com movimentos suaves, de baixo para cima, por um minuto.",
      ],
    },
  ],
  checklist: [
    { id: "ck-limpeza", label: "Lavar o rosto com sabonete suave", zone: "testa_zona_t" },
    { id: "ck-compressa", label: "Compressa fria de 2 minutos nos olhos", zone: "olhos" },
    { id: "ck-hidratante", label: "Aplicar hidratante nas bochechas", zone: "bochechas" },
    { id: "ck-agua", label: "Beber um copo de água", zone: null },
  ],
};

export const GUIDE_ROUTINE = [
  { id: "limpeza", title: "Limpeza", detail: "Sabonete suave, de manhã e à noite.", minutes: 2 },
  { id: "hidratacao", title: "Hidratação", detail: "Sérum leve e creme hidratante.", minutes: 2 },
  {
    id: "protecao",
    title: "Proteção solar",
    detail: "Protetor todos os dias, mesmo em casa.",
    minutes: 1,
  },
] as const;

export const GUIDE_PROCEDURES = [
  {
    id: "peeling",
    title: "Peeling químico leve",
    about: "Renovação da camada superficial da pele com ácidos em baixa concentração.",
    ask: "Pergunte sobre indicação para o seu caso, cuidados antes e depois e tempo de recuperação.",
  },
  {
    id: "limpeza-profunda",
    title: "Limpeza de pele profunda",
    about: "Higienização feita por profissional, com extração e produtos calmantes.",
    ask: "Pergunte sobre a frequência adequada e os cuidados nas horas seguintes.",
  },
  {
    id: "laser",
    title: "Laser suave",
    about: "Aplicação de luz em baixa intensidade, sempre em ambiente clínico.",
    ask: "Pergunte sobre contraindicações, número de sessões e exposição ao sol.",
  },
] as const;
