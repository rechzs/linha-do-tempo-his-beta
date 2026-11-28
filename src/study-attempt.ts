import type { Question } from './study-bank.js';

export type ReviewGrade = 'again' | 'hard' | 'good';
export type Retake = 'lesson-end' | 'spaced' | null;

export const gradingPolicyVersion = 5;

export const responseTimeBudget: Record<Question['format'], number> = {
  choice: 45_000,
  chronology: 75_000,
  multiple: 60_000,
  short: 60_000,
};
const latencyHistoryRequired = 5;
const maximumActiveMillis = 15 * 60_000;

export function publicQuestion(question: Question) {
  const { id, version, format, prompt, image, excerpt } = question;
  const publicFields = { id, version, format, prompt, ...(image && { image }), ...(excerpt && { excerpt }) };
  if (question.format === 'short') return publicFields;
  const options = { ...publicFields, options: question.options };
  return question.format === 'chronology' && question.equivalentGroups
    ? { ...options, allowsEqualRank: true } : options;
}

function normalizeShort(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim()
    .replace(/^[ao]\s+/, '').replace(/[.!?]+$/, '').trim().replace(/\s+/g, ' ');
}

export function correctAnswer(question: Question, submitted: unknown): boolean | null {
  if (question.format === 'choice') {
    if (typeof submitted !== 'number' || !Number.isInteger(submitted) ||
      submitted < 0 || submitted >= question.options.length) return null;
    return submitted === question.answer;
  }

  if (question.format === 'short') {
    if (typeof submitted !== 'string' || submitted.length > 100) return null;
    const normalized = normalizeShort(submitted);
    if (!normalized) return null;
    return [question.answer, ...question.alternatives].some(value => normalizeShort(value) === normalized);
  }

  if (!Array.isArray(submitted) || submitted.length === 0 || submitted.length > question.options.length ||
    (question.format === 'chronology' && submitted.length !== question.options.length) ||
    new Set(submitted).size !== submitted.length ||
    !submitted.every(index => Number.isInteger(index) && index >= 0 && index < question.options.length)) {
    return null;
  }
  if (question.format === 'multiple') {
    return submitted.length === question.answer.length && question.answer.every(index => submitted.includes(index));
  }
  if (!question.equivalentGroups) return question.answer.every((index, position) => index === submitted[position]);
  let offset = 0;
  for (const group of question.equivalentGroups) {
    if (submitted.slice(offset, offset + group.length).some(index => !group.includes(index))) return false;
    offset += group.length;
  }
  return offset === submitted.length;
}

export function gradeAttempt(
  question: Question,
  submitted: unknown,
  timing: { readonly activeMillis: unknown; readonly elapsedMillis: number; readonly validObservations: number },
  exposedAnswer: boolean,
): {
  readonly correct: boolean;
  readonly activeMillis: number | null;
  readonly grade: ReviewGrade | null;
  readonly retake: Retake;
  readonly policyVersion: number;
} | null {
  const correct = correctAnswer(question, submitted);
  if (correct === null) return null;

  const { activeMillis: reported, elapsedMillis, validObservations } = timing;
  const activeMillis = typeof reported === 'number' && Number.isSafeInteger(reported) &&
    reported > 0 && reported <= maximumActiveMillis && reported <= elapsedMillis ? reported : null;
  const slow = !question.image && !question.excerpt && activeMillis !== null && validObservations >= latencyHistoryRequired &&
    activeMillis > responseTimeBudget[question.format];

  return {
    correct,
    activeMillis,
    grade: exposedAnswer ? null : correct ? (slow ? 'hard' : 'good') : 'again',
    retake: correct ? (slow ? 'spaced' : null) : 'lesson-end',
    policyVersion: gradingPolicyVersion,
  };
}
