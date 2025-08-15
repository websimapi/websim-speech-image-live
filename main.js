/* ...existing code... */
const toggleBtn = document.getElementById('toggleBtn');
const transcriptEl = document.getElementById('transcript');
const hintEl = document.getElementById('hint');
const aiImage = document.getElementById('aiImage');
const overlay = document.getElementById('overlay');
const spinner = document.getElementById('spinner');
const sizeSelect = document.getElementById('sizeSelect');

let recognizing = false;
let recognition = null;
let lastPrompt = '';

function supportsSpeech() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

function createRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const r = new SR();
  r.lang = 'en-US';
  r.interimResults = true;
  r.maxAlternatives = 1;
  r.continuous = true;
  return r;
}

async function generateImageFromPrompt(prompt, size) {
  try {
    spinner.classList.remove('hidden');
    // use global websim.imageGen (provided in the environment)
    const width = parseInt(size, 10);
    const height = Math.round(width * 3/4); // keep 4:3-ish
    const result = await websim.imageGen({
      prompt,
      width,
      height,
      // no transparent backgrounds by default
    });
    if (result && result.url) {
      aiImage.src = result.url;
      aiImage.classList.remove('hidden');
      overlay.classList.add('hidden');
      // small entrance animation
      aiImage.style.opacity = 0;
      aiImage.style.transform = 'scale(1.02)';
      requestAnimationFrame(() => {
        aiImage.style.transition = 'opacity .45s ease, transform .45s ease';
        aiImage.style.opacity = 1;
        aiImage.style.transform = 'scale(1)';
      });
    }
  } catch (err) {
    console.error('image generation error', err);
    transcriptEl.textContent = 'Error generating image';
  } finally {
    spinner.classList.add('hidden');
  }
}

function onResult(e) {
  let interim = '';
  let final = '';
  for (let i = e.resultIndex; i < e.results.length; ++i) {
    const res = e.results[i];
    const text = (res[0] && res[0].transcript) ? res[0].transcript : '';
    if (res.isFinal) final += (final ? ' ' : '') + text;
    else interim += (interim ? ' ' : '') + text;
  }
  const display = final || interim || '...listening...';
  transcriptEl.textContent = display;
  overlay.classList.remove('hidden'); // ensure transcript overlay is visible while receiving results
  // save latest recognized text (interim or final) so we can show it after stopping
  lastPrompt = (final || interim).trim();
  // when a final result appears, generate an image
  if (final && final.trim().length > 0) {
    const prompt = final.trim();
    lastPrompt = prompt;
    // small debounce to avoid spamming on multi-final results
    setTimeout(() => {
      generateImageFromPrompt(prompt, sizeSelect.value);
    }, 250);
  }
}

function startListening() {
  if (!supportsSpeech()) {
    transcriptEl.textContent = 'Speech Recognition not supported in this browser.';
    return;
  }
  recognition = createRecognition();
  if (!recognition) {
    transcriptEl.textContent = 'Speech Recognition not available.';
    return;
  }
  recognition.onresult = onResult;
  recognition.onstart = () => {
    recognizing = true;
    toggleBtn.textContent = 'Stop listening';
    overlay.classList.remove('hidden');
    transcriptEl.textContent = 'Listening…';
  };
  recognition.onend = () => {
    recognizing = false;
    toggleBtn.textContent = 'Start listening';
    toggleBtn.disabled = false;
  };
  recognition.onerror = (ev) => {
    console.warn('recognition error', ev);
    transcriptEl.textContent = 'Microphone error or permission denied.';
    recognizing = false;
    toggleBtn.textContent = 'Start listening';
  };
  recognition.start();
}

function stopListening() {
  if (recognition) {
    recognition.stop();
    recognition = null;
  }
  recognizing = false;
  toggleBtn.textContent = 'Start listening';
  // if we have any last recognized text, show it; otherwise show a compact stopped hint
  if (lastPrompt && lastPrompt.length > 0) {
    transcriptEl.textContent = lastPrompt;
  } else {
    transcriptEl.textContent = 'Stopped.';
  }
  overlay.classList.remove('hidden');
}

toggleBtn.addEventListener('click', async () => {
  if (!recognizing) {
    // request mic permission proactively for better UX
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      transcriptEl.textContent = 'Microphone access required.';
      return;
    }
    startListening();
  } else {
    stopListening();
  }
});

// allow clicking the image to return to overlay
aiImage.addEventListener('click', () => {
  aiImage.classList.add('hidden');
  overlay.classList.remove('hidden');
});

// initial hint
document.addEventListener('DOMContentLoaded', () => {
  overlay.classList.remove('hidden');
  spinner.classList.add('hidden');
});
/* ...existing code... */