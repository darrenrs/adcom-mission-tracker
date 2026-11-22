import { HelpMarkdown } from './HelpMarkdown';
import { helpTopics, HELP_PLACEHOLDER } from '@/content/help/topics';
export function HelpPage() {
  return (
    <div className="space-y-3">
      <h1 className="text-lg font-semibold">Help</h1>
      <div className="grid items-start gap-3 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="Help topics" className="rounded-xl border border-line bg-surface p-3 lg:sticky lg:top-20">
          <h2 className="mb-2 text-sm font-semibold">Contents</h2>
          <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {helpTopics.map((topic) => (
              <li key={topic.id}>
                <a
                  className="inline-flex min-h-control items-center text-sm text-accent underline underline-offset-2"
                  href={`#help-${topic.id}`}
                >
                  {topic.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-3">
          {helpTopics.map((topic) => (
            <section
              key={topic.id}
              id={`help-${topic.id}`}
              aria-labelledby={`help-heading-${topic.id}`}
              data-help-placeholder={topic.markdown.includes(HELP_PLACEHOLDER) ? 'true' : undefined}
              className="min-w-0 scroll-mt-36 space-y-2 rounded-xl border border-line bg-surface p-4 [overflow-wrap:anywhere]"
            >
              <HelpMarkdown markdown={topic.markdown} headingId={`help-heading-${topic.id}`} />
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
