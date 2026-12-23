import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { SESSION_COOKIE, SESSION_DAYS, signSession, verifySession } from "./session";

export async function getAdmin() {
  const store = await cookies();
  const session = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  return db.admin.findUnique({ where: { id: session.sub }, select: { id: true, email: true, name: true } });
}

/** À appeler au début de chaque page, action serveur et route admin. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function startSession(admin: { id: string; email: string }) {
  const token = await signSession({ sub: admin.id, email: admin.email });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 3600,
  });
}

export async function endSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

// Limitation simple des tentatives de connexion (mémoire du processus).
const attempts = new Map<string, { count: number; until: number }>();

export function loginThrottle(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (entry && entry.until > now && entry.count >= 5) {
    return Math.ceil((entry.until - now) / 60000);
  }
  return 0;
}

export function recordLoginFailure(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.until < now) attempts.set(key, { count: 1, until: now + 15 * 60000 });
  else entry.count++;
}

export function clearLoginFailures(key: string) {
  attempts.delete(key);
}
