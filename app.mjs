import {moves, schedule, readData, score, calendar, reviewDate, dayNumber} from './plan.mjs';
import {playLoop, stopLoop} from './motion.mjs';

const $ = id => document.getElementById(id);
const key = 'bodycoach-v1';
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const formatDate = date => new Date(date).toLocaleDateString('de-DE');
const time = seconds => Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0');
let data, raw, blocked = false;
let phase = 'home', plan, index, remaining, deadline, paused = false;
let recording, pending, micTimeout, reminder, promptTimer, generation = 0, calendarUrl;
let lastDay, frame, lastTick;
function message(id, text) { $(id).textContent = text; }
function row(parent, name, value) {
  const item = document.createElement('li');
  item.textContent = name;
  const detail = document.createElement('b');
  detail.textContent = value;
  item.append(detail);
  $(parent).append(item);
}
function save() {
  if (blocked) return false;
  try {
    if (localStorage.getItem(key) !== raw) {
      message('error', 'Daten in anderem Fenster geändert. Bitte neu laden.');
      return false;
    }
    const next = JSON.stringify(data);
    localStorage.setItem(key, next);
    raw = next;
    message('error', '');
    return true;
  } catch {
    message('error', 'Speicherung fehlgeschlagen. Speicherplatz und Safari-Einstellungen prüfen.');
    return false;
  }
}
try {
  raw = localStorage.getItem(key);
  data = readData(raw, Date.now());
  message('error', '');
  if (!raw) save();
} catch {
  blocked = true;
  data = readData(null, Date.now());
  message('error', 'Speicher nicht lesbar. Vorhandene Daten bleiben erhalten. Nur temporäre Nutzung möglich.');
}

function history() {
  const logs = data.logs;
  const average = logs.length ? (logs.reduce((sum, log) => sum + log.rating, 0)/logs.length).toFixed(1) : '–';
  const minutes = Math.round(logs.reduce((sum, log) => sum + (Number.isFinite(log.active) ? log.active : 0), 0)/60);
  message('stats', logs.length + (logs.length === 1 ? ' Einheit · ' : ' Einheiten · ') + minutes + ' erfasste aktive Min. · Ø ' + average + '/10');
  const results = [];
  for (const [field, unit] of [['weight','kg'], ['waist','cm']]) {
    const values = data.measure.map(entry => entry[field]).filter(Number.isFinite);
    if (values.length) results.push(values[0] + ' → ' + values[values.length-1] + ' ' + unit);
  }
  const due = dayNumber(new Date()) >= dayNumber(reviewDate(data.start));
  message('report', (due ? 'Sechsmonatsauswertung · ' + logs.filter(log => log.strength).length + ' Krafteinheiten · ' : '') +
    (results.join(' · ') || 'Noch keine Messwerte'));
  message('history','');
  for (const entry of [...logs,...data.measure].sort((a,b) => Date.parse(b.date)-Date.parse(a.date))) {
    const detail = entry.rating ? (entry.strength ? 'Kraft' : 'Bewegung') + ' · ' + entry.rating + '/10'
      : [entry.weight && entry.weight + ' kg',entry.waist && entry.waist + ' cm'].filter(Boolean).join(' · ');
    row('history',formatDate(entry.date),detail);
  }
}
function refresh() {
  const now = new Date();
  lastDay = dayNumber(now);
  const cleared = $('clear').checked, pain = $('pain').checked;
  plan = schedule(data,now,cleared,pain);
  message('today', now.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'}));
  message('title',plan.title);
  message('week','Woche ' + plan.week + ' / 26');
  $('progress').value = plan.week;
  message('days','');
  ['Mo','Di','Mi','Do','Fr','Sa','So'].forEach((day,i) => {
    const cell = document.createElement('span');
    const rest = i === 3 || i === 6;
    cell.textContent = day + ' ' + (rest ? 'Ruhe' : cleared && [0,2,4].includes(i) ? 'Kraft' : 'Leicht');
    if ((now.getDay()+6)%7 === i) cell.setAttribute('aria-current','date');
    $('days').append(cell);
  });
  message('plan','');
  for (const [move, length] of plan.items) row('plan',moves[move][0],time(length));
  message('summary',plan.seconds ? time(plan.seconds + 3 * plan.items.length) + ' Min. inkl. 3 s Vorlauf je Übung und 60 s Pause je Wechsel, zzgl. Wartezeit · 2 × 2 m freie Fläche' + (plan.strength ? ' und stabile Wand' : '') : '');
  $('start').disabled = !plan.items.length;
  message('reason', plan.items.length ? '' : pain ? 'Start gesperrt, weil Beschwerden angegeben sind. Heute nur schmerzfreie Alltagsbewegung.' :
    plan.title === 'Regeneration' ? 'Heute ist ein Ruhetag. Keine Trainingseinheit geplant.' : 'Programm beendet. Sieh dir deinen Fortschritt an.');
  history();
  if (calendarUrl) URL.revokeObjectURL(calendarUrl);
  const ics = calendar(data.start,now);
  $('calendar').hidden = !ics.includes('BEGIN:VEVENT');
  calendarUrl = URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));
  $('calendar').href = calendarUrl;
}
$('pain').onchange = $('clear').onchange = refresh;
$('measure').onsubmit = event => {
  event.preventDefault();
  const weight = $('weight').valueAsNumber || null, waist = $('waist').valueAsNumber || null;
  if (!weight && !waist) return message('feedback','Bitte mindestens einen Wert eingeben.');
  data.measure.push({date:new Date().toISOString(),weight,waist});
  if (!save()) {
    data.measure.pop();
    return message('feedback','Messung nicht gespeichert.');
  }
  $('measure').reset();
  history();
  message('feedback','Messwerte gespeichert.');
};
$('erase').onclick = () => {
  if (!confirm('Alle Messungen und Trainingsdaten in diesem Browser unwiderruflich löschen?')) return;
  try { localStorage.removeItem(key); location.reload(); }
  catch { message('error','Löschen nicht möglich.'); }
};
if (!Recognition) {
  $('voice').disabled = true;
  message('privacy','Spracherkennung hier nicht verfügbar. Bitte Weiter und die Bewertung antippen.');
}

