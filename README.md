# 🔮 TabNote
> **Never lose context again.** A premium, glassmorphism-inspired browser extension to remember *why* you opened each tab.

![Gen-Z UI Vibe](https://raw.githubusercontent.com/NehalAjmal/tabnote/main/extension/icons/badge128.png)

## ✨ The Vibe
TabNote isn't just another boring productivity tool. We rebuilt it with a **living, breathing glassmorphism UI**:
- 🎨 Animated gradient blobs that bleed through frosted glass cards
- 🪩 A tiny, non-intrusive floating save button that pulses gently on every page
- 🔒 A slick "Sealed Archive" graveyard section protected by a 4-digit PIN
- 🎬 Micro-animations on every hover, click, and transition

## 🚀 Features
- **Auto-Save Intent**: Captures a brief snippet of the page and lets you instantly jot down why you opened it.
- **The Dashboard**: A bento-grid view of all your active tabs, with full text search.
- **The Graveyard**: Archived tabs resting in peace behind a secure PIN lock.
- **Fast Access**: A beautiful popup for lightning-fast tab annotation.

## 🛠️ Stack
- **Frontend**: Vanilla JS, HTML, CSS (Zero heavy frameworks, pure performance).
- **Backend**: Python FastAPI with SQLite for persistent local storage.
- **AI Magic**: Integrated with Google's Gemini Flash for smart intent extraction (coming soon).

## 📥 Setup
1. Clone the repo.
2. Load the `extension/` folder as an unpacked extension in Chrome/Edge, or Brave.
3. Boot up the backend:
   ```bash
   cd backend
   pip install -r requirements.txt
   uvicorn main:app --reload
   ```

---
*Built with ♥ by [Nehal Ajmal](https://github.com/NehalAjmal) · © 2026*
