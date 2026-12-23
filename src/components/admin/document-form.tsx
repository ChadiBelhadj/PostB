"use client";

import type { Document } from "@prisma/client";
import { updateDocument } from "@/actions/documents";
import { FormMessage, SubmitButton, useActionForm } from "./form-parts";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui";
import { DOC_TYPES } from "@/lib/constants";

export function DocumentForm({
  doc,
  schools,
  news,
}: {
  doc: Document;
  schools: { id: string; name: string; acronym: string | null }[];
  news: { id: string; title: string }[];
}) {
  const { state, onSubmit, pending } = useActionForm(updateDocument.bind(null, doc.id));
  const err = state?.fieldErrors ?? {};
  return (
    <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
      <Field label="Titre *" error={err.title} className="md:col-span-2">
        <Input name="title" defaultValue={doc.title} required />
      </Field>
      <Field label="Type">
        <Select name="type" defaultValue={doc.type}>
          {DOC_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </Select>
      </Field>
      <Field label="Année" error={err.year}>
        <Input name="year" inputMode="numeric" defaultValue={doc.year ?? ""} />
      </Field>
      <Field label="Matière" hint="Sert à associer sujet et corrigé.">
        <Input name="subject" defaultValue={doc.subject ?? ""} />
      </Field>
      <Field label="École">
        <Select name="schoolId" defaultValue={doc.schoolId ?? ""}>
          <option value="">— Aucune —</option>
          {schools.map((s) => (
            <option key={s.id} value={s.id}>{s.acronym && !s.name.startsWith(s.acronym) ? `${s.acronym} — ` : ""}{s.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="Actualité liée" className="md:col-span-2">
        <Select name="newsId" defaultValue={doc.newsId ?? ""}>
          <option value="">— Aucune —</option>
          {news.map((n) => (
            <option key={n.id} value={n.id}>{n.title}</option>
          ))}
        </Select>
      </Field>
      <Field label="Description (optionnel)" className="md:col-span-2">
        <Textarea name="description" defaultValue={doc.description ?? ""} rows={2} />
      </Field>
      <div className="md:col-span-2">
        <Checkbox name="published" defaultChecked={doc.published} label="Publié" hint="Visible et téléchargeable sur le site." />
      </div>
      <div className="flex items-center justify-end gap-3 md:col-span-2">
        <FormMessage state={state} className="mr-auto" />
        <SubmitButton pending={pending}>Enregistrer</SubmitButton>
      </div>
    </form>
  );
}
