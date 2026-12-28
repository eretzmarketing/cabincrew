/** Curso "Familiarização Embraer" (espelho do A320: mudou um, avalie mudar o outro): estrutura (o conteúdo fica no servidor, fora do código; ver embraer-pacote.ts). */
export const EMBRAER = {
  titulo: "Familiarização Embraer",
  descricao: "Conheça o Embraer 195 por dentro: portas, escorregadeiras, equipamentos e emergências, com aulas narradas e simuladores. O último módulo mostra o que muda no E195-E2.",
  imagem: "/img/embraer.jpg",
};

export const MODULOS_EMBRAER: { titulo: string; resumo: string; aulas: string[] }[] = [
  { titulo: "O Embraer 195", resumo: "O avião por fora, os porões, os motores e o que acontece quando falta energia.", aulas: ["Conheça o Embraer 195", "O avião por fora", "Porões e tanques", "Motores e APU", "Quando falta energia"] },
  { titulo: "Cabine", resumo: "O mapa da cabine, a sua estação, o painel de controle e o que o passageiro usa.", aulas: ["O mapa da cabine", "As estações", "O seu assento e a visão direta", "O painel da estação", "Bagageiros e painel do passageiro"] },
  { titulo: "Portas", resumo: "Cada peça da porta, como fechar, armar, desarmar e abrir.", aulas: ["Conheça a porta", "Fechar e abrir a porta", "Armar a escorregadeira", "Desarmar a escorregadeira", "Cheques e situações da porta"] },
  { titulo: "Escorregadeiras e janelas", resumo: "Como a escorregadeira infla, o que fazer na água e as saídas pelas janelas.", aulas: ["A escorregadeira por dentro", "Quando a porta ou a escorregadeira falha", "A escorregadeira na água", "A janela sobre a asa", "A saída dos pilotos e a saída inoperante"] },
  { titulo: "Comunicação", resumo: "Interfone, luzes e sons do teto, anúncios, celulares e entretenimento.", aulas: ["O interfone", "Luzes e sons", "Falar com os passageiros", "Aparelhos eletrônicos", "Telas e entretenimento"] },
  { titulo: "Galley e lavatório", resumo: "Trolleys, café e água, disjuntores e a fumaça no lavatório.", aulas: ["Galleys e trolleys", "Café, pia e corte de água", "O disjuntor que saltou", "O lavatório", "Fumaça no lavatório"] },
  { titulo: "Equipamentos", resumo: "Oxigênio, cabine de comando, luzes de emergência e onde fica cada item.", aulas: ["O oxigênio da cabine", "Quando o compartimento não abre", "Os equipamentos dos pilotos", "Luzes de emergência", "Onde fica cada equipamento"] },
  { titulo: "Rotina a bordo", resumo: "Do cheque pré-voo ao desembarque, com a cabine pronta em cada fase.", aulas: ["O cheque pré-voo", "A demonstração de segurança", "A cabine pronta para decolar", "Cabine estéril e pouca visibilidade", "Do cheque de pouso ao desembarque"] },
  { titulo: "Emergências", resumo: "Evacuação, água, despressurização e incapacitação de piloto.", aulas: ["Evacuação em terra", "Uma pessoa, duas portas", "Pouso na água", "Despressurização", "Incapacitação de piloto"] },
  { titulo: "E195-E2", resumo: "O que muda no avião mais novo: porta, janelas sobre as asas, telas e uma revisão geral.", aulas: ["O que muda no E195-E2", "A porta do E2", "As janelas sobre as asas do E2", "Os painéis e o assento da 2L", "Emergências no E2 e revisão final"] },
];

