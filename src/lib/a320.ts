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
  { titulo: "A321neo ACF", resumo: "O que muda no avião maior: porta 3, saídas sobre as asas, bote e uma revisão geral.", aulas: ["O que muda no A321neo ACF", "A porta 3", "A porta 3 na água", "O bote salva-vidas", "Revisão geral"] },
];

/** Aviso inicial (/a320/introducao). O admin pode mudar no painel; a versão fica registrada junto com o "Estou ciente". */
export const INTRODUCAO_A320: IntroducaoA320 = {
  versao: "2026-12-22.3",
  audio: "/audio/a320-introducao.mp3",
  blocos: [
    { titulo: "Este é um curso de familiarização", texto: "Você vai conhecer o A320 em linhas gerais: as portas, a cabine, os equipamentos e as situações de emergência." },
    { titulo: "Ele não substitui o treinamento da sua empresa", texto: "O curso também não habilita ninguém a trabalhar a bordo. O treinamento obrigatório é sempre o da empresa aérea." },
    { titulo: "Ele não segue uma empresa aérea específica", texto: "O conteúdo das aulas tem como base manuais oficiais do fabricante e de operação. O curso foi criado pela Cabin Crew e não representa os procedimentos de uma empresa específica." },
    { titulo: "Na operação, vale o manual da sua empresa", texto: "Cada empresa tem a sua configuração e os seus procedimentos. Siga sempre o manual e o checklist dela, na versão atual." },
  ],
};

export type ItemA320 = { item: string; acertos: number | null; total: number | null };
export const ITEM_A320 = /^(aula-(10|[1-9])-[1-9][0-9]?|quiz-(10|[1-9])|simulado)$/;
/** O que o admin mudou no painel (chave a320_ajustes): só o que for diferente do original. */
export type IntroducaoA320 = { blocos: { titulo: string; texto: string }[]; audio: string; versao: string };
export type AjustesA320 = { introducao?: IntroducaoA320 | null; titulo?: string; descricao?: string; modulos?: Record<string, { titulo?: string; resumo?: string; oculto?: boolean }> };
/** Aula: 1 a 5 vêm no pacote; 6 em diante foram criadas no admin (extra). */
export type AulaA320 = { n: number; titulo: string; oculta: boolean; extra: boolean; editada: boolean };
export type IndiceA320 = { modulo: number; aula: number; titulo: string | null; oculto: boolean };
export type ModuloA320 = { n: number; titulo: string; resumo: string; aulas: AulaA320[]; oculto: boolean; editado: boolean };

/** Curso pronto para mostrar: textos originais + mudanças do admin. O índice de aulas vem de carregarA320 (a320-conteudo.ts). */
export function cursoA320(cfg: { a320_capa: string; a320_ajustes: Record<string, unknown> }, indice: IndiceA320[] = []) {
  const a = cfg.a320_ajustes as AjustesA320;
  const modulos: ModuloA320[] = MODULOS_A320.map((m, i) => {
    const x = a.modulos?.[String(i + 1)];
    const daqui = indice.filter((l) => l.modulo === i + 1);
    const aulas: AulaA320[] = [
      ...m.aulas.map((titulo, k) => {
        const l = daqui.find((d) => d.aula === k + 1);
        return { n: k + 1, titulo: l?.titulo || titulo, oculta: !!l?.oculto, extra: false, editada: !!l?.titulo };
      }),
      ...daqui.filter((d) => d.aula > 5).map((d) => ({ n: d.aula, titulo: d.titulo || "Aula nova", oculta: d.oculto, extra: true, editada: false })),
    ];
    return { n: i + 1, titulo: x?.titulo || m.titulo, resumo: x?.resumo || m.resumo, aulas, oculto: x?.oculto === true, editado: !!(x?.titulo || x?.resumo) };
  });
  const mudada = a.introducao?.blocos?.length ? a.introducao : null;
  return { introducao: mudada ?? INTRODUCAO_A320, introducaoEditada: !!mudada, titulo: a.titulo || A320.titulo, descricao: a.descricao || A320.descricao, imagem: cfg.a320_capa || A320.imagem, modulos, visiveis: modulos.filter((m) => !m.oculto) };
}

/** Situação de cada módulo visível e por onde continuar. */
export function resumoA320(itens: ItemA320[], visiveis: ModuloA320[]) {
  const mapa = new Map(itens.map((i) => [i.item, i]));
  const modulos = visiveis.map((m) => {
    const n = m.n;
    const abertas = m.aulas.filter((a) => !a.oculta);
    const ouvidas = abertas.map((a) => mapa.has(`aula-${n}-${a.n}`));
    const quiz = mapa.get(`quiz-${n}`) ?? null;
    return { ...m, abertas, ouvidas, quiz, completo: ouvidas.every(Boolean) && !!quiz };
  });
  const simulado = mapa.get("simulado") ?? null;
  const feitos = modulos.reduce((t, m) => t + m.ouvidas.filter(Boolean).length + (m.quiz ? 1 : 0), 0) + (simulado ? 1 : 0);
  // aulas visíveis + quiz de cada módulo, e o simulado final
  const total = modulos.reduce((t, m) => t + m.ouvidas.length + 1, 0) + 1;
  return { modulos, simulado, feitos, pct: Math.round((feitos / total) * 100), proximo: modulos.find((m) => !m.completo)?.n ?? null };
}
