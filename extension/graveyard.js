const API_URL = 'http://localhost:8000';

let allArchivedTabs = [];

// NOTE: loadGraveyard() is called by graveyard_lock.js after PIN unlock.
// Do NOT auto-load on DOMContentLoaded — that would bypass the lock.

// Refresh button
document.getElementById('refresh').addEventListener('click', loadGraveyard);

// Dashboard button
document.getElementById('dashboard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
});

// Search functionality
document.getElementById('search').addEventListener('input', (e) => {
  filterAndDisplayTabs(e.target.value);
});

async function loadGraveyard() {
  const tabsGrid = document.getElementById('tabsGrid');
  const loading = document.getElementById('loading');
  
  // Clear previous content
  loading.style.display = 'block';
  tabsGrid.innerHTML = '';
  
  try {
    // Try to fetch from backend first
    const response = await fetch(`${API_URL}/api/graveyard`);
    
    if (response.ok) {
      allArchivedTabs = await response.json();
    } else {
      throw new Error('Backend not available');
    }
  } catch (error) {
    console.log('Backend not available, loading from local storage');
    // Fallback to local storage
    allArchivedTabs = await loadFromLocalStorage();
  }
  
  loading.style.display = 'none';
  
  if (allArchivedTabs.length === 0) {
    displayEmptyState();
  } else {
    displayTabs(allArchivedTabs);
  }
}

async function loadFromLocalStorage() {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (items) => {
      const tabs = [];
      
      for (const [key, value] of Object.entries(items)) {
        // only get archived items
        if (key.startsWith('archive_') && value.status === 'archived') {
          const tabId = key.replace('archive_', '');
          tabs.push({
            id: parseInt(tabId),
            tab_id: tabId,
            ...value
          });
        }
      }
      
      // Sort by closed_at, newest first
      tabs.sort((a, b) => new Date(b.closed_at) - new Date(a.closed_at));
      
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

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function createTabCard(tab) {
  const card = document.createElement('div');
  card.className = 'tab-card';
  
  const closedAgo = getTimeAgo(new Date(tab.closed_at));
  const domain = new URL(tab.url).hostname;
  
  card.innerHTML = `
    <a href="${tab.url}" target="_blank" class="tab-url"><i data-lucide="link"></i> ${domain}</a>
    <div class="tab-reason">${escapeHtml(tab.reason)}</div>
    <div class="tab-time"><i data-lucide="clock"></i> Closed ${closedAgo}</div>
    <div class="tab-actions">
      <button class="restore-tab" data-tab-id="${tab.tab_id}"><i data-lucide="undo-2"></i> Restore</button>
      <button class="delete-tab" data-tab-id="${tab.tab_id}"><i data-lucide="trash-2"></i> Delete</button>
    </div>
  `;
  
  // Restore button
  card.querySelector('.restore-tab').addEventListener('click', () => {
    restoreTab(tab.tab_id, tab.url);
  });
  
  // Delete button
  card.querySelector('.delete-tab').addEventListener('click', () => {
    deleteTab(tab.tab_id);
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

async function restoreTab(tabId, url) {
  try {
    const response = await fetch(`${API_URL}/api/graveyard/restore/${tabId}`, {
      method: 'POST'
    });
    
    if (response.ok) {
      console.log('Tab restored via API');
    }
  } catch (error) {
    console.log('Backend not available, restoring locally');
  }
  
  // Open the tab
  if (url) {
    chrome.tabs.create({ url: url });
  }
  
  // Update local storage - move from archive to active
  chrome.storage.local.get(['archive_' + tabId], (result) => {
    if (result['archive_' + tabId]) {
      const tab = result['archive_' + tabId];
      tab.status = 'active';
      tab.opened_at = new Date().toISOString();
      chrome.storage.local.set({
        [tabId]: tab
      });
      chrome.storage.local.remove(['archive_' + tabId]);
    }
  });
  
  // Reload to update display
  loadGraveyard();
}

async function deleteTab(tabId) {
  if (!confirm('Permanently delete this tab from history?')) {
    return;
  }
  
  try {
    await fetch(`${API_URL}/api/graveyard/${tabId}`, {
      method: 'DELETE'
    });
  } catch (error) {
    console.log('Backend not available, deleting locally');
  }
  
  // Delete from local storage
  chrome.storage.local.remove(['archive_' + tabId]);
  
  // Reload to update display
  loadGraveyard();
}

function filterAndDisplayTabs(searchTerm) {
  if (!searchTerm) {
    displayTabs(allArchivedTabs);
    return;
  }
  
  const filtered = allArchivedTabs.filter(tab => {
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
      <h2><i data-lucide="wind" style="width:2em;height:2em;display:block;margin:0 auto 12px;"></i> Graveyard Empty</h2>
      <p>Your closed tabs will appear here with their context</p>
    </div>
  `;
  
  document.getElementById('tabCount').textContent = '0';
  if (typeof lucide !== 'undefined') lucide.createIcons();
}
