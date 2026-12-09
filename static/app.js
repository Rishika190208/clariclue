const input = document.getElementById('noticeInput');
const count = document.getElementById('charCount');
const sampleBtn = document.getElementById('sampleBtn');
const analyzeBtn = document.getElementById('analyzeBtn');
const errorBox = document.getElementById('errorBox');
const results = document.getElementById('results');
const toast = document.getElementById('toast');
const studentProfile = document.getElementById('studentProfile');
const voiceBtn = document.getElementById('voiceBtn');
const voiceStatus = document.getElementById('voiceStatus');
let mode = 'student';
let toastTimer;

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let voiceBaseText = '';

if (!SpeechRecognition) {
  voiceBtn.disabled = true;
  voiceStatus.textContent = 'Voice input is not supported in this browser. Paste or type the notice instead.';
} else {
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  voiceBtn.addEventListener('click', () => {
    if (voiceBtn.dataset.listening === 'true') {
      recognition.stop();
      return;
    }
    voiceBaseText = input.value.trim();
    recognition.lang = document.getElementById('voiceLanguage').value;
    try {
      recognition.start();
    } catch (error) {
      voiceStatus.textContent = 'Voice input could not start. Try again or paste the notice.';
    }
  });
  recognition.onstart = () => {
    voiceBtn.dataset.listening = 'true';
    voiceBtn.textContent = '■ Stop voice input';
    voiceStatus.textContent = 'Listening. Speak the notice, then stop to review the transcript.';
  };
  recognition.onresult = event => {
    const finalParts = [];
    const interimParts = [];
    for (let i = 0; i < event.results.length; i += 1) {
      const part = event.results[i][0].transcript.trim();
      if (event.results[i].isFinal) finalParts.push(part);
      else interimParts.push(part);
    }
    const finalText = finalParts.join(' ');
    input.value = [voiceBaseText, finalText].filter(Boolean).join('\n');
    input.dispatchEvent(new Event('input'));
    voiceStatus.textContent = interimParts.length
      ? 'Listening: ' + interimParts.join(' ')
      : 'Transcript captured. Stop and review it against the original notice.';
  };
  recognition.onerror = event => {
    const messages = {
      'not-allowed': 'Microphone access was blocked. Allow it in browser settings or paste the notice.',
      'no-speech': 'No speech was detected. Try again or paste the notice.',
      'network': 'The browser speech service is unavailable. Paste the notice instead.'
    };
    voiceStatus.textContent = messages[event.error] || 'Voice input stopped. Review any captured transcript.';
  };
  recognition.onend = () => {
    voiceBtn.dataset.listening = 'false';
    voiceBtn.textContent = '🎙 Start voice input';
    if (input.value.trim()) voiceStatus.textContent = 'Voice transcription ended. Review it against the original notice before analysis.';
  };
}

document.querySelectorAll('.mode-card').forEach(card => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.mode-card').forEach(item => {
      item.classList.remove('active');
      item.setAttribute('aria-pressed', 'false');
    });
    card.classList.add('active');
    card.setAttribute('aria-pressed', 'true');
    mode = card.dataset.mode;
    studentProfile.hidden = mode !== 'student';
  });
});

input.addEventListener('input', () => {
  count.textContent = input.value.length.toLocaleString() + ' / 12,000';
  errorBox.hidden = true;
});

sampleBtn.addEventListener('click', async () => {
  const response = await fetch('/api/sample');
  const data = await response.json();
  input.value = data.text;
  input.dispatchEvent(new Event('input'));
  input.focus();
  showToast('Fictional scholarship sample loaded');
});

analyzeBtn.addEventListener('click', analyzeNotice);
input.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') analyzeNotice();
});
document.getElementById('aboutBtn').addEventListener('click', () => {
  document.getElementById('howSection').scrollIntoView({ behavior: 'smooth' });
});

async function analyzeNotice() {
  errorBox.hidden = true;
  results.hidden = true;
  if (input.value.trim().length < 40) {
    errorBox.textContent = 'Add more notice text so ClariClue can check details in context.';
    errorBox.hidden = false;
    input.focus();
    return;
  }
  analyzeBtn.disabled = true;
  analyzeBtn.querySelector('span:first-child').textContent = 'Reading the notice...';
  const profile = {
    education_level: document.getElementById('profileLevel').value,
    enrolled: document.getElementById('profileEnrolled').value,
    marks: document.getElementById('profileMarks').value,
    family_income: document.getElementById('profileIncome').value
  };
  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notice: input.value,
        mode: mode,
        language: document.getElementById('outputLanguage').value,
        profile: profile
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not analyze the notice. Try again.');
    renderResults(data);
    results.hidden = false;
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    errorBox.textContent = error.message || 'Something went wrong. Please try again.';
    errorBox.hidden = false;
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.querySelector('span:first-child').textContent = 'Make it clear';
  }
}

