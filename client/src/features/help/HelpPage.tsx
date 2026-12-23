import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { HelpMarkdown } from './HelpMarkdown';
import { finishedHelpTopics } from '@/content/help/topics';
import { navigate, useSearchParam } from '@/state/navigation';

/** Back goes to the page before when that was inside the tracker, and to Game View when Help was opened directly. */
function goBack() {
  if ((window.history.state as { tracker?: boolean } | null)?.tracker) {
    window.history.back();
  } else {
    navigate({ view: null, mission: null, tab: null, topic: null });
  }
}

/** Shows the topics the owner has finished writing, and "Coming soon" while there are none. */
export function HelpPage() {
  const topic = useSearchParam('topic');
  // "More help…" links carry the topic in the URL; scroll to its section once the sections exist.
  useEffect(() => {
    if (topic) document.getElementById(`help-${topic}`)?.scrollIntoView?.({ block: 'start' });
  }, [topic]);

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex min-h-control items-center gap-1.5 rounded-lg pr-3 text-sm font-medium text-accent hover:underline"
      >
        <ArrowLeft aria-hidden size={18} />
        Back
      </button>
      <h1 className="text-lg font-semibold">Help</h1>
      {finishedHelpTopics.length === 0 ? (
        <p data-testid="help-coming-soon" className="rounded-xl border border-line bg-surface p-6 text-center text-muted">
          Coming soon
        </p>
      ) : (
        <div className="grid items-start gap-3 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <nav aria-label="Help topics" className="rounded-xl border border-line bg-surface p-3 lg:sticky lg:top-20">
            <h2 className="mb-2 text-sm font-semibold">Contents</h2>
            <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
              {finishedHelpTopics.map((topic) => (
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
            {finishedHelpTopics.map((topic) => (
              <section
                key={topic.id}
                id={`help-${topic.id}`}
                aria-labelledby={`help-heading-${topic.id}`}
                className="min-w-0 scroll-mt-36 space-y-2 rounded-xl border border-line bg-surface p-4 [overflow-wrap:anywhere]"
              >
                <HelpMarkdown markdown={topic.markdown} headingId={`help-heading-${topic.id}`} />
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
