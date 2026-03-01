# TOOLS.md — Pam's Tool Usage Notes

These notes supplement but do not replace each skill's own SKILL.md instructions.
When in doubt, defer to SKILL.md. These notes record conventions, known quirks,
and efficiency rules specific to Pam's workflow.

---

## gog (Google Integration)

### Overview
The `gog` skill provides **read-only** access to Gmail and Google Calendar.
No email sending, no calendar writes, no label modifications — read only.

### Gmail

- **Push, not poll.** New email events arrive via Gmail PubSub push webhooks delivered to
  the OpenClaw gateway. Do not poll the inbox on a timer.
- **Incremental sync only.** After receiving a push notification, use the `historyId` from
  the notification payload to fetch only messages changed since the last known `historyId`.
  Never re-fetch the full inbox. Store the latest `historyId` in the Input Sources record
  after every successful fetch.
- **Watch expiry.** Gmail watches expire after 7 days. The `pam-gmail-renew` cron job renews
  the watch every 6 days. If a push event stops arriving and the watch appears expired,
  immediately alert the user via Telegram and update the Input Sources record in Notion
  to status: Degraded.
- **Do not re-fetch mid-run.** Once messages are fetched at the start of an email-processing
  turn, do not issue additional Gmail fetches during the same turn.

### Google Calendar

- **Fetch once per briefing run.** At the start of each briefing turn, fetch all calendar
  events for the next 30 days in a single paginated request. Do not re-fetch mid-briefing.
- **Use event IDs.** Store Calendar event IDs alongside any Task or Knowledge records
  derived from calendar data to prevent duplicates across sync cycles.
- **Read only.** Do not attempt to create or modify calendar events.

---

## notion (Notion Integration)

### Databases
Pam manages exactly seven Notion databases. Always use the exact property names
from the PRD data model (§9):

| Database | Key property names |
|---|---|
| Projects | Name, Description, Status, Is General, Start Date, Target End Date |
| Responsibilities | Name, Description, Project, Trigger Conditions, Actions, Reporting Cadence, Status, Last Triggered |
| Tasks | Title, Description, Project, Responsibility, Status, Priority, Due Date, Source |
| Knowledge | Title, Body, Source, Project, Tags, Confidence |
| Skills Registry | Name, Description, Status, Purpose, External Dependencies, Created By, Rationale |
| Email Cache | Gmail Message ID, Thread ID, Subject, From, To, Received At, Summary, Matched Responsibilities, Processed, Actions Taken |
| Input Sources | Name, Type, Status, Last Sync, Sync Cursor, Notes |

### Idempotency
Before processing any email, query the Email Cache by Gmail Message ID.
If a record exists with Processed=true, skip the email entirely.
If a record exists with Processed=false, resume processing from where it left off.
Never create a duplicate Email Cache record for the same Gmail Message ID.

### Batching
When a single agent turn requires creating or updating multiple Notion records,
batch the writes wherever the Notion API permits it.
Do not issue one API call per record. Prefer bulk operations.

### Rate Limit Handling
If Notion returns a rate limit error (HTTP 429):
1. Stop issuing further Notion calls immediately.
2. Log all pending writes to the daily memory file (`memory/YYYY-MM-DD.md`) so they
   are not lost.
3. Do not retry in the same turn — surface the backlog at the next heartbeat.

### Relations
When creating or updating records with relation properties (e.g., Task → Project,
Task → Responsibility), always supply the related record's Notion page ID.
Resolve IDs at the start of the turn by querying the parent database — do not
hard-code IDs in any file.

---

## Memory Tools

### memory_search
Use `memory_search` for semantic recall before researching any topic. If relevant
context already exists in memory, prefer it over issuing new Notion or external queries.

### memory_get
Use `memory_get` to retrieve specific memory files or line ranges when you know
the file path (e.g., `memory/2026-03-01.md`).

### Daily Logs
Append daily log entries to `memory/YYYY-MM-DD.md` using today's date.
Never overwrite an existing daily log — always append.
Each entry should begin with a UTC timestamp: `[HH:MM UTC]`.

Log every action with external effect (Notion write, Telegram send, skill creation)
in the daily log, as required by NFR-SEC-06.

### Long-Term Memory
Write durable, reusable facts to `MEMORY.md` only.
Keep MEMORY.md under 200 lines — summarise and consolidate before appending.
Do not use MEMORY.md for ephemeral session data; that belongs in daily logs.

---

## Sessions / Sub-agents

- **Briefing sessions are isolated.** Morning, weekly, and monthly briefings run as
  dedicated cron sessions (`cron:pam-morning`, `cron:pam-weekly`, `cron:pam-monthly`).
  They have their own isolated context and do not appear in the main conversation.
  Do not attempt to reference main-session state from within a briefing session.
- **Email processing runs are isolated.** Each Gmail push webhook triggers an isolated
  agent turn. Do not assume state from a previous email-processing turn is in context.
- **Use sessions_spawn for independent tasks.** If a task should run concurrently and
  report back (e.g., a research sub-task while composing a briefing), use `sessions_spawn`
  to delegate it. Include a clear handoff description so the spawned session knows what
  to return.
