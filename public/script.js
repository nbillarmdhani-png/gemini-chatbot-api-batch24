// ─── Element References ───────────────────────────────────────────────────────
const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// ─── Conversation History ─────────────────────────────────────────────────────
// Keeps the full conversation so every request sends context to the backend.
const conversationHistory = [];

// ─── Submit Handler ───────────────────────────────────────────────────────────
form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // 1. Display user message and clear input
  appendMessage('user', userMessage);
  input.value = '';
  setInputEnabled(false);

  // 2. Add user turn to history
  conversationHistory.push({ role: 'user', text: userMessage });

  // ─── Quick Reply Rules (tanpa hit ke API) ────────────────────────────────
  // Setiap rule punya: match(msg) → boolean, reply → string
  const quickReplyRules = [
    {
      // Rule 1: Customer bilang "halo" (exact, case-insensitive)
      match: (msg) => msg.toLowerCase().trim() === 'halo',
      reply: 'ada yang mau di pesan?',
    },
    {
      // Rule 2: Customer menyebut ingin pesan kue
      match: (msg) => /mau\s+pesan\s+cake|pesan\s+kue|order\s+cake/i.test(msg),
      reply: 'Boleh banget! Silahkan, mau bentuk, ukuran dan rasa apa? Boleh request yaa 😊',
    },
    {
      // Rule 3: Customer menyebutkan detail pesanan (bentuk / ukuran / rasa)
      match: (msg) => /bentuk|ukuran|rasa/i.test(msg),
      reply: 'Okaay noted kak! Ditunggu ya, pesanannya segera kami proses 🎂',
    },
  ];

  const matched = quickReplyRules.find((rule) => rule.match(userMessage));
  if (matched) {
    appendMessage('bot', matched.reply);
    conversationHistory.push({ role: 'model', text: matched.reply });
    setInputEnabled(true);
    input.focus();
    return;
  }
  // ─────────────────────────────────────────────────────────────────────────


  // 3. Show temporary "Thinking..." bot message
  const thinkingEl = appendMessage('bot', 'Thinking...');
  thinkingEl.classList.add('thinking');

  try {
    // 4. POST to /api/chat with full conversation history
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversation: conversationHistory }),
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    // 5. Replace "Thinking..." with the real reply
    if (data.result) {
      updateMessage(thinkingEl, data.result);
      thinkingEl.classList.remove('thinking');

      // Save model reply to history for future context
      conversationHistory.push({ role: 'model', text: data.result });
    } else {
      updateMessage(thinkingEl, 'Sorry, no response received.');
      thinkingEl.classList.remove('thinking');
    }
  } catch (error) {
    console.error('Chat error:', error);
    updateMessage(thinkingEl, 'Failed to get response from server.');
    thinkingEl.classList.remove('thinking');
  } finally {
    // Re-enable input regardless of success or failure
    setInputEnabled(true);
    input.focus();
  }
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Creates and appends a message bubble to the chat box.
 * @param {'user'|'bot'} sender
 * @param {string} text
 * @returns {HTMLElement} the created message element
 */
function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  msg.textContent = text;
  chatBox.appendChild(msg);
  scrollToBottom();
  return msg;
}

/**
 * Updates the text content of an existing message element.
 * @param {HTMLElement} el
 * @param {string} text
 */
function updateMessage(el, text) {
  el.textContent = text;
  scrollToBottom();
}

/**
 * Enables or disables the form controls to prevent duplicate submissions.
 * @param {boolean} enabled
 */
function setInputEnabled(enabled) {
  input.disabled = !enabled;
  form.querySelector('button[type="submit"]').disabled = !enabled;
}

/**
 * Scrolls the chat box to the latest message.
 */
function scrollToBottom() {
  chatBox.scrollTop = chatBox.scrollHeight;
}
