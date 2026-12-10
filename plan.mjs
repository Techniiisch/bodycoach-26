export const moves = {
  "squat": [
    "Kniebeuge",
    "Füße etwa schulterbreit. Hüfte nach hinten und unten führen, Knie in Fußrichtung bewegen und kontrolliert aufstehen.",
    "Beine und Gesäß"
  ],
  "press": [
    "Liegestütz",
    "Hände etwas weiter als schulterbreit. Körper gerade halten, als Einheit absenken und hochdrücken. Bei Bedarf die Knie absetzen.",
    "Brust, Trizeps und Schultern"
  ],
  "lunge": [
    "Ausfallschritte",
    "Mit einem Schritt nach vorn beide Knie beugen. Vorderen Fuß ganz aufsetzen. Aufrichten und Seiten wechseln. Für mehrere Schritte Platz schaffen.",
    "Oberschenkel und Gesäß"
  ],
  "bridge": [
    "Gesäßbrücke",
    "In Rückenlage die Füße aufstellen. Becken anheben, bis Schultern, Hüfte und Knie eine Linie bilden. Langsam ablegen. Das Video zeigt zusätzlich eine Variante mit Beinheben. Für den Einstieg beide Füße am Boden lassen.",
    "Gesäß und hintere Oberschenkel"
  ],
  "plank": [
    "Unterarmstütz",
    "Ellenbogen unter den Schultern abstützen. Bauch anspannen, ruhig atmen und den Körper gerade halten. Bei Bedarf die Knie absetzen.",
    "Rumpf"
  ],
  "side": [
    "Seitstütz",
    "Seitlich auf dem Unterarm abstützen, Hüfte anheben und ruhig atmen. Nach der halben Zeit die Seite wechseln. Leichter mit angewinkelten Knien.",
    "Seitlicher Rumpf"
  ],
  "heel": [
    "Fersen- und Zehenheben",
    "Im Stand abwechselnd die Fersen und die Vorfüße heben. Die Bewegung klein halten und das Gleichgewicht sichern.",
    "Unterschenkel"
  ],
  "circle": [
    "Armkreisen",
    "Arme seitlich anheben und kleine kontrollierte Kreise beschreiben. Nur im angenehmen Bewegungsbereich kreisen.",
    "Schultern"
  ],
  "hips": [
    "Beckenkreisen",
    "Hände an die Hüften legen und mit dem Rumpf kleine, langsame Kreise zeichnen. Nach der halben Zeit die Richtung wechseln.",
    "Hüfte und Rumpf"
  ],
  "twist": [
    "Rumpfdrehung",
    "Im Stand den Oberkörper kontrolliert von einer Seite zur anderen drehen. Nur so weit gehen, wie es angenehm ist.",
    "Brustwirbelsäule"
  ],
  "hug": [
    "Knie zur Brust",
    "Beim Gehen ein Knie anheben und kurz mit den Händen umfassen. Absetzen und die Seite wechseln.",
    "Hüfte und Gleichgewicht"
  ],
  "quad": [
    "Oberschenkelvorderseite dehnen",
    "Eine Ferse zum Gesäß führen, Fuß sanft fassen und aufrecht bleiben. Loslassen, einen Schritt machen und die Seite wechseln.",
    "Vordere Oberschenkel"
  ]
};

export const morningMoves = ['circle','hips','twist','hug','quad'];
export function programDate(start,offset) {
  const date = new Date(start);
  date.setHours(12,0,0,0);
  date.setDate(date.getDate()+offset);
  return date;
}

