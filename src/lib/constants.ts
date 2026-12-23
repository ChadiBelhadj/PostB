// Libellés partagés entre le site public et l'espace admin.

type Option = { value: string; label: string };

export const SECTORS: Option[] = [
  { value: "PUBLIC", label: "Public" },
  { value: "PRIVE", label: "Privé" },
  { value: "SEMI_PUBLIC", label: "Semi-public" },
  { value: "MILITAIRE", label: "Militaire" },
];

export const ACCESS_MODES: Option[] = [
  { value: "CONCOURS", label: "Présélection + concours" },
  { value: "DOSSIER", label: "Sélection sur dossier" },
  { value: "OUVERT", label: "Accès ouvert" },
];

export const DOC_TYPES: Option[] = [
  { value: "EPREUVE", label: "Épreuve (sujet)" },
  { value: "CORRIGE", label: "Corrigé" },
  { value: "LISTE_PRESELECTION", label: "Liste des présélectionnés" },
  { value: "LISTE_ADMIS", label: "Liste des admis" },
  { value: "LISTE_ATTENTE", label: "Liste d'attente" },
  { value: "AVIS", label: "Avis / Communiqué" },
  { value: "BROCHURE", label: "Brochure / Guide" },
  { value: "AUTRE", label: "Autre" },
];

export const CONCOURS_TYPES = ["EPREUVE", "CORRIGE"];
export const LIST_TYPES = ["LISTE_PRESELECTION", "LISTE_ADMIS", "LISTE_ATTENTE"];

export const NEWS_CATEGORIES: Option[] = [
  { value: "INSCRIPTIONS", label: "Inscriptions" },
  { value: "RESULTATS", label: "Résultats" },
  { value: "CONCOURS", label: "Concours" },
  { value: "BOURSES", label: "Bourses" },
  { value: "ORIENTATION", label: "Orientation" },
  { value: "ACTUALITE", label: "Actualité" },
];

export const EVENT_TYPES: Option[] = [
  { value: "INSCRIPTION", label: "Inscriptions" },
  { value: "CONCOURS", label: "Concours écrit" },
  { value: "ORAL", label: "Oral / Entretien" },
  { value: "RESULTATS", label: "Résultats" },
  { value: "AUTRE", label: "Autre" },
];

export const SEUIL_PHASES: Option[] = [
  { value: "PRESELECTION", label: "Présélection" },
  { value: "ADMISSION", label: "Admission (dernier admis)" },
  { value: "ATTENTE", label: "Liste d'attente" },
];

export const CATEGORY_ICONS = [
  "graduation-cap",
  "cpu",
  "briefcase",
  "stethoscope",
  "book-open",
  "landmark",
  "shield",
  "palette",
  "scale",
  "flask",
  "calculator",
  "plane",
  "leaf",
  "languages",
  "wrench",
  "award",
] as const;

export function labelOf(options: Option[], value: string | null | undefined) {
  if (!value) return "";
  return options.find((o) => o.value === value)?.label ?? value;
}

// Tonalités visuelles (classes Tailwind basées sur les tokens du thème)
export const NEWS_CATEGORY_TONE: Record<string, string> = {
  INSCRIPTIONS: "tone-blue",
  RESULTATS: "tone-green",
  CONCOURS: "tone-violet",
  BOURSES: "tone-amber",
  ORIENTATION: "tone-teal",
  ACTUALITE: "tone-gray",
};

export const EVENT_TYPE_TONE: Record<string, string> = {
  INSCRIPTION: "tone-blue",
  CONCOURS: "tone-violet",
  ORAL: "tone-teal",
  RESULTATS: "tone-green",
  AUTRE: "tone-gray",
};
