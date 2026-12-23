// npm run db:seed        → données de base (filières, catégories, compte admin)
// npm run db:demo        → + contenu de démonstration (écoles, seuils, actus, documents, dates)
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { searchText, todayISO, addDaysISO } from "../src/lib/utils";

const db = new PrismaClient();
const withDemo = process.argv.includes("--demo");

const FILIERES = [
  ["SMA", "Sciences Mathématiques A"],
  ["SMB", "Sciences Mathématiques B"],
  ["PC", "Sciences Physiques et Chimiques"],
  ["SVT", "Sciences de la Vie et de la Terre"],
  ["SAGRO", "Sciences Agronomiques"],
  ["STE", "Sciences et Technologies Électriques"],
  ["STM", "Sciences et Technologies Mécaniques"],
  ["SE", "Sciences Économiques"],
  ["TGC", "Techniques de Gestion et Comptabilité"],
  ["LET", "Lettres"],
  ["SH", "Sciences Humaines"],
  ["AA", "Arts Appliqués"],
  ["PRO", "Bac Professionnel"],
] as const;

const CATEGORIES = [
  ["Ingénierie", "ingenierie", "cpu", "Écoles d'ingénieurs en cycle intégré (5 ans après le bac)."],
  ["Classes préparatoires", "classes-preparatoires", "calculator", "CPGE : 2 ans de prépa avant les concours des grandes écoles."],
  ["Commerce & Gestion", "commerce-gestion", "briefcase", "Écoles de commerce, management et gestion."],
  ["Médecine & Santé", "medecine-sante", "stethoscope", "Médecine, pharmacie, dentaire et professions paramédicales."],
  ["Technologie", "technologie", "wrench", "EST, BTS et formations technologiques courtes."],
  ["Facultés & Universités", "facultes-universites", "book-open", "FST, facultés des sciences, droit, économie, lettres."],
  ["Architecture & Arts", "architecture-arts", "palette", "Architecture, beaux-arts, design et audiovisuel."],
  ["Agronomie & Environnement", "agronomie", "leaf", "Agronomie, vétérinaire, forêts et environnement."],
  ["Militaire & Sécurité", "militaire", "shield", "Académies et écoles militaires et paramilitaires."],
  ["Éducation", "education", "graduation-cap", "Écoles normales supérieures et métiers de l'enseignement."],
] as const;

async function base() {
  for (const [i, [code, name]] of FILIERES.entries()) {
    await db.filiere.upsert({ where: { code }, update: {}, create: { code, name, order: i } });
  }
  for (const [i, [name, slug, icon, description]] of CATEGORIES.entries()) {
    await db.category.upsert({ where: { slug }, update: {}, create: { name, slug, icon, description, order: i } });
  }

  const email = (process.env.ADMIN_EMAIL || "admin@jpense.ma").toLowerCase();
  const existing = await db.admin.count();
  if (existing === 0) {
    const password = process.env.ADMIN_PASSWORD;
    if (!password) throw new Error("ADMIN_PASSWORD manquant dans .env");
    await db.admin.create({ data: { email, name: "Superadmin", passwordHash: await bcrypt.hash(password, 12) } });
    console.log(`✔ Compte superadmin créé : ${email} (mot de passe : voir ADMIN_PASSWORD dans .env)`);
  } else {
    console.log("• Compte admin déjà présent — inchangé");
  }
  console.log("✔ Filières et catégories prêtes");
}

// ---------------------------------------------------------------------------
// Contenu de démonstration
// ---------------------------------------------------------------------------

/** Générateur pseudo-aléatoire déterministe pour des seuils reproductibles. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

/** PDF minimal d'une page (pour les documents de démonstration). */
function makePdf(lines: string[]) {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const text = lines
    .map((l, i) => `BT /F1 ${i === 0 ? 20 : 12} Tf 60 ${770 - i * (i === 0 ? 0 : 22) - (i > 0 ? 30 : 0)} Td (${esc(l)}) Tj ET`)
    .join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${Buffer.byteLength(text, "latin1")} >>\nstream\n${text}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out, "latin1"));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

