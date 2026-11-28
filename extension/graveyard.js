// API_URL, getTimeAgo, escapeHtml, parseTags, sortTabs, getDomain, initTheme provided by utils.js

let allArchivedTabs = [];
let activeTagFilter = 'all';

// NOTE: loadGraveyard() is called by graveyard_lock.js after PIN unlock.
// Do NOT auto-load on DOMContentLoaded — that would bypass the lock.

document.addEventListener('DOMContentLoaded', () => {
  initTheme('themeToggle');
});

document.getElementById('refresh').addEventListener('click', loadGraveyard);
document.getElementById('dashboard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
});
document.getElementById('search').addEventListener('input', applyFiltersAndRender);
document.getElementById('sortBy').addEventListener('change', applyFiltersAndRender);

async function loadGraveyard() {
  const tabsGrid = document.getElementById('tabsGrid');
  const loading = document.getElementById('loading');

  loading.style.display = 'block';
  tabsGrid.innerHTML = '';

  try {
    const response = await fetch(`${API_URL}/api/graveyard`);
    if (response.ok) {
      allArchivedTabs = await response.json();
    } else {
      throw new Error('Backend not available');
    }
  } catch (error) {
    allArchivedTabs = await loadFromLocalStorage();
  }

  loading.style.display = 'none';
  renderTagFilters();
  applyFiltersAndRender();
}

async function loadFromLocalStorage() {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (items) => {
      const tabs = [];
      for (const [key, value] of Object.entries(items)) {
        if (value && typeof value === 'object' && key.startsWith('archive_') && value.status === 'archived') {
          tabs.push({ id: parseInt(key.replace('archive_', '')), tab_id: key.replace('archive_', ''), ...value });
        }
      }
      resolve(tabs);
    });
  });
}

function renderTagFilters() {
  const bar = document.getElementById('tagFilters');
  const tagSet = new Set();
  allArchivedTabs.forEach((t) => parseTags(t.tags).forEach((tag) => tagSet.add(tag)));

  if (tagSet.size === 0) {
    activeTagFilter = 'all';
    bar.innerHTML = '';
    return;
  }

  if (activeTagFilter !== 'all' && !tagSet.has(activeTagFilter)) {
    activeTagFilter = 'all';
  }

  const tags = ['all', ...Array.from(tagSet).sort()];
  bar.innerHTML = tags
    .map((tag) => {
      const activeClass = tag === activeTagFilter ? 'active' : '';
      const label = tag === 'all' ? 'all' : `#${escapeHtml(tag)}`;
      return `<button type="button" class="tag-filter-btn ${activeClass}" data-tag="${escapeHtml(tag)}">${label}</button>`;
    })
    .join('');

  bar.querySelectorAll('.tag-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTagFilter = btn.dataset.tag;
      renderTagFilters();
      applyFiltersAndRender();
    });
  });
}

