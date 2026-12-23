import { z } from "zod";

export type ActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
} | null;

/** Valide un FormData avec un schéma zod et renvoie les erreurs par champ. */
export function parseForm<T extends z.ZodTypeAny>(schema: T, formData: FormData) {
  const raw: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    const all = formData.getAll(key);
    raw[key] = key.endsWith("[]") || all.length > 1 ? all : all[0];
  }
  const result = schema.safeParse(raw);
  if (result.success) return { data: result.data as z.infer<T>, state: null };
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const k = String(issue.path[0] ?? "form");
    fieldErrors[k] ??= issue.message;
  }
  return { data: null, state: { error: "Certains champs sont invalides.", fieldErrors } satisfies ActionState };
}

// Champs réutilisables
export const optionalText = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : null));

export const requiredText = (label: string, max = 300) =>
  z.string({ error: `${label} est requis.` }).trim().min(1, `${label} est requis.`).max(max, `${label} est trop long.`);

export const optionalUrl = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : null))
  .refine((v) => !v || /^https?:\/\//i.test(v) || v.startsWith("/"), "Lien invalide (doit commencer par https://).");

export const optionalInt = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? Number(v) : null))
  .refine((v) => v === null || (Number.isInteger(v) && v >= 0), "Nombre entier attendu.");

export const checkbox = z
  .union([z.literal("on"), z.literal("true"), z.string()])
  .optional()
  .transform((v) => v === "on" || v === "true");

export const stringList = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]).filter(Boolean));

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide.");
