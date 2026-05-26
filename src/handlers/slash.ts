import { acmeClient } from "../lib/acme-client.js";

interface SlashPayload {
  command: string;
  text: string;
  user_id: string;
  team_id: string;
  channel_id: string;
  response_url: string;
}

/**
 * Slack slash command entry point. Returns a Slack response within
 * the 3-second timeout; long-running operations are dispatched
 * via `response_url` so we can return immediately.
 */
export async function handleSlashCommand(payload: Record<string, string>): Promise<unknown> {
  const slash: SlashPayload = {
    command: payload.command,
    text: payload.text ?? "",
    user_id: payload.user_id,
    team_id: payload.team_id,
    channel_id: payload.channel_id,
    response_url: payload.response_url,
  };

  const [verb, ...rest] = slash.text.trim().split(/\s+/);

  switch (verb) {
    case "run":
      return handleRun(slash, rest);
    case "list":
      return handleList(slash);
    case "status":
      return handleStatus(slash, rest);
    case "help":
    case "":
      return helpMessage();
    default:
      return {
        response_type: "ephemeral",
        text: `Unknown subcommand \`${verb}\`. Try \`/acme help\`.`,
      };
  }
}

async function handleRun(slash: SlashPayload, args: string[]): Promise<unknown> {
  if (args.length === 0) {
    return {
      response_type: "ephemeral",
      text: "Usage: `/acme run <workflow-id>`",
    };
  }
  const workflowId = args[0]!;
  try {
    const run = await acmeClient.triggerRun(workflowId, slash.team_id);
    return {
      response_type: "in_channel",
      text: `:rocket: Triggered run \`${run.id}\` of workflow \`${workflowId}\`. Status: ${run.status}.`,
    };
  } catch (err) {
    return {
      response_type: "ephemeral",
      text: `:x: Failed to trigger: ${(err as Error).message}`,
    };
  }
}

async function handleList(slash: SlashPayload): Promise<unknown> {
  const list = await acmeClient.listWorkflows(slash.team_id);
  if (list.items.length === 0) {
    return { response_type: "ephemeral", text: "No workflows yet. Create one at https://app.acmeworkflow.example" };
  }
  const lines = list.items.slice(0, 10).map((w) => `• \`${w.id}\` — ${w.name} (${w.status})`);
  return {
    response_type: "ephemeral",
    text: `*Workflows:*\n${lines.join("\n")}`,
  };
}

async function handleStatus(slash: SlashPayload, args: string[]): Promise<unknown> {
  if (args.length === 0) {
    return { response_type: "ephemeral", text: "Usage: `/acme status <run-id>`" };
  }
  const run = await acmeClient.getRun(args[0]!, slash.team_id);
  return {
    response_type: "ephemeral",
    text: `Run \`${run.id}\` status: *${run.status}* (started ${run.startedAt})`,
  };
}

function helpMessage(): unknown {
  return {
    response_type: "ephemeral",
    text:
      "*Acme Workflow commands:*\n" +
      "• `/acme run <workflow-id>` — trigger a run\n" +
      "• `/acme list` — list workflows\n" +
      "• `/acme status <run-id>` — check run status\n" +
      "• `/acme help` — this message",
  };
}
