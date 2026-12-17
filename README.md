<div align="center">

<img src="extension/icons/badge128.png" alt="TabNote icon" width="88" height="88" />

# TabNote

**Never lose context again.**

An AI-powered browser workspace that remembers *why* you opened a tab, not just where it leads.

![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-a855f7?style=flat-square&logo=googlechrome&logoColor=white)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-ec4899?style=flat-square&logo=fastapi&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Gemini%202.5%20Flash-6366f1?style=flat-square&logo=googlegemini&logoColor=white)
![SQLite](https://img.shields.io/badge/Storage-SQLite%20%2B%20Local%20Fallback-10b981?style=flat-square)
![Version](https://img.shields.io/badge/Version-2.4.0-18181b?style=flat-square)

[Features](#features) · [Architecture](#architecture) · [Quick Start](#quick-start) · [Privacy](#privacy-and-limitations)

<br />

<img src="assets/dashboard-dark.png" alt="TabNote dashboard in dark mode" width="100%" />

</div>

---

## Why I Built This

I built TabNote for myself because I kept ending up with 40+ open browser tabs and no memory of why half of them were still there two days later.

Bookmarks saved the destination, but not the intention. I needed somewhere to leave a small piece of context, whether it was `refactor background loop`, `compare tactile switches`, or `read before the next meeting`.

TabNote is built around that idea: capture the reason while it is fresh, recover it when you return, and archive the tab when you no longer need it open.

## Visual Tour

<table>
  <tr>
    <td align="center" width="38%">
      <img src="assets/popup-dark.png" alt="Quick Note popup" width="300" />
      <br />
      <sub><b>Quick Note</b> · Capture intent, add tags, save with <code>Cmd/Ctrl+Enter</code>, or undo within four seconds.</sub>
    </td>
    <td align="center" width="62%">
      <img src="assets/graveyard-lock.png" alt="PIN-locked Graveyard" width="520" />
      <br />
      <sub><b>Sealed Graveyard</b> · Revisit archived notes through a PIN-gated interface.</sub>
    </td>
  </tr>
</table>

<details>
<summary><b>Preview light mode</b></summary>
<br />
<img src="assets/dashboard-light.png" alt="TabNote dashboard in light mode" width="100%" />
</details>

---

## Features

| Capability | What it does |
|---|---|
| **Manual intent capture** | Save a note for the active tab, add preset or custom tags, and undo an accidental save. |
| **AI intent inference** | Use an in-page floating button to generate a short action-oriented note with Gemini 2.5 Flash. |
| **Searchable workspace** | Filter saved tabs by notes, titles, domains or tags; sort and edit entries inline. |
| **Tab lifecycle management** | Archive saved tabs when closed or manually archived; reopen or permanently remove archived entries. |
| **Stale-tab reminders** | Surface eligible saved tabs after 48 hours, with a 24-hour snooze or archive action. Requires the local backend. |
| **Local storage fallback** | Retain manual notes and basic management when the backend is unavailable. |
| **Portable backups** | Export and import saved entries using JSON. |
| **Personalized interface** | Glassmorphism cards, animated gradients, and shared light/dark theme preferences. |

## Architecture

TabNote consists of a Manifest V3 browser extension, a local FastAPI service, and an optional cloud AI integration. The extension handles browser events and user interaction; the backend owns SQLite-backed tab records and AI-assisted intent generation.

```mermaid
flowchart LR
    subgraph EXT["Chrome Extension · Manifest V3"]
        P["Quick Note popup"]
        C["Page content script"]
        D["Dashboard"]
        G["PIN-gated Graveyard"]
        SW["Background service worker"]
        LS[("Chrome local storage")]
        P -->|"Manual save / undo"| SW
        C -->|"AI save request"| SW
    end

    subgraph LOCAL["Local backend · localhost:8000"]
        API["FastAPI"]
        DB[("SQLite · SQLAlchemy")]
        API --> DB
    end

    AI["Gemini 2.5 Flash · Cloud API"]
    SW -->|"REST requests"| API
    SW -->|"Local copies / manual fallback"| LS
    D -->|"Read / edit / backup"| API
    G -->|"Read / restore / delete"| API
    D -.->|"Local fallback"| LS
    G -.->|"Local fallback"| LS
    API -->|"AI-save prompt"| AI
    AI -->|"Inferred intent"| API
```

### AI intent inference

AI saving is explicitly triggered by the user. The floating content-script button collects the page title, URL and up to 500 characters of visible page text. The backend adds context from up to ten recently saved records, excluding the current URL from the prompt history.

```mermaid
flowchart TD
    A["Click AI Save"] --> B["Collect title, URL and page snippet"]
    B --> C["FastAPI: retrieve recent saved context"]
    C --> D["Few-shot prompt: infer purpose, not page topic"]
    D --> E{"Gemini response available?"}
    E -->|Yes| F["Use generated intent"]
    E -->|No| G["Use page title or default note"]
    F --> H["Persist tab record"]
    G --> H
```

The prompt requests an action verb and a specific goal in no more than five words. This is a generation instruction, not a guaranteed output constraint.

| Page title | Illustrative intent |
|---|---|
| Python decorators explained | Learn decorators |
| Stack Overflow discussion | Fix this bug |
| GitHub repository | Explore this repo |

These are prompt examples, not benchmark results.

### Tab lifecycle

```mermaid
flowchart LR
    A["Open tab"] -->|"Save intent"| B["Active saved record"]
    B -->|"Close or archive"| D["Graveyard"]
    B -->|"Eligible after 48h"| C{"Reminder"}
    C -->|"Keep / snooze 24h"| B
    C -->|"Archive"| D
    D -->|"Restore and reopen"| B
    D -->|"Delete"| E["Removed record"]
```

### Engineering choices

- **Event-driven extension:** Chrome tab events and runtime messages connect the popup, injected content script and background worker.
- **Local persistence:** SQLAlchemy manages tab records in SQLite. Chrome local storage maintains extension-side copies and supports manual fallback.
- **Modular implementation:** Shared JavaScript helpers cover tags, sorting, theme settings and escaping. FastAPI uses a lifespan hook to initialize its database.
- **Resilient AI calls:** The backend falls back to a title-derived note if the Gemini request fails. If the backend itself is unavailable, use manual capture instead.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Browser extension | Chrome Manifest V3, JavaScript, HTML, CSS, Chrome APIs |
| Backend | Python, FastAPI, Pydantic, Uvicorn |
| Database | SQLite, SQLAlchemy |
| AI | Google GenAI SDK, Gemini 2.5 Flash, few-shot prompting |
| Local storage and PIN | Chrome Storage API, Web Crypto SHA-256 |
| Packaging | Bash, ZIP, manifest and icon validation |

## Quick Start

### 1. Load the extension

```bash
git clone https://github.com/NehalAjmal/tabnote.git
cd tabnote
```

1. Open your browser's extensions page: `chrome://extensions`, `brave://extensions`, or `edge://extensions`.
2. Enable **Developer mode**.
3. Select **Load unpacked**, then choose the `extension/` directory inside the cloned repository.
4. Pin TabNote to your toolbar and save a manual note.

Manual capture can work without starting Python. AI save and backend-driven reminders require the service below. Chrome is the primary target; compatibility with other Chromium browsers may vary.

### 2. Start the local backend

Use a Python environment compatible with the pinned dependencies in `backend/requirements.txt`.

**macOS / Linux**

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

**Windows (PowerShell)**

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Add a Gemini API key to `backend/.env` if you want AI-generated notes:

```env
GEMINI_API_KEY=your_api_key_here
```

Obtain a key from [Google AI Studio](https://aistudio.google.com/apikey). Do not commit the real `.env` file.

From `backend/`, start the service:

```bash
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

The database is initialized on startup. Keep the service running while using backend-backed features.

| Local resource | URL |
|---|---|
| API | http://localhost:8000 |
| Health check | http://localhost:8000/health |
| Interactive API documentation | http://localhost:8000/docs |

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Check backend availability |
| `POST` | `/api/tabs` | Save or update a manual intent note |
| `POST` | `/api/tabs/auto` | Generate and save an AI-assisted intent note |
| `GET` | `/api/tabs?status=active` | List active or archived records |
| `GET` | `/api/tabs/{tab_id}` | Retrieve a saved record |
| `PUT` | `/api/tabs/{tab_id}` | Edit notes, tags, status or reminder timestamp |
| `DELETE` | `/api/tabs/{tab_id}` | Archive (`?archive=true`) or permanently delete |
| `GET` | `/api/tabs/export` | Export backend records as JSON |
| `POST` | `/api/tabs/import` | Upsert records from a JSON backup |
| `GET` | `/api/graveyard` | List archived records |
| `POST` | `/api/graveyard/restore/{tab_id}` | Restore an archived record |
| `DELETE` | `/api/graveyard/{tab_id}` | Permanently delete an archived record |
| `GET` | `/api/reminders/due` | Retrieve eligible reminder records |
| `POST` | `/api/reminders/snooze/{tab_id}` | Defer a reminder (24 hours by default) |

Example manual save, with a synthetic test record:

```bash
curl -X POST http://localhost:8000/api/tabs \
  -H 'Content-Type: application/json' \
  -d '{"tab_id":"demo-1","url":"https://example.com","title":"Example","reason":"Review reference","tags":["read"]}'
```

This command creates a record in the local database. Use a disposable development database when experimenting.

## Privacy and Limitations

TabNote is designed as a personal, local-first workspace with optional AI assistance. Its current safeguards and boundaries are important:

- **Cloud AI:** AI saving sends the current page title and text snippet, plus recent saved titles (or URLs when titles are missing) and intent notes, to Gemini. Avoid using AI Save on confidential or sensitive pages.
- **Browser permissions:** The content script runs on supported web pages to display the floating save button. Page text is collected by that button when clicked.
- **Archive PIN:** The four-digit PIN is stored as a SHA-256 hash with a fixed salt and gates the Graveyard UI. It is not database encryption, server-side authentication, or strong protection from someone with access to local files or browser storage.
- **Local API:** The service is intended for a trusted local machine. It does not implement a multi-user authentication system. Keep it bound to loopback rather than exposing it publicly.
- **Offline behavior:** Manual saving and local fallback are supported. Backend-first reads and local copies are not a complete bidirectional synchronization system; offline edits may require a JSON backup/import to reconcile.
- **Reminders:** The service worker attempts checks every 30 minutes while active and on browser startup. Manifest V3 workers can suspend, so exact background delivery is not guaranteed.
- **Backups:** Exported JSON is readable data. Treat it as personal information.

## Development and Validation

Suggested smoke checks before packaging a change:

- Verify the backend responds at `/health` and its API documentation loads.
- Save, edit, search, archive, restore and delete a disposable note.
- Stop the backend and verify manual save and local fallback.
- Verify AI Save with a non-sensitive page and a configured API key.
- Test the PIN lock, JSON export/import, both themes, and reminder actions.
- Reload the unpacked extension after modifying its source.

These are manual verification steps, not a claim of an automated test suite or a completed cross-browser compatibility certification.

## Chrome Web Store Packaging

On a shell with Python 3 and `zip` installed:

```bash
chmod +x scripts/package_extension.sh
./scripts/package_extension.sh
```

The script checks the Manifest V3 configuration and icon files, then packages the extension into:

```text
dist/tabnote-extension-v2.4.0.zip
```

This is an extension-only packaging artifact. The optional Python backend is run separately. Packaging does not mean the extension has been published or approved by the Chrome Web Store.

## Project Structure

```text
tabnote/
├── assets/                   # README screenshots
├── backend/
│   ├── main.py               # REST API, AI prompts, CORS and lifespan
│   ├── models.py             # SQLAlchemy tab model
│   ├── database.py           # SQLite connection and session lifecycle
│   ├── requirements.txt      # Pinned Python dependencies
│   └── .env.example          # Environment template
├── extension/
│   ├── manifest.json         # Manifest V3 configuration
│   ├── background.js         # Browser events, messaging and reminders
│   ├── content.js / .css     # In-page AI Save button
│   ├── popup.html / .js      # Manual intent capture
│   ├── dashboard.html / .js  # Saved notes, search, tags and backup
│   ├── graveyard.html / .js  # Archive management
│   ├── graveyard_lock.js     # PIN-gated archive UI
│   ├── utils.js              # Shared helpers
│   └── icons/                # Toolbar and extension icons
└── scripts/
    └── package_extension.sh  # Extension packaging
```

---

<div align="center">

Built by <a href="https://github.com/NehalAjmal">Nehal Ajmal</a> · Personal project · 2026

<i>Remember the intention, not just the address.</i>

</div>