const cues = {
  walk: [0, 0.911], heel: [1.161, 0.825], roll: [2.235, 1.03], push: [3.516, 0.929],
  rest: [4.695, 1.499], wait: [6.444, 3.717], remind: [10.411, 1.876],
  rating: [12.537, 3.52], preview: [16.307, 2.839]
};
let context, decoded, source;
function unlockVoice() {
  try {
    context ??= new AudioContext();
    context.resume().catch(() => {});
    decoded ??= fetch('./trainer.mp3').then(response => response.arrayBuffer())
      .then(bytes => context.decodeAudioData(bytes)).catch(() => null);
  } catch { /* Safari can fall back to speech synthesis. */ }
}
$('preview').onclick = () => {
  cancelAudio();
  unlockVoice();
  speak('preview','So klingt dein Training. Wir beginnen in drei Sekunden.');
};

async function speak(cue, text, after) {
  const token = generation;
  let done = false;
  function complete() {
    if (done || token !== generation) return;
    done = true;
    clearTimeout(promptTimer);
    if (after) after();
  }
  try {
    if (!$('sound').checked && cue !== 'preview') return complete();
    const buffer = await decoded;
    if (token !== generation) return;
    if (buffer && context.state === 'running') {
      const [offset,length] = cues[cue];
      source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.onended = complete;
      source.start(0,offset,length);
      return;
    }
    if (!window.speechSynthesis) return complete();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = 'de-DE';
    speech.pitch = 0.87;
    speech.rate = 0.95;
    const male = window.speechSynthesis.getVoices?.().find(voice =>
      /^de/i.test(voice.lang) && /markus|yannick|martin|stefan|hans/i.test(voice.name));
    if (male) speech.voice = male;
    speech.onend = speech.onerror = complete;
    if (after) promptTimer = setTimeout(() => {
      try { window.speechSynthesis.cancel(); } catch {}
      complete();
    }, 10000);
    window.speechSynthesis.speak(speech);
  } catch { complete(); }
}
function cancelAudio() {
  generation++;
  if (source) {
    source.onended = null;
    source.stop();
    source = null;
  }
  clearTimeout(promptTimer);
  clearTimeout(reminder);
  try { window.speechSynthesis?.cancel(); } catch {}
}
function stopMic(next) {
  if (!recording) return next();
  if (pending) return;
  pending = next;
  message('status','Mikrofon wird beendet …');
  micTimeout = setTimeout(() => {
    if (pending) message('status','Mikrofonende nicht bestätigt. Bitte die App neu laden.');
  }, 5000);
  try { recording.abort(); } catch { message('status','Mikrofon blockiert. Bitte neu laden.'); }
}
function listen() {
  if (document.hidden || recording || !$('voice').checked || !Recognition ||
      !['wait','rating'].includes(phase)) return;
  const token = generation;
  try {
    const mic = new Recognition();
    mic.lang = 'de-DE';
    mic.continuous = phase === 'wait';
    mic.interimResults = false;
    mic.onresult = event => {
      if (mic !== recording || token !== generation || pending || document.hidden) return;
      const word = event.results[event.resultIndex || 0][0].transcript.trim().toLowerCase().replace(/[.!?]+$/, '');
      if (phase === 'wait' && word === 'weiter') advance();
      else if (phase === 'rating' && score(word)) rate(score(word));
    };
    mic.onerror = () => {
      if (mic === recording && !pending) message('status','Sprache nicht erkannt. Bitte tippen.');
    };
    mic.onend = () => {
      if (mic !== recording) return;
      clearTimeout(micTimeout);
      recording = null;
      const next = pending;
      pending = null;
      if (next) next();
      else message('status','Mikrofon aus · erneut starten oder tippen');
    };
    recording = mic;
    mic.start();
    message('status','Mikrofon aktiv');
  } catch {
    recording = null;
    message('status','Mikrofon nicht verfügbar. Bitte tippen.');
  }
}
function transition(next) {
  if (pending) return;
  cancelAudio();
  stopMic(next);
}
function show(next) {
  phase = next;
  paused = false;
  const timed = ['prepare','exercise','rest'].includes(phase);
  $('figure').hidden = !['prepare','exercise'].includes(phase);
  if ($('figure').hidden) stopLoop($('figure'));
  $('clock').hidden = $('pause').hidden = !timed;
  $('next').hidden = phase !== 'wait';
  $('scores').hidden = phase !== 'rating';
  $('mic').hidden = timed || !$('voice').checked;
  message('pause','Pause');
  message('stop',phase === 'rating' ? 'Ohne Bewertung verlassen' : 'Training beenden');
  message('status','Mikrofon aus');
  message('step','Übung ' + (index+1) + ' / ' + plan.items.length);
}
function timed(next) {
  show(next);
  const exercise = next !== 'rest';
  const [move, duration] = plan.items[index];
  const title = exercise ? moves[move][0] : 'Pause';
  message('exercise',title);
  message('hint',exercise ? moves[move][1] : 'Danach · ' + moves[plan.items[index+1][0]][0]);
  remaining = (next === 'prepare' ? 3 : exercise ? duration : 60)*1000;
  if (next === 'prepare') message('step','Bereit machen · Übung ' + (index+1) + ' / ' + plan.items.length);
  deadline = performance.now() + remaining;
  lastTick = remaining/1000;
  message('clock',time(lastTick));
  if (next === 'prepare') playLoop($('figure'),move);
  if (document.hidden) return pause();
  if (next === 'prepare') speak(move,title);
  if (next === 'rest') speak('rest','Jetzt hast du eine Minute Pause.');
  frame = requestAnimationFrame(tick);
}
function tick() {
  if (paused || !['prepare','exercise','rest'].includes(phase)) return;
  const now = performance.now();
  remaining = Math.max(0,deadline-now);
  const seconds = Math.ceil(remaining/1000);
  if (seconds !== lastTick) message('clock',time(seconds));
  lastTick = seconds;
  if (!remaining) {
    cancelAudio();
    if (phase === 'prepare') return timed('exercise');
    if (phase === 'rest') return promptUser('wait');
    if (index === plan.items.length-1) return promptUser('rating');
    return timed('rest');
  }

  frame = requestAnimationFrame(tick);
}
function promptUser(next) {
  show(next);
  const wait = next === 'wait';
  message('exercise',wait ? 'Bereit?' : 'Wie anstrengend war es?');
  message('hint',wait ? 'Weiter sagen oder antippen' : '1 = sehr leicht · 10 = maximal');
  speak(wait ? 'wait' : 'rating',wait ? 'Pause vorbei. Sage Weiter, wenn du bereit bist.' : 'Bewerte die Anstrengung von eins bis zehn.',listen);
  if (wait) reminder = setTimeout(() => {
    if (phase !== 'wait' || document.hidden || pending) return;
    if (!recording) speak('remind','Sage Weiter, wenn du bereit bist.',listen);
    else message('hint','Bereit für die nächste Übung? Sage Weiter oder tippe.');
  },60000);
}
function pause() {
  if (!['prepare','exercise','rest'].includes(phase)) return;
  if (!paused) {
    remaining = Math.max(0, deadline-performance.now());
    paused = true;
    stopLoop($('figure'));
    cancelAnimationFrame(frame);
    cancelAudio();
  } else {
    paused = false;
    if (phase !== 'rest') playLoop($('figure'),plan.items[index][0]);
    deadline = performance.now()+remaining;
    frame = requestAnimationFrame(tick);
  }
  message('pause',paused ? 'Fortsetzen' : 'Pause');
}
function advance() {
  if (phase !== 'wait') return;
  transition(() => { index++; timed('prepare'); });
}
function home() {
  stopLoop($('figure'));
  cancelAnimationFrame(frame);
  phase = 'home';
  $('home').hidden = false;
  $('session').hidden = true;
  refresh();
  window.scrollTo(0,0);
}
function rate(rating) {
  if (phase !== 'rating') return;
  transition(() => {
    data.logs.push({date:new Date().toISOString(),rating,strength:plan.strength,
      level:plan.level,active:plan.seconds-60*(plan.items.length-1)});
    const saved = save();
    home();
    message('feedback',saved ? 'Training gespeichert · ' + rating + '/10' : 'Training nur in dieser Sitzung erfasst.');
    if (saved) message('reason','Training gespeichert · ' + rating + '/10');
  });
}
$('start').onclick = () => {
  if (phase !== 'home') return;
  refresh();
  if (!plan.items.length) return;
  cancelAudio();
  if ($('sound').checked) unlockVoice();
  index = 0;
  $('home').hidden = true;
  $('session').hidden = false;
  timed('prepare');
  $('session').focus();
  window.scrollTo(0,0);
};
$('next').onclick = advance;
$('pause').onclick = pause;
$('mic').onclick = listen;
$('stop').onclick = () => {
  if (pending) pending = home;
  else transition(home);
};
for (let n=1; n<=10; n++) {
  const button = document.createElement('button');
  button.textContent = n;
  button.onclick = () => rate(n);
  $('scores').append(button);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (!paused && ['prepare','exercise','rest'].includes(phase)) pause();
    cancelAudio();
    if (recording && !pending) stopMic(() => message('status','Mikrofon aus · bitte tippen'));
  } else if (phase === 'home') refresh();
});
setInterval(() => {
  if (phase === 'home' && lastDay !== dayNumber(new Date())) refresh();
},30000);
refresh();
message('offline','Offline-Installation ausstehend');
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready)
    .then(() => message('offline','Offline-Version bereit'))
    .catch(() => message('offline','Offline-Installation fehlgeschlagen. Online neu laden.'));
}
