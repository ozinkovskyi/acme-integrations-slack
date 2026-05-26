# acme-integrations-slack

Slack app for the Acme Workflow platform. Lets users trigger workflows, list runs, and approve pending steps directly from Slack.

## Capabilities

- `/acme run <workflow-id>` — trigger a workflow run
- `/acme list` — list recent workflows in the channel's bound account
- Interactive buttons in run-notification messages (Approve / Reject / Re-run)
- Events API listener for thread replies on workflow notifications

## Architecture

```
Slack  ──slash cmd──►  acme-integrations-slack  ──HTTP──► acme-api-gateway
       ──interactive──►                          ──HTTP──► acme-auth-svc (OAuth bind)
       ──events api──►
```

The integration owns the Slack OAuth bind (workspace → Acme account mapping). All workflow operations are proxied through `acme-api-gateway`.

## Quickstart

```bash
pnpm install
pnpm dev    # http://localhost:3010
```

Required env:
- `SLACK_SIGNING_SECRET`
- `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET` (for OAuth)
- `ACME_API_KEY` (or per-workspace tokens stored in Postgres)
- `ACME_BASE_URL` — defaults to `https://api.acmeworkflow.example/v1`

## Docs

- [Installation](./docs/installation.md) — adding the app to a Slack workspace
- [Permissions](./docs/permissions.md) — OAuth scopes + why each is needed
- [Runbook](./docs/runbook.md) — incident response, common issues

Full platform docs: [acme-docs](https://github.com/ozinkovskyi/acme-docs)
