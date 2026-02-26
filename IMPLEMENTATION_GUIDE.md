# TabNote - Complete Implementation Guide

This guide breaks down the entire project into bite-sized, actionable steps with checkpoints. Follow this sequentially.

---

## Prerequisites Setup

### Step 0.1: Install Development Tools
```bash
# Check if you have these installed
python --version    # Need 3.11+
node --version      # Need 18+
git --version

# If not installed:
# Python: https://www.python.org/downloads/
# Node.js: https://nodejs.org/en/download/
# Git: https://git-scm.com/downloads
```

### Step 0.2: Install VS Code
Download from: https://code.visualstudio.com/

Install these extensions:
- Python (Microsoft)
- JavaScript (ES6) code snippets
- Prettier - Code formatter
- Chrome Debugger

### Step 0.3: Create Project Structure
```bash
# Create main project folder
mkdir tabnote
cd tabnote

# Initialize Git
git init
git remote add origin [YOUR_GITHUB_REPO_URL]

# Create folder structure
mkdir extension
mkdir backend
mkdir docs
```

**✅ CHECKPOINT 0:** You have all tools installed and project folder created.

---

## Phase 1: Chrome Extension Basics (Week 1)

### Step 1.1: Create Manifest File

Create `extension/manifest.json`:
```json
{
  "manifest_version": 3,
  "name": "TabNote",
  "version": "1.0.0",
  "description": "Remember why you opened each tab",
  "permissions": [
    "tabs",
    "storage",
    "notifications"
  ],
  "background": {
    "service_worker": "background.js"
  },
  "action": {
    "default_popup": "popup.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```

### Step 1.2: Create Temporary Icons

For now, create simple colored squares as icons:
1. Open any image editor or use https://www.favicon-generator.org/
2. Create 16x16, 48x48, and 128x128 PNG files with a blue background and "TN" text
3. Save them in `extension/icons/` folder

### Step 1.3: Create Popup HTML

Create `extension/popup.html`:
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      width: 400px;
      padding: 20px;
      font-family: Arial, sans-serif;
    }
    h2 {
      margin: 0 0 15px 0;
      color: #2c3e50;
    }
    input {
      width: 100%;
      padding: 10px;
      margin-bottom: 10px;
      border: 1px solid #ddd;
      border-radius: 4px;
      box-sizing: border-box;
    }
    button {
      width: 100%;
      padding: 10px;
      background: #3498db;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
    }
    button:hover {
      background: #2980b9;
    }
    #status {
      margin-top: 10px;
      color: #27ae60;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <h2>Why did you open this tab?</h2>
  <input type="text" id="reason" placeholder="e.g., Research React hooks">
  <button id="save">Save Reason</button>
  <div id="status"></div>
  
  <script src="popup.js"></script>
</body>
</html>
```

### Step 1.4: Create Popup JavaScript

Create `extension/popup.js`:
```javascript
// Get the current tab
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const currentTab = tabs[0];
  
  // Load existing reason if any
  chrome.storage.local.get([currentTab.id.toString()], (result) => {
    if (result[currentTab.id]) {
      document.getElementById('reason').value = result[currentTab.id].reason;
    }
  });
  
  // Save button click handler
  document.getElementById('save').addEventListener('click', () => {
    const reason = document.getElementById('reason').value.trim();
    
    if (!reason) {
      document.getElementById('status').textContent = 'Please enter a reason!';
      return;
    }
    
    // Save to Chrome storage
    const tabData = {
      url: currentTab.url,
      title: currentTab.title,
      reason: reason,
      timestamp: new Date().toISOString()
    };
    
    chrome.storage.local.set({
      [currentTab.id]: tabData
    }, () => {
      document.getElementById('status').textContent = 'Saved! ✓';
      setTimeout(() => window.close(), 1000);
    });
  });
});
```

### Step 1.5: Create Background Script

Create `extension/background.js`:
```javascript
// Listen for new tabs
chrome.tabs.onCreated.addListener((tab) => {
  console.log('New tab created:', tab.id);
  
  // Optional: Show a badge to remind user to add reason
  chrome.action.setBadgeText({ text: '!', tabId: tab.id });
  chrome.action.setBadgeBackgroundColor({ color: '#3498db', tabId: tab.id });
});

// Listen for tab updates (when URL changes)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    console.log('Tab loaded:', tabId, tab.url);
  }
});

