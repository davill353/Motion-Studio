# Error alerts: one shared error workflow for n8n

When any of your live workflows fails, this workflow:

1. **Tidies the error into one row** and masks anything that looks like a secret or personal detail (tokens, API keys, emails, UK mobile numbers).
2. **Logs it to an "Errors" tab** in Google Sheets. This is a simple dead-letter log: what failed, where, when, and a link to the run, so nothing fails silently and you can replay it later.
3. **Sends you a Telegram alert** with the workflow name, the step that failed, the error and a link to the execution.

```
When any workflow fails (Error Trigger)
  → Settings
  → Tidy and redact
      ├─ Log to Errors tab (Google Sheets)
      └─ Telegram alert
```

## Set it up (about 10 minutes)

1. **Sheet:** in your content calendar Google Sheet, add a tab called **Errors**. Paste the headers from `errors-tab-headers.csv` into row 1.
2. **Import:** in n8n, go to **Workflows → Import from file**, then choose `error-alerts.n8n.json`.
3. **Settings node:** paste your Telegram chat ID (the same one the social publisher uses).
4. **Log to Errors tab:** paste your Google Sheet URL. Choose your existing **Google Sheets account** credential.
5. **Telegram alert:** choose your existing **Telegram bot** credential.
6. **Save.** You don't need to activate this workflow, because n8n runs it for you.
7. **Connect it:** open each workflow you want covered (start with the social publisher). Go to **⋯ → Settings → Error workflow**, choose **Error alerts**, then save.

## Test it

The error workflow only runs for **live** runs, not when you click *Execute workflow* in the editor. To test:

1. Create a throwaway workflow with a **Schedule Trigger** (every minute), then a **Code** node containing `throw new Error('Test: token=abc123 for test@example.com');`
2. In its settings, set **Error workflow → Error alerts**, then **activate** it.
3. Within a minute you should get a Telegram alert, and a new row in **Errors** where the token and email show as `[hidden]` and `[email]`.
4. **Deactivate and delete** the throwaway workflow.

## What it doesn't do (yet)

- It doesn't retry the failed step. n8n's own **Retry On Fail** (in each node's settings) retries a few times with a fixed wait. Turn it on for nodes that call outside APIs. For waits that get longer each time (exponential backoff), you need a small loop with a Wait node.
- It doesn't replay failed items automatically. The Errors tab gives you what you need to re-run them by hand.

## Files

- `error-alerts.n8n.json`: the workflow to import
- `build_error_alerts.py`: regenerates the JSON (`python3 build_error_alerts.py`)
- `errors-tab-headers.csv`: the header row for the Errors tab

Status: the redaction code and the workflow's links were tested outside n8n with a sample error. It has not been imported into n8n yet, so do the test above before relying on it.
