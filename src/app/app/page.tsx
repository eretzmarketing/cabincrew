import type { Metadata } from "next";
import Image from "next/image";
import InstalarApp from "@/components/InstalarApp";

export const metadata: Metadata = {
  title: "Instale o app",
  description: "Instale o app Cabin Crew no seu celular: ícone na tela inicial e estudo em tela cheia.",
};

export default function AppPage() {
  return (
    <main className="bg-soft pb-20">
      <section className="bg-navy text-white">
        <div className="mx-auto flex max-w-[900px] flex-col items-center gap-4 px-6 pt-10 pb-12 text-center">
          <Image src="/icons/icon-192.png" alt="" width={84} height={84} className="rounded-[22px] shadow-[0_12px_30px_rgba(0,0,0,.35)]" />
          <h1 className="font-display text-[32px] leading-tight font-extrabold md:text-[44px]">O app da Cabin Crew</h1>
          <p className="max-w-[560px] text-[17px] leading-relaxed text-[#d7dbe6]">
            Instale no seu celular em poucos segundos, sem loja de aplicativos e sem ocupar espaço. Simulados, aulas e a sua conta com um toque, em tela cheia.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-[900px] px-4 pt-8 md:px-6">
        <InstalarApp modo="pagina" />
      </div>
    </main>
  );
}
