# 🔮 TabNote
> **Never lose context again.** A glassmorphism-inspired browser extension to remember *why* you opened each tab.

![TabNote Icon](https://raw.githubusercontent.com/NehalAjmal/tabnote/main/extension/icons/badge128.png)

## ✨ The Vibe
TabNote is built with a **living, breathing glassmorphism UI** with both **Dark & Light themes**:
- 🎨 Animated gradient blobs bleeding through frosted glass cards
- 🪩 A tiny, non-intrusive floating save button on pages with Gemini AI intent extraction
- 🔒 A PIN-locked "Sealed Archive" graveyard (`SHA-256` salted)
- 🎬 Smooth micro-animations, undo toast on save, and custom empty states

## 🚀 Features
- **Quick Note & Tags**: Fast popup with `#work`, `#dev`, `#read`, `#buy`, `#idea` quick pills, custom tags, and a 4-second **Undo** toast after saving.
- **Auto-Save Intent**: Captures a page snippet and uses Google Gemini (`gemini-2.5-flash`) with recent tab context to infer *why* you opened the tab.
- **Dashboard & Graveyard**: Bento-grid views with full-text search (notes, titles, domains, `#tags`), tag filtering, and sorting (`newest`, `oldest`, `domain`, `note`).
- **JSON Export / Import**: One-click backup and restore across active and archived tabs.
- **Dark / Light Theme**: Persistent toggle synced across popup, dashboard, and graveyard.
- **Offline Fallback & Snooze Reminders**: Works via `chrome.storage.local` even when the backend is offline, with 2-day reminders and working snooze support.

## 🛠️ Stack
- **Extension**: Chrome Manifest V3, Vanilla JS, HTML, CSS
- **Backend**: Python FastAPI + SQLite + SQLAlchemy
- **AI**: Google GenAI SDK (`gemini-2.5-flash`)

## 📥 Setup
1. Clone the repo.
2. Load the `extension/` folder as an unpacked extension in Chrome, Edge, or Brave (`chrome://extensions` → Developer mode → Load unpacked).
3. Boot up the backend:
   ```bash
   cd backend
   cp .env.example .env   # add your GEMINI_API_KEY
   pip install -r requirements.txt
   uvicorn main:app --reload
   ```

## 📦 Chrome Web Store Packaging
Run the packaging script to validate `manifest.json` and build a store-ready zip in `dist/`:
```bash
chmod +x scripts/package_extension.sh
./scripts/package_extension.sh
```

---
*Built with ♥ by [Nehal Ajmal](https://github.com/NehalAjmal) · © 2026*
