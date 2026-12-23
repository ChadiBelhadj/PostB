"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clearLoginFailures, endSession, loginThrottle, recordLoginFailure, requireAdmin, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseForm, type ActionState } from "@/lib/forms";

const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO3sIGZq4fh/9/0QxGW4i6Q1x9n6P1Xxe";

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${ip}:${email}`;

  const wait = loginThrottle(key);
  if (wait) return { error: `Trop de tentatives. Réessayez dans ${wait} min.` };

  const admin = email ? await db.admin.findUnique({ where: { email } }) : null;
  // Même coût de calcul que l'email existe ou non (évite de deviner les comptes).
  const valid = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !valid) {
    recordLoginFailure(key);
    return { error: "Email ou mot de passe incorrect." };
  }

  clearLoginFailures(key);
  await startSession(admin);
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "Mot de passe actuel requis."),
    password: z.string().min(10, "10 caractères minimum."),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Les mots de passe ne correspondent pas.", path: ["confirm"] });

export async function changePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const { data, state } = parseForm(passwordSchema, formData);
  if (!data) return state;
  const admin = await db.admin.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(data.current, admin.passwordHash))) {
    return { error: "Mot de passe actuel incorrect.", fieldErrors: { current: "Incorrect." } };
  }
  await db.admin.update({ where: { id: me.id }, data: { passwordHash: await bcrypt.hash(data.password, 12) } });
  return { ok: true, message: "Mot de passe mis à jour." };
}