// Listen for closed tabs
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  console.log('Tab closed:', tabId);
  
  // Move to archive instead of deleting
  chrome.storage.local.get([tabId.toString()], (result) => {
    if (result[tabId]) {
      // Get existing archive
      chrome.storage.local.get(['archive'], (archiveResult) => {
        const archive = archiveResult.archive || [];
        archive.push({
          ...result[tabId],
          closedAt: new Date().toISOString()
        });
        
        // Save updated archive
        chrome.storage.local.set({ archive: archive });
        
        // Remove from active storage
        chrome.storage.local.remove([tabId.toString()]);
      });
    }
  });
});
```

### Step 1.6: Load Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select your `extension` folder
5. You should see TabNote appear in your extensions list

**✅ CHECKPOINT 1:** You can click the extension icon and save a reason for the current tab.

### Step 1.7: Test Basic Functionality

Test these scenarios:
1. Open a new tab → Click extension icon → Enter reason → Save
2. Go to Chrome DevTools (F12) → Application → Storage → Local Storage → Check if data is saved
3. Close the tab → Data should move to archive
4. Open another tab → Add a different reason

**Common Issues:**
- If popup doesn't open: Check console for errors (right-click extension icon → Inspect popup)
- If data isn't saving: Check permissions in manifest.json
- If background script fails: Check service worker errors in `chrome://extensions/`

---

## Phase 2: Tab Dashboard (Week 1-2)

### Step 2.1: Create Dashboard Page

Create `extension/dashboard.html`:
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>TabNote Dashboard</title>
  <style>
    body {
      width: 600px;
      padding: 20px;
      font-family: Arial, sans-serif;
      margin: 0 auto;
    }
    h1 {
      color: #2c3e50;
      margin-bottom: 10px;
    }
    .tabs-list {
      margin-top: 20px;
    }
    .tab-item {
      background: #f8f9fa;
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 15px;
      margin-bottom: 10px;
    }
    .tab-url {
      font-size: 12px;
      color: #7f8c8d;
      margin-bottom: 5px;
    }
    .tab-reason {
      font-size: 14px;
      color: #2c3e50;
      margin-bottom: 5px;
    }
    .tab-time {
      font-size: 11px;
      color: #95a5a6;
    }
    .no-tabs {
      text-align: center;
      color: #95a5a6;
      padding: 40px;
    }
    button {
      background: #e74c3c;
      color: white;
      border: none;
      padding: 5px 10px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
      margin-top: 5px;
    }
  </style>
</head>
<body>
  <h1>📋 Your Tabs</h1>
  <div class="tabs-list" id="tabsList"></div>
  
  <script src="dashboard.js"></script>
</body>
</html>
```

### Step 2.2: Create Dashboard JavaScript

Create `extension/dashboard.js`:
```javascript
function loadTabs() {
  // Get all stored tabs
  chrome.storage.local.get(null, (allData) => {
    const tabsList = document.getElementById('tabsList');
    tabsList.innerHTML = '';
    
    // Filter out archive
    const tabs = Object.entries(allData)
      .filter(([key, value]) => key !== 'archive' && typeof value === 'object')
      .map(([key, value]) => ({ id: key, ...value }));
    
    if (tabs.length === 0) {
      tabsList.innerHTML = '<div class="no-tabs">No tabs tracked yet! Open a new tab and add a reason.</div>';
      return;
    }
    
    tabs.forEach(tab => {
      const tabItem = document.createElement('div');
      tabItem.className = 'tab-item';
      
      const timeAgo = getTimeAgo(new Date(tab.timestamp));
      
      tabItem.innerHTML = `
        <div class="tab-url">${tab.url}</div>
        <div class="tab-reason"><strong>Reason:</strong> ${tab.reason}</div>
        <div class="tab-time">Opened ${timeAgo}</div>
        <button onclick="archiveTab('${tab.id}')">Archive</button>
      `;
      
      tabsList.appendChild(tabItem);
    });
  });
}

function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  const intervals = {
    year: 31536000,
    month: 2592000,
    week: 604800,
    day: 86400,
    hour: 3600,
    minute: 60
  };
  
  for (const [name, seconds_in_interval] of Object.entries(intervals)) {
    const interval = Math.floor(seconds / seconds_in_interval);
    if (interval >= 1) {
      return interval + ' ' + name + (interval === 1 ? '' : 's') + ' ago';
    }
  }
  return 'just now';
}

