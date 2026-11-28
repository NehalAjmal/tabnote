// Configuration
const API_URL = 'http://localhost:8000';

// Listen for new tabs
chrome.tabs.onCreated.addListener((tab) => {
  console.log('New tab created:', tab.id);
  // Set a badge on the new tab
  chrome.action.setBadgeText({ text: '!', tabId: tab.id });
  chrome.action.setBadgeBackgroundColor({ color: '#3498db', tabId: tab.id });
});

// Listen for tab updates (when URL changes)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && !tab.url.startsWith('chrome://')) {
    console.log('Tab updated:', tabId, tab.url);
    // Badge will already be set from onCreated
  }
});

// Listen for closed tabs
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  console.log('Tab closed:', tabId);
  // Try to fetch the tab data and archive it
  chrome.storage.local.get([tabId.toString()], (result) => {
    if (result[tabId.toString()]) {
      const tabData = result[tabId.toString()];
      tabData.status = 'archived';
      tabData.closed_at = new Date().toISOString();
      
      // Save to local storage archive
      const archiveObj = {};
      archiveObj['archive_' + tabId.toString()] = tabData;
      chrome.storage.local.set(archiveObj);
      chrome.storage.local.remove([tabId.toString()]);
      
      // Try to sync with backend if available
      callAPI(`/api/tabs/${tabId}?archive=true`, 'DELETE').catch(err => {
        console.log('Backend not available, using local storage');
      });
    }
  });
});

// Function to call backend API
async function callAPI(endpoint, method = 'GET', data = null) {
  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      }
    };
    
    if (data) {
      options.body = JSON.stringify(data);
    }
    
    const response = await fetch(`${API_URL}${endpoint}`, options);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('API call failed:', error);
    throw error;
  }
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveTab') {
    handleSaveTab(request.data, sendResponse);
    return true; // Keep channel open for async response
  }
  if (request.action === 'undoSaveTab') {
    handleUndoSaveTab(request.data, sendResponse);
    return true;
  }
  if (request.action === 'autoSaveTab') {
    const tab_id = sender.tab ? sender.tab.id.toString() : '';
    const data = {
      ...request.data,
      tab_id: tab_id
    };
    handleAutoSaveTab(data, sendResponse);
    return true;
  }
});

async function handleSaveTab(data, sendResponse) {
  const tags = Array.isArray(data.tags) ? data.tags : [];
  try {
    // First, try to save to backend
    const backendResponse = await callAPI('/api/tabs', 'POST', {
      tab_id: data.tab_id,
      url: data.url,
      title: data.title,
      reason: data.reason,
      tags: tags
    });
    
    // Also save to local storage
    chrome.storage.local.set({
      [data.tab_id]: {
        ...data,
        tags: backendResponse.tags || JSON.stringify(tags),
        id: backendResponse.id,
        opened_at: new Date().toISOString(),
        status: 'active'
      }
    });
    
    // Clear the badge once reason is saved
    chrome.action.setBadgeText({ text: '', tabId: parseInt(data.tab_id) });
    
    sendResponse({ success: true, id: backendResponse.id });
  } catch (error) {
    console.error('Error saving tab:', error);
    
    // Fallback: save to local storage only
    chrome.storage.local.set({
      [data.tab_id]: {
        ...data,
        tags: JSON.stringify(tags),
        opened_at: new Date().toISOString(),
        status: 'active'
      }
    });
    
    // Still report success as we saved locally
    sendResponse({ success: true, local: true });
  }
}

async function handleUndoSaveTab(data, sendResponse) {
  const tabIdStr = data.tab_id;
  try {
    await callAPI(`/api/tabs/${tabIdStr}?archive=false`, 'DELETE');
  } catch (error) {
    console.log('Backend not available, removing local tab note');
  }

  chrome.storage.local.remove([tabIdStr], () => {
    const tabIdNum = parseInt(tabIdStr);
    if (!Number.isNaN(tabIdNum)) {
      chrome.action.setBadgeText({ text: '!', tabId: tabIdNum });
      chrome.action.setBadgeBackgroundColor({ color: '#3498db', tabId: tabIdNum });
    }
    sendResponse({ success: true });
  });
}

async function handleAutoSaveTab(data, sendResponse) {
  try {
    // Generate reason and save to backend
    const backendResponse = await callAPI('/api/tabs/auto', 'POST', {
      tab_id: data.tab_id,
      url: data.url,
      title: data.title,
      content_snippet: data.content_snippet
    });
    
    // Also save to local storage
    chrome.storage.local.set({
      [data.tab_id]: {
        tab_id: data.tab_id,
        url: data.url,
        title: data.title,
        reason: backendResponse.reason,
        id: backendResponse.id,
        opened_at: new Date().toISOString(),
        status: 'active'
      }
    });
    
    // Clear the badge once reason is saved
    chrome.action.setBadgeText({ text: '', tabId: parseInt(data.tab_id) });
    
    sendResponse({ success: true, id: backendResponse.id });
  } catch (error) {
    console.error('Error auto-saving tab:', error);
    sendResponse({ success: false, error: error.toString() });
  }
}

// Check for reminders every 30 minutes
setInterval(checkReminders, 30 * 60 * 1000);

// Also check on extension load
chrome.runtime.onStartup.addListener(() => {
  checkReminders();
});

// Check reminders immediately on first load (after a short delay)
setTimeout(checkReminders, 5000);

async function checkReminders() {
  try {
    const response = await callAPI('/api/reminders/due');
    
    if (response && response.length > 0) {
      response.forEach(tab => {
        showNotification(tab);
      });
    }
  } catch (error) {
    console.log('Could not check reminders (backend may not be running)');
  }
}

function showNotification(tab) {
  const notificationId = 'tabnote_' + tab.id;
  const message = `You opened this to: "${tab.reason}"`;
  
  // Store tab data for when user clicks notification
  chrome.storage.local.set({
    [notificationId]: tab
  });
  
  chrome.notifications.create(notificationId, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title: 'TabNote Reminder',
    message: message,
    requireInteraction: true,
    buttons: [
      { title: 'Keep (Snooze)' },
      { title: 'Archive' }
    ]
  });
}

// Handle notification button clicks
chrome.notifications.onButtonClicked.addListener((notificationId, buttonIndex) => {
  if (!notificationId.startsWith('tabnote_')) return;
  
  chrome.storage.local.get([notificationId], async (result) => {
    const tab = result[notificationId];
    
    if (buttonIndex === 0) {
      // Keep (snooze for 24 hours)
      await callAPI(`/api/reminders/snooze/${tab.tab_id}`, 'POST', { hours: 24 }).catch(() => {});
    } else if (buttonIndex === 1) {
      // Archive
      await callAPI(`/api/tabs/${tab.tab_id}?archive=true`, 'DELETE').catch(() => {});
    }
    
    // Clear notification
    chrome.notifications.clear(notificationId);
    chrome.storage.local.remove([notificationId]);
  });
});

// Clear notification when clicked
chrome.notifications.onClicked.addListener((notificationId) => {
  chrome.notifications.clear(notificationId);
});

console.log('TabNote background script loaded');
