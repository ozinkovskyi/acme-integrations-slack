# Installation

## For workspace admins

1. Click **Add to Slack** at https://app.acmeworkflow.example/integrations/slack
2. Choose the Slack workspace.
3. Review the requested permissions — see [permissions.md](./permissions.md) for what each scope is used for.
4. Click **Allow**.
5. Bind the workspace to your Acme account via the prompt that appears in #general after install.

## For platform engineers (self-hosted)

If you're running your own instance of Acme:

1. Create a Slack app at https://api.slack.com/apps → **Create New App** → **From an app manifest** → paste the contents of [manifest.yaml](../manifest.yaml).
2. Replace the URLs in the manifest with your own deployment hostname.
3. From the app's settings, copy:
   - **Signing Secret** → set as `SLACK_SIGNING_SECRET` env var
   - **Client ID** / **Client Secret** → for OAuth
4. Deploy this service (`acme-integrations-slack`) — it needs to be publicly reachable at the URLs you set in the manifest.
5. Install the app into your test workspace via the OAuth flow.

## Verifying install

In any channel where the bot is invited:

```
/acme help
```

Should return a private (ephemeral) message listing the commands.

## Uninstall

Workspace admins → **Apps** → **Acme Workflow** → **Configuration** → **Remove App**.

This revokes the OAuth tokens at Slack's side. Our internal record of the workspace-token mapping is purged within 24h by the cleanup cron.

## Socket Mode (alternative deployment)

For on-prem deployments without a public ingress, the app supports Socket Mode. Set `SLACK_APP_TOKEN` (xapp-1-...) and `SOCKET_MODE=true`. Slash command + interactive URLs become irrelevant in this mode.
