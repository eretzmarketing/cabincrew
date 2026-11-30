import type { Metadata } from "next";
import QuestoesErrosPainel, { type BuscaErros } from "@/components/QuestoesErrosPainel";

export const metadata: Metadata = { title: "Questões que mais erram" };
export const dynamic = "force-dynamic";

export default async function QuestoesErros({ searchParams }: { searchParams: Promise<BuscaErros> }) {
  return <QuestoesErrosPainel sp={await searchParams} base="/admin/questoes/erros" editar />;
}
