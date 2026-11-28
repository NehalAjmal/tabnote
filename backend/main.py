from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional, Union
from datetime import datetime, timedelta
from urllib.parse import urlparse
from pydantic import BaseModel
import json
import os
from dotenv import load_dotenv

load_dotenv()

from database import get_db, init_db
from models import Tab

# The Gemini Client will be initialized per-request to grab dynamic env vars


@asynccontextmanager
async def lifespan(app):
    """Initialize resources on startup, clean up on shutdown."""
    init_db()
    yield


# Initialize FastAPI app
app = FastAPI(title="TabNote API", version="2.4.0", lifespan=lifespan)

# Enable CORS for Chrome extension
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "chrome-extension://*",
        "http://localhost",
        "http://localhost:8000",
        "http://127.0.0.1",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request/Response Pydantic models
class TabCreate(BaseModel):
    tab_id: str
    url: str
    title: Optional[str] = None
    reason: str
    tags: Optional[Union[List[str], str]] = None

class AutoTabCreate(BaseModel):
    tab_id: str
    url: str
    title: Optional[str] = None
    content_snippet: str

class TabUpdate(BaseModel):
    reason: Optional[str] = None
    status: Optional[str] = None
    remind_at: Optional[str] = None
    tags: Optional[Union[List[str], str]] = None

class TabImportItem(BaseModel):
    tab_id: str
    url: str
    title: Optional[str] = None
    reason: str
    opened_at: Optional[str] = None
    closed_at: Optional[str] = None
    status: str = "active"
    tags: Optional[Union[List[str], str]] = None

class TabImportRequest(BaseModel):
    tabs: List[TabImportItem]

class SnoozeRequest(BaseModel):
    hours: int = 24


def serialize_tags(raw_tags: Optional[Union[List[str], str]]) -> Optional[str]:
    """Normalize a tag list or comma/JSON string into a JSON array string."""
    if raw_tags is None:
        return None
    if isinstance(raw_tags, str):
        stripped = raw_tags.strip()
        if not stripped:
            return None
        if stripped.startswith("["):
            try:
                parsed = json.loads(stripped)
                items = parsed if isinstance(parsed, list) else [stripped]
            except json.JSONDecodeError:
                items = stripped.split(",")
        else:
            items = stripped.split(",")
    else:
        items = raw_tags

    cleaned = []
    seen = set()
    for item in items:
        tag = str(item).strip().lstrip("#").lower()
        if tag and tag not in seen:
            seen.add(tag)
            cleaned.append(tag)
    return json.dumps(cleaned) if cleaned else None


def parse_iso_datetime(value: Optional[str]) -> Optional[datetime]:
    """Parse an ISO timestamp (with optional trailing Z) into naive UTC datetime."""
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.rstrip("Z"))
    except ValueError:
        return None

class TabResponse(BaseModel):
    id: int
    tab_id: str
    url: str
    title: str = None
    reason: str
    opened_at: str = None
    remind_at: str = None
    status: str
    closed_at: str = None
    domain: str = None
    tags: str = None

# Health check endpoint
@app.get("/health")
def health_check():
    return {"status": "healthy", "message": "TabNote API is running"}

@app.get("/")
def root():
    return {
        "message": "TabNote API is running",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health"
    }

# ==================== TAB ENDPOINTS ====================

@app.post("/api/tabs", response_model=dict)
def create_tab(tab: TabCreate, db: Session = Depends(get_db)):
    """Create a new tab entry"""
    try:
        # Extract domain from URL
        domain = urlparse(tab.url).netloc if tab.url else None
        tags_json = serialize_tags(tab.tags)
        
        # Check if tab already exists
        existing = db.query(Tab).filter(Tab.tab_id == tab.tab_id).first()
        if existing:
            # Update existing tab
            existing.url = tab.url
            existing.title = tab.title
            existing.reason = tab.reason
            existing.domain = domain
            existing.status = 'active'
            if tab.tags is not None:
                existing.tags = tags_json
            db.commit()
            db.refresh(existing)
            return existing.to_dict()
        
        # Create new tab
        db_tab = Tab(
            tab_id=tab.tab_id,
            url=tab.url,
            title=tab.title,
            reason=tab.reason,
            domain=domain,
            tags=tags_json,
            status='active'
        )
        db.add(db_tab)
        db.commit()
        db.refresh(db_tab)
        return db_tab.to_dict()
    except Exception as e:
        print(f"Error creating tab: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/tabs/auto", response_model=dict)