export function dayNumber(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function reviewDate(start) {
  const date = new Date(start);
  const day = date.getDate();
  date.setMonth(date.getMonth() + 6, 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  date.setDate(Math.min(day, end.getDate()));
  return date;
}

export function schedule(data, now, cleared, pain) {
  const elapsed = dayNumber(now) - dayNumber(new Date(data.start));
  const week = Math.max(1, Math.min(26, Math.floor(elapsed / 7) + 1));
  const day = now.getDay();
  const result = {week, items: [], seconds: 0};
  if (elapsed >= 182) return {...result, title: '26 Wochen abgeschlossen'};
  if (pain) return {...result, title: 'Schonmodus bei Beschwerden'};
  if (day === 0 || day === 4) return {...result, title: 'Regeneration'};
  const strength = cleared && [1, 3, 5].includes(day);
  const last = data.logs.slice().reverse().find(log => log.strength === strength);
  const change = !last ? 0 : last.rating >= 8 ? -3 : last.rating <= 4 ? 2 : 0;
  const level = Math.max(15, Math.min(40, 20 + week, (last?.level || 20) + change));
  const rotation = (Math.max(0,elapsed) + week - 1) % morningMoves.length;
  const strengthDays = {
    1: ['squat','press','bridge','plank'],
    3: ['lunge','press','bridge','side'],
    5: ['squat','press','lunge','plank']
  };
  const strengthHistory = data.logs.filter(entry => entry.strength);
  const rounds = strength && week >= 3 && strengthHistory.length >= 4 &&
    strengthHistory.slice(-2).every(entry => entry.rating <= 7) ? 2 : 1;
  let items;
  if (strength) {
    const circuit = strengthDays[day].map(move => [move,level]);
    items = [['circle',30], ...Array.from({length:rounds},()=>circuit).flat(), ['quad',30]];
  } else {
    items = [['heel',2*level],[morningMoves[rotation],level],['hug',2*level]];
  }
  const seconds = items.reduce((sum, item) => sum + item[1], 60 * (items.length - 1));
  return {week, strength, rounds, level, items, seconds, title: strength ? 'Krafttraining' : 'Leichte Bewegung'};
}

export function readData(raw, now) {
  if (raw === null) return {start: now, logs: [], measure: []};
  const data = JSON.parse(raw);
  if (!data || !Number.isFinite(data.start) || !Number.isFinite(new Date(data.start).getTime())
      || !Array.isArray(data.logs) || !Array.isArray(data.measure)) throw Error('Format');
  for (const log of data.logs) {
    if (!log || !Number.isFinite(Date.parse(log.date)) || !Number.isInteger(log.rating)
        || log.rating < 1 || log.rating > 10 || typeof log.strength !== 'boolean'
        || (log.level != null && !Number.isFinite(log.level))) throw Error('Training');
  }
  for (const row of data.measure) {
    if (!row || !Number.isFinite(Date.parse(row.date))
        || [row.weight, row.waist].some(value => value != null && !Number.isFinite(value))) throw Error('Messung');
  }
  return data;
}

export function score(input) {
  const word = input.toLowerCase().trim().replace(/[.!?]+$/, '');
  if (/^(10|[1-9])$/.test(word)) return Number(word);
  return 'eins zwei drei vier fünf sechs sieben acht neun zehn'.split(' ').indexOf(word) + 1;
}

export function calendar(start, now) {
  const pad = n => String(n).padStart(2, '0');
  const stamp = d => String(d.getFullYear()) + pad(d.getMonth()+1) + pad(d.getDate());
  const first = new Date(now);
  first.setHours(18,45,0,0);
  if (first < now) first.setDate(first.getDate()+1);
  const count = 182 - dayNumber(first) + dayNumber(new Date(start));
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BodyCoach//26//DE'];
  function event(id, date, title, repeat) {
    lines.push('BEGIN:VEVENT','UID:bc26-' + start + '-' + id + '@bodycoach.invalid',
      'DTSTAMP:' + now.toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z',
      'DTSTART:' + stamp(date) + 'T184500','DURATION:PT10M','SUMMARY:' + title);
    if (repeat) lines.push('RRULE:FREQ=DAILY;COUNT=' + repeat);
    lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:' + title,'TRIGGER:PT0S',
      'END:VALARM','END:VEVENT');
  }
  if (count > 0) event('day', first, 'BodyCoach 26 - Tagesplan ansehen', count);
  const review = reviewDate(start);
  review.setHours(18,45,0,0);
  if (review >= now) event('review', review, 'BodyCoach 26 - Auswertung ansehen');
  return lines.concat('END:VCALENDAR','').join('\r\n');
}
