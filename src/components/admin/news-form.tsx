"use client";

import { useEffect, useState } from "react";
import type { News } from "@prisma/client";
import { saveNews } from "@/actions/news";
import { FormMessage, SubmitButton, useActionForm } from "./form-parts";
import { ImageUpload } from "./image-upload";
import { MarkdownEditor } from "./markdown-editor";
import { Panel } from "./admin-ui";
import { SchoolPicker } from "./school-picker";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui";
import { NEWS_CATEGORIES } from "@/lib/constants";

function toLocalInput(date: Date) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}

export function NewsForm({
  news,
  schools,
}: {
  news: (News & { schools: { id: string }[] }) | null;
  schools: { id: string; name: string; acronym: string | null }[];
}) {
  const { state, onSubmit, pending } = useActionForm(saveNews.bind(null, news?.id ?? null));
  // Heure locale du navigateur : calculée après le montage pour éviter un écart serveur/client.
  const [publishedAt, setPublishedAt] = useState("");
  useEffect(() => setPublishedAt(toLocalInput(news?.publishedAt ?? new Date())), [news?.publishedAt]);
  const err = state?.fieldErrors ?? {};
  const scheduled = !!publishedAt && new Date(publishedAt) > new Date();

  return (
    <form onSubmit={onSubmit} className="grid gap-6 pb-24 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <Panel>
          <div className="space-y-4">
            <Field label="Titre *" error={err.title}>
              <Input name="title" defaultValue={news?.title} required className="h-12 text-base font-semibold" placeholder="Ex. Inscriptions au concours ENSA ouvertes" dir="auto" />
            </Field>
            <Field label="Chapô" hint="Résumé affiché sur les cartes et partagé sur les réseaux." error={err.excerpt}>
              <Textarea name="excerpt" defaultValue={news?.excerpt ?? ""} rows={2} maxLength={400} dir="auto" />
            </Field>
            <Field label="Contenu" error={err.content}>
              <MarkdownEditor
                name="content"
                defaultValue={news?.content}
                rows={18}
                placeholder={"## Ce qu'il faut savoir\n\n- Date limite : …\n- Lien d'inscription : …"}
              />
            </Field>
          </div>
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel title="Publication">
          <div className="space-y-4">
            <Checkbox name="published" defaultChecked={news?.published ?? true} label="Publiée" hint="Décoche pour garder en brouillon." />
            <Checkbox name="pinned" defaultChecked={news?.pinned ?? false} label="Épinglée" hint="Reste en tête de liste et sur l'accueil." />
            <Field label="Date de publication" hint={scheduled ? "Programmée : visible à partir de cette date." : undefined} error={err.publishedAt}>
              <Input type="datetime-local" value={publishedAt} onChange={(e) => setPublishedAt(e.target.value)} />
              <input type="hidden" name="publishedAt" value={publishedAt ? new Date(publishedAt).toISOString() : (news?.publishedAt.toISOString() ?? "")} />
            </Field>
          </div>
        </Panel>
        <Panel title="Classement">
          <div className="space-y-4">
            <Field label="Catégorie">
              <Select name="category" defaultValue={news?.category ?? "ACTUALITE"}>
                {NEWS_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Écoles concernées" hint="L'actu s'affichera sur leur fiche.">
              <SchoolPicker name="schoolIds" options={schools} defaultValue={news?.schools.map((s) => s.id)} />
            </Field>
          </div>
        </Panel>
        <Panel title="Image & liens">
          <div className="space-y-4">
            <Field label="Image de couverture">
              <ImageUpload name="cover" defaultValue={news?.cover} aspect="wide" />
            </Field>
            <Field label="Source officielle" error={err.sourceUrl}>
              <Input name="sourceUrl" defaultValue={news?.sourceUrl ?? ""} placeholder="https://" />
            </Field>
            <Field label="Adresse de la page" hint="Générée depuis le titre si vide." error={err.slug}>
              <Input name="slug" defaultValue={news?.slug ?? ""} />
            </Field>
          </div>
        </Panel>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-4 py-3 sm:px-8">
          <FormMessage state={state} className="mr-auto" />
          <SubmitButton pending={pending}>{news ? "Enregistrer" : "Créer l'actualité"}</SubmitButton>
        </div>
      </div>
    </form>
  );
}