def auto_create_tab(tab: AutoTabCreate, db: Session = Depends(get_db)):
    """Automatically create a tab entry with an AI generated reason"""
    try:
        domain = urlparse(tab.url).netloc if tab.url else None
        reason = "Auto-saved tab"
        title = tab.title or ""
        snippet = tab.content_snippet or ""
        
        try:
            from google import genai
            from google.genai import types
            client = genai.Client()
            
            # Fetch last 10 tabs for user context
            recent_tabs = db.query(Tab).order_by(Tab.opened_at.desc()).limit(10).all()
            history_lines = []
            for t in recent_tabs:
                if t.url != tab.url:  # Exclude current tab
                    history_lines.append(f"- {t.title or t.url}: {t.reason}")
            history_context = "\n".join(history_lines) if history_lines else "No history yet."
            
            prompt = (
                f"Your job: figure out WHY someone saved this browser tab — their intent, not just what the page is about.\n"
                f"Answer: what action or goal does this person have for this tab?\n\n"
                f"FORMAT: [action verb] + [specific thing]. Max 5 words. No punctuation.\n\n"
                f"KEY RULE: Never just rephrase the title. Infer the PURPOSE.\n\n"
                f"Examples (title -> reason):\n"
                f"'Amazon Jobs - Data Scientist' -> apply for DS job\n"
                f"'Careers at Colossal' -> check job openings\n"
                f"'Air Jordan 4 Retro' -> buy these sneakers\n"
                f"'How to fix CORS error - Stack Overflow' -> fix this bug\n"
                f"'Python decorators explained' -> learn decorators\n"
                f"'Best restaurants in Bangalore' -> plan dinner outing\n"
                f"'Dune Part Two - Official Trailer' -> watch this later\n"
                f"'OpenAI Sora release notes' -> read about Sora\n"
                f"'GitHub - facebook/react' -> explore this repo\n"
                f"'Flight Delhi to Mumbai' -> book this flight\n\n"
                f"User's recent saved tabs (their browsing context):\n{history_context}\n\n"
                f"Tab title: {title}\n"
                f"Page content: {snippet[:800]}\n\n"
                f"Output ONLY the reason. Nothing else."
            )
            
            response = client.models.generate_content(
                model='gemini-2.5-flash',
                contents=prompt,
                config=types.GenerateContentConfig(
                    temperature=0.35,
                )
            )
            if response.text:
                reason = response.text.strip().strip('"').strip("'").strip(".")
            else:
                reason = title[:60] if title else "Auto-saved tab"
        except Exception as e:
            print(f"Gemini API error during auto-save: {e}")
            reason = title[:60] if title else "Auto-saved tab"
        
        # Check if tab already exists
        existing = db.query(Tab).filter(Tab.tab_id == tab.tab_id).first()
        if existing:
            existing.url = tab.url
            existing.title = tab.title
            existing.reason = reason
            existing.domain = domain
            existing.status = 'active'
            db.commit()
            db.refresh(existing)
            return existing.to_dict()
            
        # Create new tab
        db_tab = Tab(
            tab_id=tab.tab_id,
            url=tab.url,
            title=tab.title,
            reason=reason,
            domain=domain,
            status='active'
        )
        db.add(db_tab)
        db.commit()
        db.refresh(db_tab)
        return db_tab.to_dict()
    except Exception as e:
        print(f"Error auto creating tab: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/tabs")
def get_tabs(status: str = "active", db: Session = Depends(get_db)):
    """Get all tabs with given status"""
    tabs = db.query(Tab).filter(Tab.status == status).order_by(Tab.opened_at.desc()).all()
    return [tab.to_dict() for tab in tabs]

@app.get("/api/tabs/export")
def export_tabs(db: Session = Depends(get_db)):
    """Export all active and archived tabs for JSON backup"""
    tabs = db.query(Tab).order_by(Tab.opened_at.desc()).all()
    return {
        "version": "2.4.0",
        "exported_at": datetime.utcnow().isoformat() + "Z",
        "tabs": [tab.to_dict() for tab in tabs],
    }

@app.post("/api/tabs/import")
def import_tabs(payload: TabImportRequest, db: Session = Depends(get_db)):
    """Import tabs from a JSON backup (upserts by tab_id)"""
    imported = 0
    for item in payload.tabs:
        domain = urlparse(item.url).netloc if item.url else None
        tags_json = serialize_tags(item.tags)
        status = item.status if item.status in ("active", "archived") else "active"
        opened_at = parse_iso_datetime(item.opened_at) or datetime.utcnow()
        closed_at = parse_iso_datetime(item.closed_at) if status == "archived" else None

        existing = db.query(Tab).filter(Tab.tab_id == item.tab_id).first()
        if existing:
            existing.url = item.url
            existing.title = item.title
            existing.reason = item.reason
            existing.domain = domain
            existing.status = status
            existing.tags = tags_json
            existing.opened_at = opened_at
            existing.closed_at = closed_at
        else:
            db.add(Tab(
                tab_id=item.tab_id,
                url=item.url,
                title=item.title,
                reason=item.reason,
                domain=domain,
                status=status,
                tags=tags_json,
                opened_at=opened_at,
                closed_at=closed_at,
            ))
        imported += 1

    db.commit()
    return {"imported": imported}

