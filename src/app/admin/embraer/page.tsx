import { redirect } from "next/navigation";

/** O painel da Familiarização Embraer fica junto dos outros cursos. */
export default function Page() {
  redirect("/admin/cursos/embraer");
}
