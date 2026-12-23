"use client";

import { useEffect, useRef, useState } from "react";
import type { Event } from "@prisma/client";
import { saveEvent } from "@/actions/events";
import { FormMessage, SubmitButton, useActionForm } from "./form-parts";
import { Field, Input, Select } from "@/components/ui";
import { EVENT_TYPES, labelOf } from "@/lib/constants";

type SchoolOption = { id: string; name: string; acronym: string | null };

export function EventForm({
  event,
  schools,
  schoolId,
  onDone,
}: {
  event?: Event | null;
  schools?: SchoolOption[];
  schoolId?: string;
  onDone?: () => void;
}) {
  const { state, onSubmit, pending } = useActionForm(saveEvent.bind(null, event?.id ?? null));
  const formRef = useRef<HTMLFormElement>(null);
  const [type, setType] = useState(event?.type ?? "INSCRIPTION");
  const [school, setSchool] = useState(event?.schoolId ?? schoolId ?? "");
  const [title, setTitle] = useState(event?.title ?? "");
  const [touched, setTouched] = useState(!!event);
  const err = state?.fieldErrors ?? {};

  // Titre suggéré automatiquement (« Inscriptions — ENSA ») tant qu'il n'a pas été modifié.
  useEffect(() => {
    if (touched) return;
    const s = schools?.find((x) => x.id === school);
    const name = s ? (s.acronym && !s.name.startsWith(s.acronym) ? s.acronym : s.name) : "";
    setTitle(`${labelOf(EVENT_TYPES, type)}${name ? ` — ${name}` : ""}`);
  }, [type, school, schools, touched]);

  useEffect(() => {
    if (state?.ok && !event) {
      formRef.current?.reset();
      setTouched(false);
      onDone?.();
    }
  }, [state, event, onDone]);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
      {schoolId ? (
        <input type="hidden" name="schoolId" value={schoolId} />
      ) : (
        <Field label="École" hint="Laisser vide pour une date générale (ex. résultats du bac).">
          <Select name="schoolId" value={school} onChange={(e) => setSchool(e.target.value)}>
            <option value="">— Général —</option>
            {schools?.map((s) => (
              <option key={s.id} value={s.id}>{s.acronym && !s.name.startsWith(s.acronym) ? `${s.acronym} — ` : ""}{s.name}</option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Type">
        <Select name="type" value={type} onChange={(e) => setType(e.target.value)}>
          {EVENT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </Select>
      </Field>
      <Field label="Titre *" error={err.title} className="md:col-span-2">
        <Input
          name="title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setTouched(true);
          }}
          required
        />
      </Field>
      <Field label={type === "INSCRIPTION" ? "Ouverture *" : "Date *"} error={err.startDate}>
        <Input name="startDate" type="date" defaultValue={event?.startDate} required />
      </Field>
      <Field label={type === "INSCRIPTION" ? "Clôture" : "Date de fin (optionnel)"} error={err.endDate} hint={type === "INSCRIPTION" ? "Indispensable pour afficher « Inscriptions ouvertes »." : undefined}>
        <Input name="endDate" type="date" defaultValue={event?.endDate ?? ""} />
      </Field>
      <Field label="Lien (inscription, résultats…)" error={err.link} className="md:col-span-2">
        <Input name="link" defaultValue={event?.link ?? ""} placeholder="https://" />
      </Field>
      <Field label="Précision (optionnel)" className="md:col-span-2">
        <Input name="description" defaultValue={event?.description ?? ""} placeholder="Ex. Concours à 8h30, se munir de la CIN" />
      </Field>
      <div className="flex items-center justify-end gap-3 md:col-span-2">
        <FormMessage state={state} className="mr-auto" />
        <SubmitButton pending={pending}>{event ? "Enregistrer" : "Ajouter la date"}</SubmitButton>
      </div>
    </form>
  );
}
