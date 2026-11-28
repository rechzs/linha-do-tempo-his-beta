import { responseTimeBudget } from './study-attempt.js';
import type { Objective, Question } from './study-bank.js';

const pointsByDifficulty = { easy: 10, medium: 15, hard: 20 } as const;
const stabilityTargetDays = 14;

interface ScoredAnswer {
  readonly difficulty: Objective['difficulty'];
  readonly format: Question['format'];
  readonly correct: boolean;
  readonly activeMillis: number | null;
  readonly usesSource: boolean;
  readonly stability: number | null;
}

export function lessonExperience(answers: readonly ScoredAnswer[]) {
  let difficulty = 0;
  let correct = 0;
  let activeMillis = 0;
  let budgetMillis = 0;
  let stabilityRatio = 0;
  let timed = 0;

  for (const answer of answers) {
    if (answer.correct) {
      correct++;
      difficulty += pointsByDifficulty[answer.difficulty];
      const stability = answer.stability;
      if (stability !== null && Number.isFinite(stability) && stability > 0) {
        stabilityRatio += Math.min(1, stability / stabilityTargetDays);
      }
    }

    if (!answer.usesSource && answer.activeMillis !== null) {
      timed++;
      activeMillis += answer.activeMillis;
      budgetMillis += responseTimeBudget[answer.format];
    }
  }

  const scored = answers.length;
  const accuracy = scored ? Math.round(difficulty * (correct / scored) * 0.15) : 0;
  const speed = budgetMillis ? Math.round(difficulty * Math.max(0, 1 - activeMillis / budgetMillis) * 0.10) : 0;
  const stability = correct ? Math.round(difficulty * (stabilityRatio / correct) * 0.15) : 0;
  return {
    version: 1,
    total: difficulty + accuracy + speed + stability,
    difficulty, accuracy, speed, stability, correct, scored,
    timed, activeMillis: timed ? activeMillis : null,
  };
}
