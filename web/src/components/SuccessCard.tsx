import { CircleCheck, Share2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { whatsappShareUrl } from "../lib/share.ts";

const RETURN_MS = 5000;

const secondaryButton =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-plaza bg-card px-4 text-base font-semibold text-plaza hover:bg-plaza-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plaza focus-visible:ring-offset-2 focus-visible:ring-offset-card";

const primaryLink =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-plaza px-4 text-base font-semibold text-white hover:bg-plaza-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plaza focus-visible:ring-offset-2 focus-visible:ring-offset-card";

export function SuccessCard({ email, onBack }: { email: string; onBack: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    titleRef.current?.focus();
    const timer = window.setTimeout(() => onBackRef.current(), RETURN_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const shareUrl = whatsappShareUrl(window.location.href);

  return (
    <section aria-labelledby="success-title" className="notice-in text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-plaza-soft text-plaza">
        <CircleCheck className="size-8" aria-hidden="true" />
      </div>
      <h2
        id="success-title"
        ref={titleRef}
        tabIndex={-1}
        className="mt-4 font-serif text-2xl leading-tight font-semibold tracking-tight text-ink outline-none"
      >
        Ya estás suscrito
      </h2>
      <p className="mt-3 text-left text-base leading-relaxed text-ink">
        Guardamos <strong className="font-semibold">{email}</strong>. Te vamos a escribir cuando haya
        ofertas de tus perfiles. En unos segundos volvés al formulario.
      </p>
      <div className="mt-6 grid gap-3">
        <button type="button" onClick={onBack} className={secondaryButton}>
          Volver al formulario
        </button>
        <a href={shareUrl} target="_blank" rel="noopener noreferrer" className={primaryLink}>
          <Share2 className="size-5" aria-hidden="true" />
          Compartir por WhatsApp
        </a>
      </div>
    </section>
  );
}
