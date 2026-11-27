import { expect, it } from 'vitest';
import { HELP_PLACEHOLDER, helpTopics } from './topics';
it('keeps all topics editable without changing code, with deliberate markers where prose is pending', () => {
  expect(helpTopics.map((topic) => topic.id)).toEqual([
    'getting-started',
    'game-view',
    'missions',
    'production',
    'calculator',
    'custom-objective',
    'planner',
    'trades',
    'researchers',
    'capsules',
    'airdrops',
    'reference',
    'revrush',
    'leaderboard',
    'saves',
    'faq'
  ]);
  for (const topic of helpTopics) {
    expect(topic.markdown.startsWith(`# ${topic.title}\n`)).toBe(true);
    if (!topic.markdown.includes(HELP_PLACEHOLDER)) continue;
    // A topic may hold authored sections beside the marker for the part the owner still has to write.
    expect(topic.markdown).toContain(`\n\n> ${HELP_PLACEHOLDER}: owner to write.\n`);
    expect(topic.markdown.match(new RegExp(HELP_PLACEHOLDER, 'g'))).toHaveLength(1);
  }
});
