# Runbook

## Common incidents

### Slash command returns "did not respond"

Slack requires a response within 3 seconds. If our handler takes longer (e.g. acme-api-gateway is slow), Slack times out and surfaces this message to the user.

**Response**:
1. Check the latency on `POST /slack/commands` — should be <500ms p99.
2. If elevated, check downstream: `/v1/workflows/*/runs` latency at the gateway.
3. As a stopgap, the handler can ack immediately and dispatch the actual work via `response_url`. We do this for `/acme run` but not yet for `/acme list` — easy follow-up.

### Signature verification failures spike

**Symptom**: `POST /slack/commands` returning 401 at elevated rate.

**Causes**:
- Clock skew between our host and Slack > 5 min — replay window kicks in.
- Wrong `SLACK_SIGNING_SECRET` — usually a deploy-config issue.
- Adversarial traffic — someone replaying captured requests.

**Response**:
1. Check `chronyd` / `ntpd` is running and synced.
2. Verify env var matches the value in the Slack app dashboard.
3. If neither, check src/lib/signing.ts logs for `Math.abs(now - ts) > 300` — that's the replay-window rejection.

### Bot stopped posting to a channel

**Symptom**: workflow run notifications stopped landing in #engineering.

**Response**:
1. Check the bot is still in the channel (`/invite @AcmeWorkflow`).
2. Check `chat:write` scope hasn't been revoked at the workspace level (admin → apps → Acme Workflow).
3. Check our outbound to `slack.com/api/chat.postMessage` — if rate-limited (429), back off.

### OAuth token expired

We use [token rotation](https://api.slack.com/authentication/rotation) — bot tokens are rotated every 12h.

**Symptom**: API calls to Slack returning `token_expired`.

**Response**:
1. Our cron job (`scripts/refresh-tokens.ts`) runs every 10h and should refresh proactively.
2. If it didn't run, check its logs.
3. Manual recovery: re-install the app via the OAuth flow.

## SLO

- 99% of slash commands acked within 1s (well under Slack's 3s timeout).
- 99.5% of workflow notifications delivered within 30s of run completion.
- 0% tolerance for signature verification bypass.
