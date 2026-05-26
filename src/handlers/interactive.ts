import { acmeClient } from "../lib/acme-client.js";
import { slackClient } from "../lib/slack-client.js";

interface InteractivePayload {
  type: "block_actions" | "view_submission" | "shortcut";
  user: { id: string; team_id: string };
  actions?: Array<{
    action_id: string;
    value: string;
  }>;
  response_url?: string;
  view?: {
    callback_id: string;
    state?: { values: Record<string, Record<string, { value?: string; selected_option?: { value: string } }>> };
  };
}

/**
 * Handle interactive components — buttons in messages, modal submissions,
 * shortcuts. Each `action_id` is namespaced like `acme.<verb>.<resource>`
 * so we can dispatch by action without conflating across messages.
 */
export async function handleInteractive(payload: InteractivePayload): Promise<unknown> {
  if (payload.type === "block_actions" && payload.actions) {
    for (const action of payload.actions) {
      await handleAction(payload, action);
    }
    return { ok: true };
  }

  if (payload.type === "view_submission") {
    return handleModalSubmit(payload);
  }

  return { ok: true };
}

async function handleAction(
  payload: InteractivePayload,
  action: { action_id: string; value: string },
): Promise<void> {
  const [namespace, verb, resource] = action.action_id.split(".");
  if (namespace !== "acme") return;

  if (verb === "approve" && resource === "run") {
    const runId = action.value;
    await acmeClient.approveRun(runId, payload.user.team_id);
    await slackClient.postFollowup(
      payload.response_url ?? "",
      `:white_check_mark: Approved run \`${runId}\` by <@${payload.user.id}>`,
    );
    return;
  }

  if (verb === "reject" && resource === "run") {
    const runId = action.value;
    await acmeClient.rejectRun(runId, payload.user.team_id);
    await slackClient.postFollowup(
      payload.response_url ?? "",
      `:x: Rejected run \`${runId}\` by <@${payload.user.id}>`,
    );
    return;
  }

  if (verb === "rerun" && resource === "run") {
    const runId = action.value;
    const newRun = await acmeClient.rerun(runId, payload.user.team_id);
    await slackClient.postFollowup(
      payload.response_url ?? "",
      `:repeat: Re-running as \`${newRun.id}\``,
    );
  }
}

async function handleModalSubmit(payload: InteractivePayload): Promise<unknown> {
  if (payload.view?.callback_id === "acme.run_with_input") {
    // Modal lets users provide JSON input before triggering. State extraction omitted for brevity.
    return { response_action: "clear" };
  }
  return {};
}