function archiveTab(tabId) {
  chrome.storage.local.get([tabId, 'archive'], (result) => {
    const archive = result.archive || [];
    archive.push({
      ...result[tabId],
      archivedAt: new Date().toISOString()
    });
    
    chrome.storage.local.set({ archive: archive }, () => {
      chrome.storage.local.remove([tabId], () => {
        loadTabs();
      });
    });
  });
}

// Load tabs on page load
document.addEventListener('DOMContentLoaded', loadTabs);
```

### Step 2.3: Add Dashboard Link to Popup

Update `extension/popup.html` to add a link:
```html
<button id="save">Save Reason</button>
<button id="viewDashboard" style="background: #95a5a6; margin-top: 5px;">View All Tabs</button>
<div id="status"></div>
```

Add to `extension/popup.js`:
```javascript
document.getElementById('viewDashboard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
});
```

### Step 2.4: Update Manifest

Add dashboard page to `manifest.json`:
```json
{
  ...existing content...,
  "web_accessible_resources": [{
    "resources": ["dashboard.html"],
    "matches": ["<all_urls>"]
  }]
}
```

**✅ CHECKPOINT 2:** You can view all tracked tabs in a dashboard and archive them.

---

## Phase 3: Python Backend Setup (Week 3)

### Step 3.1: Initialize Backend Project

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install fastapi uvicorn sqlalchemy python-multipart
```

### Step 3.2: Create Database Models

Create `backend/models.py`:
```python
from sqlalchemy import Column, Integer, String, DateTime, Boolean
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()

class Tab(Base):
    __tablename__ = "tabs"
    
    id = Column(Integer, primary_key=True, index=True)
    tab_id = Column(String, unique=True, index=True)
    url = Column(String, nullable=False)
    title = Column(String)
    reason = Column(String, nullable=False)
    opened_at = Column(DateTime, default=datetime.utcnow)
    remind_at = Column(DateTime, nullable=True)
    status = Column(String, default="active")  # active, archived, snoozed
    closed_at = Column(DateTime, nullable=True)
    domain = Column(String)
    
    def to_dict(self):
        return {
            "id": self.id,
            "tab_id": self.tab_id,
            "url": self.url,
            "title": self.title,
            "reason": self.reason,
            "opened_at": self.opened_at.isoformat() if self.opened_at else None,
            "remind_at": self.remind_at.isoformat() if self.remind_at else None,
            "status": self.status,
            "closed_at": self.closed_at.isoformat() if self.closed_at else None,
            "domain": self.domain
        }
```

### Step 3.3: Create Database Connection

Create `backend/database.py`:
```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from models import Base

DATABASE_URL = "sqlite:///./tabnote.db"

engine = create_engine(
    DATABASE_URL, 
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def init_db():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

### Step 3.4: Create FastAPI App

Create `backend/main.py`:
```python
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from urllib.parse import urlparse

from database import get_db, init_db
from models import Tab
from pydantic import BaseModel

app = FastAPI(title="TabNote API")

# Enable CORS for Chrome extension
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
def on_startup():
    init_db()

# Request/Response models
class TabCreate(BaseModel):
    tab_id: str
    url: str
    title: str = ""
    reason: str

class TabUpdate(BaseModel):
    reason: str = None
    remind_at: str = None
    status: str = None

# Endpoints
@app.get("/")
def root():
    return {"message": "TabNote API is running", "version": "1.0.0"}

@app.post("/api/tabs")
def create_tab(tab: TabCreate, db: Session = Depends(get_db)):
    # Extract domain from URL
    domain = urlparse(tab.url).netloc
    
    # Check if tab already exists
    existing = db.query(Tab).filter(Tab.tab_id == tab.tab_id).first()
    if existing:
        return existing.to_dict()
    
    # Create new tab
    db_tab = Tab(
        tab_id=tab.tab_id,
        url=tab.url,
        title=tab.title,
        reason=tab.reason,
        domain=domain,
        status="active"
    )
    
    db.add(db_tab)
    db.commit()
    db.refresh(db_tab)
    
    return db_tab.to_dict()

@app.get("/api/tabs")
def get_tabs(status: str = "active", db: Session = Depends(get_db)):
    tabs = db.query(Tab).filter(Tab.status == status).all()
    return [tab.to_dict() for tab in tabs]

