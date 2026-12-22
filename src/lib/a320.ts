/** Curso grátis "Familiarização A320": estrutura (o conteúdo fica no servidor, fora do código; ver a320-pacote.ts). */
export const A320 = {
  titulo: "Familiarização A320",
  descricao: "Conheça o avião por dentro: portas, escorregadeiras, equipamentos e emergências, com aulas narradas e simuladores.",
  imagem: "/img/a320.jpg",
};

export const MODULOS_A320: { titulo: string; resumo: string; aulas: string[] }[] = [
  { titulo: "O A320", resumo: "O avião por fora, os porões, os motores e o que acontece quando falta energia.", aulas: ["Conheça o A320", "O avião por fora", "Porões e tanques", "Motores e APU", "Quando falta energia"] },
  { titulo: "Cabine", resumo: "O mapa da cabine, as estações da tripulação e o painel do passageiro.", aulas: ["O mapa da cabine", "As estações", "O seu assento", "Visão direta", "Bagageiros e painel do passageiro"] },
  { titulo: "Portas", resumo: "Cada peça da porta, como armar, desarmar, abrir e fechar.", aulas: ["Conheça a porta", "Fechar e abrir a porta", "Armar a escorregadeira", "Desarmar a escorregadeira", "Os alertas da porta"] },
  { titulo: "Escorregadeiras", resumo: "Como inflam, como usar cada uma e o que fazer na água.", aulas: ["Os tipos de escorregadeira", "A saída sobre a asa", "Quando a escorregadeira não infla", "A escorregadeira na água", "Soltar a escorregadeira do avião"] },
  { titulo: "Comunicação", resumo: "Interfone, luzes, sons e os painéis que avisam o que está acontecendo.", aulas: ["Os painéis de comunicação", "Luzes e sons", "O interfone", "Falar com os passageiros", "Evacuação e falhas"] },
  { titulo: "Galley e lavatório", resumo: "Energia, água, trolleys e o combate à fumaça no lavatório.", aulas: ["Trolleys e compartimentos", "Fornos e água quente", "O disjuntor que saltou", "Cortar a água do lavatório", "Fumaça no lavatório"] },
  { titulo: "Equipamentos", resumo: "Oxigênio, extintores, PBE e o que conferir antes do voo.", aulas: ["Oxigênio", "Combate ao fogo", "Primeiros socorros", "Luzes de emergência", "Localização e cheque"] },
  { titulo: "Rotina de voo", resumo: "Do cheque pré-voo ao desembarque, com a cabine pronta em cada fase.", aulas: ["O cheque pré-voo", "A demonstração de segurança", "A cabine pronta para decolar", "Cabine estéril", "Descida, pouso e desembarque"] },
  { titulo: "Emergências", resumo: "Despressurização, evacuação, água e situações para decidir.", aulas: ["Despressurização", "Evacuação em terra", "Pouso na água", "A cabine preparada", "Incapacitação de piloto"] },
  { titulo: "A321neo", resumo: "O que muda no avião maior: porta 3, janelas, bote e uma revisão geral.", aulas: ["O que muda no A321neo", "A porta 3", "A porta 3 na água", "O bote salva-vidas", "Revisão geral"] },
];

export type ItemA320 = { item: string; acertos: number | null; total: number | null };
export const ITEM_A320 = /^(aula-(10|[1-9])-[1-5]|quiz-(10|[1-9])|simulado)$/;
/** 5 aulas + quiz em cada um dos 10 módulos, e o simulado final. */
export const TOTAL_A320 = MODULOS_A320.length * 6 + 1;

/** Situação de cada módulo e por onde continuar. */
export function resumoA320(itens: ItemA320[]) {
  const mapa = new Map(itens.map((i) => [i.item, i]));
  const modulos = MODULOS_A320.map((m, i) => {
    const n = i + 1;
    const ouvidas = [1, 2, 3, 4, 5].map((a) => mapa.has(`aula-${n}-${a}`));
    const quiz = mapa.get(`quiz-${n}`) ?? null;
    return { ...m, n, ouvidas, quiz, completo: ouvidas.every(Boolean) && !!quiz };
  });
  const feitos = itens.filter((i) => ITEM_A320.test(i.item)).length;
  return { modulos, simulado: mapa.get("simulado") ?? null, feitos, pct: Math.round((feitos / TOTAL_A320) * 100), proximo: modulos.find((m) => !m.completo)?.n ?? null };
}
