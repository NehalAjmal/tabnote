// TabNote - Floating AI Save Button

function injectTabNoteButton() {
  if (document.getElementById('tabnote-auto-save-container')) return;

  const container = document.createElement('div');
  container.id = 'tabnote-auto-save-container';

  // SVG gradient definition for icon coloring
  const gradDef = `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="tabnote-grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#a855f7"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs></svg>`;

  const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="url(#tabnote-grad)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`;

  const checkSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;

  const xSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;

  const button = document.createElement('button');
  button.id = 'tabnote-auto-save-btn';
  button.innerHTML = `
    ${gradDef}
    <span class="tabnote-spinner"></span>
    <span class="tabnote-icon">${iconSvg}</span>
    <span class="tabnote-text">save</span>
  `;

  const textSpan = button.querySelector('.tabnote-text');

  button.addEventListener('click', () => {
    if (button.classList.contains('tabnote-loading') || button.classList.contains('tabnote-success')) return;

    button.classList.add('tabnote-loading');
    textSpan.textContent = 'saving...';

    const contentSnippet = document.body.innerText.substring(0, 500);

    chrome.runtime.sendMessage({
      action: 'autoSaveTab',
      data: {
        url: window.location.href,
        title: document.title,
        content_snippet: contentSnippet
      }
    }, (response) => {
      button.classList.remove('tabnote-loading');

      if (response && response.success) {
        button.classList.add('tabnote-success');
        button.querySelector('.tabnote-icon').style.display = 'inline-flex';
        button.querySelector('.tabnote-icon').innerHTML = checkSvg;
        textSpan.textContent = 'saved';

        setTimeout(() => {
          let c = document.getElementById('tabnote-auto-save-container');
          if (c) {
            c.style.opacity = '0';
            c.style.transition = 'opacity 0.4s';
            setTimeout(() => c.remove(), 400);
          }
        }, 1500);
      } else {
        button.classList.add('tabnote-error');
        button.querySelector('.tabnote-icon').style.display = 'inline-flex';
        button.querySelector('.tabnote-icon').innerHTML = xSvg;
        textSpan.textContent = 'error';
        setTimeout(() => {
          button.classList.remove('tabnote-error');
          button.querySelector('.tabnote-icon').innerHTML = iconSvg;
          textSpan.textContent = 'save';
        }, 2000);
      }
    });
  });

  container.appendChild(button);
  document.body.appendChild(container);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectTabNoteButton);
} else {
  injectTabNoteButton();
}
