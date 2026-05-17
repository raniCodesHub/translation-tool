// ─── DOM Elements ─────────────────────────────────────────
const sourceLang    = document.getElementById('sourceLang');
const targetLang    = document.getElementById('targetLang');
const inputText     = document.getElementById('inputText');
const outputText    = document.getElementById('outputText');
const translateBtn  = document.getElementById('translateBtn');
const btnText       = document.getElementById('btnText');
const btnLoader     = document.getElementById('btnLoader');
const copyBtn       = document.getElementById('copyBtn');
const speakBtn      = document.getElementById('speakBtn');
const clearBtn      = document.getElementById('clearBtn');
const swapBtn       = document.getElementById('swapBtn');
const charCount     = document.getElementById('charCount');
const toast         = document.getElementById('toast');

// ─── Character Counter ─────────────────────────────────────
inputText.addEventListener('input', () => {
  charCount.textContent = inputText.value.length;
});

// ─── Swap Languages ────────────────────────────────────────
swapBtn.addEventListener('click', () => {
  const tempLang = sourceLang.value;
  sourceLang.value = targetLang.value;
  targetLang.value = tempLang;

  // Also swap text content if translation exists
  const outContent = outputText.textContent.trim();
  if (outputText.classList.contains('has-result') && outContent) {
    const tempText = inputText.value;
    inputText.value = outContent;
    outputText.textContent = tempText || 'Your translation will appear here…';
    if (!tempText) outputText.classList.remove('has-result');
    charCount.textContent = inputText.value.length;
  }
});

// ─── Translate Function ────────────────────────────────────
async function translateText() {
  const text = inputText.value.trim();

  if (!text) {
    showToast('⚠️ Please enter some text first!');
    return;
  }

  if (sourceLang.value === targetLang.value) {
    showToast('⚠️ Source and target languages are the same!');
    return;
  }

  // Set loading state
  setLoading(true);

  try {
    const langPair = `${sourceLang.value}|${targetLang.value}`;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langPair}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    // MyMemory returns responseStatus 200 on success
    if (data.responseStatus === 200) {
      const translated = data.responseData.translatedText;
      outputText.textContent = translated;
      outputText.classList.add('has-result');
    } else {
      throw new Error(data.responseDetails || 'Translation failed');
    }

  } catch (error) {
    console.error('Translation error:', error);
    outputText.textContent = '❌ Translation failed. Please check your connection and try again.';
    outputText.classList.remove('has-result');
  } finally {
    setLoading(false);
  }
}

// ─── Translate on Button Click ─────────────────────────────
translateBtn.addEventListener('click', translateText);

// ─── Translate on Ctrl+Enter ───────────────────────────────
inputText.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    translateText();
  }
});

// ─── Copy Translation ──────────────────────────────────────
copyBtn.addEventListener('click', () => {
  const text = outputText.textContent.trim();
  if (!outputText.classList.contains('has-result') || !text) {
    showToast('⚠️ Nothing to copy yet!');
    return;
  }

  navigator.clipboard.writeText(text)
    .then(() => showToast('✅ Copied to clipboard!'))
    .catch(() => {
      // Fallback for older browsers
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      showToast('✅ Copied to clipboard!');
    });
});

// ─── Text to Speech ────────────────────────────────────────
speakBtn.addEventListener('click', () => {
  const text = outputText.textContent.trim();
  if (!outputText.classList.contains('has-result') || !text) {
    showToast('⚠️ Nothing to speak yet!');
    return;
  }

  if (!('speechSynthesis' in window)) {
    showToast('❌ Text-to-speech not supported in this browser.');
    return;
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = targetLang.value;
  utterance.rate = 0.9;
  utterance.pitch = 1;

  speakBtn.textContent = '⏹ Stop';
  utterance.onend = () => { speakBtn.textContent = '🔊 Speak'; };
  utterance.onerror = () => { speakBtn.textContent = '🔊 Speak'; };

  // If already speaking, stop it
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    speakBtn.textContent = '🔊 Speak';
    return;
  }

  window.speechSynthesis.speak(utterance);
});

// ─── Clear All ─────────────────────────────────────────────
clearBtn.addEventListener('click', () => {
  inputText.value = '';
  outputText.textContent = 'Your translation will appear here…';
  outputText.classList.remove('has-result');
  charCount.textContent = '0';
  window.speechSynthesis?.cancel();
  speakBtn.textContent = '🔊 Speak';
});

// ─── Helpers ───────────────────────────────────────────────
function setLoading(isLoading) {
  translateBtn.disabled = isLoading;
  btnText.textContent = isLoading ? 'Translating…' : 'Translate';
  btnLoader.classList.toggle('hidden', !isLoading);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.remove('hidden');
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.classList.add('hidden'), 400);
  }, 2500);
}