@app.get("/api/tabs/{tab_id}")
def get_tab(tab_id: str, db: Session = Depends(get_db)):
    tab = db.query(Tab).filter(Tab.tab_id == tab_id).first()
    if not tab:
        raise HTTPException(status_code=404, detail="Tab not found")
    return tab.to_dict()

@app.put("/api/tabs/{tab_id}")
def update_tab(tab_id: str, update: TabUpdate, db: Session = Depends(get_db)):
    tab = db.query(Tab).filter(Tab.tab_id == tab_id).first()
    if not tab:
        raise HTTPException(status_code=404, detail="Tab not found")
    
    if update.reason is not None:
        tab.reason = update.reason
    if update.remind_at is not None:
        tab.remind_at = datetime.fromisoformat(update.remind_at)
    if update.status is not None:
        tab.status = update.status
        if update.status == "archived":
            tab.closed_at = datetime.utcnow()
    
    db.commit()
    db.refresh(tab)
    return tab.to_dict()

@app.delete("/api/tabs/{tab_id}")
def delete_tab(tab_id: str, archive: bool = True, db: Session = Depends(get_db)):
    tab = db.query(Tab).filter(Tab.tab_id == tab_id).first()
    if not tab:
        raise HTTPException(status_code=404, detail="Tab not found")
    
    if archive:
        tab.status = "archived"
        tab.closed_at = datetime.utcnow()
        db.commit()
        return {"message": "Tab archived"}
    else:
        db.delete(tab)
        db.commit()
        return {"message": "Tab deleted"}

@app.get("/api/graveyard")
def get_graveyard(db: Session = Depends(get_db)):
    tabs = db.query(Tab).filter(Tab.status == "archived").order_by(Tab.closed_at.desc()).all()
    return [tab.to_dict() for tab in tabs]

@app.post("/api/graveyard/restore/{tab_id}")
def restore_tab(tab_id: str, db: Session = Depends(get_db)):
    tab = db.query(Tab).filter(Tab.tab_id == tab_id).first()
    if not tab:
        raise HTTPException(status_code=404, detail="Tab not found")
    
    tab.status = "active"
    tab.closed_at = None
    db.commit()
    db.refresh(tab)
    return tab.to_dict()

@app.get("/health")
def health_check():
    return {"status": "healthy"}
```

### Step 3.5: Run the Backend

```bash
# Make sure you're in the backend folder and venv is activated
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Open browser to: `http://localhost:8000/docs`

You should see FastAPI's auto-generated API documentation.

**✅ CHECKPOINT 3:** Backend is running and you can see API docs at /docs.

### Step 3.6: Test API with curl

```bash
# Create a tab
curl -X POST "http://localhost:8000/api/tabs" \
  -H "Content-Type: application/json" \
  -d '{"tab_id":"123","url":"https://google.com","title":"Google","reason":"Search for FastAPI"}'

# Get all tabs
curl "http://localhost:8000/api/tabs"

# Archive a tab
curl -X DELETE "http://localhost:8000/api/tabs/123?archive=true"

# Get graveyard
curl "http://localhost:8000/api/graveyard"
```

---

## Phase 4: Connect Extension to Backend (Week 3-4)

### Step 4.1: Update Background Script

Update `extension/background.js`:
```javascript
const API_URL = 'http://localhost:8000';

// Function to call backend API
async function callAPI(endpoint, method = 'GET', data = null) {
  const options = {
    method: method,
    headers: {
      'Content-Type': 'application/json',
    }
  };
  
  if (data) {
    options.body = JSON.stringify(data);
  }
  
  try {
    const response = await fetch(`${API_URL}${endpoint}`, options);
    return await response.json();
  } catch (error) {
    console.error('API call failed:', error);
    return null;
  }
}

// Listen for new tabs
chrome.tabs.onCreated.addListener(async (tab) => {
  console.log('New tab created:', tab.id);
  chrome.action.setBadgeText({ text: '!', tabId: tab.id });
  chrome.action.setBadgeBackgroundColor({ color: '#3498db', tabId: tab.id });
});

// When tab is saved, send to backend
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveTab') {
    callAPI('/api/tabs', 'POST', {
      tab_id: request.data.tabId.toString(),
      url: request.data.url,
      title: request.data.title,
      reason: request.data.reason
    }).then(response => {
      if (response) {
        console.log('Tab saved to backend:', response);
        sendResponse({ success: true });
      }
    });
    return true; // Keep channel open for async response
  }
});

// Listen for closed tabs
chrome.tabs.onRemoved.addListener(async (tabId, removeInfo) => {
  console.log('Tab closed:', tabId);
  
  // Archive in backend
  await callAPI(`/api/tabs/${tabId}?archive=true`, 'DELETE');
});
```

