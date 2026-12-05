import { Resend } from "resend";
import { loadEnv } from "../../config/env.js";
import { logger, publicErrorMessage } from "../../config/logger.js";
import { countActiveSubscribers } from "../../db/repositories/subscribers.repository.js";

const INTEREST_LABELS: Record<string, string> = {
  OFICIOS: "Oficios",
  ESTUDIANTES: "Estudiantes",
  ADMINISTRATIVO: "Administrativo",
};

export interface SignupNoticeInput {
  name: string;
  email: string;
  interests: readonly string[];
  total: number;
}

export function signupNotice(input: SignupNoticeInput): { subject: string; text: string } {
  const profiles = input.interests.map((interest) => INTEREST_LABELS[interest] ?? interest).join(", ");
  return {
    subject: "Nueva suscripción en LaPlataJobs",
    text: [
      `${input.name} (${input.email}) se suscribió.`,
      `Perfiles: ${profiles}.`,
      "",
      `Total de suscriptores: ${input.total}.`,
    ].join("\n"),
  };
}

export interface SignupNoticeMessage {
  from: string;
  to: string;
  subject: string;
  text: string;
  idempotencyKey: string;
}

export interface SignupNoticeSender {
  send(message: SignupNoticeMessage): Promise<{ ok: true } | { ok: false; error: string }>;
}

export async function notifyNewSubscriber(
  subscriber: { id: string; name: string; email: string; interests: readonly string[] },
  deps?: { total?: number; sender?: SignupNoticeSender; to?: string; from?: string },
): Promise<void> {
  try {
    const env = loadEnv();
    const total = deps?.total ?? (await countActiveSubscribers());
    const notice = signupNotice({
      name: subscriber.name,
      email: subscriber.email,
      interests: subscriber.interests,
      total,
    });
    const sender = deps?.sender ?? createSignupSender(env.RESEND_API_KEY);
    const result = await sender.send({
      from: deps?.from ?? env.EMAIL_FROM,
      to: deps?.to ?? env.SUBSCRIBER_NOTIFY_EMAIL,
      subject: notice.subject,
      text: notice.text,
      idempotencyKey: `signup-${subscriber.id}`,
    });
    if (!result.ok) {
      logger.error(
        { err: publicErrorMessage(new Error(result.error)), subscriberId: subscriber.id },
        "signup notice failed",
      );
    }
  } catch (error) {
    logger.error({ err: publicErrorMessage(error), subscriberId: subscriber.id }, "signup notice failed");
  }
}

function createSignupSender(apiKey: string): SignupNoticeSender {
  const resend = new Resend(apiKey);
  return {
    async send(message) {
      const response = await resend.emails.send(
        {
          from: message.from,
          to: message.to,
          subject: message.subject,
          text: message.text,
        },
        { idempotencyKey: message.idempotencyKey },
      );
      if (response.error || !response.data) {
        return { ok: false, error: response.error?.message ?? "Resend send failed" };
      }
      return { ok: true };
    },
  };
}
