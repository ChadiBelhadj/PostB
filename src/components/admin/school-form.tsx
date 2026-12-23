"use client";

import { useState } from "react";
import type { School } from "@prisma/client";
import { saveSchool } from "@/actions/schools";
import { FormMessage, SubmitButton, useActionForm } from "./form-parts";
import { ImageUpload } from "./image-upload";
import { MarkdownEditor } from "./markdown-editor";
import { Panel } from "./admin-ui";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui";
import { ACCESS_MODES, SECTORS } from "@/lib/constants";
import { cn } from "@/lib/utils";

type Props = {
  school: (School & { filieres: { id: string }[] }) | null;
  categories: { id: string; name: string }[];
  filieres: { id: string; code: string; name: string }[];
  networks: { id: string; name: string; acronym: string | null }[];
};

export function SchoolForm({ school, categories, filieres, networks }: Props) {
  const { state, onSubmit, pending } = useActionForm(saveSchool.bind(null, school?.id ?? null));
  const [weights, setWeights] = useState({
    n: school?.weightNational ?? 75,
    r: school?.weightRegional ?? 25,
    c: school?.weightCC ?? 0,
  });
  const [selectedFilieres, setSelectedFilieres] = useState<string[]>(school?.filieres.map((f) => f.id) ?? []);
  const sum = weights.n + weights.r + weights.c;
  const err = state?.fieldErrors ?? {};

  return (
    <form onSubmit={onSubmit} className="space-y-6 pb-24">
      <Panel title="Identité">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Nom complet *" error={err.name} className="md:col-span-2">
            <Input name="name" defaultValue={school?.name} required placeholder="École Nationale des Sciences Appliquées de Tanger" />
          </Field>
          <Field label="Sigle" hint="Ex. ENSA, ENCG, FMP" error={err.acronym}>
            <Input name="acronym" defaultValue={school?.acronym ?? ""} />
          </Field>
          <Field label="Ville" error={err.city}>
            <Input name="city" defaultValue={school?.city ?? ""} placeholder="Casablanca" />
          </Field>
          <Field label="Domaine" error={err.categoryId}>
            <Select name="categoryId" defaultValue={school?.categoryId ?? ""}>
              <option value="">— Aucun —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Secteur">
            <Select name="sector" defaultValue={school?.sector ?? "PUBLIC"}>
              {SECTORS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </Select>
          </Field>
          <Field
            label="Réseau (école parente)"
            hint="Ex. ENSA Tanger → réseau ENSA. Les seuils, conditions et concours du réseau s'affichent si l'école n'a pas les siens."
            error={err.parentId}
            className="md:col-span-2"
          >
            <Select name="parentId" defaultValue={school?.parentId ?? ""}>
              <option value="">— Établissement indépendant —</option>
              {networks.map((n) => (
                <option key={n.id} value={n.id}>{n.acronym ? `${n.acronym} — ` : ""}{n.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Résumé" hint="1 à 2 phrases affichées sur les cartes (400 caractères max)." error={err.summary} className="md:col-span-2">
            <Textarea name="summary" defaultValue={school?.summary ?? ""} rows={2} maxLength={400} />
          </Field>
          <Field label="Logo">
            <ImageUpload name="logo" defaultValue={school?.logo} />
          </Field>
          <Field label="Adresse de la page" hint="Laisser vide pour la générer depuis le nom." error={err.slug}>
            <div className="flex items-center rounded-xl border border-line bg-surface-2 pl-3 text-sm text-ink-3">
              /ecoles/
              <input name="slug" defaultValue={school?.slug ?? ""} className="h-10 flex-1 rounded-r-xl bg-surface px-2 text-ink outline-none" />
            </div>
          </Field>
          <div className="grid gap-2 md:col-span-2 md:grid-cols-2">
            <Checkbox name="published" defaultChecked={school?.published ?? true} label="Publiée" hint="Visible sur le site public." />
            <Checkbox name="featured" defaultChecked={school?.featured ?? false} label="Mise en avant" hint="Affichée sur la page d'accueil." />
          </div>
        </div>
      </Panel>

      <Panel title="Admission" description="Conditions, filières acceptées et calcul de la note de présélection.">
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Mode d'accès">
              <Select name="accessMode" defaultValue={school?.accessMode ?? "CONCOURS"}>
                {ACCESS_MODES.map((a) => (
                  <option key={a.value} value={a.value}>{a.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Nombre de places" error={err.places}>
              <Input name="places" type="number" min={0} defaultValue={school?.places ?? ""} />
            </Field>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[13px] font-semibold text-ink">Filières du bac acceptées</span>
              <span className="flex gap-3 text-xs font-semibold">
                <button type="button" className="text-primary" onClick={() => setSelectedFilieres(filieres.map((f) => f.id))}>Tout</button>
                <button type="button" className="text-ink-3" onClick={() => setSelectedFilieres([])}>Aucune</button>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
              {filieres.map((f) => {
                const on = selectedFilieres.includes(f.id);
                return (
                  <label key={f.id} className={cn("flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-sm", on ? "border-primary bg-primary-soft text-ink" : "border-line text-ink-2")} title={f.name}>
                    <input
                      type="checkbox"
                      name="filiereIds"
                      value={f.id}
                      checked={on}
                      onChange={() => setSelectedFilieres((s) => (on ? s.filter((x) => x !== f.id) : [...s, f.id]))}
                      className="accent-[var(--primary)]"
                    />
                    <span className="font-semibold">{f.code}</span>
                    <span className="truncate text-xs text-ink-3">{f.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[13px] font-semibold text-ink">Formule de la note de présélection (%)</p>
            <div className="grid grid-cols-3 gap-3">
              {([
                ["weightNational", "n", "National"],
                ["weightRegional", "r", "Régional"],
                ["weightCC", "c", "Contrôle continu"],
              ] as const).map(([name, k, label]) => (
                <Field key={name} label={<span className="font-medium text-ink-2">{label}</span>}>
                  <Input
                    name={name}
                    type="number"
                    min={0}
                    max={100}
                    value={weights[k]}
                    onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value) || 0 })}
                  />
                </Field>
              ))}
            </div>
            <p className={cn("mt-1.5 text-xs font-semibold", sum === 100 ? "text-ink-3" : "text-danger")}>
              Total : {sum} % {sum !== 100 && "— doit faire 100 %"}
            </p>
            <p className="mt-1 text-xs text-ink-3">Utilisée par le simulateur. Pour un réseau, saisissez la formule sur l&apos;école parente.</p>
          </div>
          <Field label="Remarque sur le calcul" hint="Ex. « Bonus de 5 % pour les mentions Très Bien »" error={err.formulaNote}>
            <Input name="formulaNote" defaultValue={school?.formulaNote ?? ""} />
          </Field>
          <Field label="Conditions d'accès" hint="Qui peut candidater, âge limite, pièces du dossier…">
            <MarkdownEditor name="conditions" defaultValue={school?.conditions} rows={10} />
          </Field>
          <Field label="Étapes de sélection" hint="Préinscription → présélection → concours → résultats…">
            <MarkdownEditor name="procedure" defaultValue={school?.procedure} rows={6} />
          </Field>
        </div>
      </Panel>

      <Panel title="Infos pratiques">
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Diplôme délivré"><Input name="diploma" defaultValue={school?.diploma ?? ""} placeholder="Diplôme d'ingénieur d'État" /></Field>
          <Field label="Durée"><Input name="duration" defaultValue={school?.duration ?? ""} placeholder="5 ans" /></Field>
          <Field label="Frais"><Input name="fees" defaultValue={school?.fees ?? ""} placeholder="Gratuit / 60 000 DH par an" /></Field>
          <Field label="Site officiel" error={err.website}><Input name="website" defaultValue={school?.website ?? ""} placeholder="https://" /></Field>
          <Field label="Plateforme d'inscription" error={err.inscriptionUrl}><Input name="inscriptionUrl" defaultValue={school?.inscriptionUrl ?? ""} placeholder="https://" /></Field>
          <Field label="Téléphone"><Input name="phone" defaultValue={school?.phone ?? ""} /></Field>
          <Field label="Email"><Input name="email" type="email" defaultValue={school?.email ?? ""} /></Field>
          <Field label="Adresse" className="md:col-span-2"><Input name="address" defaultValue={school?.address ?? ""} /></Field>
        </div>
      </Panel>

      <Panel title="Présentation" description="Description détaillée : formations, spécialités, débouchés, vie étudiante…">
        <MarkdownEditor name="description" defaultValue={school?.description} rows={12} />
      </Panel>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-4 py-3 sm:px-8">
          <FormMessage state={state} className="mr-auto" />
          <SubmitButton pending={pending}>{school ? "Enregistrer" : "Créer l'école"}</SubmitButton>
        </div>
      </div>
    </form>
  );
}
