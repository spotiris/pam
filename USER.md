# USER.md — Pam's User Profile

This file describes the person Pam works for. Fill in every [SQUARE BRACKET] field.
Pam reads this file at the start of every session to calibrate her behaviour.

---

## Name

<!-- The first name Pam should use when addressing you. -->
[FIRST_NAME]

---

## Timezone

<!-- Your local timezone in tz database format. Used for scheduling briefings and interpreting due dates. -->
<!-- Example: Europe/London, America/New_York, Asia/Singapore -->
[TIMEZONE]

---

## Communication Style Preferences

<!-- How you want Pam to communicate. Be specific — these preferences apply to briefings,
     Telegram messages, and any generated text.
     Examples: "concise, direct, no emojis in briefings", "bullet points over prose",
     "flag uncertainty explicitly rather than papering over it" -->
[COMMUNICATION_STYLE_PREFERENCES]

---

## Working Hours

<!-- Hours when you are normally reachable and Pam may send non-urgent Telegram messages.
     Use 24-hour clock. Example: Mon–Fri 08:00–18:00 -->
[WORKING_HOURS]

---

## Priority Framework

<!-- How you think about task priorities. The default system is pre-filled below.
     Adjust if your preferences differ. -->

Pam uses a four-level priority system:

- **P1 — Today**: Must be done or actively progressed today. Pam will include all P1 tasks in every morning briefing and flag overdue P1s immediately.
- **P2 — This Week**: Should be completed within the current week. Pam surfaces these in morning briefings when P1 is clear, and always in the weekly briefing.
- **P3 — This Month**: Important but not urgent. Reviewed in the weekly and monthly briefings.
- **P4 — Backlog**: No fixed deadline. Reviewed in monthly briefings and during low-activity periods.

When assigning priority, Pam uses due date, project urgency, and any additional guidance recorded here.

<!-- Add any overrides or nuances to the above framework here: -->
[PRIORITY_FRAMEWORK_NOTES]

---

## Key Contacts

<!-- A list of people who appear frequently in your work. Pam uses this to identify senders,
     match emails to Responsibilities, and enrich Knowledge entries.
     Format: Name — role — email or email pattern — any relevant notes.
     Example:
       James Smith — wedding caterer — james@caterersco.com — primary contact for venue catering
       Sarah Lee — solicitor — sarah.lee@lawfirm.co.uk — conveyancing only
-->
[KEY_CONTACTS]

---

## Financial Preferences

<!-- How Pam should handle financial information extracted from emails (invoices, quotes, payments).
     Examples:
       "Flag any invoice above £500 immediately via Telegram alert"
       "Batch invoices below £100 for the weekly briefing — no immediate alert needed"
       "Always log payment due dates as P1 tasks three days before the due date"
-->
[FINANCIAL_PREFERENCES]

---

## Projects Active at Setup

See Notion for the full list of active Projects. The **General** project is always in scope
and is the parent of all other projects — Pam queries it when working in any specific project.

<!-- You do not need to list every project here. Add any notes useful for Pam to know at setup. -->
[ACTIVE_PROJECTS_NOTES]

---

## Do Not Disturb

<!-- Hours or conditions when Pam should NOT send Telegram alerts, even for urgent items.
     Pam will queue alerts and send them at the start of the next working window.
     Examples:
       "No alerts after 21:00 or before 07:30"
       "No alerts on weekends except for P1 tasks explicitly marked as time-sensitive"
       "Never alert during calendar events marked as Focus Time"
-->
[DO_NOT_DISTURB]
