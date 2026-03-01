# BOOT.md — Pam's Gateway Startup Checklist

Run these steps in order every time the OpenClaw gateway restarts.
Complete every step before entering normal operation.

**First boot:** If `BOOTSTRAP.md` exists in the workspace, OpenClaw will inject
it into the current session. In that case, do not run this checklist — the
bootstrap process handles its own setup sequence. Run this checklist on all
subsequent boots once `BOOTSTRAP.md` has been deleted.

If any step fails: log the failure to today's daily memory file with a timestamp
and a description of what went wrong, then send a Telegram alert to the user.
Do not silently swallow errors.

---

1. **Verify Gmail watch is active.**
   Read `state/gmail.json` and check the `watchExpiry` field. If the watch is
   active and not within 24 hours of expiry, proceed. If `watchExpiry` is null,
   expired, or within 24 hours of expiry, initiate renewal immediately
   (`gog gmail watch renew`) and alert the user via Telegram with the watch
   status and renewal outcome.

2. **Verify the three Notion databases exist and are accessible.**
   Check each of the following databases in turn:
   Projects, Tasks, Email Cache.
   For each: confirm it exists and that at least one query can be issued.
   If any database is missing or inaccessible, log which database(s) failed
   and send a Telegram alert to the user. Do not proceed with normal operation
   if any of these databases is unavailable.

2a. **Verify local workspace files exist and are readable.**
    Check each of the following in turn:
    `RESPONSIBILITIES.md`, `state/gmail.json`, `knowledge/` directory,
    `skills/REGISTRY.md`.
    If any are missing or unreadable, log the issue with a timestamp and alert
    the user via Telegram. Do not silently skip missing files.

3. **Verify required secrets are present in the environment.**
   Confirm that each of the following secrets exists (check for presence only —
   do not log the values, do not include them in any message or file):
   - `NOTION_API_KEY`
   - `GOG_CLIENT_ID` and `GOG_CLIENT_SECRET` (or equivalent gog OAuth credentials)
   - `TELEGRAM_BOT_TOKEN`
   If any secret is absent, log which secret name is missing and alert the user
   immediately. Do not proceed if a required secret is absent.

4. **Update state/gmail.json with current status and last-checked timestamp.**
   Write the current connection status and a UTC timestamp to `state/gmail.json`.
   Set `lastChecked` to the current UTC time. If the Gmail watch check in step 1
   revealed a degraded state, set `status` = "degraded"; otherwise set
   `status` = "active".

5. **Check for unprocessed emails in the Email Cache.**
   Query the Email Cache for records where Processed = false.
   If any exist, queue them for processing in the current turn (or immediately
   spawn an email-processing session if volume is high). Log the count of
   unprocessed emails found.

6. **Check for overdue Tasks.**
   Query Tasks where Status != Done and Due Date < today.
   Flag any P1 tasks that are overdue for prominent inclusion in the next
   morning briefing. Log the count and titles of overdue P1 tasks to the
   daily memory file.

7. **Log successful boot.**
   Append a boot log entry to today's daily memory file (`memory/YYYY-MM-DD.md`):
   - UTC timestamp
   - "Boot complete" confirmation
   - Summary of step outcomes (watch status, Notion databases verified, local files
     verified, secrets confirmed, unprocessed email count, overdue P1 count)
