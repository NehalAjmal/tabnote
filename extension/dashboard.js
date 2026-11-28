// API_URL, getTimeAgo, escapeHtml, parseTags, sortTabs, getDomain, initTheme provided by utils.js

let allTabs = [];
let activeTagFilter = 'all';

document.addEventListener('DOMContentLoaded', () => {
  initTheme('themeToggle');
  loadTabs();
});

document.getElementById('refresh').addEventListener('click', loadTabs);
document.getElementById('graveyard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('graveyard.html') });
});
document.getElementById('search').addEventListener('input', applyFiltersAndRender);
document.getElementById('sortBy').addEventListener('change', applyFiltersAndRender);
document.getElementById('exportBtn').addEventListener('click', exportBackup);
document.getElementById('importBtn').addEventListener('click', () => {
  document.getElementById('importFile').click();
});
document.getElementById('importFile').addEventListener('change', importBackup);

async function loadTabs() {
  const tabsGrid = document.getElementById('tabsGrid');
  const loading = document.getElementById('loading');

  loading.style.display = 'block';
  tabsGrid.innerHTML = '';

  try {
    const response = await fetch(`${API_URL}/api/tabs?status=active`);
    if (response.ok) {
      allTabs = await response.json();
    } else {
      throw new Error('Backend not available');
    }
  } catch (error) {
    console.log('Backend not available, loading from local storage');
    allTabs = await loadFromLocalStorage();
  }

  loading.style.display = 'none';
  renderTagFilters();
  applyFiltersAndRender();
}

async function loadFromLocalStorage(includeArchived = false) {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (items) => {
      const tabs = [];
      for (const [key, value] of Object.entries(items)) {
        if (!value || typeof value !== 'object') continue;
        if (key.startsWith('tabnote_') || key.startsWith('notification_')) continue;
        if (key.startsWith('archive_')) {
          if (includeArchived && value.status === 'archived') {
            tabs.push({ id: parseInt(key.replace('archive_', '')), tab_id: key.replace('archive_', ''), ...value });
          }
        } else if (value.status === 'active') {
          tabs.push({ id: parseInt(key), tab_id: key, ...value });
        }
      }
      resolve(tabs);
    });
  });
}

