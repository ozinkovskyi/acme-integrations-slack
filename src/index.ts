import Fastify from "fastify";
import formbody from "@fastify/formbody";
import { verifySlackSignature } from "./lib/signing.js";
import { handleSlashCommand } from "./handlers/slash.js";
import { handleInteractive } from "./handlers/interactive.js";
import { handleEvent } from "./handlers/events.js";

const app = Fastify({ logger: { level: process.env.LOG_LEVEL ?? "info" } });

await app.register(formbody);

// Slack slash commands arrive as application/x-www-form-urlencoded.
// We verify the signature BEFORE parsing further; signature uses the
// raw body so we capture it via a content-type hook.
app.addContentTypeParser(
  "application/x-www-form-urlencoded",
  { parseAs: "string" },
  (req, body, done) => {
    (req as { rawBody?: string }).rawBody = body as string;
    done(null, Object.fromEntries(new URLSearchParams(body as string)));
  },
);

app.post("/slack/commands", async (req, reply) => {
  if (!verifySlackSignature(req)) {
    reply.code(401);
    return { error: "invalid signature" };
  }
  return handleSlashCommand(req.body as Record<string, string>);
});

app.post("/slack/interactive", async (req, reply) => {
  if (!verifySlackSignature(req)) {
    reply.code(401);
    return { error: "invalid signature" };
  }
  // Slack sends payload as JSON inside a form field.
  const payload = JSON.parse((req.body as { payload: string }).payload);
  return handleInteractive(payload);
});

app.post("/slack/events", async (req, reply) => {
  if (!verifySlackSignature(req)) {
    reply.code(401);
    return { error: "invalid signature" };
  }
  // Slack sends url_verification challenges on initial event subscription.
  const body = req.body as { type?: string; challenge?: string };
  if (body.type === "url_verification") {
    return { challenge: body.challenge };
  }
  return handleEvent(body as never);
});

app.get("/health", async () => ({ status: "ok" }));

const port = Number(process.env.PORT ?? 3010);
await app.listen({ port, host: "0.0.0.0" });
app.log.info({ port }, "acme-integrations-slack listening");
