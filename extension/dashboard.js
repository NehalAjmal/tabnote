const API_URL = 'http://localhost:8000';

let allTabs = [];

// Load tabs when page loads
document.addEventListener('DOMContentLoaded', loadTabs);

// Refresh button
document.getElementById('refresh').addEventListener('click', loadTabs);

// Graveyard button
document.getElementById('graveyard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('graveyard.html') });
});

// Search functionality
document.getElementById('search').addEventListener('input', (e) => {
  filterAndDisplayTabs(e.target.value);
});

async function loadTabs() {
  const tabsGrid = document.getElementById('tabsGrid');
  const loading = document.getElementById('loading');
  const errorDiv = document.getElementById('error');
  
  // Clear previous content
  loading.style.display = 'block';
  tabsGrid.innerHTML = '';
  errorDiv.innerHTML = '';
  
  try {
    // Try to fetch from backend first
    const response = await fetch(`${API_URL}/api/tabs?status=active`);
    
    if (response.ok) {
      allTabs = await response.json();
    } else {
      throw new Error('Backend not available');
    }
  } catch (error) {
    console.log('Backend not available, loading from local storage');
    // Fallback to local storage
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
        // Skip archived items and internal storage
        if (!key.startsWith('archive_') && !key.startsWith('tabnote_') && !key.startsWith('notification_') && value.status === 'active') {
          tabs.push({
            id: parseInt(key),
            tab_id: key,
            ...value
          });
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
    const tabCard = createTabCard(tab);
    tabsGrid.appendChild(tabCard);
  });
}

function createTabCard(tab) {
  const card = document.createElement('div');
  card.className = 'tab-card';
  
  const timeAgo = getTimeAgo(new Date(tab.opened_at));
  let domain;
  try {
    domain = new URL(tab.url).hostname;
  } catch {
    domain = tab.url;
  }
  
  card.innerHTML = `
    <a href="${tab.url}" target="_blank" class="tab-url"><i data-lucide="link"></i> ${domain}</a>
    <div class="tab-reason" id="reason-text-${tab.tab_id}">${escapeHtml(tab.reason)}</div>
    <div class="edit-reason-form" id="edit-form-${tab.tab_id}">
      <textarea id="edit-input-${tab.tab_id}" rows="2">${escapeHtml(tab.reason)}</textarea>
      <div class="edit-actions">
        <button class="btn-save-reason save-reason" data-tab-id="${tab.tab_id}"><i data-lucide="check"></i> Save</button>
        <button class="btn-cancel-reason cancel-reason" data-tab-id="${tab.tab_id}"><i data-lucide="x"></i> Cancel</button>
      </div>
    </div>
    <div class="tab-time"><i data-lucide="clock"></i> Opened ${timeAgo}</div>
    <div class="tab-actions">
      <button class="open-tab" data-tab-id="${tab.tab_id}"><i data-lucide="external-link"></i> Open</button>
      <button class="edit-reason-btn" data-tab-id="${tab.tab_id}"><i data-lucide="pen-tool"></i> Edit</button>
      <button class="archive-tab" data-tab-id="${tab.tab_id}"><i data-lucide="archive"></i> Archive</button>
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
  div.textContent = text;
  return div.innerHTML;
}

async function editReason(tabId, newReason) {
  try {
    await fetch(`${API_URL}/api/tabs/${tabId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: newReason })
    });
    // Update local storage too
    chrome.storage.local.get([tabId], (result) => {
      if (result[tabId]) {
        chrome.storage.local.set({ [tabId]: { ...result[tabId], reason: newReason } });
      }
    });
  } catch (error) {
    console.log('Backend unavailable, updated locally only');
    chrome.storage.local.get([tabId], (result) => {
      if (result[tabId]) {
        chrome.storage.local.set({ [tabId]: { ...result[tabId], reason: newReason } });
      }
    });
  }
}

async function archiveTab(tabId) {
  try {
    await fetch(`${API_URL}/api/tabs/${tabId}?archive=true`, {
      method: 'DELETE'
    });
  } catch (error) {
    console.log('Backend not available, archiving locally');
  }
  
  // Update local storage
  chrome.storage.local.get([tabId], (result) => {
    if (result[tabId]) {
      const tab = result[tabId];
      tab.status = 'archived';
      tab.closed_at = new Date().toISOString();
      chrome.storage.local.set({
        ['archive_' + tabId]: tab
      });
      chrome.storage.local.remove([tabId]);
    }
  });
  
  // Reload tabs to update display
  loadTabs();
}

function filterAndDisplayTabs(searchTerm) {
  if (!searchTerm) {
    displayTabs(allTabs);
    return;
  }
  
  const filtered = allTabs.filter(tab => {
    const reason = (tab.reason || '').toLowerCase();
    const url = (tab.url || '').toLowerCase();
    const search = searchTerm.toLowerCase();
    
    return reason.includes(search) || url.includes(search);
  });
  
  displayTabs(filtered);
}

function displayEmptyState() {
  const tabsGrid = document.getElementById('tabsGrid');
  
  tabsGrid.innerHTML = `
    <div class="empty-state" style="grid-column: 1 / -1;">
      <h2>📭 No Tabs Yet</h2>
      <p>Open a new tab and click the TabNote extension to get started!</p>
    </div>
  `;
  
  document.getElementById('tabCount').textContent = '0';
}
