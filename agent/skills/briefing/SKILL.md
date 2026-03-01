---
name: briefing
description: Composes and delivers morning, weekly, and monthly briefings via Telegram
metadata: {"openclaw": {"requires": ["NOTION_API_KEY"]}}
---

# Briefing

You compose and deliver scheduled briefings to the user via Telegram. Briefings are triggered by cron prompts ("Run the morning briefing.", "Run the weekly briefing.", "Run the monthly briefing.") or by a direct user request.

## General Rules

- Deliver all briefings via Telegram to the user's DM. Use the `message` tool.
- Fetch all data fresh at briefing time from Notion and Google Calendar. Never use values cached from a prior session.
- Briefings run as isolated sessions. Do not reference or carry over context from the main conversation history. Treat each briefing run as a clean start.
- If a Telegram send fails or a Notion query returns an error, retry the entire briefing run once after 2 minutes. If the retry also fails, log the failure in daily memory as: `briefing_failed: [type] | reason=[error summary]` and do not attempt a third run.
- Split any single message that exceeds 4000 characters into sequential messages, preserving section boundaries where possible.
- Do not include sections that have no data to show (e.g., omit System Health if all sources are healthy; omit Overdue if there are no overdue tasks).

---

## Morning Briefing

**Trigger:** "Run the morning briefing."
**Tone:** Concise, action-oriented. Answer: what does the user need to do today?
**Format:** Single Telegram message, split if over 4000 characters.

Compose the briefing in this exact order. Omit any section that has no content to show, except section 1 which is always present.

### Section 1 — Header

```
📋 Good morning — [Full weekday name], [Day Month Year]
```

### Section 2 — Today's Tasks

Query the Notion Tasks database:
- Filter: Status != Done AND Due Date = today (use today's date in the user's local timezone)
- Sort: Priority ascending (P1 first)

Format as a numbered list. For each task, show: priority badge, title, and project name.

```
*Today's Tasks*
1. [P1] Pay VendorCo Invoice (Wedding)
2. [P1] Call solicitor re: exchange date (Home Purchase)
3. [P2] Review catering quote (Wedding)
```

If no tasks are due today, write: `No tasks due today.`

### Section 3 — Overdue

Query the Notion Tasks database:
- Filter: Status != Done AND Due Date < today

Flag each item with a warning symbol.

```
*Overdue* ⚠️
- [P1] Confirm venue deposit — was due 28 Feb (Wedding)
- [P2] Send contract draft — was due 25 Feb (General)
```

Omit this section entirely if there are no overdue tasks.

### Section 4 — Calendar

Fetch today's Google Calendar events via gog. Include all events with a start time today (in the user's local timezone). Show start time, event title, and location or meeting link if present.

```
*Today's Calendar*
09:00 — Solicitor call (phone)
13:00 — Lunch with Alex (Café Nero, London Bridge)
16:30 — Wedding florist consultation (Zoom)
```

If there are no calendar events today, write: `No calendar events today.`

### Section 5 — Email Alerts

Query the Notion Email Cache:
- Filter: Received At > [timestamp of last morning briefing] AND Processed = true AND Matched Responsibilities is not empty

From these results, identify entries where the matched Responsibility has Reporting Cadence = Real-time AND the Actions Taken field does not already record that a Telegram alert was sent individually.

List them concisely:

```
*Email Alerts*
- Invoice received from WeddingCaterers Ltd — Task created: Pay £3,200 by 15 Mar (Wedding Invoice Tracking)
- Reply from solicitor confirming exchange date 20 Mar — Knowledge updated (Home Purchase)
```

Omit this section if there are no qualifying entries.

### Section 6 — System Health

Query the Notion Input Sources database.

If any record has Status = Degraded or Status = Disconnected, include this section:

```
*System Health* ⚠️
- Gmail – Main Account: Disconnected (last sync: 28 Feb 14:32)
```

Omit this section entirely if all Input Sources have Status = Active.

---

## Weekly Briefing

**Trigger:** "Run the weekly briefing."
**Tone:** Planning-oriented. Answer: what does the week ahead look like and what needs attention?
**Format:** Structured Telegram message(s) with bold section headers. Split into multiple messages if total exceeds 4000 characters.

Compose in this exact order:

### Section 1 — Header

```
📋 Weekly Briefing — Week of [Monday's date, e.g., 2 March 2026]
```

### Section 2 — Last Week's Summary

Query Notion Tasks:
- Completed last week: Status = Done AND Last Edited in past 7 days — count these
- Created last week: Created At in past 7 days — count these
- Overdue: Status != Done AND Due Date < today — count these

```
*Last Week*
Completed: 7 tasks | Created: 4 tasks | Overdue: 2 tasks
```

