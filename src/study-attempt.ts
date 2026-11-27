import type { Question } from './study-bank.js';

export type ReviewGrade = 'again' | 'hard' | 'good';
export type Retake = 'lesson-end' | 'spaced' | null;

export const gradingPolicyVersion = 1;

const slowAfter: Record<Question['format'], number> = {
  choice: 45_000,
  chronology: 75_000,
};
const latencyHistoryRequired = 5;
const maximumActiveMillis = 15 * 60_000;

export function publicQuestion(question: Question) {
  const { id, version, format, prompt, options } = question;
  return { id, version, format, prompt, options };
}

function correctAnswer(question: Question, submitted: unknown): boolean | null {
  if (question.format === 'choice') {
    if (typeof submitted !== 'number' || !Number.isInteger(submitted) ||
      submitted < 0 || submitted >= question.options.length) return null;
    return submitted === question.answer;
  }

  if (!Array.isArray(submitted) || submitted.length !== question.options.length ||
    new Set(submitted).size !== submitted.length ||
    !submitted.every(index => Number.isInteger(index) && index >= 0 && index < question.options.length)) {
    return null;
  }
  return question.answer.every((index, position) => index === submitted[position]);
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
  const slow = activeMillis !== null && validObservations >= latencyHistoryRequired &&
    activeMillis > slowAfter[question.format];

  return {
    correct,
    activeMillis,
    grade: exposedAnswer ? null : correct ? (slow ? 'hard' : 'good') : 'again',
    retake: correct ? (slow ? 'spaced' : null) : 'lesson-end',
    policyVersion: gradingPolicyVersion,
  };
}