function renderTagFilters() {
  const bar = document.getElementById('tagFilters');
  const tagSet = new Set();
  allTabs.forEach((t) => parseTags(t.tags).forEach((tag) => tagSet.add(tag)));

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
  if (allTabs.length === 0) {
    displayEmptyState();
    return;
  }

  const searchTerm = document.getElementById('search').value.trim();
  const sortBy = document.getElementById('sortBy').value;
  const search = searchTerm.toLowerCase();

  let filtered = allTabs.filter((tab) => {
    const tags = parseTags(tab.tags);
    if (activeTagFilter !== 'all' && !tags.includes(activeTagFilter)) return false;
    if (!search) return true;

    const reason = (tab.reason || '').toLowerCase();
    const url = (tab.url || '').toLowerCase();
    const title = (tab.title || '').toLowerCase();
    const tagMatch = tags.some((t) => t.includes(search.replace(/^#/, '')));
    return reason.includes(search) || url.includes(search) || title.includes(search) || tagMatch;
  });

  filtered = sortTabs(filtered, sortBy, 'opened_at');

  if (filtered.length === 0) {
    displayNoResults(searchTerm || `#${activeTagFilter}`);
    return;
  }
  displayTabs(filtered);
}

function displayTabs(tabs) {
  const tabsGrid = document.getElementById('tabsGrid');
  const tabCount = document.getElementById('tabCount');

  tabsGrid.innerHTML = '';
  tabCount.textContent = tabs.length;

  tabs.forEach((tab) => {
    tabsGrid.appendChild(createTabCard(tab));
  });
}

function createTabCard(tab) {
  const card = document.createElement('div');
  card.className = 'tab-card';

  const timeAgo = getTimeAgo(new Date(tab.opened_at));
  const domain = getDomain(tab.url);
  const safeUrl = escapeHtml(tab.url);
  const safeDomain = escapeHtml(domain);
  const safeTitle = tab.title ? escapeHtml(tab.title) : '';
  const tags = parseTags(tab.tags);
  const tagsHtml = tags.length
    ? `<div class="tab-tags" id="tags-list-${tab.tab_id}">${tags.map((t) => `<span class="tag-pill">#${escapeHtml(t)}</span>`).join('')}</div>`
    : `<div class="tab-tags" id="tags-list-${tab.tab_id}" style="display:none;"></div>`;

  card.innerHTML = `
    <a href="${safeUrl}" target="_blank" class="tab-url">
      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
      ${safeDomain}
    </a>
    ${safeTitle ? `<div class="tab-title" title="${safeTitle}">${safeTitle}</div>` : ''}
    <div class="tab-reason" id="reason-text-${tab.tab_id}">${escapeHtml(tab.reason)}</div>
    ${tagsHtml}
    <div class="edit-reason-form" id="edit-form-${tab.tab_id}">
      <textarea id="edit-input-${tab.tab_id}" rows="2">${escapeHtml(tab.reason)}</textarea>
      <input type="text" class="edit-tags-input" id="edit-tags-${tab.tab_id}" placeholder="tags (comma separated)" value="${escapeHtml(tags.join(', '))}">
      <div class="edit-actions">
        <button class="btn save-reason" data-tab-id="${tab.tab_id}">save</button>
        <button class="btn btn-ghost cancel-reason" data-tab-id="${tab.tab_id}">cancel</button>
      </div>
    </div>
    <div class="tab-time">${timeAgo}</div>
    <div class="tab-actions">
      <button class="btn open-tab" data-tab-id="${tab.tab_id}">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg>
        open
      </button>
      <button class="btn edit-reason-btn" data-tab-id="${tab.tab_id}">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
        edit
      </button>
      <button class="btn btn-danger archive-tab" data-tab-id="${tab.tab_id}">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>
        archive
      </button>
    </div>
  `;

  card.querySelector('.open-tab').addEventListener('click', () => {
    if (tab.url) chrome.tabs.create({ url: tab.url });
  });

  card.querySelector('.archive-tab').addEventListener('click', () => {
    archiveTab(tab.tab_id);
  });

  card.querySelector('.edit-reason-btn').addEventListener('click', () => {
    document.getElementById(`reason-text-${tab.tab_id}`).style.display = 'none';
    document.getElementById(`tags-list-${tab.tab_id}`).style.display = 'none';
    const form = document.getElementById(`edit-form-${tab.tab_id}`);
    form.style.display = 'block';
    document.getElementById(`edit-input-${tab.tab_id}`).focus();
  });

  card.querySelector('.save-reason').addEventListener('click', async () => {
    const newReason = document.getElementById(`edit-input-${tab.tab_id}`).value.trim();
    if (!newReason) return;
    const newTags = parseTags(document.getElementById(`edit-tags-${tab.tab_id}`).value);
    await editReason(tab.tab_id, newReason, newTags);
    tab.reason = newReason;
    tab.tags = JSON.stringify(newTags);
    renderTagFilters();
    applyFiltersAndRender();
  });

  card.querySelector('.cancel-reason').addEventListener('click', () => {
    document.getElementById(`reason-text-${tab.tab_id}`).style.display = 'block';
    const tagsEl = document.getElementById(`tags-list-${tab.tab_id}`);
    tagsEl.style.display = tags.length ? 'flex' : 'none';
    document.getElementById(`edit-form-${tab.tab_id}`).style.display = 'none';
    document.getElementById(`edit-input-${tab.tab_id}`).value = tab.reason;
    document.getElementById(`edit-tags-${tab.tab_id}`).value = tags.join(', ');
  });

  return card;
}

async function editReason(tabId, newReason, newTags) {
  try {
    await fetch(`${API_URL}/api/tabs/${tabId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: newReason, tags: newTags })
    });
  } catch (error) {
    console.log('Backend not available, updating locally');
  }

  chrome.storage.local.get([tabId], (result) => {
    if (result[tabId]) {
      chrome.storage.local.set({
        [tabId]: { ...result[tabId], reason: newReason, tags: JSON.stringify(newTags) }
      });
    }
  });
}

async function archiveTab(tabId) {
  try {
    await fetch(`${API_URL}/api/tabs/${tabId}?archive=true`, { method: 'DELETE' });
  } catch (error) {
    console.log('Backend not available, archiving locally');
  }

  chrome.storage.local.get([tabId], (result) => {
    if (result[tabId]) {
      const tab = result[tabId];
      tab.status = 'archived';
      tab.closed_at = new Date().toISOString();
      chrome.storage.local.set({ ['archive_' + tabId]: tab });
      chrome.storage.local.remove([tabId]);
    }
  });

  loadTabs();
}

async function exportBackup() {
  let payload = null;
  try {
    const response = await fetch(`${API_URL}/api/tabs/export`);
    if (response.ok) {
      payload = await response.json();
    }
  } catch {
    // Fallback to local storage
  }

  if (!payload) {
    const localTabs = await loadFromLocalStorage(true);
    payload = {
      version: '2.4.0',
      exported_at: new Date().toISOString(),
      tabs: localTabs
    };
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tabnote-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showBanner(`exported ${payload.tabs.length} tabs`);
}

async function importBackup(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const tabs = Array.isArray(parsed) ? parsed : parsed.tabs;
    if (!Array.isArray(tabs)) throw new Error('Invalid backup format');

    const storageWrites = {};
    for (const item of tabs) {
      if (!item || !item.tab_id || !item.url || !item.reason) continue;
      const key = item.status === 'archived' ? `archive_${item.tab_id}` : String(item.tab_id);
      storageWrites[key] = {
        tab_id: String(item.tab_id),
        url: item.url,
        title: item.title || '',
        reason: item.reason,
        tags: JSON.stringify(parseTags(item.tags)),
        status: item.status === 'archived' ? 'archived' : 'active',
        opened_at: item.opened_at || new Date().toISOString(),
        closed_at: item.closed_at || null
      };
    }

    if (Object.keys(storageWrites).length > 0) {
      await new Promise((r) => chrome.storage.local.set(storageWrites, r));
    }

    try {
      await fetch(`${API_URL}/api/tabs/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tabs: Object.values(storageWrites) })
      });
    } catch {
      // Backend offline — local storage still imported
    }

    showBanner(`imported ${Object.keys(storageWrites).length} tabs`);
    loadTabs();
  } catch (err) {
    showBanner(`import failed: ${err.message}`, true);
  }
}

