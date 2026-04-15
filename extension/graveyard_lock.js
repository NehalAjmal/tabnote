/**
 * Graveyard PIN Lock System
 *
 * - First visit:  user sets a 4-digit PIN (+ confirm).
 * - Return visits: user must enter the PIN to unlock.
 * - PIN is hashed with SHA-256 before storage so it can't be read
 *   from chrome.storage.local in plain text.
 * - After unlock the lock screen fades away and graveyard.js loads data.
 */

const STORAGE_KEY = 'tabnote_graveyard_pin_hash';

// ── Helpers ──────────────────────────────────────────────────────────

async function hashPin(pin) {
  const data = new TextEncoder().encode(pin + '_tabnote_salt_2026');
  const buf  = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function getPin(inputs) {
  return Array.from(inputs).map(i => i.value).join('');
}

function clearInputs(inputs) {
  inputs.forEach(i => { i.value = ''; i.classList.remove('error', 'success'); });
  if (inputs[0]) inputs[0].focus();
}

function showError(msg) {
  document.getElementById('lockError').textContent = msg;
}

function flashError(inputs) {
  inputs.forEach(i => { i.classList.add('error'); });
  setTimeout(() => { inputs.forEach(i => i.classList.remove('error')); }, 500);
}

function flashSuccess(inputs) {
  inputs.forEach(i => { i.classList.add('success'); });
}

// ── PIN Input UX (auto-advance, backspace, paste) ────────────────────

function wireUpPinInputs(inputs) {
  inputs.forEach((input, idx) => {
    input.addEventListener('input', () => {
      // Only allow digits
      input.value = input.value.replace(/\D/g, '');
      if (input.value && idx < inputs.length - 1) {
        inputs[idx + 1].focus();
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !input.value && idx > 0) {
        inputs[idx - 1].focus();
        inputs[idx - 1].value = '';
      }
      if (e.key === 'Enter') {
        document.getElementById('lockBtn').click();
      }
    });

    // Handle paste of full PIN
    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '');
      for (let i = 0; i < inputs.length && i < pasted.length; i++) {
        inputs[i].value = pasted[i];
      }
      const lastIdx = Math.min(pasted.length, inputs.length) - 1;
      if (lastIdx >= 0) inputs[lastIdx].focus();
    });
  });
}

// ── Unlock animation ─────────────────────────────────────────────────

function unlock() {
  const lockScreen = document.getElementById('lockScreen');
  const mainContent = document.getElementById('mainContent');

  lockScreen.classList.add('unlocked');
  setTimeout(() => {
    lockScreen.style.display = 'none';
    mainContent.classList.add('visible');
    // Trigger graveyard data load
    if (typeof loadGraveyard === 'function') loadGraveyard();
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }, 500);
}

// ── Boot ──────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {
  const pinInputs     = document.querySelectorAll('.pin-digit:not(.pin-confirm)');
  const confirmInputs = document.querySelectorAll('.pin-confirm');
  const lockBtn       = document.getElementById('lockBtn');
  const confirmGroup  = document.getElementById('confirmGroup');
  const lockTitle     = document.getElementById('lockTitle');
  const lockSubtitle  = document.getElementById('lockSubtitle');

  wireUpPinInputs(pinInputs);
  wireUpPinInputs(confirmInputs);

  // Check if PIN already exists
  const stored = await new Promise(r => chrome.storage.local.get([STORAGE_KEY], r));
  const hasPin = !!stored[STORAGE_KEY];

  if (hasPin) {
    // ── Unlock mode ──
    lockTitle.textContent     = 'Sealed Archive';
    lockSubtitle.textContent  = 'Enter your 4-digit PIN to unseal';
    lockBtn.textContent       = 'Unlock';
    confirmGroup.style.display = 'none';

    lockBtn.addEventListener('click', async () => {
      const pin = getPin(pinInputs);
      if (pin.length < 4) { showError('Enter all 4 digits'); flashError(pinInputs); return; }

      const hash = await hashPin(pin);
      if (hash === stored[STORAGE_KEY]) {
        showError('');
        flashSuccess(pinInputs);
        setTimeout(unlock, 300);
      } else {
        showError('Wrong PIN. Try again.');
        flashError(pinInputs);
        clearInputs(pinInputs);
      }
    });
  } else {
    // ── Set PIN mode ──
    lockTitle.textContent     = 'Create a Seal';
    lockSubtitle.textContent  = 'Choose a 4-digit PIN to protect your graveyard';
    lockBtn.textContent       = 'Set PIN & Lock';
    confirmGroup.style.display = 'block';

    lockBtn.addEventListener('click', async () => {
      const pin     = getPin(pinInputs);
      const confirm = getPin(confirmInputs);

      if (pin.length < 4)     { showError('Enter all 4 digits'); flashError(pinInputs); return; }
      if (confirm.length < 4) { showError('Confirm all 4 digits'); flashError(confirmInputs); return; }
      if (pin !== confirm)    { showError('PINs do not match'); flashError(confirmInputs); clearInputs(confirmInputs); return; }

      const hash = await hashPin(pin);
      await new Promise(r => chrome.storage.local.set({ [STORAGE_KEY]: hash }, r));
      showError('');
      flashSuccess(pinInputs);
      flashSuccess(confirmInputs);
      setTimeout(unlock, 400);
    });
  }

  // Auto-focus first input
  pinInputs[0].focus();
});
