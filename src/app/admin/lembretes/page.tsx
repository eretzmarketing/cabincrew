import type { Metadata } from "next";
import Link from "next/link";
import { Card, Numero, Titulo } from "@/components/admin-ui";
import { BotoesLembretes, RegrasLembretesForm } from "@/components/LembretesAdmin";
import { lerRegras } from "@/lib/lembretes";
import { exigirLogin } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Lembretes automáticos" };
export const dynamic = "force-dynamic";

type Previa = { user_id: string; nome: string; telefone: string | null; publico: string; curso: string; curso_nome: string; comecou: boolean; dias: number; enviados: number; ultimo_lembrete: string | null };
type Envio = { id: number; user_id: string | null; evento: string; status: string; erro: string | null; created_at: string; profiles: { nome: string | null; apelido: string | null } | null };

const data = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export default async function LembretesAdmin() {
  const { supabase, user } = await exigirLogin("/admin/lembretes", true);
  const [cfg, prev, envs, eu] = await Promise.all([
    supabase.from("configuracoes").select("valor").eq("chave", "lembretes").maybeSingle(),
    supabase.rpc("admin_lembretes_previa"),
    supabase.from("whatsapp_envios").select("id, user_id, evento, status, erro, created_at, profiles(nome, apelido)")
      .in("evento", ["lembrete_curso", "lembrete_anac"]).order("created_at", { ascending: false }).limit(60),
    supabase.from("profiles").select("whatsapp").eq("id", user.id).maybeSingle(),
  ]);
  const regras = lerRegras(cfg.data?.valor);
  const previa = (prev.data ?? []) as Previa[];
  const envios = (envs.data ?? []) as unknown as Envio[];
  const semSql = !!prev.error;
  const hoje = envios.filter((e) => new Date(e.created_at).toDateString() === new Date().toDateString()).length;

  return (
    <div className="flex flex-col gap-6">
      <Titulo sub="Quem para de estudar recebe um lembrete no WhatsApp (ou SMS), no celular e no sininho do site. Sai de hora em hora, das 9h às 19h, com as regras abaixo.">Lembretes automáticos</Titulo>
      {semSql && <p role="alert" className="rounded-xl bg-brand-soft px-4 py-3 text-brand-deep">Falta rodar o SQL <strong>0103_lembretes.sql</strong> no Supabase.</p>}

      <div className="grid gap-3 sm:grid-cols-3">
        <Numero rotulo="Situação" valor={regras.ligado ? "Ligado" : "Desligado"} detalhe={regras.ligado ? "envia de hora em hora" : "nada é enviado"} />
        <Numero rotulo="Receberiam agora" valor={previa.length} detalhe="pelas regras atuais" />
        <Numero rotulo="Enviados hoje" valor={hoje} />
      </div>

      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-lg font-extrabold">Regras</h2>
        <RegrasLembretesForm regras={regras} />
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-extrabold">Textos e testes</h2>
        <p className="text-[15px] text-ink-2">Os textos ficam em <Link href="/admin/whatsapp" className="font-semibold text-navy underline">WhatsApp e SMS › Avisos</Link> (“Lembrete: voltar a estudar um curso” e “Lembrete: voltar aos Simulados ANAC”). Lá também dá para escolher WhatsApp, SMS ou os dois.</p>
        <BotoesLembretes ligado={regras.ligado} telefone={(eu.data?.whatsapp as string | null) ?? ""} />
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-extrabold">Quem receberia agora ({previa.length})</h2>
        <p className="text-[14px] text-ink-2">Uma pessoa recebe no máximo um lembrete por vez. Quem tem curso pago recebe o do curso; quem só usa os Simulados ANAC recebe o do simulado. Quem desligou os lembretes em Minha conta não aparece.</p>
        {previa.length === 0 ? <p className="text-ink-2">Ninguém no momento.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <thead><tr className="border-b border-line text-ink-2"><th className="py-2 pr-3">Aluno</th><th className="pr-3">Lembrete</th><th className="pr-3">Situação</th><th className="pr-3">Já recebeu</th></tr></thead>
              <tbody>
                {previa.slice(0, 200).map((l) => (
                  <tr key={l.user_id} className="border-b border-line/60">
                    <td className="py-2 pr-3"><Link href={`/admin/usuarios/${l.user_id}`} className="font-semibold text-navy hover:underline">{l.nome || "Sem nome"}</Link></td>
                    <td className="pr-3">{l.curso_nome}</td>
                    <td className="pr-3">{l.comecou ? `${l.dias} dias sem estudar` : `não começou (${l.dias} dias)`}</td>
                    <td className="pr-3">{l.enviados ? `${l.enviados} desde que parou` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-extrabold">Últimos enviados</h2>
        {envios.length === 0 ? <p className="text-ink-2">Nenhum lembrete enviado ainda.</p> : (
          <ul className="flex flex-col divide-y divide-line">
            {envios.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[14px]">
                <span><strong>{e.profiles?.nome || e.profiles?.apelido || "Aluno"}</strong> · {e.evento === "lembrete_anac" ? "Simulados ANAC" : "Curso"}</span>
                <span className={e.status === "enviada" ? "text-[#0f6b3a]" : e.status === "erro" ? "text-brand-deep" : "text-ink-2"} title={e.erro ?? undefined}>
                  {e.status === "enviada" ? "enviado" : e.status === "sem_whatsapp" ? "só no site" : e.status === "enviando" ? "enviando" : "erro"} · {data(e.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link href="/admin/whatsapp/historico" className="text-[14px] font-semibold text-navy underline">Ver o histórico completo de envios</Link>
      </Card>
    </div>
  );
}
