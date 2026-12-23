"use client";

import { Trash2 } from "lucide-react";
import { changePassword } from "@/actions/auth";
import { deleteCategory, deleteFiliere, saveCategory, saveFiliere, saveSettings } from "@/actions/settings";
import { ConfirmAction, FormMessage, SubmitButton, useActionForm, useResetOnSuccess } from "./form-parts";
import { CategoryIcon } from "@/components/icons";
import { Checkbox, Field, Input, Select } from "@/components/ui";
import { CATEGORY_ICONS } from "@/lib/constants";
import type { SiteSettings } from "@/lib/settings";

export function SiteSettingsForm({ settings }: { settings: SiteSettings }) {
  const { state, onSubmit, pending } = useActionForm(saveSettings);
  const err = state?.fieldErrors ?? {};
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nom du site"><Input name="siteName" defaultValue={settings.siteName} /></Field>
        <Field label="Slogan"><Input name="tagline" defaultValue={settings.tagline} /></Field>
      </div>
      <div className="space-y-3 rounded-xl border border-line p-4">
        <Checkbox name="bannerEnabled" defaultChecked={settings.bannerEnabled === "true"} label="Bandeau d'annonce" hint="Message affiché tout en haut du site (ex. « Résultats du bac publiés ! »)." />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Texte du bandeau"><Input name="bannerText" defaultValue={settings.bannerText} /></Field>
          <Field label="Lien du bandeau" hint="Ex. /actualites/resultats-bac"><Input name="bannerLink" defaultValue={settings.bannerLink} /></Field>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Chaîne WhatsApp" error={err.whatsappUrl} hint="Affiche un bouton « Rejoindre » sur le site."><Input name="whatsappUrl" defaultValue={settings.whatsappUrl} placeholder="https://whatsapp.com/channel/…" /></Field>
        <Field label="Instagram" error={err.instagramUrl}><Input name="instagramUrl" defaultValue={settings.instagramUrl} placeholder="https://instagram.com/…" /></Field>
        <Field label="TikTok" error={err.tiktokUrl}><Input name="tiktokUrl" defaultValue={settings.tiktokUrl} placeholder="https://tiktok.com/@…" /></Field>
        <Field label="Telegram" error={err.telegramUrl}><Input name="telegramUrl" defaultValue={settings.telegramUrl} placeholder="https://t.me/…" /></Field>
        <Field label="Email de contact"><Input name="contactEmail" type="email" defaultValue={settings.contactEmail} /></Field>
      </div>
      <div className="flex items-center justify-end gap-3">
        <FormMessage state={state} className="mr-auto" />
        <SubmitButton pending={pending}>Enregistrer</SubmitButton>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const { state, onSubmit, pending } = useActionForm(changePassword);
  const formRef = useResetOnSuccess(state, true);
  const err = state?.fieldErrors ?? {};
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4">
      <Field label="Mot de passe actuel" error={err.current}><Input name="current" type="password" autoComplete="current-password" required /></Field>
      <Field label="Nouveau mot de passe" hint="10 caractères minimum." error={err.password}><Input name="password" type="password" autoComplete="new-password" required /></Field>
      <Field label="Confirmer" error={err.confirm}><Input name="confirm" type="password" autoComplete="new-password" required /></Field>
      <div className="flex items-center justify-end gap-3">
        <FormMessage state={state} className="mr-auto" />
        <SubmitButton pending={pending}>Changer le mot de passe</SubmitButton>
      </div>
    </form>
  );
}

type Filiere = { id: string; code: string; name: string; order: number; _count: { seuils: number } };

export function FiliereRow({ filiere }: { filiere?: Filiere }) {
  const { state, onSubmit, pending } = useActionForm(saveFiliere.bind(null, filiere?.id ?? null));
  const formRef = useResetOnSuccess(state, !filiere);
  return (
    <div>
      <div className="flex items-center gap-1">
        <form ref={formRef} onSubmit={onSubmit} className="grid flex-1 grid-cols-[80px_minmax(0,1fr)_64px_auto] items-center gap-2">
          <Input name="code" defaultValue={filiere?.code} placeholder="Code" required className="h-9 font-semibold uppercase" />
          <Input name="name" defaultValue={filiere?.name} placeholder="Nom de la filière" required className="h-9" />
          <Input name="order" type="number" defaultValue={filiere?.order ?? 99} className="h-9" aria-label="Ordre" />
          <SubmitButton pending={pending} variant="secondary" className="h-9 px-3 text-[13px]">{filiere ? "OK" : "Ajouter"}</SubmitButton>
        </form>
        {filiere &&
          (filiere._count.seuils === 0 ? (
            <ConfirmAction action={deleteFiliere.bind(null, filiere.id)} message={`Supprimer la filière ${filiere.code} ?`} className="inline-flex size-9 items-center justify-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger">
              <Trash2 className="size-4" />
            </ConfirmAction>
          ) : (
            <span className="inline-flex h-9 w-14 items-center justify-center text-[11px] text-ink-3" title="Utilisée par des seuils : suppression impossible">{filiere._count.seuils} s.</span>
          ))}
        {!filiere && <span className="w-14" />}
      </div>
      {state?.error && <p className="mt-1 text-xs font-semibold text-danger">{state.error}</p>}
    </div>
  );
}

type Category = { id: string; name: string; slug: string; icon: string; description: string | null; order: number; _count: { schools: number } };

export function CategoryRow({ category }: { category?: Category }) {
  const { state, onSubmit, pending } = useActionForm(saveCategory.bind(null, category?.id ?? null));
  const formRef = useResetOnSuccess(state, !category);
  return (
    <div className="rounded-xl border border-line p-3">
      <div className="flex items-start gap-1">
        <form ref={formRef} onSubmit={onSubmit} className="grid flex-1 gap-2 md:grid-cols-[150px_minmax(0,1fr)_minmax(0,1.4fr)_64px_auto] md:items-center">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <CategoryIcon name={category?.icon} className="size-4" />
            </span>
            <Select name="icon" defaultValue={category?.icon ?? "graduation-cap"} className="h-9 text-xs" aria-label="Icône">
              {CATEGORY_ICONS.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </Select>
          </div>
          <Input name="name" defaultValue={category?.name} placeholder="Nom du domaine" required className="h-9 font-semibold" />
          <Input name="description" defaultValue={category?.description ?? ""} placeholder="Description courte" className="h-9" />
          <Input name="order" type="number" defaultValue={category?.order ?? 99} className="h-9" aria-label="Ordre" />
          <input type="hidden" name="slug" value={category?.slug ?? ""} />
          <SubmitButton pending={pending} variant="secondary" className="h-9 px-3 text-[13px]">{category ? "OK" : "Ajouter"}</SubmitButton>
        </form>
        {category ? (
          <ConfirmAction
            action={deleteCategory.bind(null, category.id)}
            message={`Supprimer le domaine « ${category.name} » ? Ses ${category._count.schools} école(s) n'auront plus de domaine.`}
            className="inline-flex size-9 items-center justify-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 className="size-4" />
          </ConfirmAction>
        ) : (
          <span className="w-9" />
        )}
      </div>
      {state?.error && <p className="mt-1 text-xs font-semibold text-danger">{state.error}</p>}
    </div>
  );
}
