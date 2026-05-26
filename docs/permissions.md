# OAuth scopes — what each one is used for

We request the minimum scopes needed. If you see one you don't recognize, it's not in our manifest.

## Bot scopes

| Scope | Why we need it |
|---|---|
| `chat:write` | Post messages to channels where the bot is invited (workflow run notifications, slash command responses) |
| `chat:write.public` | Post to public channels without being explicitly invited — enables `/acme run` to confirm in-channel |
| `commands` | Required for the `/acme` slash command to register |
| `users:read` | Map Slack users to Acme users by email (for ownership audit on triggered runs) |
| `users:read.email` | Required to read the email associated with a Slack user — used only at install time + on first run trigger |
| `app_mentions:read` | Listen for `@Acme` mentions in channels (returns the help message) |

## What we DON'T have

- `channels:history` / `channels:read` — we never read general channel history. The events we subscribe to (`app_mention`, `message.channels` in threads we already posted in) deliver only the relevant messages.
- `chat:write.customize` — we don't impersonate users with custom usernames/avatars.
- `files:read` / `files:write` — no file access.
- `admin:*` — no admin powers.

## Data we store

| Data | Retention |
|---|---|
| Slack `team_id` ↔ Acme `org_id` mapping | Lifetime of the install |
| Workspace bot token | Lifetime of the install (rotated per Slack policy) |
| Per-user Slack id ↔ Acme user_id binding | Lifetime of the user-account binding |

We do NOT store message content, channel content, or thread content. Slack messages we receive are processed in-memory and discarded.

## Data we send to Slack

- Slash command responses (text + interactive blocks)
- Workflow run notifications (text + buttons)
- Replies to mentions

We never send your Acme API key, workflow definitions, or invoice data to Slack.
