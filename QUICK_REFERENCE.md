# TabNote - Quick Reference Cheat Sheet

## Project Setup Commands

### Initial Setup
```bash
# Create project structure
mkdir tabnote && cd tabnote
mkdir extension backend docs
git init

# Backend setup
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install fastapi uvicorn sqlalchemy python-multipart schedule
```

### Running the Project
```bash
# Terminal 1: Run backend
cd backend
source venv/bin/activate
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2: Run scheduler (optional)
cd backend
source venv/bin/activate
python scheduler.py

# Browser: Load extension
# Go to chrome://extensions/
# Enable Developer Mode → Load Unpacked → Select extension folder
```

---

## File Structure

```
tabnote/
├── extension/
│   ├── manifest.json          # Extension configuration
│   ├── background.js          # Background service worker
│   ├── popup.html             # Main popup UI
│   ├── popup.js               # Popup logic
│   ├── dashboard.html         # All tabs view
│   ├── dashboard.js           # Dashboard logic
│   ├── graveyard.html         # Archived tabs view
│   ├── graveyard.js           # Graveyard logic
│   └── icons/
│       ├── icon16.png
│       ├── icon48.png
│       └── icon128.png
│
├── backend/
│   ├── main.py                # FastAPI application
│   ├── models.py              # Database models
│   ├── database.py            # Database connection
│   ├── scheduler.py           # Reminder scheduler
│   ├── requirements.txt       # Python dependencies
│   ├── Procfile              # Railway deployment
│   └── tabnote.db            # SQLite database (auto-generated)
│
└── docs/
    ├── PROJECT_SPECIFICATION.md
    ├── IMPLEMENTATION_GUIDE.md
    └── QUICK_REFERENCE.md (this file)
```

---

## Key Code Snippets

### manifest.json (Essential Fields)
```json
{
  "manifest_version": 3,
  "name": "TabNote",
  "version": "1.0.0",
  "permissions": ["tabs", "storage", "notifications"],
  "background": { "service_worker": "background.js" },
  "action": { "default_popup": "popup.html" },
  "host_permissions": ["http://localhost:8000/*"]
}
```

### Calling Backend from Extension
```javascript
const API_URL = 'http://localhost:8000';

async function callAPI(endpoint, method = 'GET', data = null) {
  const options = { method, headers: { 'Content-Type': 'application/json' } };
  if (data) options.body = JSON.stringify(data);
  
  const response = await fetch(`${API_URL}${endpoint}`, options);
  return await response.json();
}

// Usage:
await callAPI('/api/tabs', 'POST', { tab_id: '123', url: '...', reason: '...' });
```

### Chrome Storage Operations
```javascript
// Save
chrome.storage.local.set({ key: value });

// Get
chrome.storage.local.get(['key'], (result) => {
  console.log(result.key);
});

// Remove
chrome.storage.local.remove(['key']);
```

### Chrome Notifications
```javascript
chrome.notifications.create({
  type: 'basic',
  iconUrl: 'icons/icon128.png',
  title: 'TabNote Reminder',
  message: 'You opened X to do Y',
  buttons: [{ title: 'Keep' }, { title: 'Archive' }]
});
```

### FastAPI CORS Setup
```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## Common Chrome Extension APIs

### Tab Events
```javascript
// New tab created
chrome.tabs.onCreated.addListener((tab) => {
  console.log('New tab:', tab.id);
});

// Tab updated (URL changed, loaded)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    console.log('Tab loaded:', tab.url);
  }
});

// Tab closed
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  console.log('Tab closed:', tabId);
});

// Get current tab
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const currentTab = tabs[0];
});
```

### Badge (Icon Badge)
```javascript
// Set badge text
chrome.action.setBadgeText({ text: '!', tabId: tabId });

// Set badge color
chrome.action.setBadgeBackgroundColor({ color: '#3498db', tabId: tabId });

// Clear badge
chrome.action.setBadgeText({ text: '', tabId: tabId });
```

### Runtime Messaging
```javascript
// Send message from popup to background
chrome.runtime.sendMessage({ action: 'saveTab', data: {...} }, (response) => {
  console.log(response);
});

// Listen in background
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveTab') {
    // Handle action
    sendResponse({ success: true });
  }
  return true; // Keep channel open for async
});
```

---

## FastAPI Quick Reference

### Create Endpoint
```python
@app.post("/api/tabs")
def create_tab(tab: TabCreate, db: Session = Depends(get_db)):
    db_tab = Tab(**tab.dict())
    db.add(db_tab)
    db.commit()
    db.refresh(db_tab)
    return db_tab
```

### Query Database
```python
# Get all
tabs = db.query(Tab).all()

# Filter
tabs = db.query(Tab).filter(Tab.status == "active").all()

# Get one
tab = db.query(Tab).filter(Tab.id == 1).first()

# Update
tab.reason = "New reason"
db.commit()

# Delete
db.delete(tab)
db.commit()
```

### Pydantic Models
```python
from pydantic import BaseModel

class TabCreate(BaseModel):
    tab_id: str
    url: str
    reason: str