@app.get("/api/tabs/{tab_id}")
def get_tab(tab_id: str, db: Session = Depends(get_db)):
    """Get specific tab by tab_id"""
    tab = db.query(Tab).filter(Tab.tab_id == tab_id).first()
    if not tab:
        raise HTTPException(status_code=404, detail="Tab not found")
    return tab.to_dict()

@app.put("/api/tabs/{tab_id}")
def update_tab(tab_id: str, update: TabUpdate, db: Session = Depends(get_db)):
    """Update a tab's information"""
    tab = db.query(Tab).filter(Tab.tab_id == tab_id).first()
    if not tab:
        raise HTTPException(status_code=404, detail="Tab not found")
    
    if update.reason is not None:
        tab.reason = update.reason
    if update.tags is not None:
        tab.tags = serialize_tags(update.tags)
    if update.status is not None:
        tab.status = update.status
        if update.status == 'archived':
            tab.closed_at = datetime.utcnow()
    if update.remind_at is not None:
        tab.remind_at = datetime.fromisoformat(update.remind_at)
    
    db.commit()
    db.refresh(tab)
    return tab.to_dict()

@app.delete("/api/tabs/{tab_id}")
def delete_tab(tab_id: str, archive: bool = True, db: Session = Depends(get_db)):
    """Delete or archive a tab"""
    tab = db.query(Tab).filter(Tab.tab_id == tab_id).first()
    if not tab:
        raise HTTPException(status_code=404, detail="Tab not found")
    
    if archive:
        tab.status = 'archived'
        tab.closed_at = datetime.utcnow()
        db.commit()
        db.refresh(tab)
        return tab.to_dict()
    else:
        db.delete(tab)
        db.commit()
        return {"message": "Tab deleted"}

# ==================== GRAVEYARD ENDPOINTS ====================

@app.get("/api/graveyard")
def get_graveyard(db: Session = Depends(get_db)):
    """Get all archived tabs"""
    tabs = db.query(Tab).filter(Tab.status == "archived").order_by(Tab.closed_at.desc()).all()
    return [tab.to_dict() for tab in tabs]

@app.post("/api/graveyard/restore/{tab_id}")
def restore_tab(tab_id: str, db: Session = Depends(get_db)):
    """Restore an archived tab"""
    tab = db.query(Tab).filter(Tab.tab_id == tab_id).first()
    if not tab:
        raise HTTPException(status_code=404, detail="Tab not found")
    
    tab.status = 'active'
    tab.opened_at = datetime.utcnow()
    tab.closed_at = None
    db.commit()
    db.refresh(tab)
    return tab.to_dict()

@app.delete("/api/graveyard/{tab_id}")
def delete_from_graveyard(tab_id: str, db: Session = Depends(get_db)):
    """Permanently delete a tab from graveyard"""
    tab = db.query(Tab).filter(Tab.tab_id == tab_id).first()
    if not tab:
        raise HTTPException(status_code=404, detail="Tab not found")
    
    db.delete(tab)
    db.commit()
    return {"message": "Tab deleted permanently"}

# ==================== REMINDER ENDPOINTS ====================

@app.get("/api/reminders/due")
def get_due_reminders(db: Session = Depends(get_db)):
    """Get tabs that are due for reminders (older than 2 days)"""
    now = datetime.utcnow()
    two_days_ago = now - timedelta(days=2)
    
    tabs = db.query(Tab).filter(
        Tab.status == "active",
        Tab.opened_at <= two_days_ago,
        # Respect snooze: skip tabs whose remind_at is in the future
        (Tab.remind_at == None) | (Tab.remind_at <= now)
    ).all()
    
    return [tab.to_dict() for tab in tabs]

@app.post("/api/reminders/snooze/{tab_id}")
def snooze_reminder(tab_id: str, request: SnoozeRequest, db: Session = Depends(get_db)):
    """Snooze a reminder for the specified hours"""
    tab = db.query(Tab).filter(Tab.tab_id == tab_id).first()
    if not tab:
        raise HTTPException(status_code=404, detail="Tab not found")
    
    tab.remind_at = datetime.utcnow() + timedelta(hours=request.hours)
    db.commit()
    db.refresh(tab)
    return tab.to_dict()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
