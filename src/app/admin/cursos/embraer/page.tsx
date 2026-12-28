import type { Metadata } from "next";
import Link from "next/link";
import { alternarAulaEmbraer, alternarModuloEmbraer, excluirAulaEmbraer, salvarInfoEmbraer, salvarModuloEmbraer, salvarPrecoEmbraer } from "@/app/embraer-painel-actions";
import { InfoA320Form, ModuloA320Form, PrecoA320Form } from "@/components/AdminCursosForms";
import EnviarPacoteEmbraer from "@/components/EnviarPacoteEmbraer";
import { Acao, Excluir, LinhaAula, ModuloCaixa, Secao, Selo, SituacaoCurso, mini, miniLink } from "@/components/admin-curso-pecas";
import SecaoCertificado from "@/components/SecaoCertificado";
import { Chave, Numero, Titulo, btnSecundario } from "@/components/admin-ui";
import { carregarEmbraer } from "@/lib/embraer-conteudo";
import { pacoteAtual } from "@/lib/embraer-pacote";
import { getConfig } from "@/lib/config";
import { tamanhoLegivel } from "@/lib/midia-comum";
import { getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Familiarização Embraer" };
export const dynamic = "force-dynamic";

type Resumo = { alunos: number; aulas: number; quizzes: number; simulados: number; media_simulado: number | null };

export default async function AdminEmbraer({ searchParams }: { searchParams: Promise<{ erro?: string; editar?: string }> }) {
  const sp = await searchParams;
  const [cfg, pacote, { supabase }] = await Promise.all([getConfig(), pacoteAtual(), getUser()]);
  const [{ data, error }, { data: prod }, { curso, semSql }] = await Promise.all([
    supabase.rpc("admin_embraer_resumo"),
    supabase.from("produtos").select("preco, desconto_pix, dias_apos_conclusao, ativo, topicos").eq("slug", "embraer").maybeSingle(),
    carregarEmbraer(supabase, cfg),
  ]);
  const pago = cfg.embraer_preco.pago === true;
  const r = data as Resumo | null;
  const quando = pacote && new Date(pacote.instalado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
  return (
    <>
      <Link href="/admin/cursos" className="text-sm font-semibold text-muted hover:text-navy">← Todos os cursos</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo sub={cfg.embraer_publicado ? "Mudanças valem na hora para os alunos." : "Curso desativado. Você pode editar tudo e ativar quando estiver pronto."}>{curso.titulo}</Titulo>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/cursos/embraer/alunos" className={btnSecundario}>👥 Alunos</Link>
          <Link href="/embraer" target="_blank" className={btnSecundario}>Ver como aluno ↗</Link>
        </div>
      </div>
      {error && <p role="alert" className="rounded-2xl bg-[#fff3e0] px-5 py-4 font-semibold text-[#8a4b00]">Falta rodar o SQL 0102_embraer.sql no Supabase. Sem ele, o progresso dos alunos não é salvo.</p>}

      {(semSql || sp.erro === "sql") && <p role="alert" className="rounded-2xl bg-[#fff3e0] px-5 py-4 font-semibold text-[#8a4b00]">Falta rodar o SQL 0102_embraer.sql no Supabase. Sem ele, não dá para editar as aulas e os quizzes.</p>}

      <SituacaoCurso slug="embraer" gratis={!pago} ativo={cfg.embraer_publicado} aviso={pacote ? undefined : "Envie o arquivo das aulas antes de ativar."} />

      <Secao titulo="Informações do curso" sub="Título, descrição e imagem de destaque" aberta>
        <InfoA320Form acao={salvarInfoEmbraer} titulo={curso.titulo} descricao={curso.descricao} imagem={curso.imagem} capaTrocada={!!cfg.embraer_capa} />
      </Secao>

      <Secao titulo="Preço e acesso" sub={`${pago && prod ? `${Number(prod.preco).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} · ${prod.ativo ? "à venda" : "a venda começa ao ativar o curso"}` : "Grátis"}${cfg.foto_embraer ? " · exige foto de perfil" : " · basta ter cadastro"}`}>
        <PrecoA320Form acao={salvarPrecoEmbraer} pago={pago} p={prod ? { preco: Number(prod.preco), desconto_pix: Number(prod.desconto_pix), dias: prod.dias_apos_conclusao ?? 30, ativo: !!prod.ativo, topicos: (prod.topicos ?? []) as string[] } : null} />
        {pago && cfg.crew_select_aberto && <p role="alert" className="mt-4 rounded-xl bg-[#fff3e0] px-4 py-3 text-[14px] font-semibold text-[#8a4b00]">A chave “Cursos liberados para todos, sem pagamento” está ligada. Enquanto isso, ninguém precisa pagar por este curso. <Link href="/admin/pagamentos" className="underline">Abrir Pagamentos</Link></p>}
        <hr className="my-5 border-line" />
        <Chave chave="foto_embraer" ligado={cfg.foto_embraer} titulo="Exigir foto de perfil"
          descricao="Ligado: só estuda quem tem cadastro e foto. Quem está sem foto é levado para colocar a foto e volta para o curso. Desligado: basta ter cadastro." />
      </Secao>

      <SecaoCertificado slug="embraer" />

      <section aria-labelledby="conteudo" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="conteudo" className="font-display text-2xl font-extrabold">Módulos e aulas</h2>
          <span className="text-[14px] text-muted">{curso.modulos.length} módulos · {curso.modulos.reduce((t, m) => t + m.aulas.length, 0)} aulas</span>
        </div>
        <p className="text-[14px] text-ink-2">Edite títulos, resumos e quizzes, oculte o que quiser e crie aulas com texto, vídeo, áudio ou PDF. Nas 5 aulas originais de cada módulo, a narração e o simulador vêm prontos no arquivo das aulas.</p>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-line bg-white px-4 py-4 md:px-5">
          <span className="flex min-w-[200px] flex-1 flex-col"><strong className="font-display text-[17px]">Introdução</strong><span className="text-[13px] text-muted">Aviso com o botão “Estou ciente”. O aluno confirma antes da primeira aula.</span></span>
          {curso.introducaoEditada && <Selo cor="laranja">Editada</Selo>}
          <span className="flex flex-wrap gap-1.5">
            <Link href="/embraer/introducao" target="_blank" prefetch={false} className={miniLink}>▶ Ver introdução</Link>
            <Link href="/admin/cursos/embraer/introducao" className={miniLink}>✏️ Editar</Link>
          </span>
        </div>
        {curso.modulos.map((m) => (
          <ModuloCaixa key={m.n} id={`m-${m.n}`} numero={String(m.n)} titulo={m.titulo} aberto={sp.editar === String(m.n)} sub={`${m.aulas.length} aulas · quiz`}
            selos={<>
              {m.oculto && <Selo cor="cinza">Oculto</Selo>}
              {m.editado && <Selo cor="laranja">Editado</Selo>}
            </>}
            barra={<>
              {pacote && <Link href={`/embraer/aula/${m.n}/abrir`} target="_blank" prefetch={false} className={miniLink}>▶ Abrir módulo</Link>}
              <Acao action={alternarModuloEmbraer} campos={{ modulo: m.n, oculto: m.oculto ? 0 : 1 }} rotulo={m.oculto ? "Mostrar módulo para os alunos" : "Ocultar módulo dos alunos"}>{m.oculto ? "👁 Mostrar" : "🙈 Ocultar"}</Acao>
              {pacote && <Link href={`/admin/cursos/embraer/quiz/${m.n}`} className={miniLink}>❓ Editar quiz</Link>}
              <details className="w-full sm:w-auto [&[open]]:w-full">
                <summary className={`${mini} list-none`}>✏️ Editar módulo</summary>
                <div className="mt-3 rounded-2xl bg-soft p-4"><ModuloA320Form acao={salvarModuloEmbraer} n={m.n} titulo={m.titulo} resumo={m.resumo} /></div>
              </details>
            </>}>
            {m.oculto && <p className="text-[14px] text-ink-2">Os alunos não veem este módulo. As perguntas dele também saem do simulado final.</p>}
            <ol className="flex flex-col divide-y divide-[#eceef3]">
              {m.aulas.map((a) => (
                <LinhaAula key={a.n} apagada={m.oculto || a.oculta} titulo={a.titulo} sub={`Aula ${m.n}.${a.n} · ${a.extra ? "criada no admin" : "narração e simulador"}`}
                  selos={<>
                    {a.oculta && <Selo cor="laranja">Oculta</Selo>}
                    {a.extra && <Selo cor="azul">Nova</Selo>}
                    {a.editada && <Selo cor="cinza">Editada</Selo>}
                  </>}
                  acoes={<>
                    {(a.extra || pacote) && <Link href={a.extra ? `/embraer/extra/${m.n}.${a.n}` : `/embraer/aula/${m.n}/abrir?aula=${a.n}`} target="_blank" prefetch={false} className={miniLink}>▶ Ver aula</Link>}
                    <Acao action={alternarAulaEmbraer} campos={{ modulo: m.n, aula: a.n, oculto: a.oculta ? 0 : 1 }} rotulo={a.oculta ? "Mostrar aula para os alunos" : "Ocultar aula dos alunos"}>{a.oculta ? "👁 Mostrar" : "🙈 Ocultar"}</Acao>
                    <Link href={`/admin/cursos/embraer/aula/${m.n}.${a.n}`} className={miniLink}>✏️ Editar</Link>
                    {a.extra && <Excluir action={excluirAulaEmbraer} campos={{ modulo: m.n, aula: a.n }} texto={`Excluir a aula “${a.titulo}” e o progresso dos alunos nela? Não dá para desfazer.`} />}
                  </>} />
              ))}
            </ol>
            <Link href={`/admin/cursos/embraer/aula/${m.n}.nova`} className="inline-flex min-h-11 items-center justify-center self-start rounded-full border-2 border-dashed border-[#c9cedb] px-5 text-[14px] font-semibold text-navy hover:border-navy">+ Adicionar aula</Link>
          </ModuloCaixa>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-line bg-white px-5 py-4">
          <span className="flex flex-col"><strong className="font-display text-[17px]">Simulado final</strong><span className="text-[13px] text-muted">Sorteia 4 perguntas do quiz de cada módulo visível</span></span>
          {pacote && <Link href="/embraer/aula/simulado/abrir" target="_blank" prefetch={false} className={miniLink}>▶ Abrir simulado</Link>}
        </div>
      </section>

      <Secao titulo="Arquivo das aulas" sub={pacote ? `Instalado em ${quando} · ${tamanhoLegivel(pacote.tamanho)} · versão ${pacote.versao}` : "Ainda não há conteúdo no servidor"} aberta={!pacote}>
        <div className="flex flex-col gap-4">
          <p className="text-[15px] text-ink-2">Aqui ficam as narrações, os simuladores, os vídeos e os quizzes. Envie um arquivo novo só quando o conteúdo das aulas mudar.</p>
          <EnviarPacoteEmbraer trocar={!!pacote} />
        </div>
      </Secao>

      {r && (
        <section aria-labelledby="numeros" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="numeros" className="font-display text-2xl font-extrabold">Andamento dos alunos</h2>
            <Link href="/admin/cursos/embraer/alunos" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Ver e gerenciar os alunos</Link>
          </div>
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
