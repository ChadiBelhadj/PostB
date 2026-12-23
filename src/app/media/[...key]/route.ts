import { isInlineSafe, mimeFor, readUpload } from "@/lib/storage";

// Images publiques (logos, couvertures) servies depuis le stockage.
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const path = key.join("/");
  const mime = mimeFor(path);
  if (!isInlineSafe(mime) || mime === "application/pdf") return new Response("Not found", { status: 404 });
  try {
    const file = await readUpload(path);
    return new Response(new Uint8Array(file.data), {
      headers: {
        "Content-Type": mime,
        "Content-Length": String(file.size),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
