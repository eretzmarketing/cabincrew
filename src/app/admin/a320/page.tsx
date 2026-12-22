import type { Metadata } from "next";
import Link from "next/link";
import { CapaA320Form } from "@/components/AdminCursosForms";
import EnviarPacoteA320 from "@/components/EnviarPacoteA320";
import { Card, Chave, Numero, Titulo, btnSecundario } from "@/components/admin-ui";
import { A320 } from "@/lib/a320";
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
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titulo sub="Curso grátis com aulas narradas, simuladores, quizzes e simulado final.">Familiarização A320</Titulo>
        {pacote && <Link href="/a320" className={btnSecundario}>Ver o curso</Link>}
      </div>
      {error && <p role="alert" className="rounded-2xl bg-[#fff3e0] px-5 py-4 font-semibold text-[#8a4b00]">Falta rodar o SQL 0097_a320.sql no Supabase. Sem ele, o progresso dos alunos não é salvo.</p>}
      <Card>
        <h2 className="font-display text-xl font-extrabold">Conteúdo do curso</h2>
        <p className="text-[15px] text-ink-2">
          {pacote ? `Instalado em ${quando} (${tamanhoLegivel(pacote.tamanho)}, versão ${pacote.versao}).` : "Ainda não há conteúdo no servidor. Envie o pacote para o curso funcionar."}
        </p>
        <EnviarPacoteA320 trocar={!!pacote} />
      </Card>
      <Card>
        <CapaA320Form imagem={cfg.a320_capa || A320.imagem} trocada={!!cfg.a320_capa} />
      </Card>
      <Card className="gap-6">
        <Chave chave="a320_publicado" ligado={cfg.a320_publicado} titulo="Curso visível para os alunos"
          descricao={`Ligado: aparece em Cursos e em Minha conta. Desligado: só administradores abrem o curso.${pacote ? "" : " Envie o pacote antes de ligar."}`} />
        <Chave chave="foto_a320" ligado={cfg.foto_a320} titulo="Exigir foto de perfil"
          descricao="Ligado: só estuda quem tem cadastro e foto. Quem está sem foto é levado para colocar a foto e volta para o curso. Desligado: basta ter cadastro." />
      </Card>
      {r && (
        <div className="flex flex-wrap gap-3">
          <Numero rotulo="Alunos que começaram" valor={r.alunos} />
          <Numero rotulo="Aulas ouvidas" valor={r.aulas} />
          <Numero rotulo="Quizzes feitos" valor={r.quizzes} />
          <Numero rotulo="Simulado final" valor={r.simulados} detalhe={r.media_simulado === null ? undefined : `média de ${r.media_simulado}% de acertos`} />
        </div>
      )}
    </>
  );
}