async function storePdf(lines: string[]) {
  const root = path.resolve(process.cwd(), process.env.UPLOAD_DIR || "./storage/uploads");
  const month = new Date().toISOString().slice(0, 7);
  const key = `${month}/${randomBytes(12).toString("hex")}.pdf`;
  await mkdir(path.join(root, month), { recursive: true });
  const data = makePdf(lines);
  await writeFile(path.join(root, key), data);
  return { key, size: data.length };
}

type DemoSchool = {
  slug: string;
  name: string;
  acronym?: string;
  city?: string;
  category: string;
  sector?: string;
  accessMode?: string;
  parent?: string;
  summary: string;
  diploma?: string;
  duration?: string;
  fees?: string;
  filieres: string[];
  weights?: [number, number, number];
  seuilBase?: Record<string, number>;
  featured?: boolean;
};

const DEMO_NOTE = "\n\n> *Fiche de démonstration — les informations et les seuils sont fictifs et doivent être remplacés depuis l'espace admin.*";

const ENGINEERING_SEUILS = { SMA: 15.6, SMB: 15.3, PC: 15.1, SVT: 14.9, STE: 14.2, STM: 14.0 };

const SCHOOLS: DemoSchool[] = [
  {
    slug: "ensa", name: "Écoles Nationales des Sciences Appliquées", acronym: "ENSA", category: "ingenierie",
    summary: "Réseau public de 12+ écoles d'ingénieurs en cycle intégré de 5 ans, accessible après un bac scientifique ou technique.",
    diploma: "Diplôme d'ingénieur d'État", duration: "5 ans", fees: "Gratuit",
    filieres: ["SMA", "SMB", "PC", "SVT", "STE", "STM"], seuilBase: ENGINEERING_SEUILS, featured: true,
  },
  { slug: "ensa-agadir", name: "ENSA Agadir", acronym: "ENSA", city: "Agadir", parent: "ensa", category: "ingenierie", summary: "École nationale des sciences appliquées d'Agadir.", diploma: "Diplôme d'ingénieur d'État", duration: "5 ans", fees: "Gratuit", filieres: ["SMA", "SMB", "PC", "SVT", "STE", "STM"] },
  { slug: "ensa-marrakech", name: "ENSA Marrakech", acronym: "ENSA", city: "Marrakech", parent: "ensa", category: "ingenierie", summary: "École nationale des sciences appliquées de Marrakech.", diploma: "Diplôme d'ingénieur d'État", duration: "5 ans", fees: "Gratuit", filieres: ["SMA", "SMB", "PC", "SVT", "STE", "STM"] },
  { slug: "ensa-tanger", name: "ENSA Tanger", acronym: "ENSA", city: "Tanger", parent: "ensa", category: "ingenierie", summary: "École nationale des sciences appliquées de Tanger.", diploma: "Diplôme d'ingénieur d'État", duration: "5 ans", fees: "Gratuit", filieres: ["SMA", "SMB", "PC", "SVT", "STE", "STM"] },
  { slug: "ensa-kenitra", name: "ENSA Kénitra", acronym: "ENSA", city: "Kénitra", parent: "ensa", category: "ingenierie", summary: "École nationale des sciences appliquées de Kénitra.", diploma: "Diplôme d'ingénieur d'État", duration: "5 ans", fees: "Gratuit", filieres: ["SMA", "SMB", "PC", "SVT", "STE", "STM"] },
  {
    slug: "ensam-casablanca", name: "École Nationale Supérieure d'Arts et Métiers de Casablanca", acronym: "ENSAM", city: "Casablanca", category: "ingenierie",
    summary: "Formation d'ingénieurs en génie mécanique, industriel, électrique et informatique, en cycle intégré.",
    diploma: "Diplôme d'ingénieur d'État", duration: "5 ans", fees: "Gratuit",
    filieres: ["SMA", "SMB", "PC", "STE", "STM"], seuilBase: { SMA: 15.8, SMB: 15.5, PC: 15.4, STE: 14.6, STM: 14.5 }, featured: true,
  },
  {
    slug: "ensam-meknes", name: "École Nationale Supérieure d'Arts et Métiers de Meknès", acronym: "ENSAM", city: "Meknès", category: "ingenierie",
    summary: "La plus ancienne ENSAM du Maroc, en cycle intégré de 5 ans.",
    diploma: "Diplôme d'ingénieur d'État", duration: "5 ans", fees: "Gratuit",
    filieres: ["SMA", "SMB", "PC", "STE", "STM"], seuilBase: { SMA: 15.4, SMB: 15.1, PC: 15.0, STE: 14.3, STM: 14.2 },
  },
  {
    slug: "encg", name: "Écoles Nationales de Commerce et de Gestion", acronym: "ENCG", category: "commerce-gestion",
    summary: "Réseau public d'écoles de commerce : présélection sur notes du bac puis concours écrit commun (TAFEM).",
    diploma: "Diplôme des ENCG (Bac+5)", duration: "5 ans", fees: "Gratuit",
    filieres: ["SMA", "SMB", "PC", "SVT", "SE", "TGC"], seuilBase: { SMA: 14.6, SMB: 14.4, PC: 14.2, SVT: 14.1, SE: 13.9, TGC: 13.6 }, featured: true,
  },
  { slug: "encg-casablanca", name: "ENCG Casablanca", acronym: "ENCG", city: "Casablanca", parent: "encg", category: "commerce-gestion", summary: "École nationale de commerce et de gestion de Casablanca.", diploma: "Diplôme des ENCG (Bac+5)", duration: "5 ans", fees: "Gratuit", filieres: ["SMA", "SMB", "PC", "SVT", "SE", "TGC"] },
  { slug: "encg-settat", name: "ENCG Settat", acronym: "ENCG", city: "Settat", parent: "encg", category: "commerce-gestion", summary: "École nationale de commerce et de gestion de Settat.", diploma: "Diplôme des ENCG (Bac+5)", duration: "5 ans", fees: "Gratuit", filieres: ["SMA", "SMB", "PC", "SVT", "SE", "TGC"] },
  {
    slug: "fmp-rabat", name: "Faculté de Médecine et de Pharmacie de Rabat", acronym: "FMPR", city: "Rabat", category: "medecine-sante",
    summary: "Études de médecine et de pharmacie. Accès par présélection puis concours écrit commun aux facultés publiques.",
    diploma: "Doctorat en médecine", duration: "7 ans", fees: "Gratuit",
    filieres: ["SMA", "SMB", "PC", "SVT"], weights: [75, 25, 0], seuilBase: { SMA: 16.4, SMB: 16.2, PC: 16.3, SVT: 16.5 }, featured: true,
  },
  {
    slug: "cpge", name: "Classes Préparatoires aux Grandes Écoles", acronym: "CPGE", category: "classes-preparatoires", accessMode: "DOSSIER",
    summary: "Deux années de préparation intensive (MP, PSI, TSI, ECS, ECT) aux concours des grandes écoles marocaines et françaises.",
    diploma: "Accès aux grandes écoles via le CNC", duration: "2 ans", fees: "Gratuit (internat possible)",
    filieres: ["SMA", "SMB", "PC", "STE", "STM", "SE", "TGC"], weights: [100, 0, 0],
    seuilBase: { SMA: 15.9, SMB: 15.6, PC: 16.1, STE: 14.8, STM: 14.6, SE: 15.0, TGC: 14.5 }, featured: true,
  },
  {
    slug: "est-casablanca", name: "École Supérieure de Technologie de Casablanca", acronym: "EST", city: "Casablanca", category: "technologie", accessMode: "DOSSIER",
    summary: "Formations technologiques courtes (DUT / licence) en informatique, génie électrique, gestion…",
    diploma: "DUT puis Licence professionnelle", duration: "2 à 3 ans", fees: "Gratuit",
    filieres: ["SMA", "SMB", "PC", "SVT", "STE", "STM", "SE", "TGC"], weights: [50, 25, 25],
    seuilBase: { SMA: 13.8, SMB: 13.6, PC: 13.4, SVT: 13.2, STE: 12.9, STM: 12.8, SE: 13.0, TGC: 12.7 },
  },
  {
    slug: "arm-meknes", name: "Académie Royale Militaire", acronym: "ARM", city: "Meknès", category: "militaire", sector: "MILITAIRE",
    summary: "Formation des officiers des Forces Armées Royales, avec un cursus universitaire et militaire.",
    diploma: "Diplôme d'officier + licence", duration: "4 ans", fees: "Pris en charge",
    filieres: ["SMA", "SMB", "PC", "SVT", "STE", "STM"],
  },
  {
    slug: "ena-rabat", name: "École Nationale d'Architecture de Rabat", acronym: "ENA", city: "Rabat", category: "architecture-arts",
    summary: "Formation d'architectes en 6 ans, avec présélection sur notes et concours (dessin, culture générale).",
    diploma: "Diplôme d'architecte", duration: "6 ans", fees: "Gratuit",
    filieres: ["SMA", "SMB", "PC", "SVT", "STE", "STM", "AA"], seuilBase: { SMA: 15.0, SMB: 14.8, PC: 14.7, SVT: 14.6, STE: 14.0, STM: 13.9, AA: 14.2 },
  },
  {
    slug: "iav-hassan-2", name: "Institut Agronomique et Vétérinaire Hassan II", acronym: "IAV", city: "Rabat", category: "agronomie",
    summary: "Formation en agronomie, médecine vétérinaire, topographie et industries agroalimentaires.",
    diploma: "Ingénieur / Docteur vétérinaire", duration: "5 à 6 ans", fees: "Gratuit",
    filieres: ["SMA", "SMB", "PC", "SVT", "SAGRO"], seuilBase: { SMA: 15.2, SMB: 15.0, PC: 15.1, SVT: 15.3, SAGRO: 14.5 },
  },
  {
    slug: "um6p", name: "Université Mohammed VI Polytechnique", acronym: "UM6P", city: "Benguerir", category: "ingenierie", sector: "SEMI_PUBLIC", accessMode: "DOSSIER",
    summary: "Université orientée recherche et innovation : ingénierie, sciences, business et architecture.",
    diploma: "Licence, ingénieur, master", duration: "3 à 5 ans", fees: "Payant (bourses au mérite et sociales)",
    filieres: ["SMA", "SMB", "PC", "SVT", "STE", "STM", "SE"], featured: true,
  },
  {
    slug: "uir", name: "Université Internationale de Rabat", acronym: "UIR", city: "Rabat", category: "ingenierie", sector: "PRIVE", accessMode: "DOSSIER",
    summary: "Université en partenariat public-privé : ingénierie, business, architecture, sciences politiques.",
    diploma: "Diplômes d'État reconnus", duration: "3 à 5 ans", fees: "Payant",
    filieres: ["SMA", "SMB", "PC", "SVT", "STE", "STM", "SE", "TGC"],
  },
];

