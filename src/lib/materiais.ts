/**
 * Materiais gratuitos (e-books em PDF) da página /materiais.
 * O PDF fica em materiais/<arquivo> (fora da pasta public): só baixa quem está logado, pela rota /materiais/<slug>/baixar.
 * Para criar um novo: gere o PDF em materiais/, a capa em public/img/materiais/ e acrescente aqui.
 */
export type Material = {
  slug: string;
  titulo: string;
  resumo: string;
  arquivo: string;
  nomeDownload: string;
  capa: string;
  paginas: number;
  topicos: string[];
  /** Curso relacionado, para a chamada depois do download. */
  relacionado?: { href: string; rotulo: string };
};

export const MATERIAIS: Material[] = [
  {
    slug: "guia-testes-shl",
    titulo: "Guia dos Testes SHL nas seleções aéreas",
    resumo: "O que cai, como funciona e como treinar. Os testes de raciocínio e de comportamento que as companhias aéreas usam, com exemplos resolvidos do dia a dia da aviação.",
    arquivo: "guia-testes-shl.pdf",
    nomeDownload: "Guia-Testes-SHL-Cabin-Crew.pdf",
    capa: "/img/materiais/guia-testes-shl.jpg",
    paginas: 12,
    topicos: ["Raciocínio numérico, verbal, indutivo e dedutivo", "Personalidade, motivação e julgamento situacional", "8 dicas para o dia do teste"],
    relacionado: { href: "/head-hunter", rotulo: "Treinar no Head Hunter" },
  },
];

export const material = (slug: string) => MATERIAIS.find((m) => m.slug === slug);
