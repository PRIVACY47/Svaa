import { questions } from './seed';
import type { WorkStyle } from './types';

/** Ported from legacy/onboarding.js. A tie for first place goes to the organizer. */
export function rankedStyle(answers: (number | undefined)[]): WorkStyle {
  const scores: Record<WorkStyle, number> = { lightning: 0, deep: 0, branching: 0, visual: 0, organizer: 0 };
  answers.forEach((choice, index) => {
    if (choice === undefined) return;
    const style = questions[index][2][choice];
    scores[style] += index === 6 && [0, 3].includes(choice) ? 1 : 2;
    const secondary = ({ '0:3': 'lightning', '3:0': 'lightning', '6:0': 'visual', '7:0': 'branching' } as Record<string, WorkStyle>)[`${index}:${choice}`];
    if (secondary) scores[secondary]++;
  });
  const best = Math.max(...Object.values(scores));
  const leaders = (Object.keys(scores) as WorkStyle[]).filter((key) => scores[key] === best);
  return leaders.length === 1 ? leaders[0] : 'organizer';
}
