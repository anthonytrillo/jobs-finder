import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { CSSProperties } from "react";

export interface DigestEmailOffer {
  id: string;
  title: string;
  summary: string;
  zone: string;
  modality: string;
  categories: string[];
  sourceLabel: string;
  applyUrl: string | null;
  mailto: string | null;
  whatsappUrl: string | null;
}

export function DailyDigestEmail(props: {
  name: string;
  offers: DigestEmailOffer[];
  unsubscribeUrl: string;
}) {
  const count = props.offers.length;
  const preview = count === 1 ? "1 oferta nueva en La Plata" : `${count} ofertas nuevas en La Plata`;
  return (
    <Html lang="es">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={heading}>Ofertas para {props.name}</Heading>
          <Text style={intro}>
            Estas búsquedas se publicaron en las últimas 24 horas y coinciden con tus intereses.
          </Text>
          {props.offers.map((offer) => (
            <Section key={offer.id} style={card}>
              <Text style={kicker}>{offer.categories.map(categoryLabel).join(" · ")} · {offer.sourceLabel}</Text>
              <Heading as="h2" style={title}>{offer.title}</Heading>
              <Text style={summary}>{offer.summary}</Text>
              <Text style={meta}>{offer.zone} · {offer.modality}</Text>
              {offer.applyUrl ? <Button href={offer.applyUrl} style={button}>Postular en el sitio</Button> : null}
              {offer.mailto ? <Button href={offer.mailto} style={buttonSecondary}>Enviar CV por mail</Button> : null}
              {offer.whatsappUrl ? <Button href={offer.whatsappUrl} style={buttonSecondary}>Contactar por WhatsApp</Button> : null}
            </Section>
          ))}
          <Hr style={rule} />
          <Text style={footer}>
            Recibís este correo porque te suscribiste a LaPlataJobs.{" "}
            <a href={props.unsubscribeUrl} style={footerLink}>Cancelar suscripción</a>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

function categoryLabel(category: string): string {
  switch (category) {
    case "OFICIOS":
      return "Oficios";
    case "ESTUDIANTES":
      return "Estudiantes";
    case "ADMINISTRATIVO":
      return "Administrativo";
    default:
      return category;
  }
}

const body: CSSProperties = {
  backgroundColor: "#f4f1ea",
  color: "#1c1917",
  fontFamily: "Georgia, 'Times New Roman', serif",
  margin: 0,
  padding: "24px 0",
};

const container: CSSProperties = {
  margin: "0 auto",
  maxWidth: "600px",
  padding: "0 16px",
};

const heading: CSSProperties = {
  fontSize: "28px",
  lineHeight: "1.3",
  margin: "0 0 8px",
};

const intro: CSSProperties = {
  fontSize: "16px",
  lineHeight: "1.5",
  margin: "0 0 20px",
};

const card: CSSProperties = {
  backgroundColor: "#ffffff",
  border: "1px solid #e7e5e4",
  borderRadius: "12px",
  marginBottom: "16px",
  padding: "16px",
};

const kicker: CSSProperties = {
  color: "#57534e",
  fontFamily: "Arial, sans-serif",
  fontSize: "12px",
  letterSpacing: "0.04em",
  margin: "0 0 8px",
  textTransform: "uppercase",
};

const title: CSSProperties = {
  fontSize: "20px",
  lineHeight: "1.3",
  margin: "0 0 8px",
};

const summary: CSSProperties = {
  fontSize: "16px",
  lineHeight: "1.5",
  margin: "0 0 8px",
};

const meta: CSSProperties = {
  color: "#44403c",
  fontFamily: "Arial, sans-serif",
  fontSize: "14px",
  margin: "0 0 12px",
};

const button: CSSProperties = {
  backgroundColor: "#1e3a5f",
  borderRadius: "8px",
  color: "#ffffff",
  display: "inline-block",
  fontFamily: "Arial, sans-serif",
  fontSize: "14px",
  margin: "0 8px 8px 0",
  padding: "10px 14px",
  textDecoration: "none",
};

const buttonSecondary: CSSProperties = {
  ...button,
  backgroundColor: "#9a3412",
};

const rule: CSSProperties = {
  borderColor: "#e7e5e4",
  margin: "8px 0 16px",
};

const footer: CSSProperties = {
  color: "#57534e",
  fontFamily: "Arial, sans-serif",
  fontSize: "13px",
  lineHeight: "1.5",
};

const footerLink: CSSProperties = {
  color: "#1e3a5f",
};