function escapeHtml(value) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value == null ? '' : value).replace(/[&<>"']/g, char => map[char]);
}

function renderResults(data) {
  const facts = Array.isArray(data.facts) ? data.facts : [];
  const checklist = Array.isArray(data.checklist) ? data.checklist : [];
  const allSupported = facts.length > 0 && facts.every(fact => fact.supported);
  const statusText = allSupported ? 'Quotes matched' : 'Review details';
  const factData = [['Deadline', data.deadline || 'Not stated'], ['For', data.audience || 'Not stated'], ['Contact', data.contact || 'Not stated']];
  const factCards = factData.map(pair => '<div class="fact-card"><div class="fact-label">' + escapeHtml(pair[0]) + '</div><div class="fact-value">' + escapeHtml(pair[1]) + '</div></div>').join('');
  const deadlineHtml = renderDeadline(data);
  const checklistHtml = checklist.map(item => '<label class="check-row"><input type="checkbox" class="task-check"><span>' + escapeHtml(item) + '</span></label>').join('') || '<p class="result-summary">No checklist was extracted. Review the source notice.</p>';
  const evidenceHtml = facts.map(fact => {
    const supported = Boolean(fact.supported);
    const evidence = fact.evidence ? '&ldquo;' + escapeHtml(fact.evidence) + '&rdquo;' : 'No supporting quote provided.';
    return '<article class="evidence-card"><div class="evidence-head"><span class="evidence-type">' + escapeHtml(fact.kind || 'detail') + '</span><span class="evidence-state ' + (supported ? '' : 'unsupported') + '">' + (supported ? 'Quote found' : 'Needs review') + '</span></div><div class="evidence-statement">' + escapeHtml(fact.statement) + '</div><div class="quote-label">Original evidence</div><div class="evidence-quote ' + (supported ? '' : 'unsupported') + '">' + evidence + '</div></article>';
  }).join('') || '<p class="result-summary">No source quotes were returned. Treat extracted details as unverified.</p>';
  const fitHtml = data.mode === 'student' ? renderFit(data.fit) : '';
  const modeTitle = data.mode === 'student' ? 'SCHOLARBRIDGE · STUDENT MODE' : 'CLARICLUE · GENERAL MODE';
  const demoBanner = data.demo ? '<div class="demo-banner">Demo mode: this result uses the included fictional sample. Add your Gemini API key to analyze other notices with Gemini.</div>' : '';
  const cautionBanner = data.caution ? '<div class="demo-banner">' + escapeHtml(data.caution) + '</div>' : '';
  results.innerHTML = '<div class="result-top"><div><div class="result-kicker">' + modeTitle + '</div><h2 class="result-title">' + escapeHtml(data.title || 'Notice summary') + '</h2><p class="result-summary">' + escapeHtml(data.summary || '') + '</p></div><span class="status-pill ' + (allSupported ? '' : 'review') + '">' + statusText + '</span></div>' + demoBanner + cautionBanner + deadlineHtml + '<div class="result-facts">' + factCards + '</div>' + fitHtml + '<div class="result-columns"><section><h3>Your next-step checklist</h3><div class="checklist">' + checklistHtml + '</div></section><section><h3>Bilingual proof view</h3><p class="section-note">Your explanation follows your language choice. The source quote stays as written.</p><div class="evidence-list">' + evidenceHtml + '</div></section></div><div class="confirm-row"><label class="confirm-label"><input type="checkbox" id="confirmReview"><span>I reviewed the original notice and checked that the quotes support these details.</span></label><button id="confirmButton" class="confirm-button" disabled>Confirm checklist</button></div><div id="confirmedMessage" class="confirmed-message" hidden>Checklist confirmed by you. Keep the original notice for reference.</div>';
  const confirm = document.getElementById('confirmReview');
  const confirmButton = document.getElementById('confirmButton');
  confirm.addEventListener('change', () => {
    confirmButton.disabled = !confirm.checked;
    confirmButton.classList.toggle('ready', confirm.checked);
  });
  confirmButton.addEventListener('click', () => {
    confirmButton.hidden = true;
    document.getElementById('confirmedMessage').hidden = false;
    showToast('Checklist confirmed. Keep the original notice handy.');
  });
  const calendarButton = document.getElementById('calendarButton');
  if (calendarButton) calendarButton.addEventListener('click', () => downloadCalendar(data));
}

function renderDeadline(data) {
  if (!data.deadline_verified || !data.deadline_iso) {
    return '<div class="deadline-card deadline-review"><div><span class="deadline-label">DEADLINE RESCUE</span><strong>' + escapeHtml(data.deadline || 'No date found') + '</strong><small>Date needs source review before a countdown can be created.</small></div><span class="deadline-icon">◷</span></div>';
  }
  const due = new Date(data.deadline_iso + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((due - today) / 86400000);
  let message = days < 0 ? 'This deadline has passed.' : (days === 0 ? 'Deadline is today.' : days + ' days left to prepare.');
  return '<div class="deadline-card"><div><span class="deadline-label">DEADLINE RESCUE · QUOTE MATCHED</span><strong>' + escapeHtml(data.deadline) + '</strong><small>' + message + ' Check the original notice before acting.</small></div><div class="deadline-action"><span class="days-chip">' + (days < 0 ? 'PAST' : days === 0 ? 'TODAY' : days + ' DAYS') + '</span><button id="calendarButton" class="calendar-button">Add reminder</button></div></div>';
}

function renderFit(fit) {
  if (!fit || !Array.isArray(fit.criteria) || fit.criteria.length === 0) {
    return '<section class="fit-section"><div class="fit-heading"><div><span class="deadline-label">SCHOLARSHIP FIT MAP</span><h3>No structured eligibility criteria found</h3><p class="section-note">Check the notice manually. ClariClue will not guess eligibility rules.</p></div></div></section>';
  }
  const labels = { match: 'Matches entered info', not_match: 'Does not match', need_info: 'Need more information', review: 'Needs review' };
  const rows = fit.criteria.map(item => {
    const state = item.supported ? (labels[item.status] || labels.review) : labels.review;
    const cls = item.status === 'match' && item.supported ? 'fit-match' : item.status === 'not_match' && item.supported ? 'fit-no' : 'fit-unknown';
    return '<div class="fit-row"><div><strong>' + escapeHtml(item.label || 'Requirement') + '</strong><small>' + escapeHtml(item.evidence ? 'Notice: “' + item.evidence + '”' : 'No supporting quote found.') + '</small></div><span class="fit-state ' + cls + '">' + escapeHtml(state) + '</span></div>';
  }).join('');
  const missing = fit.criteria.filter(item => item.status === 'need_info').map(item => item.label);
  const missingHtml = missing.length ? '<div class="missing-info"><strong>Missing info finder</strong><span>Provide or check: ' + missing.map(escapeHtml).join('; ') + '.</span></div>' : '<div class="missing-info"><strong>Missing info finder</strong><span>No required profile fields are missing. Check all requirements against your records and the original notice.</span></div>';
  const counts = fit.counts || {};
  const summary = (counts.match || 0) + ' match · ' + (counts.not_match || 0) + ' do not match · ' + (counts.need_info || 0) + ' need info';
  return '<section class="fit-section"><div class="fit-heading"><div><span class="deadline-label">SCHOLARSHIP FIT MAP</span><h3>Compare your details with the notice</h3><p class="section-note">' + escapeHtml(summary) + '</p></div><span class="fit-disclaimer">Not an eligibility decision</span></div><div class="fit-list">' + rows + '</div>' + missingHtml + '</section>';
}

function downloadCalendar(data) {
  const start = data.deadline_iso.replaceAll('-', '');
  const endDate = new Date(data.deadline_iso + 'T00:00:00');
  endDate.setDate(endDate.getDate() + 1);
  const end = endDate.getFullYear().toString() + String(endDate.getMonth() + 1).padStart(2, '0') + String(endDate.getDate()).padStart(2, '0');
  const title = String(data.title || 'ClariClue deadline').replace(/[\r\n\\,;]/g, ' ');
  const ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//ClariClue//Deadline Rescue//EN\r\nBEGIN:VEVENT\r\nUID:' + Date.now() + '@clariclue\r\nDTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '') + '\r\nDTSTART;VALUE=DATE:' + start + '\r\nDTEND;VALUE=DATE:' + end + '\r\nSUMMARY:' + title + '\r\nDESCRIPTION:Confirm the date with the original notice.\\nClariClue reminder.\r\nBEGIN:VALARM\r\nTRIGGER:-P1D\r\nACTION:DISPLAY\r\nDESCRIPTION:ClariClue deadline is tomorrow. Check the original notice.\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR';
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'clariclue-deadline.ics';
  link.click();
  URL.revokeObjectURL(url);
  showToast('Calendar reminder downloaded');
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