### Step 4.2: Update Popup Script

Update `extension/popup.js`:
```javascript
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const currentTab = tabs[0];
  
  document.getElementById('save').addEventListener('click', () => {
    const reason = document.getElementById('reason').value.trim();
    
    if (!reason) {
      document.getElementById('status').textContent = 'Please enter a reason!';
      return;
    }
    
    // Send to background script which will call API
    chrome.runtime.sendMessage({
      action: 'saveTab',
      data: {
        tabId: currentTab.id,
        url: currentTab.url,
        title: currentTab.title,
        reason: reason
      }
    }, (response) => {
      if (response && response.success) {
        document.getElementById('status').textContent = 'Saved! ✓';
        chrome.action.setBadgeText({ text: '', tabId: currentTab.id });
        setTimeout(() => window.close(), 1000);
      } else {
        document.getElementById('status').textContent = 'Error saving!';
      }
    });
  });
});
```

### Step 4.3: Update Manifest for API Access

Update `extension/manifest.json`:
```json
{
  ...existing content...,
  "host_permissions": [
    "http://localhost:8000/*"
  ]
}
```

### Step 4.4: Test End-to-End Flow

1. Make sure backend is running (`uvicorn main:app --reload`)
2. Reload extension in Chrome
3. Open a new tab
4. Click extension icon → Enter reason → Save
5. Check FastAPI docs at `http://localhost:8000/docs`
6. Click "GET /api/tabs" → Try it out → Execute
7. You should see your tab data!

**✅ CHECKPOINT 4:** Extension saves data to backend and you can see it in the API.

---

## Phase 5: Reminders System (Week 5)

### Step 5.1: Create Reminder Scheduler

Create `backend/scheduler.py`:
```python
import time
import schedule
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from database import SessionLocal, init_db
from models import Tab

def check_reminders():
    """Check for tabs that need reminders"""
    db = SessionLocal()
    try:
        now = datetime.utcnow()
        
        # Find tabs older than 2 days without reminders set
        two_days_ago = now - timedelta(days=2)
        tabs = db.query(Tab).filter(
            Tab.status == "active",
            Tab.remind_at == None,
            Tab.opened_at < two_days_ago
        ).all()
        
        print(f"Found {len(tabs)} tabs needing reminders")
        
        for tab in tabs:
            print(f"Reminder for: {tab.title} - {tab.reason}")
            # TODO: Send notification via extension
            
            # Set remind_at to avoid duplicate notifications
            tab.remind_at = now
            db.commit()
            
    finally:
        db.close()

def start_scheduler():
    """Start the reminder scheduler"""
    init_db()
    
    # Run check every hour
    schedule.every(1).hours.do(check_reminders)
    
    # Also run immediately on start for testing
    check_reminders()
    
    print("Scheduler started. Running checks every hour...")
    
    while True:
        schedule.run_pending()
        time.sleep(60)  # Check every minute

if __name__ == "__main__":
    start_scheduler()
```

### Step 5.2: Add Notification Endpoint to API

Add to `backend/main.py`:
```python
@app.get("/api/reminders/due")
def get_due_reminders(db: Session = Depends(get_db)):
    """Get tabs that need reminders"""
    now = datetime.utcnow()
    two_days_ago = now - timedelta(days=2)
    
    tabs = db.query(Tab).filter(
        Tab.status == "active",
        Tab.remind_at == None,
        Tab.opened_at < two_days_ago
    ).all()
    
    return [tab.to_dict() for tab in tabs]

@app.post("/api/reminders/snooze/{tab_id}")
def snooze_reminder(tab_id: str, hours: int = 24, db: Session = Depends(get_db)):
    """Snooze a reminder for X hours"""
    tab = db.query(Tab).filter(Tab.tab_id == tab_id).first()
    if not tab:
        raise HTTPException(status_code=404, detail="Tab not found")
    
    tab.remind_at = datetime.utcnow() + timedelta(hours=hours)
    db.commit()
    db.refresh(tab)
    
    return tab.to_dict()
```

