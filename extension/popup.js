chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const currentTab = tabs[0];
  if (currentTab) {
    document.getElementById('tabTitle').textContent = currentTab.title || 'Untitled Tab';
    document.getElementById('tabUrl').textContent = currentTab.url || '';
    document.getElementById('reason').focus();
  }
});

document.getElementById('save').addEventListener('click', saveReason);

document.getElementById('reason').addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') saveReason();
});

function saveReason() {
  const reason = document.getElementById('reason').value.trim();
  const statusDiv = document.getElementById('status');

  if (!reason) {
    statusDiv.innerHTML = '<span style="color: #ef4444;">enter a reason first</span>';
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    chrome.runtime.sendMessage({
      action: 'saveTab',
      data: { tab_id: tab.id.toString(), url: tab.url, title: tab.title, reason: reason }
    }, (response) => {
      if (response && response.success) {
        statusDiv.innerHTML = '<span class="success-message">✓ saved</span>';
        document.getElementById('reason').value = '';
        setTimeout(() => window.close(), 1500);
      } else {
        statusDiv.innerHTML = '<span style="color: #ef4444;">error saving</span>';
      }
    });
  });
}

document.getElementById('viewDashboard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
});

document.getElementById('viewGraveyard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('graveyard.html') });
});