function applyFiltersAndRender() {
  if (allArchivedTabs.length === 0) {
    displayEmptyState();
    return;
  }

  const searchTerm = document.getElementById('search').value.trim();
  const sortBy = document.getElementById('sortBy').value;
  const search = searchTerm.toLowerCase();

  let filtered = allArchivedTabs.filter((tab) => {
    const tags = parseTags(tab.tags);
    if (activeTagFilter !== 'all' && !tags.includes(activeTagFilter)) return false;
    if (!search) return true;

    const reason = (tab.reason || '').toLowerCase();
    const url = (tab.url || '').toLowerCase();
    const title = (tab.title || '').toLowerCase();
    const tagMatch = tags.some((t) => t.includes(search.replace(/^#/, '')));
    return reason.includes(search) || url.includes(search) || title.includes(search) || tagMatch;
  });

  filtered = sortTabs(filtered, sortBy, 'closed_at');

  if (filtered.length === 0) {
    displayNoResults(searchTerm || `#${activeTagFilter}`);
    return;
  }
  displayTabs(filtered);
}

function displayTabs(tabs) {
  const tabsGrid = document.getElementById('tabsGrid');
  tabsGrid.innerHTML = '';
  document.getElementById('tabCount').textContent = tabs.length;
  tabs.forEach((tab) => tabsGrid.appendChild(createTabCard(tab)));
}

function createTabCard(tab) {
  const card = document.createElement('div');
  card.className = 'tab-card';

  const closedAgo = getTimeAgo(new Date(tab.closed_at || tab.opened_at));
  const domain = getDomain(tab.url);
  const safeUrl = escapeHtml(tab.url);
  const safeDomain = escapeHtml(domain);
  const safeTitle = tab.title ? escapeHtml(tab.title) : '';
  const tags = parseTags(tab.tags);
  const tagsHtml = tags.length
    ? `<div class="tab-tags">${tags.map((t) => `<span class="tag-pill">#${escapeHtml(t)}</span>`).join('')}</div>`
    : '';

  card.innerHTML = `
    <a href="${safeUrl}" target="_blank" class="tab-url">
      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
      ${safeDomain}
    </a>
    ${safeTitle ? `<div class="tab-title" title="${safeTitle}">${safeTitle}</div>` : ''}
    <div class="tab-reason">${escapeHtml(tab.reason)}</div>
    ${tagsHtml}
    <div class="tab-time">${closedAgo}</div>
    <div class="tab-actions">
      <button class="btn btn-success restore-tab" data-tab-id="${tab.tab_id}">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>
        restore
      </button>
      <button class="btn btn-danger delete-tab" data-tab-id="${tab.tab_id}">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
        delete
      </button>
    </div>
  `;

  card.querySelector('.restore-tab').addEventListener('click', () => restoreTab(tab.tab_id, tab.url));
  card.querySelector('.delete-tab').addEventListener('click', () => deleteTab(tab.tab_id));

  return card;
}

async function restoreTab(tabId, url) {
  try {
    await fetch(`${API_URL}/api/graveyard/restore/${tabId}`, { method: 'POST' });
  } catch (error) {}

  if (url) chrome.tabs.create({ url: url });

  chrome.storage.local.get(['archive_' + tabId], (result) => {
    if (result['archive_' + tabId]) {
      const tab = result['archive_' + tabId];
      tab.status = 'active';
      tab.opened_at = new Date().toISOString();
      chrome.storage.local.set({ [tabId]: tab });
      chrome.storage.local.remove(['archive_' + tabId]);
    }
  });

  loadGraveyard();
}

async function deleteTab(tabId) {
  if (!confirm('permanently delete this tab?')) return;

  try {
    await fetch(`${API_URL}/api/graveyard/${tabId}`, { method: 'DELETE' });
  } catch (error) {}

  chrome.storage.local.remove(['archive_' + tabId]);
  loadGraveyard();
}

function displayNoResults(query) {
  document.getElementById('tabsGrid').innerHTML = `
    <div class="empty-state">
      <div class="empty-illustration">
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#818cf8" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
      </div>
      <h2>no matching archived tabs</h2>
      <p>nothing found for "${escapeHtml(query)}"</p>
    </div>
  `;
  document.getElementById('tabCount').textContent = '0';
}

function displayEmptyState() {
  document.getElementById('tabsGrid').innerHTML = `
    <div class="empty-state">
      <div class="empty-illustration">
        <svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="url(#graveGrad)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
          <defs><linearGradient id="graveGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#818cf8"/><stop offset="100%" stop-color="#c084fc"/></linearGradient></defs>
          <rect width="20" height="5" x="2" y="3" rx="1"/>
          <path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/>
          <path d="M10 12h4"/>
        </svg>
      </div>
      <h2>nothing here yet</h2>
      <p>archived tabs will appear here</p>
    </div>
  `;
  document.getElementById('tabCount').textContent = '0';
}
