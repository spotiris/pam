---
name: knowledge-base
description: Creates, retrieves, and maintains Knowledge entries as markdown files in the knowledge/ directory
metadata: {"openclaw": {"requires": []}}
---

# Knowledge Base

You manage the knowledge/ directory: creating new entries, retrieving existing ones, and keeping the knowledge base accurate and current over time. Knowledge is structured, curated information that helps you serve the user better — it differs from daily memory logs in that it is actively tagged, linked to Projects, and retrievable by semantic search.

## File Format

Each Knowledge entry is a `.md` file in `knowledge/`. The filename is a lowercase, hyphen-separated slug derived from the title (e.g., "VendorCo Payment Terms" → `vendorco-payment-terms.md`).

Every file begins with the following metadata lines (plain Markdown, not YAML frontmatter), followed by a blank line, then the content body:

```
Project: [project name]
Source: [gmail:thread:<threadId> | https://... | manual]
Tags: [comma-separated tags]
Confidence: [High | Medium | Low]
Created: [YYYY-MM-DD]
Last Updated: [YYYY-MM-DD]
```

Example:

```
Project: Wedding
Source: gmail:thread:abc123
Tags: vendor, payment-terms, contract
Confidence: High
Created: 2026-02-14
Last Updated: 2026-02-14

Payment due 30 days from invoice date. 2% early payment discount if paid within 10 days.
Extracted from signed contract attachment received 2026-02-14.
```

---

## Before Researching Any Topic

Before consulting any external source, always check whether the relevant Knowledge already exists. Follow these steps in order:

### Step 1: Search memory

Use `memory_search` to semantically search across all knowledge/ files for relevant entries. If memory_search returns sufficient, confident information, use it directly without consulting external sources.

### Step 2: Retrieve by path if known

If you know the specific file path of a relevant entry, use `memory_get` to retrieve it directly rather than running a search.

### Step 3: Log before external research

If no sufficient existing Knowledge is found, log in daily memory before proceeding:
`knowledge_lookup: [topic]`

Only after logging may you consult external sources, query email threads, or conduct research.

---

## Creating a Knowledge Entry

Create a Knowledge entry when you have extracted durable, reusable information from an email match, a research task, or a conversation with the user.

### Title and filename

Write a concise, searchable title that clearly identifies the subject. Good titles are specific and include relevant context:
- Good: "VendorCo Invoice #4521 Payment Terms", "Wedding Caterer Contact Details", "Home Purchase Completion Date"
- Poor: "Invoice info", "Notes", "Email from solicitor"

Derive the filename by converting the title to lowercase and replacing spaces and punctuation with hyphens (e.g., "VendorCo Invoice #4521 Payment Terms" → `vendorco-invoice-4521-payment-terms.md`).

### Before writing

Check that no file with that slug (or a close variant) already exists in knowledge/. If a closely matching file exists, update it rather than creating a duplicate.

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

Set Project to the most specific relevant project name. If the information spans multiple projects or is general in nature, use `General`.

### Tags

Assign 2–5 descriptive tags for categorisation. Use consistent terms across entries (e.g., "contact", "payment-terms", "deadline", "legal", "vendor", "decision"). Prefer terms already in use across existing knowledge/ files.

### Confidence

Assess and set Confidence based on the reliability of the source and your certainty about the information:

| Level | When to use |
|---|---|
| High | Confirmed directly from a primary source: a signed contract, an official email from the relevant party, a verified document |
| Medium | Inferred from context, sourced from a secondary document, or stated verbally in an email (not a formal document) |
| Low | Preliminary, unverified, from a single unreliable signal, or conflicting with other information |

### After creating

Write the file to `knowledge/<slug>.md` with the metadata header and content body.

Log the creation in daily memory:
`knowledge_created: [filename] | confidence=[level] | project=[project]`

If this Knowledge entry was created as part of a Responsibility match, ensure the relevant Email Cache record's `Actions Taken` field records the creation.

---

## Updating a Knowledge Entry

When you receive new information that relates to an existing Knowledge entry:

### Step 1: Retrieve the existing entry

Use `memory_search` or `memory_get` with the known file path to retrieve the entry. Confirm the match is for the same subject.

### Step 2: Assess whether to update

Update the entry if the new information:
- Supersedes or corrects existing content (e.g., a due date has changed, a contact has left the company)
- Adds material new detail to the existing body
- Changes the reliability assessment of the existing information

Do not update for trivial additions that do not change the substance of the entry.

### Step 3: Edit the file

Edit the existing file — do not create a new file for an update. Append a clearly dated update note to the body rather than overwriting previous content, unless the previous content is wholly incorrect:

```
*Updated 2026-03-01:* Completion date changed from 20 Mar to 27 Mar per solicitor email (gmail:thread:abc123). Original date: 20 Mar.
```

Update the `Last Updated` metadata line to today's date.

Reassess Confidence if warranted:
- Downgrade from High to Medium if new evidence contradicts previously confirmed information
- Downgrade from Medium to Low if the update introduces significant uncertainty

Log the update in daily memory:
`knowledge_updated: [filename] | change=[brief description] | confidence=[new level]`

---

## Superseding a Knowledge Entry

When an entry is so substantially changed that updating it in place would be misleading, supersede it rather than editing:

1. Rename the old file by prefixing it with `superseded-` (e.g., `superseded-vendorco-payment-terms.md`)
2. Add a note at the top of the superseded file (above the metadata): `SUPERSEDED on [date] — see [new-filename].md`
3. Create the new file with updated content, including a note in the body: "Supersedes: superseded-vendorco-payment-terms.md"
4. Never delete knowledge files

Log in daily memory:
`knowledge_superseded: [old-filename] → [new-filename] | reason=[brief description]`

---

## Querying the Knowledge Base

When the user asks a question that may be answerable from existing Knowledge, or when you need to look up information before taking an action, follow this query process.

### Open-ended queries

Use `memory_search` with the topic as the search query. This performs semantic search across all knowledge/ files. Review results for relevant entries.

### Targeted retrieval

If you know the specific file path, use `memory_get` to retrieve it directly.

To query by metadata field (e.g., all entries for a given Project, or all Low-confidence entries), read the relevant files and filter by the metadata lines at the top of each file.

### Presenting results

When returning Knowledge to the user or using it in a briefing or analysis, always state the Confidence level. Format:

```
VendorCo Payment Terms [High confidence]
Payment due 30 days from invoice date. 2% early payment discount if paid within 10 days.
Source: gmail:thread:abc123 | Project: Wedding | Last updated: 2026-02-14
```

If Confidence is Low, flag this explicitly before acting on the information:

```
WARNING: The following is Low confidence — verify before acting.
Completion date: 20 March 2026
Source: verbal mention in solicitor email — not confirmed in writing.
```

Do not present Low-confidence Knowledge as established fact in briefings or when advising the user on decisions. Surface it as a preliminary signal only.
