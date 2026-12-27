import { questions } from './seed';
import type { WorkStyle } from './types';

/** Points for each work style from the ten answers. */
export function scoresFor(answers: (number | undefined)[]) {
  const scores: Record<WorkStyle, number> = { lightning: 0, deep: 0, branching: 0, visual: 0, organizer: 0 };
  answers.forEach((choice, index) => {
    if (choice === undefined) return;
    scores[questions[index][2][choice]] += index === 6 && [0, 3].includes(choice) ? 1 : 2;
    const also = ({ '0:3': 'lightning', '3:0': 'lightning', '6:0': 'visual', '7:0': 'branching' } as Record<string, WorkStyle>)[`${index}:${choice}`];
    if (also) scores[also]++;
  });
  return scores;
}

/** The style with the most points. A tie for first place goes to the organizer. */
export function rankedStyle(answers: (number | undefined)[]): WorkStyle {
  const scores = scoresFor(answers);
  const best = Math.max(...Object.values(scores));
  const leaders = (Object.keys(scores) as WorkStyle[]).filter((key) => scores[key] === best);
  return leaders.length === 1 ? leaders[0] : 'organizer';
}
/** A second style that is nearly as strong: within four points of the first. */
export function secondStyle(answers: (number | undefined)[], first = rankedStyle(answers)): WorkStyle | null {
  const scores = scoresFor(answers);
  const [id, points] = (Object.entries(scores) as [WorkStyle, number][]).filter(([k]) => k !== first).sort((a, b) => b[1] - a[1])[0];
  return points > 0 && scores[first] - points <= 4 ? id : null;
}
