import type { Metadata } from "next";
import RecuperarSessao from "./RecuperarSessao";

export const metadata: Metadata = { title: "Entrando…", robots: { index: false } };

export default function RecuperarPage() {
  return (
    <main className="bg-soft px-6 py-16">
      <div className="mx-auto flex max-w-[440px] flex-col gap-5 rounded-[20px] border border-line bg-white p-8">
        <RecuperarSessao />
      </div>
    </main>
  );
}
