import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { JOB_CATEGORIES } from "../../domain/constants.js";
import {
  createSubscriber,
  DuplicateSubscriberError,
  listSubscribers,
} from "../../db/repositories/subscribers.repository.js";
import { notifyNewSubscriber } from "../../services/mailer/signup-notice.js";
import { toPlainText } from "../../services/sanitize.js";
import { parseBody } from "../plugins/api-key.js";

const bodySchema = z.object({
  email: z.string().email().max(200),
  name: z.string().min(1).max(120),
  interests: z.array(z.enum(JOB_CATEGORIES)).min(1).max(3),
});

export async function registerSubscriberRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/subscribers", async () => ({ subscribers: await listSubscribers() }));

  app.post("/api/subscribers", async (request, reply) => {
    const body = parseBody(bodySchema, request.body);
    if (!body.ok) {
      return reply.code(400).send({ error: "Invalid request", fields: body.fields });
    }
    const name = toPlainText(body.data.name).slice(0, 120);
    if (!name) {
      return reply.code(400).send({ error: "Invalid request", fields: ["name"] });
    }
    try {
      const created = await createSubscriber({
        email: body.data.email,
        name,
        interests: body.data.interests,
      });
      await notifyNewSubscriber(created);
      return reply.code(201).send({
        id: created.id,
        email: created.email,
        name: created.name,
        interests: created.interests,
        isActive: created.isActive,
        createdAt: created.createdAt,
      });
    } catch (error) {
      if (error instanceof DuplicateSubscriberError) {
        return reply.code(409).send({ error: "Subscriber already exists" });
      }
      throw error;
    }
  });
}
