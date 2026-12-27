import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/estado", "/moderacion", "/mensajes", "/avisos", "/baja", "/perfil/editar", "/perfil/cuenta", "/auth/"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
