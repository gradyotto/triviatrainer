/**
 * A stored daily set keeps its length once someone has answered at or past
 * `questionCount` (the Nov 27 set stays 20). A longer set whose tail has not
 * been answered is trimmed to the configured length. Answer rows are not deleted.
 */

export function trimmedQuestionIds(input: {
  questionIds: readonly string[];
  answeredOrdinals: readonly number[];
  questionCount: number;
}): { ids: readonly string[]; trimmed: boolean } {
  const count = input.questionCount;
  if (input.questionIds.length <= count) {
    return { ids: input.questionIds, trimmed: false };
  }
  const playedPastEnd = input.answeredOrdinals.some((ordinal) => ordinal >= count);
  if (playedPastEnd) return { ids: input.questionIds, trimmed: false };
  return { ids: input.questionIds.slice(0, count), trimmed: true };
}

export type AttemptProgress = {
  status: string;
  phase: string;
  currentIndex: number;
};

/**
 * After a trim, an attempt that has already moved past the new end is
 * finished when every remaining question has an answer. Otherwise it resumes
 * at the first unanswered question. Returns null when the attempt can stay.
 */
export function attemptAfterTrim(
  attempt: AttemptProgress,
  answeredOrdinals: readonly number[],
  questionCount: number,
): AttemptProgress | null {
  if (attempt.status === "completed" || attempt.currentIndex < questionCount) {
    return null;
  }
  const answered = new Set(answeredOrdinals);
  for (let ordinal = 0; ordinal < questionCount; ordinal += 1) {
    if (!answered.has(ordinal)) {
      if (attempt.currentIndex === ordinal && attempt.phase === "question") return null;
      return { status: "in_progress", phase: "question", currentIndex: ordinal };
    }
  }
  return {
    status: "completed",
    phase: "feedback",
    currentIndex: Math.max(questionCount - 1, 0),
  };
}
