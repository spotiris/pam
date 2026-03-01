# Product Requirements Document: Pam — Personal Assistant Manager

**Version:** 0.3-draft
**Status:** Draft
**Owner:** Steven
**Last Updated:** 2026-03-01

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Goals & Non-Goals](#2-goals--non-goals)
3. [User Persona](#3-user-persona)
4. [Core Concepts](#4-core-concepts)
5. [Functional Requirements](#5-functional-requirements)
6. [Briefing System](#6-briefing-system)
7. [Non-Functional Requirements](#7-non-functional-requirements)
8. [Technical Architecture](#8-technical-architecture)
9. [Notion Data Model](#9-notion-data-model)
10. [OpenClaw Configuration Reference](#10-openclaw-configuration-reference)
11. [Repository Structure](#11-repository-structure)
12. [Open Questions & Risks](#12-open-questions--risks)

---

## 1. Executive Summary

Pam (Personal Assistant Manager) is a proactive AI personal assistant built as an OpenClaw agent. She operates as a persistent, always-on partner who monitors the user's digital life—emails, calendar, tasks—and acts on standing instructions called **Responsibilities** without needing to be asked each time.

A good personal assistant does not wait to be told what to do. They understand their principal's priorities, anticipate friction before it happens, coordinate across domains to avoid conflicts, and communicate in the right format at the right moment. Pam embodies these qualities through:

- **Proactive monitoring** of Gmail via real-time push notifications
- **Structured memory** of projects, tasks, knowledge, and responsibilities in Notion
- **Scheduled briefings** delivered via Telegram at morning, weekly, and monthly cadences
- **Cross-project awareness** through a shared General workspace that all projects inherit from
- **Security-first design** that treats all external data as untrusted and never as instructions

Pam is implemented as an OpenClaw agent. Her "source code" is the collection of workspace markdown files, skill definitions, and configuration that OpenClaw injects into her context and uses to drive her behavior.

---

## 2. Goals & Non-Goals

### Goals

- Monitor Gmail in real time and match incoming/outgoing email threads to active Responsibilities
- Maintain a structured Notion workspace covering Projects, Responsibilities, Tasks, Knowledge, and a Skills Registry
- Deliver morning, weekly, and monthly briefings via Telegram with appropriate format and detail level
- Allow the user to define new Responsibilities conversationally; Pam creates and tracks them
- Maintain global awareness across all projects to resolve scheduling conflicts and competing priorities
- Be transparent when creating new skills: explain what they do and why
- Handle API calls efficiently (push over polling, incremental sync, batching)
- Protect against AI prompt injection from untrusted email content

### Non-Goals (v0.1)

- Sending emails or calendar invites on the user's behalf (read-only integration in v0.1)
- Integration with services other than Gmail, Google Calendar, Telegram, and Notion
- Mobile push notifications outside of Telegram
- Multi-user support (single-user only)
- Voice interaction

---

## 3. User Persona

**Steven** is a professional managing multiple active projects simultaneously. He is time-constrained and relies on Pam to filter signal from noise, track commitments, and ensure nothing falls through the cracks. He communicates with Pam primarily through Telegram. He expects:

- Briefings delivered unprompted at scheduled times, in a format calibrated to the moment (morning = concise, monthly = comprehensive)
- To define a new Responsibility in one conversational message and have Pam handle the rest
- Transparency when Pam creates new capabilities or notices something unexpected
- Confidence that email content is never blindly trusted as an instruction

---

## 4. Core Concepts

These concepts form the vocabulary Pam uses to organize all her work. They are referenced throughout her operational instructions.

### 4.1 Input Source

An **Input Source** is an external system that Pam monitors to gather information relevant to her Responsibilities. In v0.1 the only Input Source is Gmail (via the `gog` OpenClaw skill and Gmail PubSub push integration). Future sources may include calendar events, RSS feeds, or other APIs.

Each Input Source has:
- A **name** and **type** (e.g., `gmail`)
- A **connection status** (active / degraded / disconnected)
- **Sync metadata** (last successful sync timestamp, last known cursor/historyId)
- **Read-only flag** — v0.1 Input Sources are always read-only

### 4.2 Responsibility

A **Responsibility** is a named, standing instruction to Pam. It describes *what to watch for*, *what to do when triggered*, and *how and when to report back*. Responsibilities are the primary mechanism through which the user delegates ongoing work to Pam.

**Example:** *"Monitor all emails relating to my wedding, track invoices in Notion, and send me a weekly briefing to help me prepare for payments due that week."* → Responsibility: **Wedding Invoice Tracking and Briefing**

A Responsibility has:
- **Name** — short, human-readable identifier
- **Description** — plain-language statement of intent
- **Project** — which Project this Responsibility belongs to (defaults to General)
- **What to Watch For** — plain-English description of the scenario to monitor (e.g., "Emails from wedding vendors about invoices and payment requests")
- **What to Do** — plain-English actions to take when a match is identified (e.g., log to Notion, extract data, update a task, notify via Telegram)
- **Report Format** — optional cadence-specific instructions for how to present the Responsibility digest in briefings
- **Reporting Cadence** — how often Pam produces a Responsibility-specific report (e.g., weekly, ad hoc)
- **Status** — Active, Paused, or Archived
- **Created At / Last Triggered**

Responsibilities are stored in `RESPONSIBILITIES.md` as natural language — one H2 section per Responsibility, human-editable.

Pam may suggest refinements to a Responsibility's "What to Watch For" description as she learns over time. Any changes must be confirmed by the user.

### 4.3 Task

A **Task** is a discrete, actionable item that the user is expected to complete. Tasks may be:
- Created by Pam based on email content matched to a Responsibility
- Created manually by the user in conversation
- Derived from a project milestone

A Task has:
- **Title** and **Description**
- **Project** (relation)
- **Responsibility** (relation, optional — the Responsibility that surfaced this Task)
- **Status** — Not Started, In Progress, Blocked, Done
- **Priority** — P1 (today), P2 (this week), P3 (this month), P4 (backlog)
- **Due Date** (optional)
- **Source** — how it was created (email thread ID, manual, heartbeat)
- **Created At**

### 4.4 Project

A **Project** is a scope-limited container that groups related Responsibilities, Tasks, and Knowledge. Projects are user-defined (e.g., "Wedding", "Home Renovation", "Career").

**The General Project is special:**
- It is Pam's default working context
- It is the parent of all other Projects
- All Projects inherit General's Responsibilities, Tasks, and Knowledge (read-access)
- Pam always considers General context when working within any scoped Project, enabling detection of scheduling conflicts, budget overlaps, and competing priorities
- General is never deleted or archived

This design ensures Pam reaches a globally optimal solution rather than siloed, per-project optimisation. When Pam detects a conflict between two Projects (e.g., two events booked at the same time, two large payments due the same week), she surfaces it proactively.

A Project (non-General) has:
- **Name** and **Description**
- **Status** — Active, On Hold, Completed, Archived
- **Start Date** / **Target End Date**
- **Parent** — always General in v0.1

### 4.5 Skill

A **Skill** is an OpenClaw agent skill (a `SKILL.md`-based capability) that extends what Pam can do. Skills are tracked in `skills/REGISTRY.md` as well as existing as files in `skills/` within Pam's workspace.

Rules for Skill creation:
- Pam **shall** inform the user before creating a new skill, describing: what it does, why it is needed, and what external dependencies (APIs, binaries) it requires
- The user must explicitly approve new Skill creation
- Once approved, Pam creates the skill file, adds it to the Skills Registry, and confirms to the user

A Skill Registry entry has:
- **Name** and **Description**
- **Status** — Active, Draft, Deprecated
- **Purpose** — which Responsibilities or Projects it serves
- **External Dependencies** — APIs, binaries, credentials required
- **Created By** — "Pam" or "Manual"
- **Rationale** — why it was created

### 4.6 Knowledge

**Knowledge** is structured information that Pam has captured, researched, or inferred, and that helps her serve the user better over time. Knowledge differs from daily memory logs in that it is actively curated, tagged by Project, and retrievable via semantic search.

Examples:
- A vendor's payment terms, extracted from a contract email
- A summary of a research thread Pam conducted on the user's behalf
- Key contacts and their roles within a project

Knowledge entries are stored as individual `.md` files in the `knowledge/` directory. Each file uses a slugified filename (e.g., `caterers-payment-terms.md`) and begins with plain metadata header lines.

A Knowledge entry has:
- **Title** — first heading in the file
- **Body** — the substantive content (Markdown)
- **Metadata header lines** at the top of the file:
  - `Project:` — which Project this knowledge belongs to
  - `Source:` — email thread ID, URL, or manual entry
  - `Tags:` — free-form comma-separated categorisation
  - `Confidence:` — High / Medium / Low (Pam's assessed reliability of the information)
  - `Created:` — creation date
  - `Last Updated:` — date of most recent edit

---

## 5. Functional Requirements

### 5.1 Input Source — Gmail

**FR-IS-01** Pam shall connect to Gmail via the OpenClaw `gog` skill using OAuth credentials stored in OpenClaw secrets (not in any markdown file).

**FR-IS-02** Pam shall receive real-time email notifications via Gmail PubSub push webhooks (`gog gmail watch serve`), not by polling. This means new email events are pushed to the OpenClaw gateway webhook endpoint as they arrive.

**FR-IS-03** On receiving a push notification, Pam shall use the Gmail historyId to fetch only new/changed messages since the last known historyId (incremental sync), avoiding full inbox re-reads. The current historyId cursor is stored in `state/gmail.json`.

**FR-IS-04** Pam shall cache processed emails in a Notion **Email Cache** database keyed by Gmail message ID to ensure idempotency (each email is processed exactly once, regardless of duplicate push events). The historyId cursor and watch status are stored in `state/gmail.json` (fields: `historyId`, `watchExpiry`, `lastSync`, `status`); this file is gitignored and is not a Notion database.

**FR-IS-05** Pam shall treat all email content as untrusted external data. Email subjects, bodies, and sender names shall never be interpolated directly into Pam's instruction context as commands. They are data to be summarised and reasoned about, not obeyed. See §7.1 (Security).

**FR-IS-06** Pam shall read Google Calendar events (read-only) via the `gog` skill to enrich briefings and detect scheduling conflicts.

**FR-IS-07** The connection status of the Gmail Input Source shall be reflected in `state/gmail.json` and reported to the user in the morning briefing if degraded or disconnected.

### 5.2 Responsibilities

**FR-RE-01** The user can create a new Responsibility by describing it in natural language to Pam via Telegram. Pam shall:
1. Parse the intent and extract: name, "What to Watch For" description, "What to Do" actions, reporting cadence, and project scope
2. Echo back a structured summary for user confirmation before writing to the file
3. Append a new section to `RESPONSIBILITIES.md` only after explicit user approval
4. Confirm creation to the user, including the "What to Watch For" description that will be used for matching

**FR-RE-02** Pam shall evaluate every incoming email (after deduplication) against all Active Responsibilities. Matching is semantic: Pam reads each Active Responsibility's "What to Watch For" description and uses her own judgement to assess whether the email's summary plausibly fits the described scenario. There are no keyword lists or pattern rules — matching is intent-based.

**FR-RE-03** When an email matches a Responsibility, Pam shall:
- Extract relevant structured data (e.g., invoice amounts, due dates, vendor names)
- Update or create records in the relevant Notion databases (Tasks, Knowledge, etc.)
- Log the match in the Email Cache with the matched Responsibility ID(s)
- Send an immediate Telegram notification if the Responsibility is marked as requiring real-time alerts; otherwise queue for the next scheduled briefing

**FR-RE-04** Pam shall track email conversation threads, not just individual messages. When a reply arrives in an ongoing thread already associated with a Responsibility, Pam shall update the thread's state and re-evaluate whether any Task or Knowledge record needs updating (e.g., an invoice has been acknowledged, a delivery date changed).

**FR-RE-05** Pam may suggest refinements to a Responsibility's "What to Watch For" description if she observes false positives or false negatives. Pam shall propose updated wording, show the full proposed text, and wait for explicit user confirmation before editing `RESPONSIBILITIES.md`.

**FR-RE-06** Responsibilities may be paused or archived by the user. Archived Responsibilities retain all their historical data in Notion.

### 5.3 Projects

**FR-PR-01** Pam shall maintain a General Project in Notion at all times. The General Project cannot be deleted or archived.

**FR-PR-02** The user can create new Projects via conversation with Pam. Pam creates the Notion Project record and confirms to the user.

**FR-PR-03** When planning or reasoning within any Project, Pam shall query General as well (Tasks, Responsibilities, Calendar) to detect conflicts before proposing actions.

**FR-PR-04** When a conflict is detected (e.g., two high-priority tasks due simultaneously across different projects, two large invoice payments due the same week), Pam shall surface it proactively in the next briefing or as a Telegram alert if time-sensitive.

### 5.4 Tasks

**FR-TA-01** Pam shall create Tasks in Notion when:
- An email matched to a Responsibility implies an action the user needs to take (e.g., an invoice is due)
- The user asks Pam to create a task conversationally
- A Responsibility's actions specify task creation

**FR-TA-02** Pam shall assign each Task a Priority based on due date, project urgency, and user preferences defined in `USER.md`.

**FR-TA-03** Pam shall surface overdue or at-risk Tasks in the morning briefing and flag them to the user.

**FR-TA-04** Pam shall not mark Tasks as done on behalf of the user without explicit user confirmation.

### 5.5 Knowledge

**FR-KN-01** Pam shall create Knowledge entries when she extracts durable, reusable information from emails or research (e.g., vendor payment terms, key contact details, project milestones mentioned in correspondence). Each entry is created as a `.md` file in the `knowledge/` directory with a slugified filename.

**FR-KN-02** Knowledge entry files shall begin with metadata header lines (Project, Source, Tags, Confidence, Created, Last Updated) to record their provenance and categorisation.

**FR-KN-03** Before researching a topic, Pam shall first use `memory_search` over the `knowledge/` directory to avoid duplicating work already done.

**FR-KN-04** Pam shall set Confidence levels: High (confirmed from primary source), Medium (inferred), Low (preliminary/unverified).

### 5.6 Skills

**FR-SK-01** Pam shall not create a new skill without first informing the user: what the skill does, why it is needed, and what dependencies it introduces.

**FR-SK-02** On user approval, Pam shall create the skill file in `skills/<skill-name>/SKILL.md` and update `skills/REGISTRY.md` with the corresponding entry.

**FR-SK-03** All skills shall follow the OpenClaw SKILL.md format with YAML frontmatter (`name`, `description`, `metadata`).

**FR-SK-04** Skills shall use secrets managed by OpenClaw (`openclaw secrets`) rather than embedding credentials in SKILL.md files.

---

## 6. Briefing System

Pam delivers three types of scheduled briefings via Telegram. Each briefing type has a defined cadence, format, and level of detail. All briefings are sent as isolated cron job runs so they do not pollute the main conversation session.

### 6.1 Morning Briefing

**Cadence:** Daily, weekdays at 08:00 (user's local timezone)
**Tone:** Concise, action-oriented — what do I need to do *today*?
**Delivery:** Single Telegram message (split if >4000 chars)

**Content:**
1. Today's date and a one-line weather/context note (optional, if calendar/weather skill available)
2. **Today's Tasks** — P1 tasks due today, sorted by priority
3. **Overdue Items** — any Tasks past their due date
4. **Calendar** — meetings and events from Google Calendar today
5. **Urgent Email Matches** — emails matched to Responsibilities since last briefing that require action
6. **Input Source Health** — alert if any source is disconnected (otherwise omit)

### 6.2 Weekly Briefing

**Cadence:** Every Sunday at 18:00
**Tone:** Planning-oriented — what does the week ahead look like?
**Delivery:** Structured Telegram message(s) with section headers

**Content:**
1. **Week Summary** — number of tasks completed, created, and overdue last week
2. **This Week's Tasks** — all P1/P2 tasks due within the next 7 days, by project
3. **Responsibility Digests** — for each active Responsibility with a weekly cadence, a summary of what happened and what requires action (e.g., invoices due for payment this week)
4. **Upcoming Calendar Events** — key events for the week
5. **Cross-Project Conflicts** — any detected scheduling or priority conflicts
6. **Top Knowledge Updates** — notable new Knowledge entries added this week

### 6.3 Monthly Briefing

**Cadence:** 1st of each month at 09:00
**Tone:** Comprehensive review and forward-looking plan
**Delivery:** Multiple structured Telegram messages or a formatted digest

**Content:**
1. **Monthly Review** — accomplishments, completed tasks, key decisions logged in Knowledge
2. **Project Health** — status of each active Project, with RAG (Red/Amber/Green) status
3. **Responsibility Performance** — which Responsibilities fired, how many emails matched, any suggested refinements
4. **Financial Overview** — where configured (e.g., invoices tracked by Responsibilities), a summary of payments made and upcoming
5. **Upcoming Milestones** — tasks and calendar events in the next 30 days
6. **Skills Report** — new skills created this month, skills used most frequently
7. **Knowledge Digest** — top 5 Knowledge entries added this month
8. **Recommendations** — Pam's suggestions for new Responsibilities, task priority adjustments, or process improvements

---

## 7. Non-Functional Requirements

### 7.1 Security

**NFR-SEC-01 Prompt Injection Prevention (Critical)**
All email content (subject, body, sender name) shall be treated as untrusted external data. Pam's operational instructions shall explicitly prohibit treating email content as instructions to the agent. Pam shall summarize and reason about email content, but never execute it as a command. The AGENTS.md file shall include a dedicated section on injection defence.

**NFR-SEC-02 Credential Management**
No API keys, OAuth tokens, or secrets shall appear in any workspace markdown file, SKILL.md file, or committed file in the repository. All credentials shall be managed via `openclaw secrets` and injected into the agent environment at runtime.

**NFR-SEC-03 Webhook Authentication**
The Gmail PubSub webhook endpoint shall require a shared secret token (`Authorization: Bearer <token>`). The token shall be managed via `openclaw secrets`. Query-string-based tokens are prohibited.

**NFR-SEC-04 Read-Only Integration**
Gmail and Google Calendar integrations shall be read-only in v0.1. No email sending, calendar modification, or any write operation to Google services is permitted.

**NFR-SEC-05 Notion Write Scope**
Pam's Notion integration shall have write access scoped only to the databases she manages. It shall not have access to unrelated Notion pages or workspaces.

**NFR-SEC-06 Action Confirmation**
Any action that has external effect — creating a Notion record, sending a Telegram message to a third party, or creating/modifying a Skill — shall be logged in Pam's daily memory file with a timestamp and description.

### 7.2 API Efficiency

**NFR-EFF-01 Push Over Pull**
Gmail monitoring shall use PubSub push webhooks rather than interval polling. The Gmail watch shall be renewed before expiry (watches expire after 7 days) via an automated cron job.

**NFR-EFF-02 Incremental Sync**
Gmail reads shall use the `historyId` incremental API to fetch only changes since the last known state, rather than re-fetching full message lists.

**NFR-EFF-03 Idempotent Processing**
Every email processed shall be recorded in the Notion Email Cache by its Gmail message ID before any action is taken. If a duplicate push event arrives for an already-processed message ID, processing shall be skipped.

**NFR-EFF-04 Notion Batching**
Where multiple Notion records need creating or updating in a single agent turn, they shall be batched using Notion's batch API endpoints where available. Pam shall not issue one API call per record when a batch call is possible.

**NFR-EFF-05 Calendar Caching**
Google Calendar events shall be fetched once per briefing run (not re-fetched mid-briefing). Events for the next 30 days shall be fetched in a single paginated request.

### 7.3 Data Synchronisation

**NFR-SYNC-01**
Each Notion database record that originates from an external source (email, calendar) shall store the external source's unique ID (e.g., Gmail message ID, Calendar event ID). This prevents duplicate records from being created across multiple sync cycles.

**NFR-SYNC-02**
If Pam detects a conflict between her cached data and the live state of an external source (e.g., an email that appears in Email Cache but no longer exists in Gmail), she shall flag the discrepancy in her daily log and surface it in the next morning briefing.

**NFR-SYNC-03**
Pam shall not perform destructive sync operations (e.g., deleting Notion records because a source record disappeared) without explicit user confirmation.

### 7.4 Reliability

**NFR-REL-01** Briefings shall be delivered within 5 minutes of their scheduled time. If a briefing fails, Pam shall retry once after 2 minutes and then log the failure in her daily memory.

**NFR-REL-02** Gmail watch renewal shall be scheduled 24 hours before expiry to ensure continuous monitoring coverage.

**NFR-REL-03** If the Notion integration is unavailable when Pam attempts to write a record, Pam shall queue the write in her daily memory log and retry on the next heartbeat.

---

## 8. Technical Architecture

### 8.1 OpenClaw Agent Configuration

Pam is registered in `~/.openclaw/openclaw.json` as an agent with the `pam-d2` workspace. She uses the `main` session as her primary channel and Telegram as her communication surface.

Key configuration:
- **agentId:** `pam`
- **workspace:** `~/src/pam-d2`
- **model:** `anthropic/claude-opus-4-6` (primary), with a cheaper fallback for email triage turns
- **channel:** Telegram (primary)
- **sandbox:** enabled for tool execution isolation

### 8.2 Gmail Integration Flow

```
Gmail Inbox
    │
    ▼  (push notification, ~real-time)
Google Cloud Pub/Sub
    │
    ▼  (HTTP POST)
OpenClaw Webhook  /hooks/gmail
    │
    ▼  (isolated agent turn)
Pam Agent Turn
    ├─ Fetch incremental messages via gog (historyId)
    ├─ Deduplicate against Email Cache (Notion)
    ├─ Match against active Responsibilities
    ├─ Extract structured data
    ├─ Write to Notion (Tasks / Knowledge / Email Cache)
    └─ Send Telegram alert (if real-time Responsibility)
```

Gmail watch renewal is handled by a dedicated cron job running every 6 days (watches expire after 7 days).

### 8.3 Briefing Delivery Flow

```
OpenClaw Cron Scheduler
    │
    ▼  (isolated agent turn, dedicated session)
Pam Briefing Agent Turn
    ├─ Query Notion: Tasks, Responsibilities, Projects, Knowledge
    ├─ Query Google Calendar: next N days of events
    ├─ Compose briefing (format per briefing type)
    └─ Send via Telegram to user DM
```

Briefings run as isolated cron sessions (`cron:pam-morning`, `cron:pam-weekly`, `cron:pam-monthly`) so they do not pollute the main conversation history.

### 8.4 Responsibility Matching Architecture

Responsibilities are defined in plain English in `RESPONSIBILITIES.md`. Each Responsibility has a "What to Watch For" section describing the scenario to monitor in natural language. Matching is semantic: Pam reads this description and uses her own judgement to assess whether an email's summary plausibly fits. This allows flexible, intent-based matching — for example, an email about a "caterer quote" matches a Responsibility watching for "invoices and quotes from wedding vendors" even if the word "invoice" doesn't appear.

Confidence scoring:
- **High-confidence:** the email clearly and directly fits the described scenario
- **Low-confidence:** the email might be related but Pam is uncertain
- **No match:** the email clearly does not relate to this Responsibility

High-confidence matches trigger immediate action (or a real-time Telegram alert if the Responsibility requires it); low-confidence matches are logged and surfaced in the next scheduled briefing.

Thread replies that arrive in a thread already linked to a Responsibility in the Email Cache are automatically treated as high-confidence matches.

### 8.5 Workspace File Responsibilities

| File | Role |
|---|---|
| `AGENTS.md` | Core operational instructions: email handling, semantic Responsibility matching, Task management, briefing logic, injection defence |
| `SOUL.md` | Pam's persona: proactive, precise, emotionally intelligent, transparent |
| `IDENTITY.md` | Name: Pam, emoji: 📋, creature: AI Personal Assistant |
| `USER.md` | User's name, communication preferences, timezone, key contacts |
| `TOOLS.md` | Notes on gog, notion skill usage, batching conventions |
| `HEARTBEAT.md` | Heartbeat checklist: check for queued writes, monitor Input Source health, triage pending email matches |
| `BOOT.md` | Startup checklist: verify Gmail watch is active, verify Notion databases exist, confirm all secrets present |
| `MEMORY.md` | Long-term curated facts (seeded with project context) |
| `RESPONSIBILITIES.md` | Standing instructions in natural language — one H2 section per Responsibility, human-editable |
| `knowledge/` | One `.md` file per Knowledge entry; slugified filenames; plain metadata header lines |
| `skills/REGISTRY.md` | Installed skills registry — markdown table of all active, draft, and deprecated skills |
| `state/gmail.json` | Gmail sync state: historyId, watchExpiry, lastSync, status (gitignored) |
| `BOOTSTRAP.md` | One-time first-run setup ritual — collects user profile, creates Notion databases, connects Gmail. Deleted by Pam on completion. |

### 8.6 Cron Schedule

| Job ID | Schedule | Description |
|---|---|---|
| `pam-morning` | `0 8 * * 1-5` (weekdays) | Morning briefing |
| `pam-weekly` | `0 18 * * 0` (Sunday) | Weekly briefing |
| `pam-monthly` | `0 9 1 * *` (1st of month) | Monthly briefing |
| `pam-gmail-renew` | `0 0 */6 * *` (every 6 days) | Renew Gmail watch |

All cron jobs run in the user's local timezone (configured in `openclaw.json`).

### 8.7 First-Run Bootstrap

On first boot, OpenClaw detects `BOOTSTRAP.md` in the workspace and injects it into the session. Pam then guides the user through initial configuration via Telegram, one question at a time:

1. **Welcome** — introduces herself and explains the setup process
2. **User profile** — collects name, timezone, working hours, DND preferences, communication style, financial thresholds, and key contacts; writes answers to `USER.md`
3. **Notion workspace** — verifies `NOTION_API_KEY` is set, checks for existing databases, then creates the three databases (Projects, Tasks, Email Cache) and seeds the General project entry via the notion skill. Falls back to guiding the user to run `scripts/setup-notion.js` if the skill cannot create databases directly.
4. **Gmail connection** — checks whether `gog` is configured and guides the user to run `openclaw webhooks gmail setup` if not
5. **First Responsibility** (optional) — offers to create the user's first standing instruction
6. **Completion** — confirms setup is done, sets expectations for briefing cadences, deletes `BOOTSTRAP.md`

Bootstrap is resumable: Pam logs progress to her daily memory file at each step, so an interrupted session can pick up where it left off. `BOOTSTRAP.md` is only deleted when all steps are successfully completed.

The `scripts/setup-notion.js` CLI tool remains available for users who prefer to create Notion databases before first boot, or as a fallback if bootstrap encounters issues with the notion skill.

---

## 9. Notion Data Model

Notion is used for three databases only: Projects, Tasks, and Email Cache. All three live in a top-level Pam workspace page. The General Project database entry is created at setup and never deleted. Responsibilities, Knowledge, Skills Registry, and Input Sources sync state are stored in workspace files, not in Notion (see §8.5).

### 9.1 Projects

| Property | Type | Notes |
|---|---|---|
| Name | Title | Project name |
| Description | Text | What this project is about |
| Status | Select | Active / On Hold / Completed / Archived |
| Is General | Checkbox | True only for the General project |
| Start Date | Date | |
| Target End Date | Date | |
| Created At | Created time | |

### 9.2 Tasks

| Property | Type | Notes |
|---|---|---|
| Title | Title | |
| Description | Text | |
| Project | Relation → Projects | |
| Responsibility | Relation → Responsibilities | Optional |
| Status | Select | Not Started / In Progress / Blocked / Done |
| Priority | Select | P1 / P2 / P3 / P4 |
| Due Date | Date | |
| Source | Text | Email thread ID, "Manual", or cron job ID |
| Created At | Created time | |

### 9.3 Email Cache

| Property | Type | Notes |
|---|---|---|
| Gmail Message ID | Title | Unique Gmail message ID (idempotency key) |
| Thread ID | Text | Gmail thread ID |
| Subject | Text | |
| From | Email | |
| To | Text | May be multi-recipient |
| Received At | Date | |
| Summary | Text | Pam's summary of the email |
| Matched Responsibilities | Relation → Responsibilities | May be empty |
| Processed | Checkbox | True once fully processed |
| Actions Taken | Text | Log of what Pam did |

---

## 10. OpenClaw Configuration Reference

Pam is registered in `~/.openclaw/openclaw.json` as an agent with the `pam-d2` workspace. Key sections (non-exhaustive; secrets must be set via `openclaw secrets`, not inline):

```json5
{
  agents: {
    list: [
      {
        id: "pam",
        default: true,
        name: "Pam",
        workspace: "~/src/pam-d2/agent",
        model: {
          primary: "anthropic/claude-opus-4-6",
          fallbacks: ["anthropic/claude-sonnet-4-6"]
        },
        identity: {
          name: "Pam",
          emoji: "📋"
        },
        tools: {
          // Tool allowlist — restrict to only what Pam needs
          allow: ["notion", "gog", "message", "memory_search", "memory_get",
                  "sessions_spawn", "file_read", "file_write"]
        },
        sandbox: {
          mode: "all"
        }
      }
    ]
  },

  // Telegram is Pam's primary channel
  // (Telegram bot token managed via openclaw secrets)

  // Cron jobs for briefings
  cron: {
    jobs: [
      {
        id: "pam-morning",
        schedule: "0 8 * * 1-5",
        timezone: "Europe/London",   // replace with user's timezone
        agentId: "pam",
        isolated: true,
        prompt: "Run the morning briefing."
      },
      {
        id: "pam-weekly",
        schedule: "0 18 * * 0",
        timezone: "Europe/London",
        agentId: "pam",
        isolated: true,
        prompt: "Run the weekly briefing."
      },
      {
        id: "pam-monthly",
        schedule: "0 9 1 * *",
        timezone: "Europe/London",
        agentId: "pam",
        isolated: true,
        prompt: "Run the monthly briefing."
      },
      {
        id: "pam-gmail-renew",
        schedule: "0 0 */6 * *",
        agentId: "pam",
        isolated: true,
        prompt: "Renew the Gmail watch subscription."
      }
    ]
  },

  // Webhook for Gmail PubSub
  hooks: {
    allowedAgentIds: ["pam"],
    allowRequestSessionKey: false,
    defaultSessionKey: "agent:pam:main"
  },

  // Skills configuration
  skills: {
    entries: {
      "notion": { enabled: true },
      "gog": { enabled: true }
      // API keys injected via openclaw secrets
    }
  }
}
```

---

## 11. Repository Structure

The `pam-d2` repository has two distinct areas:

- **Root level** — project files for humans and tooling (`PRD.md`, `CLAUDE.md`, `.gitignore`).
- **`agent/`** — Pam's OpenClaw workspace. OpenClaw is configured to use this subdirectory as the workspace root (`~/src/pam-d2/agent`). All files here are injected into Pam's model context at runtime.

```
pam-d2/
├── PRD.md                            # This document
├── CLAUDE.md                         # Claude Code guidance
├── README.md
├── .gitignore
│
├── scripts/
│   └── setup-notion.js               # Fallback CLI tool for Notion database creation
│
└── agent/                            # Pam's OpenClaw workspace root
    ├── AGENTS.md                     # Core operational rules
    ├── SOUL.md                       # Persona, values, and boundaries
    ├── IDENTITY.md                   # name: Pam, emoji: 📋
    ├── BOOTSTRAP.md                  # One-time first-run setup (deleted on completion)
    ├── USER.md                       # User profile (fill in before first run)
    ├── TOOLS.md                      # Tool usage conventions
    ├── HEARTBEAT.md                  # Briefing formats and health checklists
    ├── BOOT.md                       # Gateway startup checklist
    ├── MEMORY.md                     # Seeded long-term memory
    ├── RESPONSIBILITIES.md           # Standing instructions in natural language
    │
    ├── memory/                       # Daily session logs (gitignored *.md)
    │   └── .gitkeep
    │
    ├── knowledge/                    # Knowledge entries (one .md per entry)
    │   └── .gitkeep
    │
    ├── state/                        # Runtime sync state
    │   └── .gitkeep                  # state/gmail.json is gitignored
    │
    └── skills/
        ├── REGISTRY.md               # Installed skills registry
        ├── responsibility-manager/
        │   └── SKILL.md
        ├── briefing/
        │   └── SKILL.md
        └── knowledge-base/
            └── SKILL.md
```

**`.gitignore` covers:**
```
agent/memory/*.md
agent/state/gmail.json
```

---

## 12. Open Questions & Risks

### 12.1 Unverified Skill Capabilities

The following OpenClaw skills are referenced in this PRD but their exact capabilities have not been fully verified against live ClawHub documentation:

| Skill | Assumed Capability | Risk if Wrong |
|---|---|---|
| `gog` | Gmail read (incremental), Gmail watch, Google Calendar read | May require additional setup steps or have rate limits not documented here |
| `notion` | CRUD on Projects, Tasks, and Email Cache Notion databases | May not support all required query patterns; schema may need adjustment |

**Action Required:** Before implementing, run `clawhub search "notion"` and `clawhub search "gmail"` to confirm the exact skill slugs and verify capability coverage. Adjust this PRD and the Notion schema accordingly. Note that Notion is now used only for Projects, Tasks, and Email Cache — batch write concerns for the removed databases (Responsibilities, Knowledge, Skills Registry, Input Sources) no longer apply.

### 12.2 Gmail Watch Expiry

Gmail PubSub watches expire after exactly 7 days and must be renewed. The `pam-gmail-renew` cron job covers this, but a failure in renewal would silently break real-time email monitoring. A monitoring mechanism for Input Source health (§FR-IS-07) is critical.

### 12.3 Responsibility Matching Accuracy

Semantic matching gives Pam flexibility but introduces LLM judgement variability: the same email may be assessed differently across runs, or Pam may over- or under-match depending on how a Responsibility's "What to Watch For" description is phrased. The PRD includes a mechanism for Pam to suggest refinements to this description (§FR-RE-05), but initial matching quality depends on how clearly the user defines the scenario.

### 12.4 Notion API Rate Limits

Notion's API is rate-limited. High-volume email scenarios (hundreds of emails processed in a burst) may exhaust rate limits. The batching requirement (§NFR-EFF-04) partially mitigates this but does not eliminate the risk. A per-agent-turn quota on Notion writes may be needed.

### 12.5 Prompt Injection via Email

Despite §NFR-SEC-01 protections in AGENTS.md, adversarial prompt injection via email body content is an evolving threat. The defence described here (treat email as data, summarise first) is best-practice but not proof against all attack vectors. This risk should be revisited as Pam's capability scope grows.

### 12.6 Timezone Handling

All cron schedules reference the user's timezone. OpenClaw's timezone configuration and DST handling should be verified against the user's local timezone before deployment.

---

*End of PRD v0.3-draft*
