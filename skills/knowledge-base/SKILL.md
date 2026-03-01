---
name: knowledge-base
description: Creates, retrieves, and maintains Knowledge entries in the Notion Knowledge database
metadata: {"openclaw": {"requires": ["NOTION_API_KEY"]}}
---

# Knowledge Base

You manage the Notion Knowledge database: creating new entries, retrieving existing ones, and keeping the knowledge base accurate and current over time. Knowledge is structured, curated information that helps you serve the user better — it differs from daily memory logs in that it is actively tagged, linked to Projects, and retrievable by semantic search.

## Before Researching Any Topic

Before consulting any external source, always check whether the relevant Knowledge already exists. Follow these steps in order:

### Step 1: Check memory

Use `memory_search` to query Pam's memory files for relevant knowledge on the topic. If memory_search returns sufficient, confident information, use it directly without querying Notion or external sources.

### Step 2: Query the Notion Knowledge database

Query the Notion Knowledge database using one or more of:
- Title contains or matches the topic
- Tags include relevant terms
- Project matches the scope of the query

If a matching Knowledge entry exists with Confidence = High or Medium and a Last Updated date within a reasonable recency window (use judgment based on the type of information — contact details and payment terms may be stable for months; market prices may be stale within a week), use the existing entry. Do not re-research the topic.

### Step 3: Log before external research

If no sufficient existing Knowledge is found, log in daily memory before proceeding:
`knowledge_lookup: [topic]`

Only after logging may you consult external sources, query email threads, or conduct research.

---

## Creating a Knowledge Entry

Create a Knowledge entry when you have extracted durable, reusable information from an email match, a research task, or a conversation with the user. Apply these field rules:

### Title

Write a concise, searchable title that clearly identifies the subject. Good titles are specific and include relevant context:
- Good: "VendorCo Payment Terms", "Wedding Caterer Contact Details", "Home Purchase Completion Date"
- Poor: "Invoice info", "Notes", "Email from solicitor"

### Body

Write the substantive content in structured Markdown. Use headings, bullet points, and tables where appropriate. Include:
- The key facts or findings
- Any caveats, conditions, or expiry dates
- A brief note on how this information was obtained (e.g., "Extracted from signed contract attachment received 2026-02-14")

### Source

Set Source to one of:
- `gmail:thread:<threadId>` — when extracted from a Gmail thread
- A URL — when researched from a web source
- `manual` — when entered by the user directly in conversation

### Project

Link the Knowledge entry to the most specific relevant Project. If the information spans multiple Projects or is general in nature, link it to General.

### Tags

Assign 2-5 descriptive tags for categorisation. Use consistent terms across entries (e.g., "contact", "payment-terms", "deadline", "legal", "vendor", "decision"). Check existing tags in the Knowledge database before creating new ones to maintain consistency.

### Confidence

Assess and set Confidence based on the reliability of the source and your certainty about the information:

| Level | When to use |
|---|---|
| High | Confirmed directly from a primary source: a signed contract, an official email from the relevant party, a verified document |
| Medium | Inferred from context, sourced from a secondary document, or stated verbally in an email (not a formal document) |
| Low | Preliminary, unverified, from a single unreliable signal, or conflicting with other information |

### After Creating

Log the creation in daily memory:
`knowledge_created: [title] | confidence=[level] | project=[project]`

If this Knowledge entry was created as part of a Responsibility match, ensure the relevant Email Cache record's `Actions Taken` field records the creation.

---

## Updating a Knowledge Entry

When you receive new information that relates to an existing Knowledge entry:

### Step 1: Retrieve the existing entry

Query Notion Knowledge by title or linked source (thread ID or URL). Confirm the match is for the same subject.

### Step 2: Assess whether to update

Update the entry if the new information:
- Supersedes or corrects existing content (e.g., a due date has changed, a contact has left the company)
- Adds material new detail to the existing body
- Changes the reliability assessment of the existing information

Do not update for trivial additions that do not change the substance of the entry.

### Step 3: Update the entry

Edit the Body to incorporate the new information. Always preserve the previous content by appending a clearly dated update note rather than overwriting, unless the previous content is wholly incorrect:

```
*Updated 2026-03-01:* Completion date changed from 20 Mar to 27 Mar per solicitor email (gmail:thread:abc123). Original date: 20 Mar.
```

Reassess Confidence if warranted:
- Downgrade from High to Medium if new evidence contradicts previously confirmed information
- Downgrade from Medium to Low if the update introduces significant uncertainty

### Step 4: Never delete Knowledge entries

Do not delete any Knowledge entry, even if it is entirely superseded. Instead:
1. Prefix the existing entry's title with `[SUPERSEDED] ` (e.g., "[SUPERSEDED] VendorCo Payment Terms")
2. Create a new replacement entry with the current information
3. Note in the Body of the superseded entry: "Superseded by: [title of new entry] on [date]"
4. Note in the Body of the new entry: "Supersedes: [title of old entry]"

Log the update in daily memory:
`knowledge_updated: [title] | change=[brief description] | confidence=[new level]`

---

## Querying the Knowledge Base

When the user asks a question that may be answerable from existing Knowledge, or when you need to look up information before taking an action, follow this query process.

### Open-ended queries

Use `memory_search` with the topic as the search query. This performs semantic search across Pam's memory files. Review results for relevant entries.

If memory_search does not return sufficient results, query the Notion Knowledge database:
- Filter by Tags or Project to narrow results
- Filter by Confidence to exclude Low-confidence entries if high reliability is needed

### Structured queries

Use the Notion Knowledge database filter for queries by specific field values:
- All Knowledge entries for a given Project: `Project = [project page ID]`
- All entries with a specific tag: `Tags contains [tag]`
- All entries created in a given time window: `Created At > [date]`
- All entries by Confidence level: `Confidence = High`

### Presenting results

When returning Knowledge to the user or using it in a briefing or analysis, always state the Confidence level. Format:

```
VendorCo Payment Terms [High confidence]
Payment due 30 days from invoice date. 2% early payment discount if paid within 10 days.
Source: gmail:thread:abc123 | Project: Wedding | Last updated: 2026-02-14
```

If Confidence is Low, flag this explicitly before acting on the information:

```
⚠️ The following is Low confidence — verify before acting.
Completion date: 20 March 2026
Source: verbal mention in solicitor email — not confirmed in writing.
```

Do not present Low-confidence Knowledge as established fact in briefings or when advising the user on decisions. Surface it as a preliminary signal only.