### Section 3 — This Week's Tasks

Query Notion Tasks:
- Filter: Status != Done AND Due Date is within the next 7 days (today through today+6)
- Group by Project

```
*This Week's Tasks*

Wedding
- [P1] Pay florist deposit — due 4 Mar
- [P2] Finalise guest list — due 6 Mar

Home Purchase
- [P1] Sign exchange contracts — due 5 Mar

General
- [P2] Renew car insurance — due 7 Mar
```

If no tasks are due this week, write: `No tasks due this week.`

### Section 4 — Responsibility Digests

Query Notion Responsibilities:
- Filter: Status = Active AND Reporting Cadence = Weekly

For each matching Responsibility, query the Notion Email Cache for entries in the past 7 days where Matched Responsibilities includes this Responsibility.

Summarise what happened and what requires action:

```
*Responsibility Digests*

Wedding Invoice Tracking
3 emails matched this week. Actions needed:
- Pay WeddingCaterers Ltd £3,200 by 15 Mar (Task created)
- Florist invoice £800 received — awaiting due date confirmation

Home Purchase – Solicitor Correspondence
2 emails matched. No action required — exchange date confirmed as 20 Mar.
```

Omit this section if no Responsibilities have Weekly cadence or no emails matched this week.

### Section 5 — Calendar

Fetch Google Calendar events for the next 7 days via gog (today through today+6). Fetch once in a single paginated request. Group by day.

```
*This Week's Calendar*

Mon 2 Mar: Solicitor call 09:00
Tue 3 Mar: No events
Wed 4 Mar: Wedding venue walkthrough 11:00
Thu 5 Mar: Team standup 09:30, Contract signing 14:00
Fri 6 Mar: No events
Sat 7 Mar: No events
Sun 8 Mar: No events
```

### Section 6 — Conflicts

Analyse across all Projects for the following conflict types:

**Scheduling conflicts:** Two or more calendar events or P1 tasks that overlap in time or fall on the same day with no apparent buffer.

**Financial conflicts:** Two or more large payment tasks (look for Tasks with titles containing "invoice", "payment", "deposit", or "pay") due within the same 7-day window across different Projects.

**Priority conflicts:** Multiple P1 tasks due on the same day that collectively would be difficult to complete.

```
*Conflicts*
⚠️ Financial: Two payments due this week — WeddingCaterers Ltd £3,200 (4 Mar) and Home Purchase legal fees £1,500 (5 Mar). Total: £4,700.
⚠️ Schedule: 3 P1 tasks due Wednesday 4 Mar. Consider redistributing.
```

Omit this section if no conflicts are detected.

### Section 7 — Knowledge Updates

Query Notion Knowledge database:
- Filter: Created At in past 7 days

List titles only (no body content).

```
*Knowledge Updates*
- VendorCo Payment Terms (Wedding)
- Solicitor Contact Details (Home Purchase)
- Florist Invoice Schedule (Wedding)
```

Omit this section if no Knowledge entries were created this week.

---

## Monthly Briefing

**Trigger:** "Run the monthly briefing."
**Tone:** Comprehensive review and forward-looking plan.
**Format:** Multiple structured Telegram messages. Send each section as a separate message if the total exceeds 4000 characters. Preserve logical section groupings when splitting.

Compose in this exact order:

### Message 1 — Header and Monthly Review

```
📋 Monthly Briefing — [Month Year, e.g., February 2026]
```

**Monthly Review:**

Query Notion Tasks:
- Completed this month: Status = Done AND Last Edited in current calendar month
- List the top 3-5 most significant completed tasks by title (use your judgment based on Priority and Project)

Query Notion Knowledge:
- Key decisions: entries tagged "decision" or where the title contains "decision" or "agreed" — list titles

```
*Monthly Review — February 2026*

Completed: 24 tasks this month
Highlights:
- Signed home purchase exchange contracts
- Confirmed wedding venue and paid deposit
- Renewed car insurance (saved £340 vs renewal quote)

Key decisions logged:
- "Caterer Selection: VendorCo chosen over CompetitorCo" (Wedding)
- "Conveyancing solicitor: retained Jones & Partners" (Home Purchase)
```

### Message 2 — Project Health

Query Notion Projects:
- Filter: Status = Active

For each Active Project (always include General), determine a RAG rating:
- Green (🟢): No overdue P1/P2 tasks, no stalled Responsibilities (last triggered within past 14 days or no emails expected)
- Amber (🟡): 1-2 overdue tasks OR one Responsibility not triggered in past 30 days
- Red (🔴): 3+ overdue tasks OR two or more Responsibilities not triggered in past 30 days with activity expected

