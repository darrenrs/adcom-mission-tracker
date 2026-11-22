const files = import.meta.glob<string>('./*.md', { query: '?raw', import: 'default', eager: true });
const order = [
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
];
export const HELP_PLACEHOLDER = 'OWNER_HELP_PLACEHOLDER';
export const helpTopics = order.map((id) => {
  const markdown = files[`./${id}.md`];
  if (!markdown) throw new Error(`Missing Help topic: ${id}`);
  return { id, title: markdown.split('\n')[0]!.replace(/^#\s+/, ''), markdown };
});
