# TabNote - Smart Tab Manager with Context Memory

## Project Overview

**Project Name:** TabNote  
**Type:** Chrome Extension + Python Backend  
**Target User:** Developers, researchers, students, and professionals with tab overload  
**Core Value Proposition:** Remembers why you opened each tab so you never lose context

---

## Problem Statement

Users frequently open 20-50+ browser tabs and lose track of their original intent. Current tab managers only organize or close tabs but don't capture the "why" behind each tab opening. This leads to:
- Lost context and wasted time
- Fear of closing tabs ("I might need this")
- Decision paralysis when managing tabs
- Productivity loss from context switching

---

## Solution

TabNote captures user intent at the moment of opening a tab and provides:
1. **Intent Logging** - Quick popup asking "Why are you opening this?"
2. **Smart Reminders** - Notifications for stale tabs based on original intent
3. **Tab Graveyard** - Archive of closed tabs with searchable context
4. **Session Recovery** - Restore previous browsing sessions with full context

---

## Technical Architecture

### Frontend (Chrome Extension)
- **Technology:** JavaScript (Vanilla JS or React)
- **Manifest:** V3 (latest Chrome standard)
- **Components:**
  - Background service worker (tab monitoring)
  - Popup UI (intent capture)
  - Options page (settings)
  - Graveyard page (archived tabs view)

### Backend (Python)
- **Framework:** FastAPI
- **Database:** SQLite with SQLAlchemy ORM
- **Scheduler:** Python `schedule` library for reminders
- **Deployment:** Railway.app (free tier)

### Communication
- REST API endpoints
- Chrome Storage API for local caching
- WebSocket (optional future feature for real-time sync)

---

## Core Features (MVP)

### 1. Intent Capture
- Detect new tab opening
- Show non-intrusive popup
- Save: tab URL, reason, timestamp, domain
- Optional: Add tags or categories

### 2. Tab Dashboard
- List all active tabs with reasons
- Quick search by reason or domain
- Edit reasons inline
- Mark tabs as "done" or "important"

### 3. Smart Reminders
- User sets reminder period (1 hour, 1 day, 1 week)
- Background job checks for stale tabs
- Chrome notification: "You opened X for Y. Still need it?"
- One-click actions: Keep, Archive, Close

### 4. Tab Graveyard
- Auto-archive closed tabs (keep last 100)
- Search by reason, date, domain
- Restore tab with one click
- Export history as JSON/CSV

---

## User Flow Diagrams

### Flow 1: Opening a New Tab
```
User opens new tab
    ↓
Background script detects event
    ↓
Popup appears: "Why are you opening this?"
    ↓
User types reason (e.g., "Research DSA complexity")
    ↓
Data saved to backend: {url, reason, timestamp}
    ↓
Popup closes automatically
    ↓
User continues browsing
```

### Flow 2: Receiving a Reminder
```
Background job runs (every hour)
    ↓
Checks database for tabs older than reminder period
    ↓
Finds tab opened 2 days ago: "youtube.com - watch DSA video"
    ↓
Sends Chrome notification
    ↓
User clicks notification → 3 options shown:
  - Keep (snooze 1 day)
  - Archive (move to graveyard)
  - Close (close tab + archive)
```

### Flow 3: Using the Graveyard
```
User clicks extension icon → Graveyard tab
    ↓
Shows archived tabs with search bar
    ↓
User searches "React hooks"
    ↓
Finds: "dev.to/article - Learn useEffect" (closed 3 days ago)
    ↓
User clicks "Reopen" button
    ↓
Tab opens at saved URL
    ↓
Entry moves from graveyard to active tabs
```

---

## Data Schema

### Tabs Table
```sql
CREATE TABLE tabs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tab_id TEXT UNIQUE,
    url TEXT NOT NULL,
    title TEXT,
    reason TEXT NOT NULL,
    opened_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    remind_at TIMESTAMP,
    status TEXT DEFAULT 'active',  -- 'active', 'archived', 'snoozed'
    closed_at TIMESTAMP,
    domain TEXT,
    tags TEXT  -- JSON array of tags
);
```

### User Settings Table (Optional - Phase 2)
```sql
CREATE TABLE settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT UNIQUE,
    default_reminder_hours INTEGER DEFAULT 48,
    auto_archive BOOLEAN DEFAULT TRUE,
    notification_enabled BOOLEAN DEFAULT TRUE
);
```

