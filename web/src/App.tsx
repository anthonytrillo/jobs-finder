import { MapPin } from "lucide-react";
import { useState } from "react";
import { SiteFooter } from "./components/SiteFooter.tsx";
import { SubscribeForm } from "./components/SubscribeForm.tsx";
import { SuccessCard } from "./components/SuccessCard.tsx";

type View =
  | { kind: "form"; confirmedEmail: string | null; formKey: number }
  | { kind: "success"; email: string; formKey: number };

export function App() {
  const [view, setView] = useState<View>({ kind: "form", confirmedEmail: null, formKey: 0 });
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() ?? "";

  function showSuccess(email: string) {
    setView((current) => ({ kind: "success", email, formKey: current.formKey }));
  }

  function backToForm(email: string) {
    setView((current) => ({
      kind: "form",
      confirmedEmail: email,
      formKey: current.formKey + 1,
    }));
  }

  return (
    <div className="city-grid min-h-dvh">
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-4 pt-[max(1.75rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <header>
          <p className="font-serif text-sm font-semibold tracking-wide text-plaza">LaPlataJobs</p>
          <p className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1 text-sm font-medium text-ink">
            <MapPin className="size-4 shrink-0 text-plaza" aria-hidden="true" />
            La Plata · Berisso · Ensenada
          </p>
          <h1 className="mt-4 font-serif text-[1.7rem] leading-[1.15] font-semibold tracking-tight text-balance text-ink sm:text-[1.9rem]">
            Ofertas de trabajo en La Plata, directo a tu mail.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Recopilamos avisos locales (clasificados, portales y bolsas universitarias) y te
            enviamos solo los que coinciden con tu perfil. Gratis y sin spam.
          </p>
        </header>

        <main className="mt-6 rounded-2xl border border-line bg-card p-4 shadow-[0_18px_50px_-28px_rgba(28,25,21,0.55)] sm:p-6">
          {view.kind === "success" ? (
            <SuccessCard email={view.email} onBack={() => backToForm(view.email)} />
          ) : (
            <SubscribeForm
              key={view.formKey}
              siteKey={siteKey}
              confirmedEmail={view.confirmedEmail}
              onSuccess={showSuccess}
            />
          )}
        </main>

        <SiteFooter />
      </div>
    </div>
  );
}
