"use client";

/** Upload via XHR pour suivre la progression. */
export function uploadFile(
  file: File,
  fields: Record<string, string | undefined>,
  onProgress?: (percent: number) => void,
): Promise<{ key?: string; id?: string; title?: string }> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.append("file", file);
    for (const [k, v] of Object.entries(fields)) if (v) body.append(k, v);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let data: { error?: string; key?: string; id?: string; title?: string } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error(data.error || `Erreur ${xhr.status}`));
    };
    xhr.onerror = () => reject(new Error("Connexion interrompue"));
    xhr.send(body);
  });
}