### Step 5.3: Add Reminder Checker to Extension

Update `extension/background.js`:
```javascript
// Check for reminders every 30 minutes
setInterval(checkReminders, 30 * 60 * 1000);

// Also check on extension load
checkReminders();

async function checkReminders() {
  const response = await callAPI('/api/reminders/due');
  
  if (response && response.length > 0) {
    response.forEach(tab => {
      showNotification(tab);
    });
  }
}

function showNotification(tab) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'TabNote Reminder',
    message: `You opened "${tab.title}" to ${tab.reason}. Still need it?`,
    buttons: [
      { title: 'Keep' },
      { title: 'Archive' }
    ]
  }, (notificationId) => {
    // Store tab_id with notification for handling clicks
    chrome.storage.local.set({ [`notification_${notificationId}`]: tab.tab_id });
  });
}

// Handle notification button clicks
chrome.notifications.onButtonClicked.addListener(async (notificationId, buttonIndex) => {
  const result = await chrome.storage.local.get([`notification_${notificationId}`]);
  const tabId = result[`notification_${notificationId}`];
  
  if (buttonIndex === 0) {
    // Snooze for 1 day
    await callAPI(`/api/reminders/snooze/${tabId}?hours=24`, 'POST');
  } else if (buttonIndex === 1) {
    // Archive
    await callAPI(`/api/tabs/${tabId}?archive=true`, 'DELETE');
  }
  
  chrome.notifications.clear(notificationId);
  chrome.storage.local.remove([`notification_${notificationId}`]);
});
```

### Step 5.4: Test Reminders

For testing, temporarily change the reminder period to 1 minute:

In `backend/main.py`:
```python
# Change this line:
two_days_ago = now - timedelta(days=2)
# To:
two_days_ago = now - timedelta(minutes=1)
```

Then:
1. Save a tab with a reason
2. Wait 1 minute
3. Extension should check and show a notification

**✅ CHECKPOINT 5:** Notifications appear for old tabs.

---

## Phase 6: Graveyard Feature (Week 6)

### Step 6.1: Create Graveyard Page

Create `extension/graveyard.html`:
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>TabNote Graveyard</title>
  <style>
    body {
      width: 800px;
      padding: 20px;
      font-family: Arial, sans-serif;
      margin: 0 auto;
    }
    h1 {
      color: #2c3e50;
    }
    .search-box {
      margin: 20px 0;
    }
    input[type="text"] {
      width: 100%;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 14px;
    }
    .graveyard-list {
      margin-top: 20px;
    }
    .graveyard-item {
      background: #f8f9fa;
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 15px;
      margin-bottom: 10px;
      position: relative;
    }
    .item-url {
      font-size: 12px;
      color: #7f8c8d;
      margin-bottom: 5px;
    }
    .item-reason {
      font-size: 14px;
      color: #2c3e50;
      margin-bottom: 5px;
    }
    .item-dates {
      font-size: 11px;
      color: #95a5a6;
    }
    .restore-btn {
      background: #27ae60;
      color: white;
      border: none;
      padding: 5px 15px;
      border-radius: 4px;
      cursor: pointer;
      position: absolute;
      top: 15px;
      right: 15px;
    }
    .restore-btn:hover {
      background: #229954;
    }
  </style>
</head>
<body>
  <h1>🪦 Tab Graveyard</h1>
  <div class="search-box">
    <input type="text" id="search" placeholder="Search by reason or URL...">
  </div>
  <div class="graveyard-list" id="graveyardList"></div>
  
  <script src="graveyard.js"></script>
</body>
</html>
```

### Step 6.2: Create Graveyard JavaScript

Create `extension/graveyard.js`:
```javascript
const API_URL = 'http://localhost:8000';

