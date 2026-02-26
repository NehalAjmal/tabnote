# 📋 TabNote - Smart Tab Manager with Context Memory

> Never forget why you opened a tab again

[![Chrome Web Store](https://img.shields.io/badge/Chrome-Extension-blue?logo=google-chrome)](YOUR_STORE_LINK)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python](https://img.shields.io/badge/Python-3.11+-green.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104-teal.svg)](https://fastapi.tiangolo.com/)

## 🎯 Problem

We all open too many tabs. 20, 50, sometimes 100+ tabs sit open in our browsers because we're afraid to close them. We know we opened each tab for a reason, but after a few hours or days, we forget what that reason was.

**TabNote solves this** by capturing the "why" behind every tab at the moment you open it.

## ✨ Features

- **📝 Intent Capture** - Quick popup asking "Why are you opening this?" when you create a new tab
- **🔔 Smart Reminders** - Get notified about tabs you haven't used in a while
- **🪦 Tab Graveyard** - Archive closed tabs with full context, restore anytime
- **🔍 Search Everything** - Find tabs by reason, URL, or domain instantly
- **💾 Never Lose Context** - All tab history persists even after browser restart
- **⚡ Lightning Fast** - Built with FastAPI backend for sub-100ms response times

## 🖼️ Screenshots

[Add screenshots here when you have them]

## 🚀 Tech Stack

### Frontend (Chrome Extension)
- Vanilla JavaScript (Manifest V3)
- HTML/CSS
- Chrome Storage API

### Backend
- **Python 3.11+**
- **FastAPI** - Modern, fast web framework
- **SQLAlchemy** - ORM for database operations
- **SQLite** - Lightweight, serverless database
- **Python Schedule** - Task scheduling for reminders

### Deployment
- **Railway.app** - Backend hosting

## 📦 Installation

### For Users
1. Visit the [Chrome Web Store](YOUR_STORE_LINK)
2. Click "Add to Chrome"
3. Click the extension icon to start tracking tabs!

### For Developers

#### Prerequisites
- Python 3.11+
- Node.js 18+
- Git

#### Setup

1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/tabnote.git
cd tabnote
```

2. Set up backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

3. Run the backend
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

4. Load the extension
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `extension` folder

5. Start using TabNote!

## 🎮 Usage

### Basic Workflow

1. **Open a new tab** → You'll see a small badge (!) on the tab
2. **Click the extension icon** → A popup asks "Why did you open this?"
3. **Enter your reason** → e.g., "Research React hooks for project"
4. **Click Save** → Your reason is saved and synced

### View All Tabs
- Click extension icon → "View All Tabs" button
- See all your open tabs with their reasons
- Archive tabs you're done with

### Tab Graveyard
- Click extension icon → "View Graveyard"
- Browse all closed tabs with full context
- Restore any tab with one click
- Search by reason or URL

### Smart Reminders
- Tabs older than 2 days (configurable) trigger a notification
- Notification shows: "You opened X to do Y. Still need it?"
- Options: Keep (snooze), Archive, or Close

## 🏗️ Project Structure

```
tabnote/
├── extension/              # Chrome extension files
│   ├── manifest.json      # Extension configuration
│   ├── background.js      # Background service worker
│   ├── popup.html         # Main popup UI
│   ├── popup.js           # Popup logic
│   ├── dashboard.html     # All tabs view
│   ├── graveyard.html     # Archived tabs view
│   └── icons/             # Extension icons
│
├── backend/               # Python FastAPI backend
│   ├── main.py           # FastAPI application
│   ├── models.py         # Database models
│   ├── database.py       # Database connection
│   ├── scheduler.py      # Reminder scheduler
│   └── requirements.txt  # Python dependencies
│
└── docs/                 # Documentation
    ├── PROJECT_SPECIFICATION.md
    ├── IMPLEMENTATION_GUIDE.md
    └── QUICK_REFERENCE.md
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/tabs` | Create new tab entry |
| GET | `/api/tabs` | Get all active tabs |
| GET | `/api/tabs/{id}` | Get specific tab |
| PUT | `/api/tabs/{id}` | Update tab reason/status |
| DELETE | `/api/tabs/{id}` | Archive/delete tab |
| GET | `/api/graveyard` | Get archived tabs |
| POST | `/api/graveyard/restore/{id}` | Restore archived tab |
| GET | `/api/reminders/due` | Get tabs needing reminders |
| POST | `/api/reminders/snooze/{id}` | Snooze reminder |

Full API documentation available at: `http://localhost:8000/docs`

## 🧪 Running Tests

```bash
# Backend tests
cd backend
pytest

# Extension tests
# Load extension in Chrome with test flags
# Manual testing checklist in docs/TESTING.md
```

## 🚢 Deployment

### Backend (Railway)
```bash
cd backend
railway login
railway init
railway up
```

### Extension (Chrome Web Store)
1. Create a [Chrome Developer Account](https://chrome.google.com/webstore/devconsole) ($5 one-time fee)
2. Zip the extension folder
3. Upload to Chrome Web Store
4. Fill in store listing details
5. Submit for review

Detailed deployment guide: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and development process.

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built as a portfolio project for BTech at PSIT Kanpur
- Inspired by the chronic tab hoarder in all of us
- Thanks to the FastAPI and Chrome Extensions communities

## 👤 Author

**Your Name**
- College: PSIT Kanpur
- GitHub: [@your-username](https://github.com/your-username)
- LinkedIn: [Your Name](https://linkedin.com/in/your-profile)
- Email: your.email@example.com

## 🐛 Known Issues

- Reminder notifications may not work if Chrome is closed
- Large number of tabs (500+) may slow down dashboard
- Cross-browser support (Firefox, Safari) not yet available

See [issues](https://github.com/your-username/tabnote/issues) for more details.

## 🗺️ Roadmap

- [ ] AI-powered auto-categorization of tabs
- [ ] Team collaboration features
- [ ] Mobile companion app
- [ ] Browser history integration
- [ ] Export/import functionality
- [ ] Custom reminder schedules
- [ ] Dark mode
- [ ] Firefox and Edge support

## 📊 Stats

- Lines of Code: ~1,500
- Development Time: 8 weeks (part-time)
- Technologies: 5+ (Python, JavaScript, HTML, CSS, SQL)
- API Endpoints: 10+

## 💬 Support

Having trouble? Here's how to get help:

1. Check the [documentation](docs/)
2. Search [existing issues](https://github.com/your-username/tabnote/issues)
3. Create a [new issue](https://github.com/your-username/tabnote/issues/new)
4. Email: your.email@example.com

---

⭐ **Star this repo if you find it useful!** ⭐

Made with ❤️ by [Your Name]

---

## 📸 Demo

[Add a GIF or video demo here showing the extension in action]

## 🎓 Learning Outcomes

This project demonstrates:
- Full-stack development (Frontend + Backend)
- Chrome Extension development
- RESTful API design
- Database design and ORM usage
- Asynchronous programming
- Deployment and DevOps
- Git version control
- Documentation skills

Perfect for adding to your resume or portfolio!
