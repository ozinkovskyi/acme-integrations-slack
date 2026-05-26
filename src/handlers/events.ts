import { slackClient } from "../lib/slack-client.js";

interface EventEnvelope {
  type: "event_callback";
  team_id: string;
  event: {
    type: "app_mention" | "message" | "team_join";
    user?: string;
    text?: string;
    channel?: string;
    ts?: string;
    thread_ts?: string;
  };
}

/**
 * Events API receiver. We subscribe to:
 *   • app_mention — @AcmeBot pings; we respond with the help message
 *   • message.channels — thread replies on workflow run notifications;
 *     parsed for free-text approval keywords ("approve", "lgtm")
 *
 * Slack requires a 200 response within 3s — we ack immediately and
 * process async via a queue in production. The handler below is the
 * direct-process variant for local dev.
 */
export async function handleEvent(env: EventEnvelope): Promise<unknown> {
  if (env.type !== "event_callback") return { ok: true };

  const ev = env.event;

  if (ev.type === "app_mention") {
    if (ev.channel && ev.user) {
      await slackClient.postMessage(ev.channel, {
        text: `Hi <@${ev.user}>! Try \`/acme help\` to see what I can do.`,
        thread_ts: ev.thread_ts,
      });
    }
    return { ok: true };
  }

  if (ev.type === "message" && ev.thread_ts && ev.text) {
    // Thread reply on a workflow notification — look for free-text approval.
    const text = ev.text.toLowerCase();
    if (text.includes("lgtm") || text.includes("approve")) {
      // In production: look up the run id from the parent message's metadata.
      // For now just log; integration with run-id resolution is the next ticket.
    }
  }

  return { ok: true };
}