async function loadGraveyard(searchTerm = '') {
  try {
    const response = await fetch(`${API_URL}/api/graveyard`);
    const tabs = await response.json();
    
    const graveyardList = document.getElementById('graveyardList');
    graveyardList.innerHTML = '';
    
    // Filter by search term
    const filtered = tabs.filter(tab => 
      tab.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tab.url.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    if (filtered.length === 0) {
      graveyardList.innerHTML = '<p style="text-align: center; color: #95a5a6;">No archived tabs found.</p>';
      return;
    }
    
    filtered.forEach(tab => {
      const item = document.createElement('div');
      item.className = 'graveyard-item';
      
      const openedDate = new Date(tab.opened_at).toLocaleDateString();
      const closedDate = new Date(tab.closed_at).toLocaleDateString();
      
      item.innerHTML = `
        <button class="restore-btn" onclick="restoreTab('${tab.tab_id}')">Restore</button>
        <div class="item-url">${tab.url}</div>
        <div class="item-reason"><strong>Reason:</strong> ${tab.reason}</div>
        <div class="item-dates">Opened: ${openedDate} | Closed: ${closedDate}</div>
      `;
      
      graveyardList.appendChild(item);
    });
  } catch (error) {
    console.error('Failed to load graveyard:', error);
  }
}

async function restoreTab(tabId) {
  try {
    const response = await fetch(`${API_URL}/api/graveyard/restore/${tabId}`, {
      method: 'POST'
    });
    
    if (response.ok) {
      const tab = await response.json();
      // Open the tab
      chrome.tabs.create({ url: tab.url });
      // Reload graveyard
      loadGraveyard();
    }
  } catch (error) {
    console.error('Failed to restore tab:', error);
  }
}

// Search functionality
document.getElementById('search').addEventListener('input', (e) => {
  loadGraveyard(e.target.value);
});

// Load on page load
document.addEventListener('DOMContentLoaded', () => loadGraveyard());
```

### Step 6.3: Add Graveyard Link to Dashboard

Update `extension/dashboard.html`:
```html
<h1>📋 Your Tabs</h1>
<button onclick="location.href='graveyard.html'" style="background: #95a5a6; margin-bottom: 10px;">
  🪦 View Graveyard
</button>
```

**✅ CHECKPOINT 6:** You can view archived tabs and restore them.

---

## Phase 7: Deployment (Week 7-8)

### Step 7.1: Deploy Backend to Railway

1. Create account at https://railway.app/
2. Install Railway CLI:
   ```bash
   npm install -g @railway/cli
   ```

3. Create `backend/requirements.txt`:
   ```
   fastapi==0.104.1
   uvicorn==0.24.0
   sqlalchemy==2.0.23
   python-multipart==0.0.6
   ```

4. Create `backend/Procfile`:
   ```
   web: uvicorn main:app --host 0.0.0.0 --port $PORT
   ```

5. Deploy:
   ```bash
   cd backend
   railway login
   railway init
   railway up
   ```

6. Get your deployment URL (e.g., `https://tabnote.railway.app`)

### Step 7.2: Update Extension for Production

Update `extension/background.js`:
```javascript
// Change this line:
const API_URL = 'http://localhost:8000';
// To:
const API_URL = 'https://your-app.railway.app';
```

### Step 7.3: Create Chrome Web Store Listing

1. Create a developer account: https://chrome.google.com/webstore/devconsole ($5 fee)
2. Prepare assets:
   - 128x128 icon (required)
   - 440x280 promotional image
   - 1280x800 or 640x400 screenshot
   - Detailed description (see template in documentation)

3. Package extension:
   ```bash
   cd extension
   zip -r ../tabnote-v1.0.zip .
   ```

4. Upload to Chrome Web Store

**✅ CHECKPOINT 7:** Extension is deployed and accessible online!

---

## Troubleshooting Guide

### Extension Not Loading
- Check manifest.json syntax (use JSONLint.com)
- Check for console errors in chrome://extensions/
- Reload extension after changes

### API Connection Failed
- Verify backend is running (check http://localhost:8000/health)
- Check CORS settings in FastAPI
- Verify host_permissions in manifest.json

### Database Errors
- Delete tabnote.db and restart (fresh DB)
- Check SQLAlchemy model syntax
- Verify database file permissions

### Notifications Not Showing
- Check Chrome notification permissions
- Verify notifications permission in manifest.json
- Test with simple notification first

---

## Next Steps After Completion

1. Add user authentication (optional)
2. Implement data export (JSON/CSV)
3. Add bulk actions (close all, archive all)
4. Create browser themes
5. Add keyboard shortcuts
6. Implement AI-powered suggestions

---

*This guide is comprehensive but flexible. Skip or modify steps based on your learning pace.*
