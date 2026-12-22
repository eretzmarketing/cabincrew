import type { Metadata } from "next";
import Link from "next/link";
import { alternarModuloA320 } from "@/app/cursos-actions";
import { InfoA320Form, ModuloA320Form } from "@/components/AdminCursosForms";
import EnviarPacoteA320 from "@/components/EnviarPacoteA320";
import { Acao, LinhaAula, ModuloCaixa, Selo, mini, miniLink } from "@/components/admin-curso-pecas";
import { Chave, Numero, Titulo, btnSecundario } from "@/components/admin-ui";
import { cursoA320 } from "@/lib/a320";
import { pacoteAtual } from "@/lib/a320-pacote";
import { getConfig } from "@/lib/config";
import { tamanhoLegivel } from "@/lib/midia-comum";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Familiarização A320" };
export const dynamic = "force-dynamic";

type Resumo = { alunos: number; aulas: number; quizzes: number; simulados: number; media_simulado: number | null };

export default async function AdminA320() {
  const [cfg, pacote, { supabase }] = await Promise.all([getConfig(), pacoteAtual(), getUser()]);
  const { data, error } = await supabase.rpc("admin_a320_resumo");
  const r = data as Resumo | null;
  const quando = pacote && new Date(pacote.instalado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  const curso = cursoA320(cfg);
  return (
    <>
      <Link href="/admin/cursos" className="text-sm font-semibold text-muted hover:text-navy">← Todos os cursos</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo sub={cfg.a320_publicado ? "Mudanças valem na hora para os alunos." : "Curso escondido: os alunos ainda não veem. Quando estiver pronto, ligue em Publicação."}>{curso.titulo}</Titulo>
        <Link href="/a320" target="_blank" className={btnSecundario}>Ver como aluno ↗</Link>
      </div>
      {error && <p role="alert" className="rounded-2xl bg-[#fff3e0] px-5 py-4 font-semibold text-[#8a4b00]">Falta rodar o SQL 0097_a320.sql no Supabase. Sem ele, o progresso dos alunos não é salvo.</p>}

      <Secao titulo="Informações do curso" sub="Título, descrição e imagem de destaque" aberta>
        <InfoA320Form titulo={curso.titulo} descricao={curso.descricao} imagem={curso.imagem} capaTrocada={!!cfg.a320_capa} />
      </Secao>

      <Secao titulo="Publicação" sub={`Grátis · ${cfg.a320_publicado ? "visível para os alunos" : "escondido dos alunos"}${cfg.foto_a320 ? " · exige foto de perfil" : ""}`} aberta={!cfg.a320_publicado}>
        <div className="flex flex-col gap-6">
          <Chave chave="a320_publicado" ligado={cfg.a320_publicado} titulo="Curso visível para os alunos"
            descricao={`Ligado: aparece em Cursos e em Minha conta. Desligado: só administradores abrem o curso.${pacote ? "" : " Envie o pacote antes de ligar."}`} />
          <Chave chave="foto_a320" ligado={cfg.foto_a320} titulo="Exigir foto de perfil"
            descricao="Ligado: só estuda quem tem cadastro e foto. Quem está sem foto é levado para colocar a foto e volta para o curso. Desligado: basta ter cadastro." />
        </div>
      </Secao>

      <Secao titulo="Arquivo das aulas" sub={pacote ? `Instalado em ${quando} · ${tamanhoLegivel(pacote.tamanho)} · versão ${pacote.versao}` : "Ainda não há conteúdo no servidor"} aberta={!pacote}>
        <div className="flex flex-col gap-4">
          <p className="text-[15px] text-ink-2">Aqui ficam as narrações, os simuladores, os vídeos e os quizzes. Envie um arquivo novo só quando o conteúdo das aulas mudar.</p>
          <EnviarPacoteA320 trocar={!!pacote} />
        </div>
      </Secao>

      <section aria-labelledby="conteudo" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="conteudo" className="font-display text-2xl font-extrabold">Módulos e aulas</h2>
          <span className="text-[14px] text-muted">{curso.modulos.length} módulos · {curso.modulos.reduce((t, m) => t + m.aulas.length, 0)} aulas</span>
        </div>
        <p className="text-[14px] text-ink-2">Aqui você muda o título e o resumo de cada módulo e esconde os que quiser. A narração, o simulador e o quiz vêm prontos no arquivo das aulas.</p>
        {curso.modulos.map((m) => (
          <ModuloCaixa key={m.n} id={`m-${m.n}`} numero={String(m.n)} titulo={m.titulo} sub={`${m.aulas.length} aulas · quiz`}
            selos={<>
              {m.oculto && <Selo cor="cinza">Oculto</Selo>}
              {m.editado && <Selo cor="laranja">Editado</Selo>}
            </>}
            barra={<>
              {pacote && <Link href={`/a320/aula/${m.n}/abrir`} target="_blank" prefetch={false} className={miniLink}>▶ Abrir módulo</Link>}
              <Acao action={alternarModuloA320} campos={{ modulo: m.n, oculto: m.oculto ? 0 : 1 }} rotulo={m.oculto ? "Mostrar módulo para os alunos" : "Ocultar módulo dos alunos"}>{m.oculto ? "👁 Mostrar" : "🙈 Ocultar"}</Acao>
              <details className="w-full sm:w-auto [&[open]]:w-full">
                <summary className={`${mini} list-none`}>✏️ Editar módulo</summary>
                <div className="mt-3 rounded-2xl bg-soft p-4"><ModuloA320Form n={m.n} titulo={m.titulo} resumo={m.resumo} /></div>
              </details>
            </>}>
            {m.oculto && <p className="text-[14px] text-ink-2">Os alunos não veem este módulo. O simulado final ainda pode trazer perguntas sobre ele.</p>}
            <ol className="flex flex-col divide-y divide-[#eceef3]">
              {m.aulas.map((a, k) => (
                <LinhaAula key={a} apagada={m.oculto} titulo={a} sub={`Aula ${m.n}.${k + 1} · narração e simulador`}
                  acoes={pacote && <Link href={`/a320/aula/${m.n}/abrir?aula=${k + 1}`} target="_blank" prefetch={false} className={miniLink}>▶ Ver aula</Link>} />
              ))}
            </ol>
          </ModuloCaixa>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-line bg-white px-5 py-4">
          <span className="flex flex-col"><strong className="font-display text-[17px]">Simulado final</strong><span className="text-[13px] text-muted">Perguntas de todos os módulos</span></span>
          {pacote && <Link href="/a320/aula/simulado/abrir" target="_blank" prefetch={false} className={miniLink}>▶ Abrir simulado</Link>}
        </div>
      </section>

      {r && (
        <section aria-labelledby="numeros" className="flex flex-col gap-3">
          <h2 id="numeros" className="font-display text-2xl font-extrabold">Andamento dos alunos</h2>
          <div className="flex flex-wrap gap-3">
            <Numero rotulo="Alunos que começaram" valor={r.alunos} />
            <Numero rotulo="Aulas ouvidas" valor={r.aulas} />
            <Numero rotulo="Quizzes feitos" valor={r.quizzes} />
            <Numero rotulo="Simulado final" valor={r.simulados} detalhe={r.media_simulado === null ? undefined : `média de ${r.media_simulado}% de acertos`} />
          </div>
        </section>
      )}
    </>
  );
}

function Secao({ titulo, sub, aberta, children }: { titulo: string; sub: string; aberta?: boolean; children: React.ReactNode }) {
  return (
    <details open={aberta} className="group rounded-[22px] border border-line bg-white">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 md:px-6">
        <span className="flex flex-col">
          <strong className="font-display text-xl font-extrabold">{titulo}</strong>
          <span className="text-[14px] text-muted">{sub}</span>
        </span>
        <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">›</span>
      </summary>
      <div className="border-t border-line px-5 pt-5 pb-6 md:px-6">{children}</div>
    </details>
  );
}
