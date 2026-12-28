import type { Metadata } from "next";
import { Card, Chave, Titulo } from "@/components/admin-ui";
import { getConfig } from "@/lib/config";
import { alterarFotoSimulados } from "@/app/crew-actions";

export const metadata: Metadata = { title: "Configurações" };

export default async function ConfiguracoesPage() {
  const cfg = await getConfig();
  return (
    <>
      <Titulo sub="Ligue ou desligue recursos do site. As mudanças valem na hora.">Configurações</Titulo>
      <Card className={cfg.manutencao ? "border-2 border-brand" : ""}>
        <Chave
          chave="manutencao"
          ligado={cfg.manutencao}
          titulo="Modo manutenção"
          descricao="Ligado: o público e os alunos veem apenas a página “Em breve”, sem cadastro. Administradores continuam usando o site normalmente. Para entrar com o site em manutenção, use cabincrew.com.br/entrar?equipe"
        />
      </Card>
      <Card>
        <Chave
          chave="crew_select_aberto"
          ligado={cfg.crew_select_aberto}
          titulo="Cursos liberados para todos, sem pagamento"
          descricao="Ligado: todo cadastrado acessa o Head Hunter, o Flight Attendant English e o Flight Attendant Spanish de graça. Desligado: só quem comprou (ou quem você liberar na página do aluno) acessa; os demais veem a página de venda."
        />
      </Card>
      <Card>
        <Chave
          chave="embaralhar_alternativas"
          ligado={cfg.embaralhar_alternativas}
          titulo="Embaralhar as alternativas nos Simulados ANAC"
          descricao="Ligado: a cada simulado as alternativas aparecem em outra ordem (assim o aluno não decora a letra). Alternativas como “todas as anteriores” ficam no lugar, e questões cujas alternativas citam letras não são embaralhadas. Desligado: sempre na ordem cadastrada."
        />
      </Card>
      <Card>
        <Chave
          chave="forum_ativo"
          ligado={cfg.forum_ativo}
          titulo="Fórum de Seleções"
          descricao="Ligado: o fórum aparece no menu e as páginas de relatos ficam abertas. Desligado: tudo some do site, mas os dados continuam guardados."
        />
      </Card>
      <Card className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-extrabold">Foto de perfil</h2>
          <p className="text-[15px] text-ink-2">Quando a foto é obrigatória, o aluno vê um aviso com o botão “Colocar foto” e volta para onde estava depois de enviar. O Head Hunter e os cursos pagos sempre pedem a foto.</p>
        </div>
        <Chave chave="foto_plus" ligado={cfg.foto_plus} titulo="Questões Plus só para quem tem foto"
          descricao="Ligado: os comentários das questões e as favoritas (Questões Plus) ficam liberados de graça para quem coloca foto de perfil. Quem está sem foto vê o convite “Libere o Questões Plus de graça” com o botão para colocar a foto." />
        <Chave chave="foto_comentar" ligado={cfg.foto_comentar} titulo="Exigir foto para comentar as questões"
          descricao="Ligado: só comenta quem tem foto de perfil. Desligado: qualquer aluno com acesso aos comentários pode comentar." />
        <Chave chave="foto_reportar" ligado={cfg.foto_reportar} titulo="Exigir foto para reportar questões"
          descricao="Ligado: só reporta erro em questão quem tem foto de perfil. Ajuda a evitar contas falsas enviando reportes." />
        <Chave chave="foto_ranking" ligado={cfg.foto_ranking} titulo="Exigir foto para aparecer no ranking"
          descricao="Ligado: quem está sem foto não aparece no ranking para os outros (ele continua vendo a própria posição)." />
        <Chave chave="foto_a320" ligado={cfg.foto_a320} titulo="Exigir foto no curso Familiarização A320"
          descricao="Ligado: só estuda quem tem cadastro e foto de perfil. Quem está sem foto é levado para colocar a foto e volta para o curso." />
        <Chave chave="foto_embraer" ligado={cfg.foto_embraer} titulo="Exigir foto no curso Familiarização Embraer"
          descricao="Ligado: só estuda quem tem cadastro e foto de perfil. Quem está sem foto é levado para colocar a foto e volta para o curso." />
        <form action={alterarFotoSimulados} className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex max-w-[560px] flex-col gap-1">
            <label htmlFor="foto-simulados" className="font-display text-[17px] font-bold">Exigir foto nos Simulados ANAC a partir do simulado nº</label>
            <span className="text-[15px] leading-relaxed text-ink-2">
              {cfg.foto_simulado_a_partir > 0
                ? cfg.foto_simulado_a_partir === 1
                  ? "Agora: a foto é pedida já no 1º simulado."
                  : `Agora: ${cfg.foto_simulado_a_partir === 2 ? "o 1º é livre" : `os ${cfg.foto_simulado_a_partir - 1} primeiros são livres`}; a foto é pedida a partir do ${cfg.foto_simulado_a_partir}º simulado.`
                : "Agora: desligado, os simulados são sempre livres, sem foto."}{" "}
              Use 0 para nunca exigir. Ex.: 3 = os dois primeiros são livres.
            </span>
          </div>
          <span className="flex items-center gap-2">
            <input id="foto-simulados" name="valor" type="number" min={0} max={50} defaultValue={cfg.foto_simulado_a_partir}
              className="h-12 w-24 rounded-xl border-2 border-line px-3 text-center text-lg font-bold focus:border-navy focus:outline-none" />
            <button className="min-h-12 rounded-full bg-navy px-6 font-display font-bold text-white hover:bg-navy-deep">Salvar</button>
          </span>
        </form>
      </Card>
    </>
  );
}
