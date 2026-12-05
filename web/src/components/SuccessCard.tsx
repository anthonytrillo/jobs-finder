import { CircleCheck, Share2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { whatsappShareUrl } from "../lib/share.ts";

const secondaryButton =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-plaza bg-card px-4 text-base font-semibold text-plaza hover:bg-plaza-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plaza focus-visible:ring-offset-2 focus-visible:ring-offset-card";

const primaryLink =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-plaza px-4 text-base font-semibold text-white hover:bg-plaza-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plaza focus-visible:ring-offset-2 focus-visible:ring-offset-card";

export function SuccessCard({ onReset }: { onReset: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const shareUrl = whatsappShareUrl(window.location.href);

  return (
    <section aria-labelledby="success-title" className="text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-plaza-soft text-plaza">
        <CircleCheck className="size-8" aria-hidden="true" />
      </div>
      <h2
        id="success-title"
        ref={titleRef}
        tabIndex={-1}
        className="mt-4 font-serif text-2xl leading-tight font-semibold tracking-tight text-ink outline-none"
      >
        Revisá tu correo
      </h2>
      <p className="mt-3 text-left text-base leading-relaxed text-ink">
        Te anotamos. Para confirmar la suscripción, abrí el mail que te acabamos de enviar. Si no
        aparece en la bandeja de entrada, mirá Spam y Promociones.
      </p>
      <div className="mt-6 grid gap-3">
        <button type="button" onClick={onReset} className={secondaryButton}>
          Suscribir otro correo
        </button>
        <a href={shareUrl} target="_blank" rel="noopener noreferrer" className={primaryLink}>
          <Share2 className="size-5" aria-hidden="true" />
          Compartir por WhatsApp
        </a>
      </div>
    </section>
  );
}
