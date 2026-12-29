"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { abrirMenu } from "@/lib/menu-evento";

type Item = { href: string; label: string; exato?: boolean };
type Grupo = { id: string; label: string; itens: Item[]; secao?: string };

/** Menu do admin em grupos, separados por seção. Cada grupo com mais de uma página ganha abas no topo do conteúdo. */
export const GRUPOS: Grupo[] = [
  { id: "geral", label: "Visão geral", itens: [{ href: "/admin", label: "Visão geral", exato: true }] },

  // ---------- Treinamentos ----------
  {
    id: "cursos", label: "Cursos", secao: "Treinamentos",
    itens: [
      { href: "/admin/cursos", label: "Todos os cursos" },
      { href: "/admin/cursos/head-hunter", label: "Head Hunter" },
      { href: "/admin/cursos/english", label: "Flight Attendant English" },
      { href: "/admin/cursos/spanish", label: "Flight Attendant Spanish" },
      { href: "/admin/cursos/a320", label: "Familiarização A320" },
      { href: "/admin/cursos/embraer", label: "Familiarização Embraer" },
    ],
  },
  {
    id: "head-hunter", label: "Head Hunter: treinos",
    itens: [
      { href: "/admin/head-hunter/ranking", label: "Ranking" },
      { href: "/admin/opq", label: "Perfil comportamental" },
      { href: "/admin/entrevista", label: "Entrevista em inglês" },
      { href: "/admin/head-hunter/simulados", label: "Simulados das aulas" },
      { href: "/admin/head-hunter/dinamicas", label: "Dinâmicas" },
      { href: "/admin/head-hunter/curriculo", label: "Currículo: requisitos" },
    ],
  },
  {
    id: "anac", label: "Simulados ANAC",
    itens: [
      { href: "/admin/anac", label: "Simulados" },
      { href: "/admin/questoes", label: "Banco de questões", exato: true },
      { href: "/admin/questoes/erros", label: "Questões que mais erram" },
      { href: "/admin/questoes/explicacoes", label: "Explicações" },
      { href: "/admin/questoes/reportes", label: "Questões reportadas" },
      { href: "/admin/questoes/comentarios", label: "Comentários" },
      { href: "/admin/questoes/plus", label: "Questões Plus" },
    ],
  },
  { id: "certificados", label: "Certificados", itens: [{ href: "/admin/certificados", label: "Certificados" }] },
  { id: "midia", label: "Galeria de mídia", itens: [{ href: "/admin/midia", label: "Galeria de mídia" }] },

  // ---------- Alunos e vendas ----------
  {
    id: "pessoas", label: "Usuários", secao: "Alunos e vendas",
    itens: [
      { href: "/admin/usuarios", label: "Usuários" },
      { href: "/admin/acompanhamento", label: "Acompanhamento" },
      { href: "/admin/usuarios/adicionar", label: "Adicionar aluno" },
      { href: "/admin/usuarios/escolas", label: "Regras por escola" },
      { href: "/admin/interessados", label: "Lista de interesse" },
      { href: "/admin/contas-excluidas", label: "Contas excluídas" },
    ],
  },
  {
    id: "financeiro", label: "Financeiro",
    itens: [{ href: "/admin/compras", label: "Compras" }, { href: "/admin/produtos", label: "Planos e preços" }, { href: "/admin/cupons", label: "Cupons" }],
  },
  {
    id: "loja", label: "Loja",
    itens: [{ href: "/admin/loja", label: "Pedidos" }, { href: "/admin/loja/produtos", label: "Produtos" }],
  },
  {
    id: "suporte", label: "Suporte",
    itens: [{ href: "/admin/suporte", label: "Chamados" }, { href: "/admin/suporte/contatos", label: "Mensagens do site" }, { href: "/admin/suporte/configuracoes", label: "E-mail e avisos" }],
  },
  { id: "campanhas", label: "Campanhas", itens: [{ href: "/admin/campanhas", label: "Campanhas" }, { href: "/admin/lembretes", label: "Lembretes automáticos" }] },

  // ---------- Site ----------
  {
    id: "site", label: "Fórum de Seleções", secao: "Site",
    itens: [
      { href: "/admin/forum", label: "Fórum de Seleções" },
      { href: "/admin/materiais", label: "Materiais grátis" },
    ],
  },
  {
    id: "config", label: "Configurações",
    itens: [
      { href: "/admin/configuracoes", label: "Geral" },
      { href: "/admin/configuracoes/escolas", label: "Escolas de aviação" },
      { href: "/admin/whatsapp", label: "WhatsApp e SMS" },
      { href: "/admin/whatsapp/historico", label: "Histórico de envios" },
      { href: "/admin/pagamentos", label: "Pagamentos" },
      { href: "/admin/envios", label: "Envios (SuperFrete)" },
      { href: "/admin/ia", label: "Inteligência artificial" },
      { href: "/admin/push", label: "Notificações no celular" },
    ],
  },
];

