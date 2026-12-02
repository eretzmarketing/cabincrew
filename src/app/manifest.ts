import type { MetadataRoute } from "next";

/** App instalável (PWA): ícone na tela inicial do celular, abre em tela cheia. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cabin Crew · preparatório para comissário de voo",
    short_name: "Cabin Crew",
    description: "Simulados ANAC, Head Hunter e cursos para a seleção de comissário(a) de voo.",
    id: "/",
    start_url: "/conta?app=1",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#232a3d",
    lang: "pt-BR",
    categories: ["education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Simulados ANAC", url: "/simulados-anac", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Minha conta", url: "/conta", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
