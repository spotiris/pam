#!/usr/bin/env node
/**
 * scripts/setup-notion.js
 *
 * Creates Pam's 3 Notion databases and seeds the General project.
 * Run once before starting Pam for the first time.
 *
 * Requirements:
 *   - Node.js 22+ (same requirement as OpenClaw)
 *   - A Notion integration with write access to the parent page
 *
 * Required environment variables:
 *   NOTION_API_KEY         — your Notion integration token
 *   NOTION_PARENT_PAGE_ID  — ID of the Notion page to create databases under
 *
 * Usage:
 *   NOTION_API_KEY=secret_xxx NOTION_PARENT_PAGE_ID=abc123 node scripts/setup-notion.js
 *
 * The parent page ID is in the URL when you open the page in Notion:
 *   https://www.notion.so/My-Page-<page-id-here>
 * Share the page with your integration before running.
 */

const NOTION_API_BASE = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------

async function notionRequest(apiKey, method, path, body) {
  const response = await fetch(`${NOTION_API_BASE}${path}`, {
    method,
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Notion-Version': NOTION_VERSION,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json();

  if (!response.ok) {
    const message = data?.message ?? JSON.stringify(data);
    throw new Error(`Notion API ${response.status} on ${method} ${path}: ${message}`);
  }

  return data;
}

async function createDatabase(apiKey, parentPageId, title, properties) {
  process.stdout.write(`  Creating "${title}"... `);
  const result = await notionRequest(apiKey, 'POST', '/databases', {
    parent: { type: 'page_id', page_id: parentPageId },
    title: [{ type: 'text', text: { content: title } }],
    properties,
  });
  console.log(`done (${result.id})`);
  return result.id;
}

async function createPage(apiKey, databaseId, properties) {
  const result = await notionRequest(apiKey, 'POST', '/pages', {
    parent: { type: 'database_id', database_id: databaseId },
    properties,
  });
  return result.id;
}

// ---------------------------------------------------------------------------
// Database schemas
// ---------------------------------------------------------------------------

function projectsSchema() {
  return {
    'Name':            { title: {} },
    'Description':     { rich_text: {} },
    'Status':          { select: { options: [
      { name: 'Active',    color: 'green'  },
      { name: 'On Hold',   color: 'yellow' },
      { name: 'Completed', color: 'blue'   },
      { name: 'Archived',  color: 'gray'   },
    ]}},
    'Is General':      { checkbox: {} },
    'Start Date':      { date: {} },
    'Target End Date': { date: {} },
    'Created At':      { created_time: {} },
  };
}

function tasksSchema(projectsDatabaseId) {
  return {
    'Title':          { title: {} },
    'Description':    { rich_text: {} },
    'Project':        { relation: { database_id: projectsDatabaseId, single_property: {} } },
    'Responsibility': { rich_text: {} },  // name of the RESPONSIBILITIES.md entry that created this task
    'Status':         { select: { options: [
      { name: 'Not Started', color: 'gray'   },
      { name: 'In Progress', color: 'blue'   },
      { name: 'Blocked',     color: 'red'    },
      { name: 'Done',        color: 'green'  },
    ]}},
    'Priority':       { select: { options: [
      { name: 'P1', color: 'red'    },  // today
      { name: 'P2', color: 'orange' },  // this week
      { name: 'P3', color: 'yellow' },  // this month
      { name: 'P4', color: 'gray'   },  // backlog
    ]}},
    'Due Date':       { date: {} },
    'Source':         { rich_text: {} },  // gmail:thread:<id>, "manual", or cron job id
    'Created At':     { created_time: {} },
  };
}

function emailCacheSchema() {
  return {
    'Gmail Message ID':         { title: {} },   // idempotency key
    'Thread ID':                { rich_text: {} },
    'Subject':                  { rich_text: {} },
    'From':                     { email: {} },
    'To':                       { rich_text: {} },
    'Received At':              { date: {} },
    'Summary':                  { rich_text: {} },
    'Matched Responsibilities': { rich_text: {} }, // responsibility names from RESPONSIBILITIES.md
    'Processed':                { checkbox: {} },
    'Actions Taken':            { rich_text: {} },
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const apiKey = process.env.NOTION_API_KEY;
  const parentPageId = process.env.NOTION_PARENT_PAGE_ID;

  if (!apiKey) {
    console.error('Error: NOTION_API_KEY is not set.');
    console.error('Get your integration token from https://www.notion.so/my-integrations');
    process.exit(1);
  }

  if (!parentPageId) {
    console.error('Error: NOTION_PARENT_PAGE_ID is not set.');
    console.error('Open the target page in Notion, share it with your integration,');
    console.error('then copy the ID from the URL: notion.so/Your-Page-<id-here>');
    process.exit(1);
  }

  // Verify the API key works before doing anything
  try {
    await notionRequest(apiKey, 'GET', '/users/me');
  } catch (err) {
    console.error(`Error: Could not authenticate with Notion. Check your API key.\n${err.message}`);
    process.exit(1);
  }

  console.log("Setting up Pam's Notion workspace...\n");

  // Step 1: Projects
  console.log('[1/4] Projects database');
  const projectsId = await createDatabase(apiKey, parentPageId, 'Projects', projectsSchema());

  // Step 2: Tasks (relation to Projects, so Projects must exist first)
  console.log('\n[2/4] Tasks database');
  const tasksId = await createDatabase(apiKey, parentPageId, 'Tasks', tasksSchema(projectsId));

  // Step 3: Email Cache
  console.log('\n[3/4] Email Cache database');
  const emailCacheId = await createDatabase(apiKey, parentPageId, 'Email Cache', emailCacheSchema());

  // Step 4: Seed General project
  console.log('\n[4/4] Seeding General project');
  process.stdout.write('  Creating "General" project entry... ');
  const today = new Date().toISOString().split('T')[0];
  await createPage(apiKey, projectsId, {
    'Name':        { title: [{ text: { content: 'General' } }] },
    'Description': { rich_text: [{ text: { content: 'Default project. Always in scope. Parent of all other projects. Never archive or delete.' } }] },
    'Status':      { select: { name: 'Active' } },
    'Is General':  { checkbox: true },
    'Start Date':  { date: { start: today } },
  });
  console.log('done');

  // Summary
  console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓  Pam's Notion workspace is ready.

   Database IDs (for reference):
     Projects:    ${projectsId}
     Tasks:       ${tasksId}
     Email Cache: ${emailCacheId}

   Next steps:
     1. Fill in agent/USER.md (replace all [PLACEHOLDER] fields)

     2. Set secrets in OpenClaw:
          openclaw secrets set NOTION_API_KEY <your-key>
          openclaw secrets set TELEGRAM_BOT_TOKEN <your-token>
          # plus any credentials required by the gog skill

     3. Register Pam in ~/.openclaw/openclaw.json
        (workspace: "~/src/pam-d2/agent" — see PRD §10 for full config)

     4. Wire Gmail push notifications:
          openclaw webhooks gmail setup

     5. Start the gateway and send Pam her first message:
          openclaw message send --agent pam "Run your boot checklist."
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`);
}

main().catch(err => {
  console.error(`\n✗ Setup failed: ${err.message}`);
  process.exit(1);
});
