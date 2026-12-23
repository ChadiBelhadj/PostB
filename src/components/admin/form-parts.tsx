"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import type { ActionState } from "@/lib/forms";
import { cn } from "@/lib/utils";

/**
 * Soumet un formulaire à une action serveur sans la réinitialisation automatique
 * de React 19 (les saisies sont conservées en cas d'erreur de validation).
 */
export function useActionForm(fn: (prev: ActionState, formData: FormData) => Promise<ActionState>) {
  const [state, dispatch, pending] = useActionState(fn, null);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => dispatch(formData));
  };
  return { state, onSubmit, pending };
}

/** Vide le formulaire après un succès (utile pour les formulaires « ajouter »). */
export function useResetOnSuccess(state: ActionState, enabled: boolean) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (enabled && state?.ok) ref.current?.reset();
  }, [state, enabled]);
  return ref;
}

export function SubmitButton({
  children,
  variant = "primary",
  className,
  pending: pendingProp,
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
  pending?: boolean;
}) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <Button type="submit" variant={variant} disabled={pending} className={className}>
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </Button>
  );
}

/** Message de succès (disparaît après 4 s) ou d'erreur sous un formulaire. */
export function FormMessage({ state, className }: { state: ActionState; className?: string }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    setVisible(true);
    if (state?.ok) {
      const t = setTimeout(() => setVisible(false), 4000);
      return () => clearTimeout(t);
    }
  }, [state]);

  if (!state || !visible || (!state.error && !state.message)) return null;
  return (
    <div
      role={state.error ? "alert" : "status"}
      className={cn(
        "flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold",
        state.error ? "bg-danger-soft text-danger" : "tone-green",
        className,
      )}
    >
      {state.error ? <CircleAlert className="size-4 shrink-0" /> : <CheckCircle2 className="size-4 shrink-0" />}
      {state.error ?? state.message}
    </div>
  );
}

/** Bouton qui exécute une action serveur après confirmation. */
export function ConfirmAction({
  action,
  message,
  children,
  className,
}: {
  action: () => Promise<void>;
  message: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
      className="contents"
    >
      <ConfirmSubmit className={className}>{children}</ConfirmSubmit>
    </form>
  );
}

function ConfirmSubmit({ children, className }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cn("disabled:opacity-50", className)}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : children}
    </button>
  );
}

/** Petit formulaire d'action immédiate (ex. basculer publié / épinglé). */
export function InstantAction({ action, children, className, title }: { action: () => Promise<void>; children: ReactNode; className?: string; title?: string }) {
  return (
    <form action={action} className="contents">
      <ConfirmSubmit className={className}>
        <span title={title} className="contents">{children}</span>
      </ConfirmSubmit>
    </form>
  );
}