const CONDITIONS = (s: DemoSchool) => `### Qui peut candidater ?

- Être titulaire d'un **baccalauréat de l'année en cours** dans l'une des filières : ${s.filieres.join(", ")}.
- Âge maximum : 22 ans au 31 décembre de l'année du concours.
- Être de nationalité marocaine ou étranger avec autorisation.

### Dossier de candidature

1. Inscription en ligne sur la plateforme officielle.
2. Copie de la CIN et du relevé de notes du bac.
3. Photo d'identité récente.

### Calcul de la note de présélection

Note = ${(s.weights ?? [75, 25, 0])[0]}% examen national + ${(s.weights ?? [75, 25, 0])[1]}% examen régional${(s.weights ?? [75, 25, 0])[2] ? ` + ${(s.weights ?? [75, 25, 0])[2]}% contrôle continu` : ""}.${DEMO_NOTE}`;

const PROCEDURE = `1. **Préinscription en ligne** pendant la période d'ouverture.
2. **Présélection** sur la base des notes du baccalauréat.
3. **Concours écrit** (QCM) pour les candidats présélectionnés.
4. **Publication des résultats** : liste principale puis listes d'attente.
5. **Inscription définitive** avec dépôt du dossier physique.`;

async function demo() {
  const already = await db.school.count();
  if (already > 0) {
    console.log("• Des écoles existent déjà — contenu de démonstration ignoré");
    return;
  }
  const filieres = Object.fromEntries((await db.filiere.findMany()).map((f) => [f.code, f.id]));
  const categories = Object.fromEntries((await db.category.findMany()).map((c) => [c.slug, c.id]));
  const ids: Record<string, string[]> = { schools: [], news: [], events: [], documents: [] };
  const bySlug: Record<string, string> = {};

  for (const s of SCHOOLS) {
    const [wN, wR, wCC] = s.weights ?? [75, 25, 0];
    const school = await db.school.create({
      data: {
        slug: s.slug,
        name: s.name,
        acronym: s.acronym,
        city: s.city,
        sector: s.sector ?? "PUBLIC",
        accessMode: s.accessMode ?? "CONCOURS",
        categoryId: categories[s.category],
        parentId: s.parent ? bySlug[s.parent] : null,
        summary: s.summary,
        description: `### Formations proposées\n\n- Tronc commun scientifique (2 premières années)\n- Cycle de spécialisation avec stages en entreprise\n- Projet de fin d'études${DEMO_NOTE}`,
        conditions: s.parent ? null : CONDITIONS(s),
        procedure: s.parent ? null : PROCEDURE,
        diploma: s.diploma,
        duration: s.duration,
        fees: s.fees,
        weightNational: wN,
        weightRegional: wR,
        weightCC: wCC,
        formulaNote: s.parent ? "Présélection commune au réseau" : null,
        featured: s.featured ?? false,
        searchText: searchText(s.name, s.acronym, s.city, s.summary),
        filieres: { connect: s.filieres.map((code) => ({ id: filieres[code] })) },
      },
    });
    bySlug[s.slug] = school.id;
    ids.schools.push(school.id);

    if (s.seuilBase) {
      const rand = rng(s.slug.length * 97 + s.filieres.length);
      for (const [code, base] of Object.entries(s.seuilBase)) {
        for (const [k, year] of [2023, 2024, 2025, 2026].entries()) {
          const value = Math.round((base - 0.45 + k * 0.15 + (rand() - 0.5) * 0.5) * 100) / 100;
          await db.seuil.create({ data: { schoolId: school.id, filiereId: filieres[code], year, value: Math.min(value, 19.5) } });
        }
      }
    }
  }

  // Dates clés relatives à aujourd'hui pour que la démo soit toujours "vivante"
  const t = todayISO();
  const d = (n: number) => addDaysISO(t, n);
  const events: { school: string; type: string; title: string; start: string; end?: string }[] = [
    { school: "um6p", type: "INSCRIPTION", title: "Candidatures UM6P — session principale", start: d(-20), end: d(25) },
    { school: "uir", type: "INSCRIPTION", title: "Admissions UIR — 1ère vague", start: d(-6), end: d(9) },
    { school: "arm-meknes", type: "INSCRIPTION", title: "Inscriptions au concours de l'ARM", start: d(35), end: d(80) },
    { school: "cpge", type: "INSCRIPTION", title: "Candidatures CPGE (plateforme nationale)", start: d(185), end: d(205) },
    { school: "ensa", type: "INSCRIPTION", title: "Préinscriptions au concours ENSA", start: d(190), end: d(212) },
    { school: "encg", type: "INSCRIPTION", title: "Inscriptions concours ENCG (TAFEM)", start: d(192), end: d(214) },
    { school: "fmp-rabat", type: "INSCRIPTION", title: "Inscriptions concours Médecine & Pharmacie", start: d(195), end: d(210) },
    { school: "ensam-casablanca", type: "INSCRIPTION", title: "Préinscriptions ENSAM", start: d(193), end: d(213) },
    { school: "ensa", type: "CONCOURS", title: "Concours écrit ENSA", start: d(226) },
    { school: "encg", type: "CONCOURS", title: "Concours TAFEM (ENCG)", start: d(224) },
    { school: "fmp-rabat", type: "CONCOURS", title: "Concours commun Médecine", start: d(231) },
    { school: "ensam-casablanca", type: "RESULTATS", title: "Résultats définitifs ENSAM", start: d(246) },
    { school: "uir", type: "ORAL", title: "Entretiens d'admission UIR", start: d(14), end: d(18) },
    { school: "ensa", type: "RESULTATS", title: "Résultats du concours ENSA (session précédente)", start: d(-140) },
  ];
  for (const e of events) {
    const ev = await db.event.create({
      data: { schoolId: bySlug[e.school], type: e.type, title: e.title, startDate: e.start, endDate: e.end ?? null },
    });
    ids.events.push(ev.id);
  }

  // Anciens concours (PDF générés)
  const papers: { school: string; subjects: string[]; years: number[] }[] = [
    { school: "ensa", subjects: ["Mathématiques", "Physique-Chimie"], years: [2024, 2025, 2026] },
    { school: "ensam-casablanca", subjects: ["Mathématiques", "Physique", "Français"], years: [2025, 2026] },
    { school: "encg", subjects: ["TAFEM"], years: [2024, 2025, 2026] },
    { school: "fmp-rabat", subjects: ["Mathématiques", "Physique", "Chimie", "SVT"], years: [2025, 2026] },
  ];
  for (const p of papers) {
    const school = SCHOOLS.find((s) => s.slug === p.school)!;
    for (const year of p.years) {
      for (const subject of p.subjects) {
        for (const type of ["EPREUVE", "CORRIGE"]) {
          if (type === "CORRIGE" && year === 2024 && subject !== "Mathématiques") continue;
          const label = type === "EPREUVE" ? "Épreuve" : "Corrigé";
          const title = `${school.acronym} ${year} — ${subject} (${label.toLowerCase()})`;
          const file = await storePdf([`${label} de ${subject} — Concours ${school.acronym} ${year}`, "Document de démonstration généré automatiquement.", "Remplacez-le par le vrai sujet depuis l'espace admin."]);
          const doc = await db.document.create({
            data: {
              title, type, year, subject, schoolId: bySlug[p.school], fileKey: file.key, size: file.size,
              fileName: `${school.acronym}-${year}-${subject}-${label}.pdf`.replace(/\s+/g, "-"), mimeType: "application/pdf",
              downloads: Math.floor(Math.random() * 400), searchText: searchText(title, subject, school.name),
            },
          });
          ids.documents.push(doc.id);
        }
      }
    }
  }

  // Actualités
  const now = Date.now();
  const day = 86_400_000;
  const news = [
    {
      slug: "candidatures-um6p-ouvertes", category: "INSCRIPTIONS", pinned: true, schools: ["um6p"], ago: 2,
      title: "Les candidatures à l'UM6P sont ouvertes",
      excerpt: "La session principale de candidatures est ouverte aux élèves de 2ème année bac. Voici les étapes et les pièces à préparer.",
      content: "La plateforme de candidature est ouverte pour la session principale.\n\n## Étapes\n\n1. Créer un compte sur la plateforme officielle\n2. Renseigner ses notes de 1ère année bac et du 1er semestre\n3. Passer les tests en ligne\n4. Entretien pour les candidats retenus\n\n## Conseils\n\n- N'attendez pas le dernier jour : les serveurs sont souvent saturés.\n- Préparez une version scannée de vos relevés de notes.",
    },
    {
      slug: "calendrier-concours-post-bac", category: "ORIENTATION", pinned: false, schools: ["ensa", "encg", "fmp-rabat", "cpge"], ago: 5,
      title: "Calendrier prévisionnel des concours post-bac",
      excerpt: "ENSA, ENCG, Médecine, CPGE… Toutes les dates à retenir pour ne rien rater après le bac.",
      content: "Retrouvez toutes les dates dans l'**agenda** du site, mis à jour au fil des annonces officielles.\n\n| Établissement | Inscriptions | Concours |\n|---|---|---|\n| ENSA | Juin – juillet | Juillet |\n| ENCG (TAFEM) | Juin – juillet | Juillet |\n| Médecine | Juin – juillet | Juillet |\n| CPGE | Juin | Sur dossier |\n\nAstuce : ajoutez vos écoles en favori (⭐) pour suivre leurs échéances dans « Mes écoles ».",
    },
    {
      slug: "seuils-ensa-analyse", category: "RESULTATS", pinned: false, schools: ["ensa"], ago: 9,
      title: "Seuils ENSA : l'évolution sur 4 ans",
      excerpt: "Les seuils de présélection augmentent légèrement chaque année. Comparez avec votre note grâce au simulateur.",
      content: "Les seuils de présélection du réseau ENSA ont progressé d'environ 0,15 point par an.\n\nConsultez le tableau complet sur la fiche ENSA et utilisez le **simulateur** pour savoir où vous vous situez.",
    },
    {
      slug: "bourse-minhaty-guide", category: "BOURSES", pinned: false, schools: [], ago: 14,
      title: "Bourse d'études : comment déposer sa demande",
      excerpt: "Conditions, calendrier et documents nécessaires pour la bourse de l'enseignement supérieur.",
      content: "La demande de bourse se fait en ligne après l'obtention du bac.\n\n## Documents\n\n- CIN de l'étudiant et des parents\n- Attestation de revenus\n- Relevé de notes du bac\n\nPensez à vérifier le statut de votre dossier régulièrement.",
    },
    {
      slug: "preparer-concours-ensam", category: "CONCOURS", pinned: false, schools: ["ensam-casablanca", "ensam-meknes"], ago: 20,
      title: "Comment préparer le concours ENSAM",
      excerpt: "Programme, type de questions et méthode : nos conseils pour réussir l'épreuve écrite.",
      content: "Le concours porte sur les **mathématiques**, la **physique** et le **français**.\n\n- Entraînez-vous sur les anciens sujets (disponibles sur la fiche de l'école)\n- Chronométrez-vous : la gestion du temps est décisive\n- Révisez en priorité les chapitres de 2ème année bac",
    },
    {
      slug: "medecine-liste-convoques", category: "RESULTATS", pinned: false, schools: ["fmp-rabat"], ago: 160,
      title: "Médecine : liste des candidats convoqués au concours",
      excerpt: "La liste des candidats présélectionnés pour le concours écrit est disponible en téléchargement.",
      content: "La liste des candidats convoqués est disponible ci-dessous. Vérifiez votre centre d'examen et munissez-vous de votre CIN et de votre convocation.",
      attachment: true,
    },
  ];
  for (const n of news) {
    const item = await db.news.create({
      data: {
        slug: n.slug, title: n.title, excerpt: n.excerpt, content: `${n.content}\n\n*Article de démonstration.*`, category: n.category,
        pinned: n.pinned, publishedAt: new Date(now - n.ago * day), views: Math.floor(Math.random() * 3000),
        searchText: searchText(n.title, n.excerpt),
        schools: { connect: n.schools.map((s) => ({ id: bySlug[s] })) },
      },
    });
    ids.news.push(item.id);
    if (n.attachment) {
      const file = await storePdf(["Liste des candidats convoqués — Médecine", "Document de démonstration."]);
      const doc = await db.document.create({
        data: {
          title: "Liste des convoqués au concours de Médecine", type: "LISTE_PRESELECTION", year: 2026, newsId: item.id,
          schoolId: bySlug["fmp-rabat"], fileKey: file.key, size: file.size, fileName: "liste-convoques-medecine.pdf",
          mimeType: "application/pdf", searchText: searchText("Liste des convoqués médecine"),
        },
      });
      ids.documents.push(doc.id);
    }
  }

  await db.setting.upsert({ where: { key: "demoContent" }, update: { value: JSON.stringify(ids) }, create: { key: "demoContent", value: JSON.stringify(ids) } });
  await db.setting.upsert({
    where: { key: "bannerEnabled" }, update: {}, create: { key: "bannerEnabled", value: "true" },
  });
  await db.setting.upsert({
    where: { key: "bannerText" }, update: {}, create: { key: "bannerText", value: "Candidatures UM6P ouvertes — clôture bientôt !" },
  });
  await db.setting.upsert({
    where: { key: "bannerLink" }, update: {}, create: { key: "bannerLink", value: "/actualites/candidatures-um6p-ouvertes" },
  });
  console.log(`✔ Démo : ${ids.schools.length} écoles, ${ids.news.length} actus, ${ids.documents.length} documents, ${ids.events.length} dates`);
}

base()
  .then(() => (withDemo ? demo() : undefined))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
