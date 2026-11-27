export interface StudyChapter {
  readonly id: string;
}

export interface ChapterProgress {
  readonly read: boolean;
  readonly mastered: boolean;
}

const chaptersPerCycle = 5;

export function studyProgress(
  chapters: readonly StudyChapter[],
  progress: ReadonlyMap<string, ChapterProgress>,
) {
  const firstIncomplete = chapters.findIndex(({ id }) => !progress.get(id)?.mastered);
  const activeCycle = firstIncomplete === -1 ? null : Math.floor(firstIncomplete / chaptersPerCycle);
  const chapterStates = chapters.map(({ id }, index) => {
    const cycle = Math.floor(index / chaptersPerCycle);
    const accessible = activeCycle === null || cycle <= activeCycle;
    return {
      id,
      cycle,
      accessible,
      read: accessible && (progress.get(id)?.read ?? false),
      mastered: accessible && (progress.get(id)?.mastered ?? false),
    };
  });
  const activeChapters = chapterStates.filter(chapter => chapter.cycle === activeCycle);
  return {
    activeCycle,
    chapters: chapterStates,
    canStartLesson: activeChapters.length > 0 && activeChapters.every(chapter => chapter.read),
  };
}
