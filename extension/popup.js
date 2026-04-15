// Get the current tab information
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const currentTab = tabs[0];
  
  if (currentTab) {
    document.getElementById('tabTitle').textContent = currentTab.title || 'Untitled Tab';
    document.getElementById('tabUrl').textContent = currentTab.url || 'No URL';
    document.getElementById('reason').focus();
  }
});

// Save button handler
document.getElementById('save').addEventListener('click', saveReason);

// Allow Enter key to save (Ctrl+Enter or Cmd+Enter)
document.getElementById('reason').addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    saveReason();
  }
});

function saveReason() {
  const reason = document.getElementById('reason').value.trim();
  const statusDiv = document.getElementById('status');
  
  if (!reason) {
    statusDiv.innerHTML = '<i data-lucide="alert-circle"></i> Please enter a reason';
    statusDiv.style.color = 'var(--accent-rose)';
    if (typeof lucide !== 'undefined') lucide.createIcons();
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    
    // Send message to background script to save to backend
    chrome.runtime.sendMessage({
      action: 'saveTab',
      data: {
        tab_id: tab.id.toString(),
        url: tab.url,
        title: tab.title,
        reason: reason
      }
    }, (response) => {
      if (response && response.success) {
        statusDiv.innerHTML = '<span class="success-message"><i data-lucide="check-circle-2"></i> Reason saved!</span>';
        if (typeof lucide !== 'undefined') lucide.createIcons();
        document.getElementById('reason').value = '';
        
        // Close popup after 1.5 seconds
        setTimeout(() => {
          window.close();
        }, 1500);
      } else {
        statusDiv.innerHTML = '<i data-lucide="x-circle"></i> Error saving reason';
        statusDiv.style.color = 'var(--accent-rose)';
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }
    });
  });
}

// Dashboard link handler
document.getElementById('viewDashboard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
});

// Graveyard link handler
document.getElementById('viewGraveyard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('graveyard.html') });
});
