import { createHash } from 'node:crypto';

export const lessonLimit = 12;
const minimumProbeAge = 3 * 86_400_000;

export function eligibleProbes(objectives, progress, now) {
  const earlier = new Set(progress.chapters.filter(chapter => chapter.mastered && chapter.cycle !== progress.activeCycle)
    .map(chapter => chapter.id));
  return objectives.filter(item => earlier.has(item.chapter_id) && item.last_review_at &&
    now - item.last_review_at >= minimumProbeAge && item.due_at > now && !item.slow_retake);
}

export function planLesson(objectives, progress, seed, now, limit = lessonLimit, allowProbe = true) {
  const active = new Set(progress.chapters.filter(chapter => chapter.cycle === progress.activeCycle).map(chapter => chapter.id));
  const earlier = new Set(progress.chapters.filter(chapter => chapter.mastered && !active.has(chapter.id)).map(chapter => chapter.id));
  const current = objectives.filter(item => progress.canStartLesson && active.has(item.chapter_id) && !item.covered);
  const due = objectives.filter(item => item.due_at && item.due_at <= now &&
    (earlier.has(item.chapter_id) || active.has(item.chapter_id) && (progress.canStartLesson || item.covered)))
    .sort((a, b) => a.due_at - b.due_at || a.id.localeCompare(b.id));
  const probes = allowProbe ? eligibleProbes(objectives, progress, now) : [];
  const draw = id => createHash('sha256').update(seed + ':' + id).digest('hex');
  probes.sort((a, b) => draw(a.id).localeCompare(draw(b.id)));
  const selected = new Set();
  const items = [];
  const take = (item, reason) => {
    if (!item || items.length >= limit || selected.has(item.id)) return;
    selected.add(item.id);
    items.push({ id: item.id, reason });
  };
  const reserve = Math.min(current.length, Math.ceil(limit / 2));
  const dueBudget = Math.min(due.length, limit - reserve);
  for (let index = 0; index < Math.max(reserve, dueBudget); index++) {
    if (index < dueBudget) take(due[index], due[index].slow_retake ? 'slow' : 'due');
    if (index < reserve) take(current[index], current[index].last_review_at ? 'continuation' : 'new');
  }
  take(probes[0], 'probe');
  for (const item of due) take(item, item.slow_retake ? 'slow' : 'due');
  for (const item of current) take(item, item.last_review_at ? 'continuation' : 'new');
  return items;
}
