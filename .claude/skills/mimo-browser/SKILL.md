# Mimo Browser Automation Skill

Automate web browsing tasks using the Mimo AI Browser Runtime. Navigate pages, interact with elements, extract data, and manage task workflows.

## Architecture

```
Dashboard (http://localhost:5173)  →  Backend (http://localhost:3400)  →  Browser Shell (http://localhost:3401)
     UI for creating/managing tasks      Task runner + API + WebSocket           Electron + CDP (real browser)
```

## Prerequisites

All three services must be running:

```bash
# Terminal 1 - Backend
cd apps/backend && node dist/server.js

# Terminal 2 - Dashboard
cd apps/dashboard && npx vite

# Terminal 3 - Browser Shell (requires display)
cd apps/browser-shell && npx electron .
```

## Quick Start: Create and Run a Task

### 1. Create a task

```bash
# Write task JSON to a temp file
cat > /tmp/task.json << 'EOF'
{
  "name": "My Search Task",
  "description": "Search for something on Baidu",
  "startUrl": "https://www.baidu.com",
  "steps": [
    {
      "action": {"type": "navigate", "target": "https://www.baidu.com", "params": {}},
      "requiresApproval": false
    },
    {
      "action": {"type": "click", "target": "input_kw", "params": {}},
      "requiresApproval": false
    },
    {
      "action": {"type": "type", "target": "input_kw", "params": {"text": "search query"}},
      "requiresApproval": false
    },
    {
      "action": {"type": "click", "target": "su", "params": {}},
      "requiresApproval": false
    },
    {
      "action": {"type": "wait_for", "target": "", "params": {"condition": {"type": "network_idle"}, "timeout": 5000}},
      "requiresApproval": false
    },
    {
      "action": {"type": "extract", "target": "", "params": {"selector": "#content_left", "extractType": "text"}},
      "requiresApproval": false
    }
  ]
}
EOF

# Create the task
curl -s -X POST http://localhost:3400/api/tasks \
  -H "Content-Type: application/json" \
  --data-binary @/tmp/task.json
```

### 2. Start the task

```bash
# Replace TASK_ID with the id from the create response
curl -s -X POST http://localhost:3400/api/tasks/TASK_ID/start
```

### 3. Check results

```bash
# Get task status and step results
curl -s http://localhost:3400/api/tasks/TASK_ID

# Get audit log
curl -s "http://localhost:3400/api/logs?taskId=TASK_ID"
```

## API Reference

### Backend API (port 3400)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/api/tasks` | List all tasks |
| POST | `/api/tasks` | Create task |
| GET | `/api/tasks/:id` | Get task with steps |
| POST | `/api/tasks/:id/start` | Start task |
| POST | `/api/tasks/:id/pause` | Pause task |
| POST | `/api/tasks/:id/resume` | Resume task |
| POST | `/api/tasks/:id/cancel` | Cancel task |
| DELETE | `/api/tasks/:id` | Delete task |
| GET | `/api/logs?taskId=:id` | Get audit logs |
| GET | `/api/approvals` | List pending approvals |
| POST | `/api/approvals/:id/approve` | Approve action |
| POST | `/api/approvals/:id/reject` | Reject action |
| WS | `/ws` | WebSocket (subscribe to task events) |

### Browser Shell API (port 3401)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check + CDP status |
| POST | `/api/execute` | Execute any action |
| POST | `/api/navigate` | Navigate to URL |
| GET | `/api/snapshot` | Get semantic page graph |
| GET | `/api/screenshot` | Get page screenshot (base64) |
| GET | `/api/page-info` | Get current URL + title |

## Action Types

| Type | Target | Params | Description |
|------|--------|--------|-------------|
| `navigate` | URL | `{}` | Navigate to URL |
| `click` | element id | `{}` | Click element (by id, name, or data-mimo-id) |
| `type` | element id | `{text, clearFirst?}` | Type text into input |
| `select` | element id | `{optionValue}` | Select dropdown option |
| `check` | element id | `{}` | Check checkbox |
| `uncheck` | element id | `{}` | Uncheck checkbox |
| `wait_for` | - | `{condition, timeout}` | Wait for condition |
| `extract` | - | `{selector, extractType}` | Extract text/html/attribute |

### Wait Conditions

| Condition Type | Params | Description |
|---------------|--------|-------------|
| `node_visible` | `{target}` | Wait for element visible |
| `node_hidden` | `{target}` | Wait for element hidden |
| `url_contains` | `{value}` | Wait for URL to contain text |
| `text_contains` | `{value}` | Wait for page text |
| `network_idle` | - | Wait for network idle |

### Extract Types

| Type | Description |
|------|-------------|
| `text` | Extract innerText |
| `html` | Extract innerHTML |
| `attribute` | Extract attribute value (use `attribute` param) |

## Task JSON Format

```json
{
  "name": "Task name",
  "description": "Optional description",
  "startUrl": "https://example.com",
  "steps": [
    {
      "action": {
        "type": "action_type",
        "target": "element_id_or_url",
        "params": { "key": "value" }
      },
      "requiresApproval": false
    }
  ]
}
```

## Common Element Targets (Baidu)

| Element | Target ID |
|---------|-----------|
| Search input | `input_kw` |
| Search button | `su` |

## WebSocket Events

Subscribe to task events via WebSocket at `ws://localhost:3400/ws`:

```javascript
const ws = new WebSocket('ws://localhost:3400/ws');
ws.onopen = () => {
  ws.send(JSON.stringify({ type: 'subscribe', taskId: 'YOUR_TASK_ID' }));
};
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  // msg.type: task_status_changed, step_started, step_completed, step_failed, approval_required
};
```

## Human Takeover

Enable human takeover mode to allow direct browser interaction:

```bash
# Via browser shell API (when running)
curl -X POST http://localhost:3401/api/execute \
  -H "Content-Type: application/json" \
  -d '{"type": "click", "target": "human_mode_toggle"}'
```

Or via the dashboard UI - the browser window shows a green outline when in human mode.

## Troubleshooting

| Issue | Solution |
|-------|----------|
| `Browser not ready` | Start the Electron browser shell |
| `Shell unreachable` | Browser shell not running; tasks fall back to simulation |
| Task stuck in `running` | Cancel via `POST /api/tasks/:id/cancel` |
| Element not found | Check element ID; use snapshot to find correct IDs |
