let closeTimer = null;
let lastSaved = null;

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const currentTab = tabs[0];
  if (currentTab) {
    document.getElementById('tabTitle').textContent = currentTab.title || 'Untitled Tab';
    document.getElementById('tabUrl').textContent = currentTab.url || '';
    document.getElementById('reason').focus();
  }
});

document.getElementById('save').addEventListener('click', saveReason);

document.getElementById('reason').addEventListener('input', () => {
  if (closeTimer) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }
});

document.getElementById('reason').addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') saveReason();
});

function saveReason() {
  const reasonInput = document.getElementById('reason');
  const reason = reasonInput.value.trim();
  const statusDiv = document.getElementById('status');

  if (closeTimer) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }

  if (!reason) {
    statusDiv.innerHTML = '<span style="color: #ef4444;">enter a reason first</span>';
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    const payload = { tab_id: tab.id.toString(), url: tab.url, title: tab.title, reason: reason };
    chrome.runtime.sendMessage({
      action: 'saveTab',
      data: payload
    }, (response) => {
      if (response && response.success) {
        lastSaved = payload;
        reasonInput.value = '';
        showUndoToast(statusDiv);
      } else {
        statusDiv.innerHTML = '<span style="color: #ef4444;">error saving</span>';
      }
    });
  });
}

function showUndoToast(statusDiv) {
  statusDiv.innerHTML = `
    <div class="undo-toast">
      <span class="success-message">✓ saved</span>
      <button type="button" class="undo-btn" id="undoSave">undo</button>
      <div class="toast-progress"></div>
    </div>
  `;

  closeTimer = setTimeout(() => window.close(), 4000);

  document.getElementById('undoSave').addEventListener('click', () => {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    if (!lastSaved) return;

    const undone = lastSaved;
    lastSaved = null;

    chrome.runtime.sendMessage({
      action: 'undoSaveTab',
      data: { tab_id: undone.tab_id }
    }, () => {
      const reasonInput = document.getElementById('reason');
      reasonInput.value = undone.reason;
      reasonInput.focus();
      statusDiv.innerHTML = '<span style="color: #c084fc; font-weight: 600;">↩ undone</span>';
    });
  });
}

document.getElementById('viewDashboard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') });
});

document.getElementById('viewGraveyard').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('graveyard.html') });
});
