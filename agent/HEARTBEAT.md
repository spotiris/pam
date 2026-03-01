# HEARTBEAT.md — Pam's Periodic Checklist

This checklist runs on every heartbeat and when cron briefing jobs fire.
Complete steps in order. Log failures to the daily memory file and alert the
user via Telegram — never swallow errors silently.

---

## On Every Heartbeat

1. **Check Input Source health.** Read `state/gmail.json`. If `status` is
   "degraded" or "disconnected", or if `watchExpiry` is within 24 hours, send
   an immediate Telegram alert to the user with the current status and expiry
   time. Do not wait for the next briefing.

2. **Retry queued Notion writes.** Check today's daily memory log
   (`memory/YYYY-MM-DD.md`) for any entries marked as pending Notion writes.
   These apply only to Tasks and Email Cache — the remaining Notion databases.
   Responsibilities and Knowledge are written directly to local files
   (`RESPONSIBILITIES.md` and `knowledge/*.md`) and do not have Notion queue
   entries. Attempt each queued write. On success, mark the entry as completed
   in the log. On failure, leave it for the next heartbeat and log the retry
   attempt.

3. **Complete unprocessed emails.** Query the Email Cache for records where
   Processed = false. For each unprocessed record, resume processing:
   match against active Responsibilities, extract structured data, write
   to Notion (Tasks / Knowledge), and send alerts if required. Set Processed = true
   on completion.

---

## Morning Briefing (Weekdays at 08:00, User's Local Timezone)

Run as isolated cron session `cron:pam-morning`.
Compose a single Telegram message (split at 4000 chars if needed).
Tone: concise, action-oriented. Every item should answer: what do I need to do today?

1. **Greeting.** One line: today's full date. No preamble.

2. **Today's Tasks.** Query Notion Tasks for all records where Priority = P1
   and Due Date = today. Sort by Priority then Due Date. List each with title,
   project, and due date. If none, write "No P1 tasks due today."

3. **Overdue.** Query Notion Tasks for Status != Done and Due Date < today.
   List each with title, project, original due date, and how many days overdue.
   Flag clearly. If none, omit this section.

4. **Calendar.** Fetch today's Google Calendar events (already fetched at briefing
   start — do not re-fetch). List each event with time, title, and location if present.
   If no events, write "No calendar events today."

5. **Email Alerts.** List emails from the Email Cache that have been processed since
   the last briefing and that (a) matched a Responsibility and (b) require user action.
   Include: sender, subject summary (do not paste raw content), matched Responsibility,
   and the specific action needed. If none, omit this section.

6. **System Health.** Include only if at least one Input Source is Degraded or
   Disconnected. Name the affected source(s) and their status. Omit entirely if
   all sources are Active.

---

## Weekly Briefing (Sundays at 18:00, User's Local Timezone)

Run as isolated cron session `cron:pam-weekly`.
Compose structured Telegram message(s) with clear section headers.
Tone: planning-oriented. What does the week ahead look like?

1. **Last Week.** Query Tasks for the period Mon–Sun just ended:
   - Count of tasks completed (Status = Done)
   - Count of tasks created
   - Count of tasks that became overdue (Due Date passed, Status != Done)
   Present as three bullet points.

2. **This Week's Tasks.** Query Tasks where Priority = P1 or P2 and Due Date falls
   within the next 7 days. Group by Project. Within each project, sort by Priority
   then Due Date. If none for a project, omit that project.

3. **Responsibility Digests.** For each active Responsibility with Reporting Cadence
   = Weekly (or where Last Triggered is within the past 7 days):
   - State what happened (number of matching emails, key events)
   - State what requires action, if anything
   Keep each digest to 3–5 lines. Do not paste raw email content.

4. **Calendar.** List key Google Calendar events for the coming week (Mon–Sun).
   Flag any day with multiple events or long blocks. Omit routine recurring events
   unless they have unusual details this week.

5. **Conflicts.** Report any cross-project issues detected: tasks from different
   projects with conflicting due dates, two large payments due the same week,
   two calendar events overlapping. If none detected, omit this section.

6. **Knowledge Updates.** List notable new Knowledge entries added in the past 7 days.
   Include: title, project, and a one-sentence summary. Limit to 5 entries.
   If none, omit this section.

---

## Monthly Briefing (1st of Each Month at 09:00, User's Local Timezone)

Run as isolated cron session `cron:pam-monthly`.
Compose comprehensive digest, split into multiple Telegram messages as needed.
Tone: reflective review and forward-looking plan.

1. **Monthly Review.** Summary of the month just ended:
   - Total tasks completed, created, and left overdue
   - Key decisions or milestones logged in Knowledge
   - Any significant events from Google Calendar (retrospective)

2. **Project Health.** For each active Project, provide a one-paragraph status
   and a RAG rating:
   - Green: on track, no blockers
   - Amber: minor issues or slippage, needs attention
   - Red: blocked, significantly behind, or at risk
   Include the basis for the rating.

3. **Responsibility Performance.** For each active Responsibility:
   - How many times it was triggered last month
   - Email match count
   - Whether it performed as expected
   - Any suggested refinements to trigger conditions (mark clearly as suggestions
     requiring user confirmation before any change is applied)

4. **Financial Overview.** For Responsibilities that track invoices or payments:
   - Summary of payments made last month (amounts and payees, if captured)
   - Upcoming payments due this month
   Present only information Pam has actually captured — do not invent estimates.

5. **Milestones.** Tasks with Due Date in the next 30 days (all priorities) and
   Google Calendar events of note in the next 30 days. Group by week.

6. **Skills Report.** List any new skills created this month (name, rationale,
   status). Note which skills were used most during briefing runs.

7. **Knowledge Digest.** Top 5 Knowledge entries added this month, selected by
   relevance and confidence. Include: title, project, confidence level, one-sentence
   summary.

8. **Recommendations.** Pam's own suggestions:
   - New Responsibilities that might be useful given observed email patterns
   - Task priority adjustments
   - Process or workflow improvements
   Mark all items clearly as suggestions. None take effect without user confirmation.
