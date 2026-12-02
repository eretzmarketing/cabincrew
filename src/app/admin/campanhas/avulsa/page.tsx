import Link from "next/link";
import { Titulo } from "@/components/admin-ui";
import MensagemLivre from "@/components/MensagemLivre";
import type { PessoaAluno } from "@/lib/campanhas";
import { smsConfigurado } from "@/lib/sms";
import { exigirLogin } from "@/lib/supabase/server";
import { conexaoWhatsapp } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function MensagemAvulsaPage({ searchParams }: { searchParams: Promise<{ aluno?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await exigirLogin("/admin/campanhas/avulsa", true);
  const { data } = await supabase.rpc("admin_publico_campanha");
  const alunos = ((data ?? []) as PessoaAluno[])
    .map((p) => ({ id: p.id, nome: p.nome || p.email || "Aluno", email: p.email ?? "", whatsapp: p.whatsapp ?? "" }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/campanhas" className="self-start text-sm font-semibold text-muted hover:text-navy">← Campanhas</Link>
      <Titulo sub="Uma mensagem com texto livre para uma pessoa só: escolha um aluno ou digite o número. Fica registrada no Histórico de envios.">Mensagem avulsa</Titulo>
      <MensagemLivre alunos={alunos} inicial={sp.aluno ?? null} whatsapp={!!conexaoWhatsapp()} sms={smsConfigurado()} />
    </div>
  );
}