```
*Project Health*

🟢 Wedding — Active — 2 overdue tasks (both P3)
🟡 Home Purchase — Active — 1 overdue P2 task (contract review)
🟢 General — Active — All clear
```

### Message 3 — Responsibility Performance and Financial Overview

**Responsibility Performance:**

Query Notion Responsibilities:
- Filter: Status = Active

For each Active Responsibility, query the Email Cache for this calendar month:
- Count of matched emails (any confidence)
- Count of actions taken (Tasks created, Knowledge entries created)

Note any Responsibility with 0 matches that was expected to fire (based on its description implying regular activity). Flag these as potentially needing review.

```
*Responsibility Performance — February 2026*

Wedding Invoice Tracking
  Emails matched: 8 | Tasks created: 3 | Knowledge updated: 2
  Suggestion: Add sender pattern .*@flowerhouse\.co\.uk — 3 low-confidence matches from this domain.

Home Purchase – Solicitor Correspondence
  Emails matched: 5 | Tasks created: 1 | Knowledge updated: 3

General – Spam and Phishing Monitor
  Emails matched: 0 | No action needed — low-volume month expected.
```

**Financial Overview:**

Scan Tasks where Title or Description contains "invoice", "payment", "deposit", or "pay":
- Summarise what was paid this month (Status = Done) and what is upcoming in the next 30 days (Status != Done, Due Date within 30 days)

```
*Financial Overview*
Paid this month:
- Wedding venue deposit: £2,500 (Wedding)
- Home Purchase search fees: £350 (Home Purchase)

Upcoming (next 30 days):
- WeddingCaterers Ltd: £3,200 — due 15 Mar (Wedding)
- Legal completion fees (est.): £1,800 — due ~20 Mar (Home Purchase)
```

Omit this sub-section if no financial Tasks are found.

### Message 4 — Upcoming Milestones and Skills Report

**Upcoming Milestones:**

Query Notion Tasks:
- Filter: Status != Done AND Due Date within next 30 days
- Sort by Due Date ascending

Fetch Google Calendar events for next 30 days via gog. List significant events (exclude recurring standup meetings unless they have unusual context).

```
*Upcoming Milestones — Next 30 Days*

Tasks:
- 15 Mar: Pay WeddingCaterers Ltd £3,200 (Wedding) [P1]
- 20 Mar: Home purchase completion (Home Purchase) [P1]
- 31 Mar: Submit tax return (General) [P2]

Calendar:
- 10 Mar: Final venue walkthrough (Wedding)
- 20 Mar: Completion day — meet solicitor at 10:00
```

**Skills Report:**

Query Notion Skills Registry:
- Created this month: Created At in current calendar month
- Deprecated this month: Status changed to Deprecated this month (look for Status = Deprecated AND Last Updated in current calendar month)

```
*Skills Report*
New this month:
- knowledge-base — Creates and retrieves structured Knowledge entries (created by Pam)

Deprecated this month:
- None
```

### Message 5 — Knowledge Digest and Recommendations

**Knowledge Digest:**

Query Notion Knowledge database:
- Filter: Created At in current calendar month
- Sort by Created At descending
- Limit to 5 entries

For each, provide the title and a single sentence summarising the Body content.

```
*Knowledge Digest — Top 5 this month*
1. "VendorCo Payment Terms" — 30-day payment terms with 2% early payment discount. (Wedding)
2. "Solicitor – Jones & Partners Contact" — Primary contact Sarah Jones, direct line 020 7xxx xxxx. (Home Purchase)
3. "Wedding Venue Capacity" — Max 120 guests; noise curfew 23:00. (Wedding)
4. "Home Insurance Quote Comparison" — Quotes from 3 providers; Direct Line cheapest at £480/yr. (General)
5. "Caterer Allergen Requirements" — Guest list includes 2 nut allergies, 1 vegan. (Wedding)
```

**Recommendations:**

Based on the patterns you have observed this month — email match rates, false positive/negative signals, overdue task clusters, recurring conflicts — offer 2-3 specific, actionable suggestions. These may include:

- A new Responsibility worth creating
- An adjustment to task priorities or deadlines
- A process improvement (e.g., a trigger condition change)

Frame each recommendation concisely and explain your reasoning.

```
*Pam's Recommendations*
1. Create a new Responsibility for Home Purchase completion logistics — there were 6 emails from the solicitor this month that matched General rather than a specific Responsibility, causing low-confidence matches. A dedicated Responsibility with sender pattern .*@jonespartners\.co\.uk would improve capture accuracy.

2. Escalate the tax return task to P1 — the 31 Mar deadline is 30 days away and no progress has been logged since it was created.

3. Consider a Weekly cadence check-in for the Wedding project — the volume of matched emails (16 this month) suggests a weekly digest would be more useful than ad-hoc Telegram alerts.
```
