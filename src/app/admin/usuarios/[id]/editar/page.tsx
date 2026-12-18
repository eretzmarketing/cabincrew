import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AvatarForm from "@/components/AvatarForm";
import { Card, Titulo } from "@/components/admin-ui";
import { LinkSenha, RemoverFoto, TrocarEmailForm, TrocarSenha } from "@/components/EditarAlunoForms";
import { PerfilForm } from "@/components/forms";
import { listaEscolas } from "@/lib/escolas-dados";
import { avatarUrl, getUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Editar perfil do aluno" };
export const dynamic = "force-dynamic";

export default async function EditarAluno({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await getUser();
  const [{ data: p }, { data: linha }, escolas] = await Promise.all([
    supabase.from("profiles").select("id, apelido, nome, whatsapp, escola, avatar_em, is_admin").eq("id", id).maybeSingle(),
    supabase.rpc("admin_hh_alunos", { p_busca: "", p_id: id }),
    listaEscolas(),
  ]);
  if (!p) notFound();
  const email = ((linha ?? []) as { email: string | null }[])[0]?.email ?? null;
  const nome = p.nome || p.apelido;
  const foto = avatarUrl(p.id, p.avatar_em);

  return (
    <>
      <Link href={`/admin/usuarios/${id}`} className="text-sm font-semibold text-navy">← Ficha de {nome}</Link>
      <Titulo sub="Corrija os dados, a foto, o e-mail de acesso e a senha do aluno. O aluno não recebe aviso dessas mudanças.">Editar perfil</Titulo>
      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-bold">Foto</h2>
        <AvatarForm atual={foto} iniciais={(p.apelido ?? "").slice(0, 2)} obrigatoria={false} alunoId={id} />
        {foto && <RemoverFoto alunoId={id} />}
      </Card>
      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-bold">Dados</h2>
        <PerfilForm p={{ apelido: p.apelido, nome: p.nome, whatsapp: p.whatsapp, escola: p.escola }} escolas={escolas} alunoId={id} />
      </Card>
      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-bold">E-mail de acesso</h2>
        <TrocarEmailForm alunoId={id} atual={email} />
      </Card>
      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-bold">Senha</h2>
        <TrocarSenha alunoId={id} whatsapp={p.whatsapp} />
        <hr className="border-line" />
        <LinkSenha email={email} />
      </Card>
    </>
  );
}
