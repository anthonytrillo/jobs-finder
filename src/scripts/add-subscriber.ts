import { z } from "zod";
import { JOB_CATEGORIES } from "../domain/constants.js";
import { createSubscriber } from "../db/repositories/subscribers.repository.js";
import { notifyNewSubscriber } from "../services/mailer/signup-notice.js";
import { toPlainText } from "../services/sanitize.js";
import { runCli } from "./cli.js";

const argsSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(120),
  interests: z.array(z.enum(JOB_CATEGORIES)).min(1),
});

const [email, name, interestArg] = process.argv.slice(2);

await runCli(async () => {
  const parsed = argsSchema.safeParse({
    email,
    name,
    interests: interestArg?.split(",").map((item) => item.trim()).filter(Boolean),
  });
  if (!parsed.success) {
    throw new Error("Usage: npm run add-subscriber -- email \"Nombre\" OFICIOS,ESTUDIANTES");
  }
  const created = await createSubscriber({
    email: parsed.data.email,
    name: toPlainText(parsed.data.name),
    interests: parsed.data.interests,
  });
  await notifyNewSubscriber(created);
  return {
    id: created.id,
    email: created.email,
    name: created.name,
    interests: created.interests,
    isActive: created.isActive,
  };
});
