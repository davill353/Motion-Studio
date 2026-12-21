"""Generates error-alerts.n8n.json. Run: python3 build_error_alerts.py

One shared "error workflow" for every n8n workflow you run. When a live (active or scheduled)
execution fails, n8n starts this workflow. It:
  1. tidies the error into one row and redacts anything that looks like a secret or personal data,
  2. logs the row to an "Errors" tab in Google Sheets (a simple dead-letter log you can replay from),
  3. sends you a Telegram alert with a link to the failed execution.
"""
import json, uuid, pathlib

nodes, conns = [], {}

def node(name, type_, version, params, pos, creds=None, on_error=None):
    n = {"parameters": params, "id": str(uuid.uuid5(uuid.NAMESPACE_URL, "error-alerts/" + name)), "name": name,
         "type": f"n8n-nodes-base.{type_}", "typeVersion": version, "position": pos}
    if creds: n["credentials"] = creds
    if on_error: n["onError"] = on_error
    nodes.append(n)
    return name

def link(a, b):
    conns.setdefault(a, {"main": [[]]})["main"][0].append({"node": b, "index": 0, "type": "main"})

CRED_SHEETS = {"googleSheetsOAuth2Api": {"id": "", "name": "Google Sheets account"}}
CRED_TG = {"telegramApi": {"id": "", "name": "Telegram bot"}}

node("When any workflow fails", "errorTrigger", 1, {}, [0, 300])

node("Settings", "code", 2, {"jsCode": """
// ====== EDIT THESE ======
return [{ json: {
  telegramChatId: 'PASTE_YOUR_TELEGRAM_CHAT_ID',
  timezone: 'Europe/London',
  maxErrorLength: 400,
}}];
""".strip()}, [220, 300])

node("Tidy and redact", "code", 2, {"jsCode": r"""
// Turns n8n's error data into one tidy row, with secrets and personal details masked.
const s = $('Settings').first().json;
const e = $('When any workflow fails').first().json;
const exec = e.execution || {};
const err = exec.error || {};
const trig = e.trigger || {};               // set when the failure happened in the trigger node itself

const redact = (txt) => String(txt || '')
  .replace(/(bearer\s+)[a-z0-9._\-]+/gi, '$1[hidden]')
  .replace(/((?:access_token|refresh_token|api[_-]?key|token|secret|password|client_secret|key)["']?\s*[:=]\s*["']?)[^\s"'&,}]+/gi, '$1[hidden]')
  .replace(/\b[A-Za-z0-9_\-]{32,}\b/g, '[hidden]')                       // long random strings (keys, tokens)
  .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
  .replace(/(?:\+44\s?|\b0)7\d{3}\s?\d{6}\b/g, '[phone]');

const message = redact(err.message || trig.error?.message || 'Unknown error').slice(0, s.maxErrorLength);
const when = new Date().toLocaleString('en-GB', { timeZone: s.timezone });

return [{ json: {
  logged_at: when,
  workflow_name: e.workflow?.name || 'Unknown workflow',
  workflow_id: e.workflow?.id || '',
  failed_node: exec.lastNodeExecuted || err.node?.name || trig.error?.node?.name || 'trigger',
  error_message: message,
  execution_id: exec.id || '',
  execution_url: exec.url || '',
  mode: exec.mode || trig.mode || '',
  status: 'new',             // change to 'fixed' or 'replayed' in the sheet when you deal with it
}}];
""".strip()}, [440, 300])

node("Log to Errors tab", "googleSheets", 4.7, {
    "operation": "append",
    "documentId": {"__rl": True, "mode": "url", "value": "PASTE_GOOGLE_SHEET_URL"},
    "sheetName": {"__rl": True, "mode": "name", "value": "Errors"},
    "columns": {"mappingMode": "autoMapInputData", "value": {}, "matchingColumns": [], "schema": []},
    "options": {}}, [680, 200], creds=CRED_SHEETS, on_error="continueRegularOutput")

node("Telegram alert", "telegram", 1.2, {
    "chatId": "={{ $('Settings').first().json.telegramChatId }}",
    "text": "=⚠️ A workflow failed\n\nWorkflow: {{ $('Tidy and redact').first().json.workflow_name }}\nStep: {{ $('Tidy and redact').first().json.failed_node }}\nError: {{ $('Tidy and redact').first().json.error_message }}\nTime: {{ $('Tidy and redact').first().json.logged_at }}\n\n{{ $('Tidy and redact').first().json.execution_url ? 'Open it: ' + $('Tidy and redact').first().json.execution_url : '' }}",
    "additionalFields": {"appendAttribution": False}}, [680, 400], creds=CRED_TG)

node("Note", "stickyNote", 1, {"content": "## Error alerts\nOne shared error workflow. In **each** workflow you want covered: **Settings → Error workflow → Error alerts**.\n\nIt only runs for live (active or scheduled) runs, not when you click Execute in the editor.\n\nThis workflow doesn't need to be activated.", "height": 200, "width": 380}, [0, 0])

link("When any workflow fails", "Settings")
link("Settings", "Tidy and redact")
link("Tidy and redact", "Log to Errors tab")
link("Tidy and redact", "Telegram alert")

wf = {"name": "Error alerts", "nodes": nodes, "connections": conns,
      "settings": {"executionOrder": "v1", "timezone": "Europe/London"}, "pinData": {}, "active": False}
out = pathlib.Path(__file__).with_name("error-alerts.n8n.json")
out.write_text(json.dumps(wf, indent=2, ensure_ascii=False))
print("wrote", out)
