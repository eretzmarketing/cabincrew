import { redirect } from "next/navigation";

/** O painel do A320 fica junto dos outros cursos. */
export default function Page() {
  redirect("/admin/cursos/a320");
}
