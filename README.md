<div align="center">

<img src="extension/icons/badge128.png" alt="TabNote Icon" width="88" height="88" />

# TabNote

**Never lose context again.**  
A glassmorphism browser extension + FastAPI workspace to capture *why* you opened every tab.

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-a855f7?style=flat-square&logo=googlechrome&logoColor=white)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-ec4899?style=flat-square&logo=fastapi&logoColor=white)
![Gemini 2.5 Flash](https://img.shields.io/badge/AI-Gemini%202.5%20Flash-6366f1?style=flat-square&logo=googlegemini&logoColor=white)
![Offline First](https://img.shields.io/badge/Storage-SQLite%20%2B%20Local%20Fallback-10b981?style=flat-square)
![Version](https://img.shields.io/badge/Version-2.4.0-18181b?style=flat-square)

<br />

<img src="assets/dashboard-dark.png" alt="TabNote Dashboard — Dark Mode" width="100%" />

</div>

---

## Why I Built This

I built TabNote for myself because I kept ending up with 40+ open browser tabs and zero memory of *why* half of them were still there two days later.

Bookmark folders didn't help — they just turned into write-only drawers of links with no context. What I actually needed wasn't another bookmark manager; it was a frictionless way to attach **intent** to a tab the moment I kept it open (`"refactor background loop"`, `"compare tactile switches before ordering"`), get reminded before it rotted, and tuck old tabs away without losing why they mattered.

---

## Visual Tour

<table>
  <tr>
    <td align="center" width="38%">
      <img src="assets/popup-dark.png" alt="TabNote Quick Note Popup" width="300" />
      <br />
      <sub><b>Quick Note Popup</b> — capture intent, click quick tags, or hit <code>Cmd/Ctrl+Enter</code> with a 4s Undo toast</sub>
    </td>
    <td align="center" width="62%">
      <img src="assets/graveyard-lock.png" alt="TabNote PIN-Locked Graveyard" width="520" />
      <br />
      <sub><b>Sealed Graveyard</b> — closed & archived tabs protected behind a salted SHA-256 4-digit PIN</sub>
    </td>
  </tr>
</table>

<details>
<summary><b>☀️ Preview Light Mode Glassmorphism</b></summary>
<br />
<img src="assets/dashboard-light.png" alt="TabNote Dashboard — Light Mode" width="100%" />
</details>

---

## Features

- **⚡ Two Ways to Capture Context**
  - **Quick Note Popup**: Jot down why you opened the active tab, pick tags (`#work`, `#dev`, `#read`, `#buy`, `#idea` or custom), and undo mistakes within 4 seconds before auto-close.
  - **Floating AI Save Button**: Injected unobtrusively into pages (`content.js`). One click sends the title + a 500-character page snippet + your recent tab history to **Gemini 2.5 Flash** to infer a concise 5-word action goal.
- **🧩 Living Glassmorphism Dashboard**
  - Animated gradient blobs behind frosted-glass cards with synced **Dark / Light** theme support.
  - Instant full-text search across notes, page titles, domains, and `#tags`, plus clickable tag filter pills and sorting (`newest`, `oldest`, `domain`, `note`).
  - Inline editing for both notes and tags.
- **🔒 PIN-Protected Graveyard**
  - Closed or archived tabs move automatically to the Graveyard, guarded by a 4-digit PIN hashed with salted `SHA-256` (`crypto.subtle`). Restore any tab in one click or delete it permanently.
- **⏰ 2-Day Stale Tab Reminders**
  - Background worker checks every 30 minutes for active tabs older than 48 hours and fires a native notification with **Keep (Snooze 24h)** and **Archive** actions.
- **💾 Offline-First + JSON Backup**
  - Automatically falls back to `chrome.storage.local` whenever the local Python backend isn't running, plus one-click JSON export and import.

---

## Architecture

### System Overview

```mermaid
flowchart LR
    subgraph EXT["Chrome Extension (Manifest V3)"]
        P["Popup UI\npopup.html / popup.js"]
        C["Floating AI Button\ncontent.js / content.css"]
        D["Dashboard\ndashboard.html / dashboard.js"]
        G["PIN-Locked Graveyard\ngraveyard.html / graveyard_lock.js"]
        SW["Service Worker\nbackground.js"]
        LS[("chrome.storage.local\nOffline Fallback")]
    end

    subgraph BE["Local Backend (Python)"]
        API["FastAPI Server\nlocalhost:8000"]
        DB[("SQLite\ntabnote.db")]
        AI["Gemini 2.5 Flash\nIntent Inference"]
    end

    P -->|"saveTab / undoSaveTab"| SW
    C -->|"autoSaveTab + snippet"| SW
    SW -->|"REST API"| API
    SW -.->|"fallback if offline"| LS
    D -->|"fetch / edit / export / import"| API
    D -.->|"fallback"| LS
    G -->|"fetch / restore / delete"| API
    G -.->|"fallback"| LS
    API --> DB
    API -->|"recent context + snippet"| AI
```

### Tab Lifecycle

```mermaid
flowchart LR
    A["Open New Tab\nBadge: !"] -->|"Quick Note or AI Save"| B["Active Dashboard\nTagged & Searchable"]
    B -->|"After 48h active"| C{"Reminder Notification"}
    C -->|"Keep (Snooze 24h)"| B
    C -->|"Archive or Close Tab"| D["Sealed Graveyard\nSHA-256 PIN Lock"]
    D -->|"Restore"| B
    D -->|"Delete"| E["Removed"]
```

---

## Quick Start

### 1. Load the Chrome Extension
1. Clone this repository:
   ```bash
   git clone https://github.com/NehalAjmal/tabnote.git
   cd tabnote
   ```
2. Open `chrome://extensions` in Chrome, Brave, or Edge.
3. Enable **Developer mode** (top right) → click **Load unpacked** → select the `extension/` folder.

> The extension works right away using `chrome.storage.local`. Boot the backend below to unlock **Gemini AI auto-save**, **SQLite persistence**, and **48h reminder tracking**.

### 2. Start the Local Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Add your Gemini API key from https://aistudio.google.com/apikey to .env

uvicorn main:app --reload
```
Interactive API docs are available at `http://localhost:8000/docs` while running.

---

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/tabs` | Save or update a tab note with optional tags |
| `POST` | `/api/tabs/auto` | Infer tab intent via Gemini 2.5 Flash and save |
| `GET` | `/api/tabs?status=active` | List active (or archived) tabs |
| `PUT` | `/api/tabs/{tab_id}` | Edit note, tags, status, or reminder timestamp |
| `DELETE` | `/api/tabs/{tab_id}` | Archive (`?archive=true`) or permanently delete |
| `GET` | `/api/tabs/export` | Export all active and archived tabs as JSON |
| `POST` | `/api/tabs/import` | Upsert tabs from a JSON backup |
| `GET` | `/api/graveyard` | List archived tabs |
| `POST` | `/api/graveyard/restore/{tab_id}` | Restore an archived tab back to active |
| `GET` | `/api/reminders/due` | Fetch active tabs ≥ 2 days old (respecting snooze) |
| `POST` | `/api/reminders/snooze/{tab_id}` | Snooze reminder by `hours` (default `24`) |

---

## Chrome Web Store Packaging

Validate `manifest.json`, icons, and build a clean store-ready `.zip` into `dist/`:

```bash
chmod +x scripts/package_extension.sh
./scripts/package_extension.sh
```

---

## Project Structure

```text
tabnote/
├── assets/                   # README UI screenshots
├── backend/
│   ├── main.py               # FastAPI endpoints, Gemini AI prompt, CORS & lifespan
│   ├── models.py             # SQLAlchemy Tab model
│   ├── database.py           # SQLite engine & session setup
│   ├── requirements.txt      # Pinned Python dependencies
│   └── .env.example          # Environment variable template
├── extension/
│   ├── manifest.json         # Chrome MV3 manifest (v2.4.0)
│   ├── background.js         # Service worker: tab lifecycle, storage sync, reminders
│   ├── content.js / .css     # Floating AI save button injected on pages
│   ├── popup.html / .js      # Quick note popup with tags & undo toast
│   ├── dashboard.html / .js  # Active tabs grid, search, sort, export/import, theme
│   ├── graveyard.html / .js  # Archived tabs view
│   ├── graveyard_lock.js     # SHA-256 salted 4-digit PIN lock
│   ├── utils.js              # Shared helpers (tags, sorting, theme, escaping)
│   └── icons/                # Extension & toolbar PNG icons (16/48/128)
└── scripts/
    └── package_extension.sh  # Manifest validation & Web Store zip packager
```

---

<div align="center">
  Built with ♥ by <a href="https://github.com/NehalAjmal">Nehal Ajmal</a> · © 2026
</div>
