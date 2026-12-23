import { reindexDocument, refreshSite } from "@/lib/admin-helpers";
import { getAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { UploadError, saveUpload } from "@/lib/storage";

// Upload d'un fichier (un par requête, pour afficher la progression côté admin).
//  kind=image    → renvoie { key } (logo, couverture)
//  kind=document → crée un Document et renvoie { id }
export async function POST(req: Request) {
  if (!(await getAdmin())) return Response.json({ error: "Non autorisé" }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "Requête invalide" }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Aucun fichier reçu" }, { status: 400 });
  const kind = form.get("kind") === "image" ? "image" : "document";

  try {
    const saved = await saveUpload(file, { imagesOnly: kind === "image" });
    if (kind === "image") return Response.json({ key: saved.key });

    const str = (k: string) => {
      const v = form.get(k);
      return typeof v === "string" && v.trim() ? v.trim() : null;
    };
    const year = Number(str("year"));
    const title = str("title") ?? cleanTitle(file.name);
    const doc = await db.document.create({
      data: {
        title,
        type: str("type") ?? "AUTRE",
        year: Number.isInteger(year) && year > 1990 && year < 2100 ? year : null,
        subject: str("subject"),
        schoolId: str("schoolId"),
        newsId: str("newsId"),
        fileKey: saved.key,
        fileName: saved.fileName,
        mimeType: saved.mimeType,
        size: saved.size,
      },
    });
    await reindexDocument(doc.id);
    refreshSite();
    return Response.json({ id: doc.id, title });
  } catch (e) {
    const message = e instanceof UploadError ? e.message : "Erreur lors de l'enregistrement du fichier";
    if (!(e instanceof UploadError)) console.error(e);
    return Response.json({ error: message }, { status: 400 });
  }
}

/** "ENSA_2024_maths-corrige.pdf" → "ENSA 2024 maths corrige" */
function cleanTitle(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 200) || "Document";
}
