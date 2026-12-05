import { Briefcase, Check, GraduationCap, LoaderCircle, Wrench } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { INTERESTS, ZONES, type InterestId, type ZoneId } from "../lib/constants.ts";
import { sanitizeEmail, sanitizeName } from "../lib/sanitize.ts";
import { isHttpUrl, postSubscription, SubscribeError, toPayload } from "../lib/submit.ts";
import { firstFieldMessage, validateSubscription, type FieldErrors } from "../lib/validation.ts";
import { TurnstileWidget, type TurnstileHandle } from "./TurnstileWidget.tsx";

const ICONS = {
  OFICIOS: Wrench,
  ESTUDIANTES: GraduationCap,
  ADMINISTRATIVO: Briefcase,
} as const;

const submitButton =
  "flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-plaza px-4 text-base font-semibold text-white hover:bg-plaza-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-plaza focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-wait disabled:opacity-70";

type Props = {
  siteKey: string;
  confirmedEmail: string | null;
  onSuccess: (email: string) => void;
};

export function SubscribeForm({ siteKey, confirmedEmail, onSuccess }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [interests, setInterests] = useState<InterestId[]>([]);
  const [zone, setZone] = useState<ZoneId>("all");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileFailed, setTurnstileFailed] = useState(false);
  const [touched, setTouched] = useState({ name: false, email: false });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pendingLabel, setPendingLabel] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const sendingRef = useRef(false);
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  const confirmedRef = useRef<HTMLParagraphElement>(null);
  const turnstileRef = useRef<TurnstileHandle>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const interestsRef = useRef<HTMLFieldSetElement>(null);
  const turnstileErrorRef = useRef<HTMLParagraphElement>(null);

  const turnstileConfigured = Boolean(siteKey) && !turnstileFailed;
  const validation = validateSubscription({
    name,
    email,
    interests,
    zone,
    turnstileToken,
    turnstileConfigured,
  });
  const errors = validation.ok ? {} : validation.errors;
  const suggestion = validation.ok ? null : validation.suggestion;

  const showNameError = (submitted || touched.name) && Boolean(errors.name);
  const showEmailError = Boolean(suggestion) || ((submitted || touched.email) && Boolean(errors.email));
  const showInterestsError = submitted && Boolean(errors.interests);
  const showTurnstileError = submitted && Boolean(errors.turnstile);
  const feedback = formError ?? (submitted ? firstFieldMessage(errors) : null);

  useEffect(() => {
    confirmedRef.current?.focus();
  }, []);

  useEffect(() => {
    if (attempt === 0) {
      return;
    }
    feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [attempt]);

  function toggleInterest(id: InterestId) {
    setInterests((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function applySuggestion() {
    if (!suggestion) {
      return;
    }
    setEmail(suggestion);
    setTouched((current) => ({ ...current, email: true }));
    emailRef.current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sendingRef.current) {
      return;
    }

    setSubmitted(true);
    setFormError(null);
    setAttempt((current) => current + 1);
    sendingRef.current = true;
    setSubmitting(true);
    setPendingLabel("Revisando...");

    try {
      await waitForClickFeedback();

      const cleanName = sanitizeName(name);
      const cleanEmail = sanitizeEmail(email);
      setName(cleanName);
      setEmail(cleanEmail);

      if (websiteUrl.trim() !== "") {
        onSuccess(cleanEmail || "tu correo");
        return;
      }

      const result = validateSubscription({
        name: cleanName,
        email: cleanEmail,
        interests,
        zone,
        turnstileToken,
        turnstileConfigured,
      });

      if (!result.ok) {
        focusFirstError(result.errors, {
          name: nameRef,
          email: emailRef,
          interests: interestsRef,
          turnstile: turnstileErrorRef,
        });
        return;
      }

      const webhookUrl = import.meta.env.VITE_WEBHOOK_URL?.trim() ?? "";
      if (!isHttpUrl(webhookUrl)) {
        setFormError("Ahora no podemos anotar suscripciones. Probá más tarde.");
        return;
      }

      setPendingLabel("Suscribiendo...");
      await postSubscription(toPayload(result.value), webhookUrl);
      onSuccess(result.value.email);
    } catch (error) {
      turnstileRef.current?.reset();
      setTurnstileToken("");
      if (error instanceof SubscribeError && error.kind === "duplicate") {
        setFormError(
          "Ese correo ya está anotado. Si no te llegan las ofertas, revisá Spam o Promociones.",
        );
      } else if (error instanceof SubscribeError && error.kind === "connection") {
        setFormError(
          "No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo. Tus datos siguen acá.",
        );
      } else {
        setFormError(
          "No pudimos completar la suscripción. Probá de nuevo en unos minutos. Tus datos siguen acá.",
        );
      }
    } finally {
      sendingRef.current = false;
      setSubmitting(false);
      setPendingLabel(null);
    }
  }

  return (
    <form className="relative grid gap-5" noValidate onSubmit={handleSubmit} aria-busy={submitting}>
      {confirmedEmail ? (
        <p
          ref={confirmedRef}
          role="status"
          tabIndex={-1}
          className="notice-in rounded-xl bg-plaza-soft px-3 py-3 text-sm font-medium text-plaza outline-none"
        >
          Listo. Anotamos a {confirmedEmail}.
        </p>
      ) : null}
      <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="website_url">Dejá este campo vacío</label>
        <input
          id="website_url"
          name="website_url"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={websiteUrl}
          onChange={(event) => setWebsiteUrl(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="name" className="mb-2 block text-sm font-semibold text-ink">
          Nombre
        </label>
        <input
          ref={nameRef}
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          required
          maxLength={120}
          disabled={submitting}
          value={name}
          aria-invalid={showNameError}
          aria-describedby={showNameError ? "name-error" : undefined}
          placeholder="Ana Pérez"
          className={fieldClass(showNameError ? "danger" : "normal")}
          onBlur={() => {
            setName(sanitizeName(name));
            setTouched((current) => ({ ...current, name: true }));
          }}
          onChange={(event) => setName(event.target.value)}
        />
        {showNameError ? (
          <p id="name-error" className="mt-2 text-sm font-medium text-danger" aria-live="polite">
            {errors.name}
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-semibold text-ink">
          Correo electrónico
        </label>
        <input
          ref={emailRef}
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          maxLength={200}
          disabled={submitting}
          value={email}
          aria-invalid={showEmailError}
          aria-describedby={showEmailError ? "email-error" : undefined}
          placeholder="ana@gmail.com"
          className={fieldClass(suggestion ? "hint" : showEmailError ? "danger" : "normal")}
          onBlur={() => {
            setEmail(sanitizeEmail(email));
            setTouched((current) => ({ ...current, email: true }));
          }}
          onChange={(event) => setEmail(event.target.value)}
        />
        <div aria-live="polite">
          {showEmailError && suggestion ? (
            <button
              id="email-error"
              type="button"
              className="mt-2 rounded-lg bg-hint-soft px-3 py-2 text-left text-sm font-semibold text-hint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hint"
              onClick={applySuggestion}
            >
              {errors.email}
            </button>
          ) : null}
          {showEmailError && !suggestion ? (
            <p id="email-error" className="mt-2 text-sm font-medium text-danger">
              {errors.email}
            </p>
          ) : null}
        </div>
      </div>

      <fieldset
        ref={interestsRef}
        tabIndex={-1}
        aria-invalid={showInterestsError}
        aria-describedby={showInterestsError ? "interests-hint interests-error" : "interests-hint"}
        className="m-0 min-w-0 border-0 p-0 outline-none"
      >
        <legend className="mb-1 text-sm font-semibold text-ink">
          ¿Qué tipo de búsquedas te interesan?
        </legend>
        <p id="interests-hint" className="mb-2 text-sm text-muted">
          Elegí una o más.
        </p>
        <div className="grid gap-2">
          {INTERESTS.map((interest) => {
            const checked = interests.includes(interest.id);
            const Icon = ICONS[interest.id];
            return (
              <label
                key={interest.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 focus-within:ring-2 focus-within:ring-plaza ${
                  checked ? "border-plaza bg-plaza-soft" : "border-line bg-card"
                }`}
              >
                <input
                  type="checkbox"
                  name="interests"
                  value={interest.id}
                  checked={checked}
                  disabled={submitting}
                  className="sr-only"
                  onChange={() => toggleInterest(interest.id)}
                />
                <Icon className="size-5 shrink-0 text-plaza" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink">{interest.title}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-muted">{interest.detail}</span>
                </span>
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full ${
                    checked ? "bg-plaza text-white" : "border border-line bg-card"
                  }`}
                  aria-hidden="true"
                >
                  {checked ? <Check className="size-4" /> : null}
                </span>
              </label>
            );
          })}
        </div>
        {showInterestsError ? (
          <p id="interests-error" className="mt-2 text-sm font-medium text-danger" aria-live="polite">
            {errors.interests}
          </p>
        ) : null}
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0" aria-describedby="zone-hint">
        <legend className="mb-1 text-sm font-semibold text-ink">Zona de preferencia</legend>
        <p id="zone-hint" className="mb-2 text-sm text-muted">
          Si no cambiás nada, te llegan avisos de toda la región.
        </p>
        <div className="grid gap-2">
          {ZONES.map((item) => {
            const selected = zone === item.id;
            return (
              <label
                key={item.id}
                className={`flex min-h-11 cursor-pointer items-center rounded-xl border px-3 py-2 text-left text-sm leading-snug focus-within:ring-2 focus-within:ring-plaza ${
                  selected ? "border-plaza bg-plaza-soft font-semibold text-ink" : "border-line bg-card text-ink"
                }`}
              >
                <input
                  type="radio"
                  name="zone"
                  value={item.id}
                  checked={selected}
                  disabled={submitting}
                  className="sr-only"
                  onChange={() => setZone(item.id)}
                />
                {item.label}
              </label>
            );
          })}
        </div>
        {submitted && errors.zone ? (
          <p className="mt-2 text-sm font-medium text-danger">{errors.zone}</p>
        ) : null}
      </fieldset>

      <div>
        <TurnstileWidget
          ref={turnstileRef}
          siteKey={siteKey}
          onToken={setTurnstileToken}
          onFailed={() => setTurnstileFailed(true)}
        />
        <p className="text-sm text-muted">Protegido contra envíos automáticos.</p>
        {showTurnstileError ? (
          <p
            id="turnstile-error"
            ref={turnstileErrorRef}
            tabIndex={-1}
            className="mt-2 text-sm font-medium text-danger outline-none"
            role="alert"
          >
            {errors.turnstile}
          </p>
        ) : null}
      </div>

      {feedback ? (
        <p
          key={attempt}
          ref={feedbackRef}
          role="alert"
          tabIndex={-1}
          className="notice-in rounded-xl bg-danger-soft px-3 py-3 text-sm font-medium text-danger outline-none"
        >
          {feedback}
        </p>
      ) : null}

      <p className="sr-only" aria-live="polite">
        {pendingLabel ?? ""}
      </p>
      <button type="submit" className={submitButton} disabled={submitting}>
        {pendingLabel ? (
          <>
            <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            {pendingLabel}
          </>
        ) : (
          "Suscribirme"
        )}
      </button>
    </form>
  );
}

function waitForClickFeedback(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 180);
  });
}

function fieldClass(tone: "normal" | "danger" | "hint"): string {
  const border = {
    normal: "border-line focus-visible:ring-plaza",
    danger: "border-danger focus-visible:ring-danger",
    hint: "border-hint focus-visible:ring-hint",
  }[tone];
  return [
    "h-12 w-full rounded-xl border bg-card px-3 text-base text-ink placeholder:text-placeholder",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-card",
    "disabled:opacity-70",
    border,
  ].join(" ");
}

function focusFirstError(
  errors: FieldErrors,
  refs: {
    name: RefObject<HTMLInputElement | null>;
    email: RefObject<HTMLInputElement | null>;
    interests: RefObject<HTMLFieldSetElement | null>;
    turnstile: RefObject<HTMLParagraphElement | null>;
  },
) {
  if (errors.name) {
    refs.name.current?.focus();
    return;
  }
  if (errors.email) {
    refs.email.current?.focus();
    return;
  }
  if (errors.interests) {
    refs.interests.current?.focus();
    return;
  }
  if (errors.turnstile) {
    refs.turnstile.current?.focus();
  }
}
