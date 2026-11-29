/** Player-facing daily copy. Length comes from the caller, never a baked-in 10 or 20. */

export const DEFAULT_DAILY_CTA = "Play today's challenge";

export function homepageDailySubtitle(count: number): string {
  return `The same ${count} questions for everyone, every day. Train when you want a longer set.`;
}

export function beatTodayLabel(count: number): string {
  return `Beat today's ${count}`;
}

export function dailyIntro(count: number): string {
  return `Everyone gets the same ${count} fill-in questions until midnight Phoenix time. One run today. It doesn't count against the free training limit.`;
}

export function dailyPageDescription(count: number): string {
  return `The same ${count} fill-in questions for everyone, until midnight Phoenix time.`;
}

/** `index` is zero-based, matching the stored question list. */
export function progressLabel(index: number, total: number): string {
  return `Question ${index + 1} of ${total}`;
}

/** What the feedback card shows for the text the player submitted. */
export function playerAnswerText(response: string | null | undefined): string {
  const text = response?.trim() ?? "";
  return text.length > 0 ? text : "(no answer)";
}

export function isBonusPlayed(input: {
  bonusCorrect: boolean | null;
  bonusSkipped: boolean;
  bonusResponse: string | null;
  bonusPoints: number;
}): boolean {
  return (
    input.bonusCorrect !== null ||
    input.bonusSkipped ||
    Boolean(input.bonusResponse?.trim()) ||
    input.bonusPoints > 0
  );
}

export type BonusCopy = {
  heading: string;
  response: string | null;
  responseLabel: string;
  answer: string;
  answerLabel: string;
};

/**
 * Bonus result lines. A first-name follow-up is labeled "First name" so the
 * card cannot read as a bare "Bonus missed. Alexander" fragment.
 * `response` is null when the bonus was awarded from the main answer and
 * there is no separate typed bonus.
 */
export function bonusResultCopy(input: {
  prompt: string | null;
  answer: string;
  response: string | null;
  skipped: boolean;
  correct: boolean;
  points: number;
  note: string | null;
}): BonusCopy {
  const firstName = Boolean(input.prompt && /first name/i.test(input.prompt));
  const heading = input.note
    ? input.note
    : input.skipped
      ? "Bonus skipped"
      : input.correct
        ? `Bonus correct +${input.points}`
        : "Bonus missed";
  return {
    heading,
    response: input.note
      ? null
      : input.skipped
        ? "Skipped"
        : playerAnswerText(input.response),
    responseLabel: "Your bonus answer",
    answer: input.answer,
    answerLabel: firstName ? "First name" : "Bonus answer",
  };
}
