import { createHash } from 'node:crypto';

export const defaultLessonLimit = 12;
export const defaultLessonSeconds = 8 * 60;
const estimatedSeconds = { easy: 25, medium: 40, hard: 55 };

export function lessonConstraints(maxQuestions, estimatedDuration) {
  const limit = maxQuestions === undefined ? defaultLessonLimit : Number(maxQuestions);
  const seconds = estimatedDuration === undefined ? defaultLessonSeconds : Number(estimatedDuration);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 24) {
    throw new RangeError('STUDY_LESSON_LIMIT must be an integer from 1 to 24.');
  }
  if (!Number.isSafeInteger(seconds) || seconds < 55 || seconds > 3600) {
    throw new RangeError('STUDY_LESSON_SECONDS must be an integer from 55 to 3600.');
  }
  return { limit, seconds };
}
export const minimumProbeDelayHours = 72;
const minimumProbeAge = minimumProbeDelayHours * 3_600_000;

function probeCandidates(objectives, progress, availableAfter) {
  const earlier = new Set(progress.chapters.filter(chapter => chapter.mastered && chapter.cycle !== progress.activeCycle)
    .map(chapter => chapter.id));
  return objectives.filter(item => earlier.has(item.chapter_id) && item.last_review_at && !item.slow_retake)
    .map(item => ({
      item,
      startsAt: Math.max(+item.last_review_at + minimumProbeAge,
        +(item.last_exposure_at ?? item.last_review_at) + minimumProbeAge, availableAfter),
    }))
    .filter(({ item, startsAt }) => startsAt < +item.due_at);
}

export function eligibleProbes(objectives, progress, now) {
  return probeCandidates(objectives, progress, +now).filter(({ startsAt }) => startsAt === +now)
    .map(({ item }) => item);
}

export function probeSchedule(objectives, progress, now, availableAfter) {
  let next = Infinity;
  for (const { startsAt } of probeCandidates(objectives, progress, Math.max(+now, availableAfter))) {
    next = Math.min(next, startsAt);
  }
  return { available: next === +now, next: next > +now && Number.isFinite(next) ? new Date(next) : null };
}

export function reviewableObjectives(objectives, progress) {
  const chapters = new Map(progress.chapters.map(chapter => [chapter.id, chapter]));
  return objectives.filter(item => {
    if (!item.due_at) return false;
    const chapter = chapters.get(item.chapter_id);
    if (!chapter) return false;
    return chapter.cycle === progress.activeCycle
      ? progress.canStartLesson || item.covered
      : chapter.mastered;
  });
}

export function planLesson(objectives, progress, seed, now, {
  limit = defaultLessonLimit, seconds = defaultLessonSeconds, allowProbe = true,
} = {}) {
  const active = new Set(progress.chapters.filter(chapter => chapter.cycle === progress.activeCycle).map(chapter => chapter.id));
  const current = objectives.filter(item => progress.canStartLesson && active.has(item.chapter_id) && !item.covered);
  const due = reviewableObjectives(objectives, progress).filter(item => item.due_at <= now)
    .sort((a, b) => a.due_at - b.due_at || a.id.localeCompare(b.id));
  const probes = allowProbe ? eligibleProbes(objectives, progress, now) : [];
  const draw = id => createHash('sha256').update(seed + ':' + id).digest('hex');
  probes.sort((a, b) => draw(a.id).localeCompare(draw(b.id)));
  const selected = new Set();
  const items = [];
  let spent = 0;
  const cost = item => estimatedSeconds[item?.difficulty] ?? estimatedSeconds.medium;
  const take = (item, reason, ceiling = seconds) => {
    if (!item || items.length >= limit || selected.has(item.id) || spent + cost(item) > ceiling) return;
    selected.add(item.id);
    spent += cost(item);
    items.push({ id: item.id, reason });
  };
  const dueReason = item => item.slow_retake ? 'slow' : 'due';
  const currentReason = item => item.last_review_at ? 'continuation' : 'new';
  // Keep the first current objective and the oldest due review ahead of the probe
  // when all three fit. Reserve one slot for the probe before filling the lesson.
  const priority = [current[0], due[0]].filter(Boolean);
  if (priority.length === 2 && priority[0].id === priority[1].id) priority.pop();
  const prioritySeconds = priority.reduce((total, item) => total + cost(item), 0);
  const probe = limit > priority.length
    ? probes.find(item => prioritySeconds + cost(item) <= seconds)
    : undefined;
  const regularLimit = limit - Number(Boolean(probe));
  const regularSeconds = seconds - (probe ? cost(probe) : 0);
  const reserve = Math.min(current.length, Math.ceil(regularLimit / 2));
  const dueBudget = Math.min(due.length, regularLimit - reserve);
  // Hold a time slot for the next current objective while interleaving due reviews.
  for (let index = 0; index < Math.max(reserve, dueBudget); index++) {
    if (index < dueBudget) {
      const nextCurrent = current[index];
      const reserved = nextCurrent && !selected.has(nextCurrent.id) && due[index].id !== nextCurrent.id
        ? cost(nextCurrent) : 0;
      take(due[index], dueReason(due[index]), regularSeconds - reserved);
    }
    if (index < reserve) take(current[index], currentReason(current[index]), regularSeconds);
  }
  take(probe ?? probes.find(item => spent + cost(item) <= seconds), 'probe');
  for (const item of due) take(item, dueReason(item));
  for (const item of current) take(item, currentReason(item));
  return items;
}
