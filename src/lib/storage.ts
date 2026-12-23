import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile, stat } from "node:fs/promises";
import path from "node:path";

// Stockage local sur disque. Pour passer à S3 / Cloudflare R2, il suffit
// de réimplémenter ces quatre fonctions.

const ROOT = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOAD_DIR || "./storage/uploads");

export const MAX_UPLOAD_BYTES = (Number(process.env.MAX_UPLOAD_MB) || 25) * 1024 * 1024;

const ALLOWED: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  csv: "text/csv",
  txt: "text/plain",
  zip: "application/zip",
};

export const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif"];
export const ACCEPT_DOCUMENTS = Object.keys(ALLOWED).map((e) => `.${e}`).join(",");
export const ACCEPT_IMAGES = IMAGE_EXTENSIONS.map((e) => `.${e}`).join(",");

export function extensionOf(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

export function mimeFor(name: string) {
  return ALLOWED[extensionOf(name)] ?? "application/octet-stream";
}

/** Fichiers affichables directement dans le navigateur (les autres sont forcés en téléchargement). */
export function isInlineSafe(mime: string) {
  return mime === "application/pdf" || (mime.startsWith("image/") && mime !== "image/svg+xml");
}

export class UploadError extends Error {}

export async function saveUpload(file: File, opts: { imagesOnly?: boolean } = {}) {
  const ext = extensionOf(file.name);
  if (!ALLOWED[ext]) throw new UploadError(`Type de fichier non autorisé : .${ext || "?"}`);
  if (opts.imagesOnly && !IMAGE_EXTENSIONS.includes(ext)) throw new UploadError("Seules les images sont acceptées.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError(`Fichier trop volumineux (max ${process.env.MAX_UPLOAD_MB || 25} Mo).`);
  if (file.size === 0) throw new UploadError("Fichier vide.");

  const month = new Date().toISOString().slice(0, 7);
  const key = `${month}/${randomBytes(12).toString("hex")}.${ext}`;
  const target = resolveKey(key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, Buffer.from(await file.arrayBuffer()));
  return { key, mimeType: ALLOWED[ext], size: file.size, fileName: file.name };
}

export async function readUpload(key: string) {
  const target = resolveKey(key);
  const info = await stat(target);
  return { data: await readFile(target), size: info.size };
}

export async function deleteUpload(key: string | null | undefined) {
  if (!key) return;
  try {
    await unlink(resolveKey(key));
  } catch {
    // déjà supprimé
  }
}

function resolveKey(key: string) {
  if (!/^[\w-]+\/[\w-]+\.[a-z0-9]+$/.test(key)) throw new UploadError("Clé de fichier invalide");
  const target = path.resolve(ROOT, key);
  if (!target.startsWith(ROOT)) throw new UploadError("Chemin invalide");
  return target;
}
