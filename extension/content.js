// Inject the floating button into the DOM
function injectButton() {
  if (document.getElementById('tabnote-auto-save-container')) return;

  const container = document.createElement('div');
  container.id = 'tabnote-auto-save-container';

  const iconSvg = `<img src="data:image/png;base64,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" style="width:20px;height:20px;vertical-align:middle;filter:brightness(0) invert(1);">`;

  const button = document.createElement('button');
  button.id = 'tabnote-auto-save-btn';
  button.innerHTML = `
    <span class="tabnote-spinner"></span>
    <span class="tabnote-icon">${iconSvg}</span>
    <span class="tabnote-text">Save Note</span>
  `;

  button.addEventListener('click', handleAutoSave);

  container.appendChild(button);
  document.body.appendChild(container);
}

async function handleAutoSave() {
  const button = document.getElementById('tabnote-auto-save-btn');
  const textSpan = button.querySelector('.tabnote-text');
  
  if (button.classList.contains('tabnote-loading') || button.classList.contains('tabnote-success')) {
    return; // Prevent duplicate clicks
  }

  // Set loading state
  button.classList.add('tabnote-loading');
  textSpan.textContent = 'Saving...';

  try {
    // Determine a snippet from the page for AI context
    const allText = document.body.innerText || '';
    const snippet = allText.replace(/\\s+/g, ' ').substring(0, 3000); // Take first ~3000 chars

    // Send payload to background script
    const payload = {
      action: 'autoSaveTab',
      data: {
        url: window.location.href,
        title: document.title,
        content_snippet: snippet
      }
    };

    chrome.runtime.sendMessage(payload, (response) => {
      button.classList.remove('tabnote-loading');
      
      if (response && response.success) {
        button.classList.add('tabnote-success');
        button.querySelector('.tabnote-icon').style.display = 'inline-flex';
        button.querySelector('.tabnote-icon').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;
        textSpan.textContent = 'Saved';
        
        setTimeout(() => {
          container = document.getElementById('tabnote-auto-save-container');
          if (container) {
            container.style.opacity = '0';
            container.style.transition = 'opacity 0.5s';
            setTimeout(() => container.remove(), 500);
          }
        }, 2000);
      } else {
        button.classList.add('tabnote-error');
        button.querySelector('.tabnote-icon').style.display = 'inline-flex';
        button.querySelector('.tabnote-icon').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
        textSpan.textContent = 'Error';
        setTimeout(() => {
          button.classList.remove('tabnote-error');
          button.querySelector('.tabnote-icon').innerHTML = iconSvg;
          textSpan.textContent = 'Save Note';
        }, 2000);
      }
    });

  } catch (err) {
    console.error('TabNote AutoSave Error:', err);
    button.classList.remove('tabnote-loading');
    button.querySelector('.tabnote-icon').style.display = 'inline-block';
    button.querySelector('.tabnote-icon').textContent = '❌';
    textSpan.textContent = 'Failed';
  }
}

// Ensure the body is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectButton);
} else {
  injectButton();
}
