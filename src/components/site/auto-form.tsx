"use client";

import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/** Formulaire GET qui se soumet automatiquement quand un select change. */
export function AutoSubmitForm({ children, action, className, ...props }: ComponentProps<"form"> & { action: string }) {
  const router = useRouter();

  function navigate(form: HTMLFormElement) {
    const params = new URLSearchParams();
    new FormData(form).forEach((value, key) => {
      if (typeof value === "string" && value.trim()) params.set(key, value.trim());
    });
    const qs = params.toString();
    router.push(qs ? `${action}?${qs}` : action, { scroll: false });
  }

  return (
    <form
      {...props}
      action={action}
      className={className}
      onChange={(e) => {
        if ((e.target as HTMLElement).tagName === "SELECT") navigate(e.currentTarget);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        navigate(e.currentTarget);
      }}
    >
      {children}
    </form>
  );
}
