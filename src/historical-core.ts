export interface HistoricalDate {
  readonly label: string;
  readonly year: number;
  readonly endYear: number;
}

export interface HistoricalEvent {
  readonly id: string;
  readonly date: HistoricalDate;
}

const chapterSize = 8;

function displayYear(year: number) {
  const magnitude = Math.abs(year);
  const label = magnitude >= 1_000_000 ? (magnitude / 1_000_000).toLocaleString('pt-BR') + ' mi'
    : magnitude.toLocaleString('pt-BR');
  return label + (year < 0 ? ' a.C.' : '');
}

export function createHistoricalCatalog<Event extends HistoricalEvent>(events: readonly Event[]) {
  const chapters: { id: string; label: string; events: readonly Event[] }[] = [];
  const positions = new Map<string, number>();
  for (const [position, event] of events.entries()) {
    if (positions.has(event.id)) throw new Error('Evento duplicado: ' + event.id);
    positions.set(event.id, position);
    if (position % chapterSize !== 0) continue;
    const entries = events.slice(position, position + chapterSize);
    const first = displayYear(event.date.year);
    const last = displayYear(entries.at(-1)?.date.year ?? event.date.year);
    chapters.push({ id: event.id, label: first === last ? first : first + ' → ' + last, events: entries });
  }

  function resolve(id: string) {
    const position = positions.get(id) ?? 0;
    const event = events[position];
    if (!event) return undefined;
    return {
      event,
      position,
      chapterIndex: Math.floor(position / chapterSize),
      chapterOffset: position % chapterSize,
      earlier: events[position - 1],
      later: events[position + 1],
    };
  }

  function nearestTo(year: number) {
    if (!Number.isSafeInteger(year) || year === 0) return undefined;
    let closest: Event | undefined;
    let bestDistance = Infinity;
    let bestSpan = Infinity;
    for (const event of events) {
      const { year: start, endYear: end } = event.date;
      const distance = Math.max(start - year, year - end, 0);
      const span = end - start;
      if (distance < bestDistance || (distance === bestDistance && span < bestSpan)) {
        closest = event;
        bestDistance = distance;
        bestSpan = span;
      }
    }
    return closest;
  }

  return { chapters, resolve, nearestTo, has: (id: string) => positions.has(id) };
}
