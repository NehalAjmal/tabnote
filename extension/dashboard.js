// API_URL, getTimeAgo, escapeHtml provided by utils.js

let allTabs = [];

document.addEventListener('DOMContentLoaded', loadTabs);
document.getElementById('refresh').addEventListener('click', loadTabs);
document.getElementById('graveyard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('graveyard.html') });
});
document.getElementById('search').addEventListener('input', (e) => {
  filterAndDisplayTabs(e.target.value);
});

async function loadTabs() {
  const tabsGrid = document.getElementById('tabsGrid');
  const loading = document.getElementById('loading');
  const errorDiv = document.getElementById('error');

  loading.style.display = 'block';
  tabsGrid.innerHTML = '';
  errorDiv.innerHTML = '';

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

  if (allTabs.length === 0) {
    displayEmptyState();
  } else {
    displayTabs(allTabs);
  }
}

async function loadFromLocalStorage() {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (items) => {
      const tabs = [];
      for (const [key, value] of Object.entries(items)) {
        if (!key.startsWith('archive_') && !key.startsWith('tabnote_') && !key.startsWith('notification_') && value.status === 'active') {
          tabs.push({ id: parseInt(key), tab_id: key, ...value });
        }
      }
      resolve(tabs);
    });
  });
}

function displayTabs(tabs) {
  const tabsGrid = document.getElementById('tabsGrid');
  const tabCount = document.getElementById('tabCount');

  tabsGrid.innerHTML = '';
  tabCount.textContent = tabs.length;

  tabs.forEach(tab => {
    tabsGrid.appendChild(createTabCard(tab));
  });
}

function createTabCard(tab) {
  const card = document.createElement('div');
  card.className = 'tab-card';

  const timeAgo = getTimeAgo(new Date(tab.opened_at));
  let domain;
  try { domain = new URL(tab.url).hostname; } catch { domain = tab.url; }

  const safeUrl = escapeHtml(tab.url);
  const safeDomain = escapeHtml(domain);
  const safeTitle = tab.title ? escapeHtml(tab.title) : '';

  card.innerHTML = `
    <a href="${safeUrl}" target="_blank" class="tab-url">
      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
      ${safeDomain}
    </a>
    ${safeTitle ? `<div class="tab-title" title="${safeTitle}">${safeTitle}</div>` : ''}
    <div class="tab-reason" id="reason-text-${tab.tab_id}">${escapeHtml(tab.reason)}</div>
    <div class="edit-reason-form" id="edit-form-${tab.tab_id}">
      <textarea id="edit-input-${tab.tab_id}" rows="2">${escapeHtml(tab.reason)}</textarea>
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
    const form = document.getElementById(`edit-form-${tab.tab_id}`);
    form.style.display = 'block';
    document.getElementById(`edit-input-${tab.tab_id}`).focus();
  });

  card.querySelector('.save-reason').addEventListener('click', async () => {
    const newReason = document.getElementById(`edit-input-${tab.tab_id}`).value.trim();
    if (!newReason) return;
    await editReason(tab.tab_id, newReason);
    document.getElementById(`reason-text-${tab.tab_id}`).textContent = newReason;
    document.getElementById(`reason-text-${tab.tab_id}`).style.display = 'block';
    document.getElementById(`edit-form-${tab.tab_id}`).style.display = 'none';
  });

  card.querySelector('.cancel-reason').addEventListener('click', () => {
    document.getElementById(`reason-text-${tab.tab_id}`).style.display = 'block';
    document.getElementById(`edit-form-${tab.tab_id}`).style.display = 'none';
    document.getElementById(`edit-input-${tab.tab_id}`).value = tab.reason;
  });

  return card;
}

// getTimeAgo and escapeHtml are in utils.js

async function editReason(tabId, newReason) {
  try {
    await fetch(`${API_URL}/api/tabs/${tabId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: newReason })
    });
    chrome.storage.local.get([tabId], (result) => {
      if (result[tabId]) chrome.storage.local.set({ [tabId]: { ...result[tabId], reason: newReason } });
    });
  } catch (error) {
    chrome.storage.local.get([tabId], (result) => {
      if (result[tabId]) chrome.storage.local.set({ [tabId]: { ...result[tabId], reason: newReason } });
    });
  }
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

function filterAndDisplayTabs(searchTerm) {
  if (!searchTerm) { displayTabs(allTabs); return; }
  const search = searchTerm.toLowerCase();
  const filtered = allTabs.filter(tab => {
    const reason = (tab.reason || '').toLowerCase();
    const url = (tab.url || '').toLowerCase();
    const title = (tab.title || '').toLowerCase();
    return reason.includes(search) || url.includes(search) || title.includes(search);
  });
  if (filtered.length === 0) {
    displayNoResults(searchTerm);
    return;
  }
  displayTabs(filtered);
}

function displayNoResults(searchTerm) {
  const tabsGrid = document.getElementById('tabsGrid');
  tabsGrid.innerHTML = `
    <div class="empty-state">
      <div class="empty-illustration">
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
      </div>
      <h2>no matching tabs</h2>
      <p>nothing found for "${escapeHtml(searchTerm)}"</p>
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
