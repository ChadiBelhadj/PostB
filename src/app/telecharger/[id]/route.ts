import { db } from "@/lib/db";
import { getAdmin } from "@/lib/auth";
import { extensionOf, isInlineSafe, readUpload } from "@/lib/storage";
import { slugify } from "@/lib/utils";

// Téléchargement d'un document (compte les téléchargements).
// Les PDF et images s'ouvrent dans le navigateur ; ?dl=1 force le téléchargement.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const doc = await db.document.findUnique({ where: { id } });
  if (!doc) return new Response("Document introuvable", { status: 404 });
  if (!doc.published && !(await getAdmin())) return new Response("Document introuvable", { status: 404 });

  let file;
  try {
    file = await readUpload(doc.fileKey);
  } catch {
    return new Response("Fichier introuvable", { status: 404 });
  }

  await db.document.update({ where: { id }, data: { downloads: { increment: 1 } } }).catch(() => {});

  const forceDownload = new URL(req.url).searchParams.has("dl");
  const disposition = forceDownload || !isInlineSafe(doc.mimeType) ? "attachment" : "inline";
  const name = `${slugify(doc.title)}.${extensionOf(doc.fileName) || "pdf"}`;

  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Length": String(file.size),
      "Content-Disposition": `${disposition}; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