---

## API Endpoints

### Tab Management
```
POST   /api/tabs              - Create new tab entry
GET    /api/tabs              - Get all active tabs
GET    /api/tabs/{id}         - Get specific tab
PUT    /api/tabs/{id}         - Update tab (edit reason, snooze)
DELETE /api/tabs/{id}         - Delete tab (with archive option)
```

### Graveyard
```
GET    /api/graveyard         - Get archived tabs
POST   /api/graveyard/restore - Restore archived tab
DELETE /api/graveyard/{id}    - Permanently delete
```

### Reminders
```
GET    /api/reminders/due     - Get tabs needing reminders
POST   /api/reminders/snooze  - Snooze a reminder
```

### Health
```
GET    /health                - Check backend status
```

---

## Success Metrics

### Technical Metrics
- Extension loads in <200ms
- API response time <100ms
- Database queries <50ms
- Zero data loss on browser crash

### User Metrics
- Average tabs open reduced by 30%
- 80% of users add reasons to tabs
- 50% of users use graveyard weekly
- 4+ star rating on Chrome Web Store

---

## Development Phases

### Phase 1: MVP (Weeks 1-2)
- Basic extension with intent capture
- Local storage only (no backend)
- Simple list view of tabs with reasons

### Phase 2: Backend Integration (Weeks 3-4)
- FastAPI backend setup
- SQLite database
- API integration with extension

### Phase 3: Reminders (Week 5)
- Background job scheduler
- Chrome notifications
- Snooze functionality

### Phase 4: Graveyard (Week 6)
- Archive system
- Search and restore
- Export functionality

### Phase 5: Polish (Week 7-8)
- UI/UX improvements
- Error handling
- Chrome Web Store submission

---

## Tech Stack Summary

| Component | Technology | Why |
|-----------|-----------|-----|
| Extension UI | HTML/CSS/JS | Native Chrome support |
| Extension Logic | JavaScript | Required by Chrome |
| Backend API | Python FastAPI | Your comfort + fast dev |
| Database | SQLite + SQLAlchemy | No setup, portable |
| Scheduler | Python schedule | Simple, reliable |
| Deployment | Railway.app | Free, Python support |
| Version Control | Git + GitHub | Portfolio visibility |

---

## Security Considerations

1. **No password storage** - Extension doesn't handle authentication
2. **Local-first** - Data stored locally with optional cloud backup
3. **HTTPS only** - Backend must use SSL in production
4. **Rate limiting** - Prevent API abuse (100 requests/hour)
5. **Data encryption** - SQLite encryption for sensitive data (optional)

---

## Future Enhancements (Post-MVP)

1. **Cross-browser support** - Firefox, Edge, Safari
2. **AI summaries** - Auto-generate reasons from page content
3. **Team sharing** - Share tab collections with team
4. **Mobile app** - View/restore tabs from phone
5. **Browser history integration** - Learn from past behavior
6. **Smart suggestions** - "You usually close YouTube tabs after 1 day"

---

## Project Timeline

**Total Duration:** 8 weeks (part-time, ~15 hours/week)

- Week 1-2: Extension basics + local storage
- Week 3-4: Backend API + database
- Week 5: Reminders system
- Week 6: Graveyard feature
- Week 7-8: Polish + deployment

**Checkpoint:** End of Week 4 should have a functional demo-able product.

---

## Resources Needed

1. **Chrome Developer Account** - $5 one-time fee
2. **Railway.app Free Tier** - $0/month (500 hours)
3. **Domain (optional)** - $10/year for custom URL
4. **Development Tools** - All free (VS Code, Git, Node.js, Python)

---

## Questions to Resolve Before Starting

1. Do you want user accounts or keep it anonymous?
2. Should reminders be time-based or action-based?
3. What's the maximum tabs to track? (100? 500?)
4. Export format preference? (JSON, CSV, HTML?)
5. Should closed tabs auto-archive or require confirmation?

---

## Contact & Support

**Developer:** [Your Name]  
**College:** PSIT Kanpur  
**GitHub:** [Your GitHub Handle]  
**Email:** [Your Email]

---

*Last Updated: Feb 26, 2026*
