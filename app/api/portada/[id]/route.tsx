import { dibujaPortada } from "@/lib/dibuja-portada";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return dibujaPortada((await params).id);
}
