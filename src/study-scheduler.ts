import { DefaultScheduler, Rating, type DefaultSchedulerCard } from 'ts-fsrs';
import type { ReviewGrade } from './study-attempt.js';

const modelVersion = 'FSRS-7';
const libraryVersion = '6.0.1';
const defaultRetention = 0.9;

const ratings = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
} as const satisfies Record<ReviewGrade, Rating>;

export type StudyCard = DefaultSchedulerCard<typeof modelVersion>;

export async function createStudyScheduler(desiredRetention = defaultRetention) {
  if (!Number.isFinite(desiredRetention) || desiredRetention <= 0 || desiredRetention >= 1) {
    throw new RangeError('Study retention target must be between 0 and 1.');
  }
  const scheduler = await DefaultScheduler({
    version: modelVersion,
    desiredRetention,
    enableShortTerm: false,
    enableFuzz: false,
  });

  return {
    parameters: {
      modelVersion,
      libraryVersion,
      version: 1,
      desiredRetention,
    } as const,

    review(card: StudyCard | null, grade: ReviewGrade, now: Date, cardId: string) {
      if (card?.cardId !== undefined && card.cardId !== cardId) {
        throw new Error('Review does not match the stored card.');
      }
      return scheduler.review({
        card: card ?? scheduler.newCard({ now, cardId }),
        grade: ratings[grade],
        now,
      });
    },

    memory(card: StudyCard | null, now: Date) {
      if (!card?.lastReviewAt) return null;
      const elapsedDays = Math.max(0, scheduler.chrono.difference(card.lastReviewAt, now));
      return {
        stabilityDays: card.stability,
        difficulty: card.difficulty,
        recallProbability: scheduler.model.forgettingCurve(card, elapsedDays),
      };
    },
  };
}