/** Aviso inicial (/embraer/introducao). O admin pode mudar no painel; a versão fica registrada junto com o "Estou ciente". */
export const INTRODUCAO_EMBRAER: IntroducaoEmbraer = {
  versao: "2026-12-27.1",
  audio: "/audio/embraer-introducao.mp3",
  blocos: [
    { titulo: "Este é um curso de familiarização", texto: "Você vai conhecer o Embraer 195 em linhas gerais: as portas, a cabine, os equipamentos e as situações de emergência. O último módulo mostra o que muda no E195-E2." },
    { titulo: "Ele não substitui o treinamento da sua empresa", texto: "O curso também não habilita ninguém a trabalhar a bordo. O treinamento obrigatório é sempre o da empresa aérea." },
    { titulo: "Ele não segue uma empresa aérea específica", texto: "As aulas tomaram como referência manuais de operação. O curso foi criado pela Cabin Crew, não representa os procedimentos de uma empresa específica e não é um material oficial da Embraer." },
    { titulo: "Na operação, vale o manual da sua empresa", texto: "Cada empresa tem a sua configuração e os seus procedimentos. Siga sempre o manual e o checklist dela, na versão atual." },
  ],
};

export type ItemEmbraer = { item: string; acertos: number | null; total: number | null };
export const ITEM_EMBRAER = /^(aula-(10|[1-9])-[1-9][0-9]?|quiz-(10|[1-9])|simulado)$/;
/** O que o admin mudou no painel (chave embraer_ajustes): só o que for diferente do original. */
export type IntroducaoEmbraer = { blocos: { titulo: string; texto: string }[]; audio: string; versao: string };
export type AjustesEmbraer = { introducao?: IntroducaoEmbraer | null; titulo?: string; descricao?: string; modulos?: Record<string, { titulo?: string; resumo?: string; oculto?: boolean }> };
/** Aula: 1 a 5 vêm no pacote; 6 em diante foram criadas no admin (extra). */
export type AulaEmbraer = { n: number; titulo: string; oculta: boolean; extra: boolean; editada: boolean };
export type IndiceEmbraer = { modulo: number; aula: number; titulo: string | null; oculto: boolean };
export type ModuloEmbraer = { n: number; titulo: string; resumo: string; aulas: AulaEmbraer[]; oculto: boolean; editado: boolean };

/** Curso pronto para mostrar: textos originais + mudanças do admin. O índice de aulas vem de carregarEmbraer (embraer-conteudo.ts). */
export function cursoEmbraer(cfg: { embraer_capa: string; embraer_ajustes: Record<string, unknown> }, indice: IndiceEmbraer[] = []) {
  const a = cfg.embraer_ajustes as AjustesEmbraer;
  const modulos: ModuloEmbraer[] = MODULOS_EMBRAER.map((m, i) => {
    const x = a.modulos?.[String(i + 1)];
    const daqui = indice.filter((l) => l.modulo === i + 1);
    const aulas: AulaEmbraer[] = [
      ...m.aulas.map((titulo, k) => {
        const l = daqui.find((d) => d.aula === k + 1);
        return { n: k + 1, titulo: l?.titulo || titulo, oculta: !!l?.oculto, extra: false, editada: !!l?.titulo };
      }),
      ...daqui.filter((d) => d.aula > 5).map((d) => ({ n: d.aula, titulo: d.titulo || "Aula nova", oculta: d.oculto, extra: true, editada: false })),
    ];
    return { n: i + 1, titulo: x?.titulo || m.titulo, resumo: x?.resumo || m.resumo, aulas, oculto: x?.oculto === true, editado: !!(x?.titulo || x?.resumo) };
  });
  const mudada = a.introducao?.blocos?.length ? a.introducao : null;
  return { introducao: mudada ?? INTRODUCAO_EMBRAER, introducaoEditada: !!mudada, titulo: a.titulo || EMBRAER.titulo, descricao: a.descricao || EMBRAER.descricao, imagem: cfg.embraer_capa || EMBRAER.imagem, modulos, visiveis: modulos.filter((m) => !m.oculto) };
}

/** Situação de cada módulo visível e por onde continuar. */
export function resumoEmbraer(itens: ItemEmbraer[], visiveis: ModuloEmbraer[]) {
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
