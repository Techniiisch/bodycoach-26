export const moves = {
  neck: ['Kopf sanft drehen', 'Aufrecht stehen, Schultern locker lassen. Den Kopf langsam und nur so weit angenehm zu jeder Seite drehen.'],
  raise: ['Arme seitlich heben', 'Arme locker seitlich bis höchstens Schulterhöhe heben und langsam senken.'],
  curl: ['Ellenbogen beugen', 'Oberarme am Körper lassen. Unterarme langsam heben und wieder senken.'],
  open: ['Brust öffnen', 'Arme vor der Brust halten, langsam seitlich öffnen und wieder nach vorn führen.'],
  bend: ['Seitneigung', 'Hüftbreit stehen. Eine Hand am Oberschenkel abwärts führen und über die Mitte zur anderen Seite wechseln.'],
  squat: ['Kleine Kniebeuge', 'Hüftbreit stehen. Beide Knie leicht beugen, Hüfte nach hinten führen und kontrolliert aufrichten. Fersen am Boden lassen.'],
  walk: ['Gehen am Platz', 'Aufrecht stehen, die Füße abwechselnd leicht anheben und leise absetzen. Arme locker mitschwingen.'],
  heel: ['Fersenheben', 'Füße hüftbreit, Hände zur Balance an die Wand. Beide Fersen langsam heben und kontrolliert senken.'],
  push: ['Wandliegestütz', 'Hände auf Schulterhöhe an die Wand. Körper gerade halten, Ellenbogen beugen und langsam zurückdrücken.'],
  roll: ['Schulterkreisen', 'Arme locker hängen lassen. Schultern langsam nach oben, hinten und unten kreisen lassen.']
};

export const morningMoves = ['roll','neck','open','bend','raise'];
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
  const rotation = (Math.max(0,elapsed) + week - 1) % 6;
  const lightMove = ['roll','raise','curl','open','bend','neck'][rotation];
  const strengthMove = day === 3 ? 'squat' : 'push';
  const items = strength
    ? [['walk', 90], [strengthMove, level], ['heel', level], ['walk', 60]]
    : [['walk', 6 * level], [lightMove, level], ['walk', 6 * level]];
  const seconds = items.reduce((sum, item) => sum + item[1], 60 * (items.length - 1));
  return {week, strength, level, items, seconds, title: strength ? 'Krafttraining' : 'Leichte Bewegung'};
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
