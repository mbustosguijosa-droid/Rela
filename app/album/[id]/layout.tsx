import { notFound } from "next/navigation";
import { fichaDisco } from "@/lib/deezer";
import { noExiste } from "@/lib/existe";

/** Un disco que no existe responde 404 (ver lib/existe.ts). */
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (await noExiste(async () => (/^\d+$/.test(id) ? fichaDisco(id) : null))) notFound();
  return children;
}
