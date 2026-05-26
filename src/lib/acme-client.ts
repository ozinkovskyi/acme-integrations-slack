import { request } from "undici";

const ACME_BASE_URL = process.env.ACME_BASE_URL ?? "https://api.acmeworkflow.example/v1";

// Per-workspace token storage. Real impl loads from Postgres keyed on
// Slack team_id; this stub uses a single env-level token for local dev.
async function getAcmeTokenForTeam(_teamId: string): Promise<string> {
  return process.env.ACME_API_KEY ?? "dev-only-api-key";
}

interface Workflow {
  id: string;
  name: string;
  status: string;
}

interface Run {
  id: string;
  status: string;
  startedAt: string;
}

export const acmeClient = {
  async listWorkflows(teamId: string): Promise<{ items: Workflow[] }> {
    const token = await getAcmeTokenForTeam(teamId);
    const res = await request(`${ACME_BASE_URL}/workflows?limit=10`, {
      headers: { authorization: `Bearer ${token}` },
    });
    if (res.statusCode !== 200) throw new Error(`acme returned ${res.statusCode}`);
    return (await res.body.json()) as { items: Workflow[] };
  },

  async triggerRun(workflowId: string, teamId: string): Promise<Run> {
    const token = await getAcmeTokenForTeam(teamId);
    const res = await request(`${ACME_BASE_URL}/workflows/${workflowId}/runs`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ input: { source: "slack" } }),
    });
    if (res.statusCode !== 202) throw new Error(`acme returned ${res.statusCode}`);
    return (await res.body.json()) as Run;
  },

  async getRun(runId: string, teamId: string): Promise<Run> {
    const token = await getAcmeTokenForTeam(teamId);
    const res = await request(`${ACME_BASE_URL}/runs/${runId}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    return (await res.body.json()) as Run;
  },

  async approveRun(runId: string, teamId: string): Promise<void> {
    const token = await getAcmeTokenForTeam(teamId);
    await request(`${ACME_BASE_URL}/runs/${runId}/approve`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });
  },

  async rejectRun(runId: string, teamId: string): Promise<void> {
    const token = await getAcmeTokenForTeam(teamId);
    await request(`${ACME_BASE_URL}/runs/${runId}/reject`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });
  },

  async rerun(runId: string, teamId: string): Promise<Run> {
    const token = await getAcmeTokenForTeam(teamId);
    const res = await request(`${ACME_BASE_URL}/runs/${runId}/rerun`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    });
    return (await res.body.json()) as Run;
  },
};