const TODOS = GRUPOS.flatMap((g) => g.itens);
const casa = (path: string, x: Item) => (x.exato ? path === x.href : path === x.href || path.startsWith(x.href + "/"));

/** O item mais específico que corresponde ao endereço (ex.: "Alunos" e não "Módulos e aulas"). */
export function itemAtivo(path: string) {
  return TODOS.filter((x) => casa(path, x)).sort((a, b) => b.href.length - a.href.length)[0];
}
export function grupoAtivo(path: string) {
  const i = itemAtivo(path);
  return GRUPOS.find((g) => g.itens.includes(i as Item));
}

const cls = (ativo: boolean, sub = false) =>
  `inline-flex shrink-0 items-center rounded-xl px-4 font-semibold ${sub ? "min-h-10 text-[14px]" : "min-h-11 text-[15px]"} ${
    ativo ? "bg-navy text-white" : "text-navy hover:bg-[#eceef3]"
  }`;

export default function AdminNav() {
  const path = usePathname();
  const atual = itemAtivo(path);
  const grupo = grupoAtivo(path);

  return (
    <nav aria-label="Painel administrador" className="flex gap-1 overflow-x-auto md:flex-col">
      {GRUPOS.map((g) => {
        const aberto = g === grupo;
        const titulo = g.secao && <span className="hidden px-4 pt-5 pb-1 font-display text-[11px] font-bold tracking-[.12em] text-muted uppercase md:block">{g.secao}</span>;
        if (g.itens.length === 1) {
          const i = g.itens[0];
          return <Fragment key={g.id}>{titulo}<Link prefetch={false} href={i.href} aria-current={i === atual ? "page" : undefined} className={cls(i === atual)}>{g.label}</Link></Fragment>;
        }
        return (
          <Fragment key={g.id}>{titulo}
          <div className="flex shrink-0 flex-col gap-1">
            <Link prefetch={false} href={g.itens[0].href} aria-expanded={aberto}
              className={`${cls(false)} justify-between gap-2 ${aberto ? "bg-[#e3e6ee]" : ""}`}>
              {g.label}
              <span aria-hidden="true" className={`hidden text-xs transition-transform md:inline ${aberto ? "rotate-90" : ""}`}>▸</span>
            </Link>
            {aberto && (
              <ul className="hidden flex-col gap-0.5 border-l-2 border-[#dfe2ea] pl-2 md:ml-4 md:flex">
                {g.itens.map((i) => (
                  <li key={i.href}>
                    <Link prefetch={false} href={i.href} aria-current={i === atual ? "page" : undefined} className={`${cls(i === atual, true)} w-full`}>{i.label}</Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          </Fragment>
        );
      })}
    </nav>
  );
}

/** Abas no topo do conteúdo para o grupo atual (Head Hunter, Usuários…). Só no celular: no computador, o submenu lateral faz esse papel. */
export function AdminAbas() {
  const path = usePathname();
  const grupo = grupoAtivo(path);
  const atual = itemAtivo(path);
  if (!grupo || grupo.itens.length < 2) return null;
  return (
    <nav aria-label={`Seções de ${grupo.label}`} className="-mt-2 md:hidden">
      <div className="flex flex-wrap gap-2">
        {grupo.itens.map((i) => {
          const ativo = i === atual;
          return (
            <Link prefetch={false} key={i.href} href={i.href} aria-current={ativo ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-full border-2 px-3.5 text-[14px] font-semibold ${
                ativo ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy"
              }`}>
              {i.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** No celular: botão com a seção atual que abre o menu completo do admin. */
export function AdminTopoMobile() {
  const path = usePathname();
  const grupo = grupoAtivo(path);
  const atual = itemAtivo(path);
  return (
    <button type="button" onClick={abrirMenu}
      className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 text-left md:hidden">
      <span className="flex min-w-0 flex-col">
        <span className="font-display text-[11px] font-bold tracking-[.12em] text-muted uppercase">Administrador{grupo && grupo.itens.length > 1 ? ` · ${grupo.label}` : ""}</span>
        <span className="truncate text-[16px] font-semibold text-navy">{atual?.label ?? "Menu"}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-soft px-3 py-1.5 text-[13px] font-semibold text-navy">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-4 w-4" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        Trocar
      </span>
    </button>
  );
}
