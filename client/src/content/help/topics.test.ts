import { expect, it } from 'vitest';
import { HELP_PLACEHOLDER, helpTopics } from './topics';
it('keeps all topics editable without changing code, with deliberate markers where prose is pending', () => {
  expect(helpTopics.map((topic) => topic.id)).toEqual([
    'getting-started',
    'missions',
    'calculator',
    'custom-objective',
    'planner',
    'trades',
    'researchers',
    'capsules',
    'airdrops',
    'revrush',
    'leaderboard',
    'saves',
    'faq'
  ]);
  for (const topic of helpTopics) {
    expect(topic.markdown.startsWith(`# ${topic.title}\n`)).toBe(true);
    if (!topic.markdown.includes(HELP_PLACEHOLDER)) continue;
    expect(topic.markdown.trim()).toBe(`# ${topic.title}\n\n> ${HELP_PLACEHOLDER}: owner to write.`);
    expect(topic.markdown.match(new RegExp(HELP_PLACEHOLDER, 'g'))).toHaveLength(1);
  }
});
