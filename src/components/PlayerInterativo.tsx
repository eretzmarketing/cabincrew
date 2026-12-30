"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import CursoPlayer, { type ItemCurso, type SecaoCurso } from "@/components/CursoPlayer";

/** Módulo de um curso interativo (A320, Embraer): aulas narradas dentro de uma página do pacote + quiz. */
export type ModuloInterativo = { n: number; titulo: string; aulas: { n: number; titulo: string; extra: boolean }[] };
export type AtualInterativo = { modulo: number; aula: number | "quiz" } | { modulo: "simulado" };

/**
 * Tela padrão de curso (lista lateral de módulos e aulas, como nos idiomas) com a aula interativa à direita.
 * A página do pacote avisa por postMessage quando troca de aula ou quando uma aula/quiz/simulado é concluído.
 */
export default function PlayerInterativo({
  base, nome, modulos, feitasIniciais, atual, livre,
}: {
  base: string; nome: string; modulos: ModuloInterativo[]; feitasIniciais: string[]; atual: AtualInterativo; livre: boolean;
}) {
  const [feitas, setFeitas] = useState(() => new Set(feitasIniciais));
  const [aulaAtual, setAulaAtual] = useState<number | "quiz" | null>(atual.modulo === "simulado" ? null : atual.aula);
  const frame = useRef<HTMLIFrameElement>(null);
  const m = atual.modulo === "simulado" ? null : modulos.find((x) => x.n === atual.modulo) ?? null;

  // src fixo na abertura: trocar de aula dentro da página não recarrega o iframe
  const [src] = useState(() => atual.modulo === "simulado"
    ? `${base}/aula/simulado/abrir?embed=1`
    : `${base}/aula/${atual.modulo}/abrir?embed=1${atual.aula === "quiz" ? "#res" : atual.aula > 1 ? `&aula=${atual.aula}` : ""}`);

  useEffect(() => {
    const ouvir = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      const d = e.data as { cc?: string; n?: number; item?: string };
      if (d?.cc === "feita" && typeof d.item === "string") setFeitas((f) => (f.has(d.item!) ? f : new Set(f).add(d.item!)));
      if (d?.cc === "aula" && typeof d.n === "number" && m) {
        setAulaAtual(d.n);
        history.replaceState(null, "", `${base}/modulo/${m.n}${d.n > 1 ? `?aula=${d.n}` : ""}`);
      }
    };
    window.addEventListener("message", ouvir);
    return () => window.removeEventListener("message", ouvir);
  }, [base, m]);

  const { secoes, total, feitasN } = useMemo(() => {
    let total = 0, feitasN = 0;
    const secoes: SecaoCurso[] = modulos.map((x) => {
      const originais = x.aulas.filter((a) => !a.extra).map((a) => a.n);
      const itens: ItemCurso[] = x.aulas.map((a) => {
        const feita = feitas.has(`aula-${x.n}-${a.n}`);
        const i = originais.indexOf(a.n);
        // mesma regra da página: só abre depois que a narração da aula anterior chegou ao fim
        const bloqueada = !livre && !a.extra && i > 0 && !feitas.has(`aula-${x.n}-${originais[i - 1]}`);
        total++; if (feita) feitasN++;
        return {
          href: a.extra ? `${base}/extra/${x.n}.${a.n}` : `${base}/modulo/${x.n}${a.n > 1 ? `?aula=${a.n}` : ""}`,
          titulo: a.titulo, tipo: "audio", feita, bloqueada,
          atual: !a.extra && x.n === atual.modulo && aulaAtual === a.n,
        };
      });
      const quizFeito = feitas.has(`quiz-${x.n}`);
      total++; if (quizFeito) feitasN++;
      itens.push({ href: `${base}/modulo/${x.n}?aula=quiz`, titulo: "Quiz do módulo", tipo: "quiz", feita: quizFeito, bloqueada: false, atual: x.n === atual.modulo && aulaAtual === "quiz" });
      return { id: `m${x.n}`, rotulo: `Módulo ${x.n}`, titulo: x.titulo, atual: x.n === atual.modulo, itens };
    });
    const simFeito = feitas.has("simulado");
    total++; if (simFeito) feitasN++;
    secoes.push({ id: "simulado", rotulo: "Avaliação", titulo: "Simulado final", atual: atual.modulo === "simulado",
      itens: [{ href: `${base}/modulo/simulado`, titulo: "Simulado final", tipo: "simulado", feita: simFeito, atual: atual.modulo === "simulado" }] });
    return { secoes, total, feitasN };
  }, [modulos, feitas, livre, base, atual.modulo, aulaAtual]);

  const indice = m ? modulos.indexOf(m) : -1;
  const seguinte = indice >= 0 ? modulos[indice + 1] : undefined;
  const aulasDoModulo = m ? m.aulas.filter((a) => !a.extra) : [];
  const ouvidas = m ? aulasDoModulo.filter((a) => feitas.has(`aula-${m.n}-${a.n}`)).length : 0;
  const todasOuvidas = m ? ouvidas === aulasDoModulo.length : true;
  const posicao = typeof aulaAtual === "number" ? aulasDoModulo.findIndex((a) => a.n === aulaAtual) : -1;
  const atualOuvida = m && typeof aulaAtual === "number" ? feitas.has(`aula-${m.n}-${aulaAtual}`) : false;

  // próximo passo: aula seguinte → quiz do módulo → próximo módulo (ou simulado final)
  let passo: { texto: string; pode: boolean; trava: string; ir?: number | "quiz"; href?: string } | null = null;
  if (m && posicao >= 0 && posicao < aulasDoModulo.length - 1) {
    const prox = aulasDoModulo[posicao + 1];
    passo = { texto: `Próxima aula: ${prox.titulo}`, pode: livre || atualOuvida, trava: "Ouça esta aula até o fim para seguir", ir: prox.n };
  } else if (m && posicao === aulasDoModulo.length - 1) {
    passo = { texto: "Ir para o quiz do módulo", pode: livre || atualOuvida, trava: "Ouça esta aula até o fim para seguir", ir: "quiz" };
  } else if (m) {
    passo = { texto: seguinte ? `Próximo módulo: ${seguinte.titulo}` : "Fazer o simulado final", pode: livre || todasOuvidas, trava: "Ouça todas as aulas do módulo para seguir",
      href: seguinte ? `${base}/modulo/${seguinte.n}` : `${base}/modulo/simulado` };
  }

  const seguir = (ir: number | "quiz") => {
    frame.current?.contentWindow?.postMessage(ir === "quiz" ? { cc: "quiz" } : { cc: "ir", n: ir }, location.origin);
    if (ir === "quiz" && m) { setAulaAtual("quiz"); history.replaceState(null, "", `${base}/modulo/${m.n}?aula=quiz`); }
  };
  const botao = "inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand-strong px-6 font-display text-[16px] font-bold text-white hover:bg-brand-deep sm:w-auto";
  const rodape = m && passo ? (
    <>
      <span className="hidden text-[14px] text-ink-2 sm:inline">{ouvidas} de {aulasDoModulo.length} aulas ouvidas{feitas.has(`quiz-${m.n}`) ? " · quiz feito" : ""}</span>
      {!passo.pode
        ? <span aria-disabled="true" className="inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-[#e3e6ee] px-6 font-display text-[15px] font-bold text-muted sm:w-auto">🔒 {passo.trava}</span>
        : passo.href
          ? <Link href={passo.href} className={botao}>{passo.texto} →</Link>
          : <button type="button" onClick={() => seguir(passo!.ir!)} className={`${botao} cursor-pointer`}>{passo.texto} →</button>}
    </>
  ) : undefined;

  return (
    <CursoPlayer curso={nome} voltar={{ href: base, rotulo: nome }} secoes={secoes} feitas={feitasN} total={total} rodape={rodape} cheio>
      <iframe ref={frame} src={src} title={m ? `Módulo ${m.n}: ${m.titulo}` : "Simulado final"} allow="autoplay; fullscreen"
        className="block min-h-[calc(100dvh-140px)] w-full flex-1 border-0 bg-[#1a2030]" />
    </CursoPlayer>
  );
}
