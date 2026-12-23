const files = import.meta.glob<string>('./*.md', { query: '?raw', import: 'default', eager: true });
const order = [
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
];
export const HELP_PLACEHOLDER = 'OWNER_HELP_PLACEHOLDER';
export const helpTopics = order.map((id) => {
  const markdown = files[`./${id}.md`];
  if (!markdown) throw new Error(`Missing Help topic: ${id}`);
  return { id, title: markdown.split('\n')[0]!.replace(/^#\s+/, ''), markdown };
});
/** Topics without the owner's placeholder marker. Only these are shown to players. */
export const finishedHelpTopics = helpTopics.filter((topic) => !topic.markdown.includes(HELP_PLACEHOLDER));
