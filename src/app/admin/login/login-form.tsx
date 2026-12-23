"use client";

import { login } from "@/actions/auth";
import { FormMessage, SubmitButton, useActionForm } from "@/components/admin/form-parts";
import { Field, Input } from "@/components/ui";

export function LoginForm({ next }: { next?: string }) {
  const { state, onSubmit, pending } = useActionForm(login);
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-card">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="username" required autoFocus />
      </Field>
      <Field label="Mot de passe" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <FormMessage state={state} />
      <SubmitButton className="w-full" pending={pending}>Se connecter</SubmitButton>
    </form>
  );
}
