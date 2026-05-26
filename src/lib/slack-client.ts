import { WebClient } from "@slack/web-api";
import { request } from "undici";

// One client per process — `@slack/web-api` is thread-safe and reuses
// keepalive sockets internally.
const botToken = process.env.SLACK_BOT_TOKEN ?? "";
const web = botToken ? new WebClient(botToken) : null;

interface PostMessageOpts {
  text: string;
  thread_ts?: string;
  blocks?: unknown[];
}

export const slackClient = {
  /** Post a message to a channel. No-op when the bot token isn't set
   *  (e.g. local-dev without OAuth installation). */
  async postMessage(channel: string, opts: PostMessageOpts): Promise<void> {
    if (!web) {
      console.log("[dev-slack] postMessage", { channel, ...opts });
      return;
    }
    await web.chat.postMessage({ channel, ...opts });
  },

  /** Post to a `response_url` — used to send followups after the initial
   *  3-second slash-command ack. Slack accepts this anonymously (URL is
   *  the auth token). */
  async postFollowup(responseUrl: string, text: string): Promise<void> {
    if (!responseUrl) return;
    await request(responseUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, response_type: "in_channel" }),
    });
  },
};
