let closeTimer = null;
let lastSaved = null;

document.addEventListener('DOMContentLoaded', () => {
  initTheme('themeToggle');
  syncQuickTagPills();
});

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const currentTab = tabs[0];
  if (currentTab) {
    document.getElementById('tabTitle').textContent = currentTab.title || 'Untitled Tab';
    document.getElementById('tabUrl').textContent = currentTab.url || '';
    document.getElementById('reason').focus();
  }
});

document.getElementById('save').addEventListener('click', saveReason);

document.getElementById('reason').addEventListener('input', cancelAutoClose);
document.getElementById('tagsInput').addEventListener('input', () => {
  cancelAutoClose();
  syncQuickTagPills();
});

document.querySelectorAll('.quick-tag').forEach((btn) => {
  btn.addEventListener('click', () => {
    cancelAutoClose();
    const tag = btn.dataset.tag;
    const tagsInput = document.getElementById('tagsInput');
    const current = parseTags(tagsInput.value);
    const updated = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    tagsInput.value = updated.join(', ');
    syncQuickTagPills();
  });
});

document.getElementById('reason').addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') saveReason();
});

function cancelAutoClose() {
  if (closeTimer) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }
}

function syncQuickTagPills() {
  const active = new Set(parseTags(document.getElementById('tagsInput').value));
  document.querySelectorAll('.quick-tag').forEach((btn) => {
    btn.classList.toggle('active', active.has(btn.dataset.tag));
  });
}

function saveReason() {
  const reasonInput = document.getElementById('reason');
  const tagsInput = document.getElementById('tagsInput');
  const reason = reasonInput.value.trim();
  const tags = parseTags(tagsInput.value);
  const statusDiv = document.getElementById('status');

  cancelAutoClose();

  if (!reason) {
    statusDiv.innerHTML = '<span style="color: #ef4444;">enter a reason first</span>';
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    const payload = {
      tab_id: tab.id.toString(),
      url: tab.url,
      title: tab.title,
      reason: reason,
      tags: tags
    };
    chrome.runtime.sendMessage({
      action: 'saveTab',
      data: payload
    }, (response) => {
      if (response && response.success) {
        lastSaved = payload;
        reasonInput.value = '';
        tagsInput.value = '';
        syncQuickTagPills();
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
    cancelAutoClose();
    if (!lastSaved) return;

    const undone = lastSaved;
    lastSaved = null;

    chrome.runtime.sendMessage({
      action: 'undoSaveTab',
      data: { tab_id: undone.tab_id }
    }, () => {
      const reasonInput = document.getElementById('reason');
      const tagsInput = document.getElementById('tagsInput');
      reasonInput.value = undone.reason;
      tagsInput.value = (undone.tags || []).join(', ');
      syncQuickTagPills();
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
