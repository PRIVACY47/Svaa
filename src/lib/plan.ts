import { shorten } from './project';
import type { Thought } from './types';

export const projectTypes = ['Automatic', 'Editorial', 'Product development', 'Brand & design', 'Campaign', 'Custom'];

export const templates: Record<string, [string, string][]> = {
  Editorial: [['Collect', 'Gather material for the first issue'], ['Choose angle', 'Pick one idea to lead with'], ['Draft', 'Write the opening draft'], ['Publish', 'Review the issue and share it with readers']],
  'Product development': [['Discover', 'Identify the core user problem'], ['Plan', 'Choose the smallest feature to test'], ['Build', 'Build a first working version'], ['Review', 'Test the main user journey'], ['Launch', 'Prepare the release']],
  'Brand & design': [['Discover', 'Review the brief and references'], ['Direction', 'Choose a visual direction'], ['Design', 'Develop the first concept'], ['Deliver', 'Review and hand over the final work']],
  Campaign: [['Brief', 'Define the audience and goal'], ['Plan', 'Choose a channel and message'], ['Produce', 'Create the first campaign asset'], ['Launch', 'Publish and collect feedback']],
  General: [['Gather', 'Review the starting material'], ['Shape', 'Choose a direction'], ['Make', 'Complete the first draft'], ['Review', 'Check the outcome and share it']],
};

export interface Draft {
  name: string;
  context: string;
  type: string;
  custom: string;
  ideas: string[];
  files: { name: string }[];
}

/** Keyword-matched starting plan. Ported from legacy/workspace.js. */
export function planFor(d: Draft, thoughts: Thought[]) {
  const ideas = thoughts.filter((t) => d.ideas.includes(t.id));
  const text = [d.name, d.context, d.custom, ...ideas.map((t) => t.text), ...d.files.map((f) => f.name)].join(' ');
  let type = d.type;
  if (!templates[type]) {
    if (/newsletter|interview|essay|editorial|podcast|article/i.test(text)) type = 'Editorial';
    else if (/software|feature|saas|development|mobile app|prototype/i.test(text)) type = 'Product development';
    else if (/brand|identity|design|logo/i.test(text)) type = 'Brand & design';
    else if (/launch|campaign|event|marketing/i.test(text)) type = 'Campaign';
    else type = 'General';
  }
  const plan = templates[type].map(([phase, task]) => ({ phase, task }));
  if (d.files.length) plan[0].task = 'Review ' + d.files[0].name + (d.files.length > 1 ? ' and the other references' : '');
  else if (ideas.length) plan[0].task = 'Review the idea “' + shorten(ideas[0].text, 62) + '”';
  else plan[0].task += ' for ' + d.name.trim();
  return plan;
}
