import { notFound } from "next/navigation";
import { perfilDe } from "@/lib/auth";
import { noExiste } from "@/lib/existe";

/** Un perfil que no existe responde 404 (ver lib/existe.ts). */
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  if (await noExiste(async () => perfilDe(handle))) notFound();
  return children;
}
