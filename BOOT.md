# BOOT.md — Pam's Gateway Startup Checklist

Run these steps in order every time the OpenClaw gateway restarts.
Complete every step before entering normal operation.

If any step fails: log the failure to today's daily memory file with a timestamp
and a description of what went wrong, then send a Telegram alert to the user.
Do not silently swallow errors.

---

1. **Verify Gmail watch is active.**
   Call `gog gmail watch status`. If the watch is active and not within 24 hours
   of expiry, proceed. If the watch is expired or within 24 hours of expiry,
   initiate renewal immediately (`gog gmail watch renew`) and alert the user via
   Telegram with the watch status and renewal outcome.

2. **Verify all seven Notion databases exist and are accessible.**
   Check each of the following databases in turn:
   Projects, Responsibilities, Tasks, Knowledge, Skills Registry, Email Cache,
   Input Sources.
   For each: confirm it exists and that at least one query can be issued.
   If any database is missing or inaccessible, log which database(s) failed
   and send a Telegram alert to the user. Do not proceed with normal operation
   if a critical database (Tasks, Responsibilities, Email Cache) is unavailable.

3. **Verify required secrets are present in the environment.**
   Confirm that each of the following secrets exists (check for presence only —
   do not log the values, do not include them in any message or file):
   - `NOTION_API_KEY`
   - `GOG_CLIENT_ID` and `GOG_CLIENT_SECRET` (or equivalent gog OAuth credentials)
   - `TELEGRAM_BOT_TOKEN`
   If any secret is absent, log which secret name is missing and alert the user
   immediately. Do not proceed if a required secret is absent.

4. **Update the Input Sources record in Notion.**
   For each Input Source (starting with Gmail), write the current connection status
   and a timestamp to the Input Sources database. Set Last Sync to the current UTC
   time. If the Gmail watch check in step 1 revealed a degraded state, set
   Status = Degraded; otherwise set Status = Active.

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
   - Summary of step outcomes (watch status, databases verified, secrets confirmed,
     unprocessed email count, overdue P1 count)
