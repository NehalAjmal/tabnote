// TabNote — Shared Utilities
// Used by popup.js, dashboard.js, and graveyard.js

const API_URL = 'http://localhost:8000';
const THEME_STORAGE_KEY = 'tabnote_theme';

function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text == null ? '' : String(text);
  return div.innerHTML;
}

function parseTags(raw) {
  if (!raw) return [];
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        list = Array.isArray(parsed) ? parsed : [trimmed];
      } catch {
        list = trimmed.split(',');
      }
    } else {
      list = trimmed.split(',');
    }
  }
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const tag = String(item).trim().replace(/^#/, '').toLowerCase();
    if (tag && !seen.has(tag)) {
      seen.add(tag);
      out.push(tag);
    }
  }
  return out;
}

function sortTabs(tabs, sortBy, dateField = 'opened_at') {
  const copy = [...tabs];
  if (sortBy === 'oldest') {
    return copy.sort((a, b) => new Date(a[dateField] || 0) - new Date(b[dateField] || 0));
  }
  if (sortBy === 'domain') {
    return copy.sort((a, b) => getDomain(a.url).localeCompare(getDomain(b.url)));
  }
  if (sortBy === 'alpha') {
    return copy.sort((a, b) => (a.reason || '').localeCompare(b.reason || ''));
  }
  // default: newest
  return copy.sort((a, b) => new Date(b[dateField] || 0) - new Date(a[dateField] || 0));
}

function getDomain(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return url || '';
  }
}

function applyTheme(theme) {
  const mode = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', mode);
  const btn = document.getElementById('themeToggle');
  if (btn) {
    btn.setAttribute('aria-label', mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
    btn.title = mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
    btn.innerHTML = mode === 'light'
      ? '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>'
      : '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
  }
}

function initTheme(toggleBtnId = 'themeToggle') {
  chrome.storage.local.get([THEME_STORAGE_KEY], (res) => {
    applyTheme(res[THEME_STORAGE_KEY] || 'dark');
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[THEME_STORAGE_KEY]) {
      applyTheme(changes[THEME_STORAGE_KEY].newValue);
    }
  });

  const btn = document.getElementById(toggleBtnId);
  if (btn) {
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      const next = current === 'light' ? 'dark' : 'light';
      applyTheme(next);
      chrome.storage.local.set({ [THEME_STORAGE_KEY]: next });
    });
  }
}
