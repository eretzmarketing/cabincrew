import { Card, Titulo, btnPrimario } from "@/components/admin-ui";
import { EnviarPushTodos, TestarPush } from "@/components/PushAdmin";
import { gerarChavesPush } from "@/app/push-actions";
import { configPush } from "@/lib/push";
import { exigirLogin } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
/** hora atual (página dinâmica: calculada a cada acesso) */
const agora = () => Date.now();

export default async function PushAdminPage() {
  const { supabase } = await exigirLogin("/admin/push", true);
  const cfg = configPush();
  const { data, error } = await supabase.from("push_inscricoes").select("user_id, created_at");
  const aparelhos = data?.length ?? 0;
  const alunos = new Set((data ?? []).map((d) => d.user_id)).size;
  const semana = (data ?? []).filter((d) => new Date(d.created_at).getTime() > agora() - 7 * 864e5).length;

  return (
    <div className="flex flex-col gap-6">
      <Titulo sub="Avisos que chegam no celular do aluno, como os de qualquer app, sem custo por mensagem. O aluno ativa em Minha conta (no iPhone, só com o app instalado).">Notificações no celular</Titulo>

      {error && <p role="alert" className="rounded-xl bg-brand-soft px-4 py-3 text-brand-deep">Falta rodar o SQL <strong>0091_notificacoes_celular.sql</strong> no Supabase.</p>}

      {!cfg ? (
        <Card className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-extrabold">1. Ligar as notificações</h2>
          <p className="text-[15px] text-ink-2">Clique uma vez para criar as chaves de segurança do site. Elas ficam guardadas só no servidor; não precisa copiar nada.</p>
          <form action={gerarChavesPush}><button className={btnPrimario}>🔔 Ligar notificações no celular</button></form>
        </Card>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-3" aria-label="Números">
            {[["Alunos com notificações", alunos], ["Aparelhos inscritos", aparelhos], ["Novos nos últimos 7 dias", semana]].map(([r, v]) => (
              <li key={r as string}><Card className="flex flex-col gap-1"><span className="text-sm font-semibold text-muted">{r}</span><strong className="font-display text-3xl font-extrabold">{(v as number).toLocaleString("pt-BR")}</strong></Card></li>
            ))}
          </ul>

          <Card className="flex flex-col gap-3">
            <h2 className="font-display text-lg font-extrabold">Avisos automáticos</h2>
            <p className="text-[15px] text-ink-2">Já saem sozinhos no celular de quem ativou: <strong>resposta da equipe a uma questão reportada</strong>. Os avisos continuam indo também para o sininho do site, o WhatsApp/SMS e o e-mail, como antes.</p>
            <TestarPush />
          </Card>

          <Card className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-lg font-extrabold">Enviar aviso para todos</h2>
              <p className="text-[15px] text-ink-2">Vai para todos os {aparelhos.toLocaleString("pt-BR")} aparelho(s) inscritos. Use com moderação: aviso demais faz o aluno desligar as notificações.</p>
            </div>
            <EnviarPushTodos />
          </Card>

          <details className="rounded-2xl border border-line bg-white p-4 text-[14px] text-ink-2">
            <summary className="cursor-pointer font-semibold text-navy">Avançado: trocar as chaves</summary>
            <p className="mt-2">Só use se suspeitar que o arquivo do servidor vazou. <strong>Todos os aparelhos param de receber</strong> e cada aluno precisa ativar de novo.</p>
            <form action={gerarChavesPush} className="mt-3"><input type="hidden" name="trocar" value="sim" /><button className="min-h-10 rounded-full border-2 border-brand px-4 font-semibold text-brand-deep">Gerar chaves novas</button></form>
          </details>
        </>
      )}
    </div>
  );
}