```

---

## Database Schema Quick Ref

```sql
CREATE TABLE tabs (
    id INTEGER PRIMARY KEY,
    tab_id TEXT UNIQUE,
    url TEXT NOT NULL,
    title TEXT,
    reason TEXT NOT NULL,
    opened_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    remind_at TIMESTAMP,
    status TEXT DEFAULT 'active',
    closed_at TIMESTAMP,
    domain TEXT
);
```

---

## Testing Checklist

### Extension Testing
- [ ] Extension loads without errors
- [ ] Popup opens and displays correctly
- [ ] Can save a reason for current tab
- [ ] Badge appears on new tabs
- [ ] Dashboard shows all tabs
- [ ] Can archive tabs from dashboard
- [ ] Graveyard shows archived tabs
- [ ] Can restore tabs from graveyard
- [ ] Notifications appear for old tabs

### Backend Testing
- [ ] Server starts without errors
- [ ] /health endpoint returns 200
- [ ] Can create tab via POST /api/tabs
- [ ] Can get all tabs via GET /api/tabs
- [ ] Can update tab via PUT /api/tabs/{id}
- [ ] Can delete/archive tab
- [ ] Graveyard endpoint works
- [ ] Restore endpoint works
- [ ] Reminders endpoint returns due tabs

### Integration Testing
- [ ] Extension can reach backend
- [ ] Tabs save to database when saved in extension
- [ ] Closed tabs appear in graveyard
- [ ] Notifications trigger from backend data
- [ ] Restore opens tab and updates status

---

## Common Issues & Solutions

### Issue: Extension won't load
**Solution:** Check manifest.json syntax with JSONLint.com

### Issue: API calls fail with CORS error
**Solution:** Add CORS middleware to FastAPI (see above)

### Issue: Database locked error
**Solution:** Close all connections or delete tabnote.db and restart

### Issue: Notifications don't show
**Solution:** Check Chrome notification permissions in Settings

### Issue: Background script not running
**Solution:** Check service worker in chrome://extensions/ → Details → Inspect views

### Issue: Changes not reflecting
**Solution:** Click reload button in chrome://extensions/

### Issue: Import errors in Python
**Solution:** Verify virtual environment is activated and dependencies installed

---

## Deployment Checklist

### Pre-Deployment
- [ ] Test all features locally
- [ ] Update API_URL in extension to production URL
- [ ] Create requirements.txt
- [ ] Create Procfile
- [ ] Test with production-like data

### Railway Deployment
- [ ] Create Railway account
- [ ] Install Railway CLI
- [ ] Run `railway init` in backend folder
- [ ] Run `railway up`
- [ ] Note deployment URL
- [ ] Test API at deployment URL

### Chrome Web Store
- [ ] Create developer account ($5)
- [ ] Create 128x128 icon
- [ ] Take screenshots
- [ ] Write description
- [ ] Zip extension folder
- [ ] Upload to store
- [ ] Submit for review

---

## Git Commands

```bash
# Initial setup
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin [YOUR_REPO_URL]
git push -u origin main

# Regular workflow
git status
git add .
git commit -m "Add feature X"
git push

# Create feature branch
git checkout -b feature/reminders
git push -u origin feature/reminders
```

---

## Useful URLs

- **Local Backend:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs
- **Extensions Page:** chrome://extensions/
- **Railway Dashboard:** https://railway.app/dashboard
- **Chrome Web Store:** https://chrome.google.com/webstore/devconsole
- **FastAPI Docs:** https://fastapi.tiangolo.com/
- **Chrome Extension Docs:** https://developer.chrome.com/docs/extensions/

---

## Time Estimates per Phase

| Phase | Duration | Hours |
|-------|----------|-------|
| Setup & basics | Week 1 | 10-15 hrs |
| Dashboard | Week 2 | 8-10 hrs |
| Backend API | Week 3 | 12-15 hrs |
| Integration | Week 4 | 8-12 hrs |
| Reminders | Week 5 | 10-12 hrs |
| Graveyard | Week 6 | 6-8 hrs |
| Polish | Week 7-8 | 10-15 hrs |
| **Total** | **8 weeks** | **~80-100 hrs** |

---

## Emergency Debug Commands

```bash
# Check if backend is running
curl http://localhost:8000/health

# Test API endpoint
curl -X POST http://localhost:8000/api/tabs \
  -H "Content-Type: application/json" \
  -d '{"tab_id":"123","url":"test.com","reason":"test"}'

# View backend logs
# (In terminal where uvicorn is running)

# View extension logs
# chrome://extensions/ → Details → Inspect views: service worker

# Reset database
rm backend/tabnote.db
python backend/database.py  # Recreate tables

# Check Python packages
pip list

# Reinstall dependencies
pip install -r requirements.txt --force-reinstall
```

---

## Performance Tips

1. **Batch API calls** - Don't call API for every tab, batch when possible
2. **Use Chrome storage cache** - Store frequently accessed data locally
3. **Debounce search** - Wait 300ms before searching graveyard
4. **Limit graveyard** - Only keep last 100 archived tabs
5. **Index database** - Add indexes on frequently queried fields

---

## Security Best Practices

1. **Validate all inputs** - Never trust user input
2. **Use parameterized queries** - SQLAlchemy handles this
3. **Rate limit API** - Prevent abuse
4. **Sanitize URLs** - Check for malicious links
5. **HTTPS only** - Use SSL in production
6. **Don't log sensitive data** - No passwords, tokens in logs

---

*Keep this file handy during development for quick reference!*