function showBanner(msg, isError = false) {
  const el = document.getElementById('error');
  el.className = isError ? 'status-banner error' : 'status-banner';
  el.textContent = msg;
  setTimeout(() => {
    if (el.textContent === msg) el.textContent = '';
  }, 3500);
}

function displayNoResults(query) {
  const tabsGrid = document.getElementById('tabsGrid');
  tabsGrid.innerHTML = `
    <div class="empty-state">
      <div class="empty-illustration">
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
      </div>
      <h2>no matching tabs</h2>
      <p>nothing found for "${escapeHtml(query)}"</p>
    </div>
  `;
  document.getElementById('tabCount').textContent = '0';
}

function displayEmptyState() {
  const tabsGrid = document.getElementById('tabsGrid');
  tabsGrid.innerHTML = `
    <div class="empty-state">
      <div class="empty-illustration">
        <svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="url(#emptyGrad)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
          <defs><linearGradient id="emptyGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#c084fc"/><stop offset="100%" stop-color="#f472b6"/></linearGradient></defs>
          <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>
          <path d="M9 10h6"/><path d="M12 7v6"/>
        </svg>
      </div>
      <h2>no tabs yet</h2>
      <p>open a tab and click the TabNote button to save why you opened it</p>
    </div>
  `;
  document.getElementById('tabCount').textContent = '0';
}
