import crypto from "node:crypto";
import type { FastifyRequest } from "fastify";

const SLACK_SIGNING_SECRET = process.env.SLACK_SIGNING_SECRET ?? "dev-only-secret";

// 5-minute replay window per Slack's documented best practice.
const REPLAY_WINDOW_SECONDS = 5 * 60;

/**
 * Verify the X-Slack-Signature header against the raw request body.
 *
 *   sig = "v0=" + HMAC_SHA256(secret, "v0:" + ts + ":" + body)
 *
 * Returns true ONLY when the signature is valid AND the timestamp is
 * within the replay window. Rejecting replay attacks is the load-bearing
 * security primitive here — without it, captured requests could be
 * replayed indefinitely.
 */
export function verifySlackSignature(req: FastifyRequest): boolean {
  const sigHeader = req.headers["x-slack-signature"] as string | undefined;
  const tsHeader = req.headers["x-slack-request-timestamp"] as string | undefined;
  const rawBody = (req as { rawBody?: string }).rawBody;

  if (!sigHeader || !tsHeader || !rawBody) return false;

  const ts = parseInt(tsHeader, 10);
  if (!Number.isFinite(ts)) return false;

  // Replay window: reject anything older than 5 minutes.
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - ts) > REPLAY_WINDOW_SECONDS) return false;

  const baseString = `v0:${ts}:${rawBody}`;
  const expected =
    "v0=" +
    crypto.createHmac("sha256", SLACK_SIGNING_SECRET).update(baseString).digest("hex");

  // Constant-time compare to avoid timing leaks on the secret.
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sigHeader));
  } catch {
    return false;
  }
}
