import Markdown from 'react-markdown';
export function HelpMarkdown({ markdown, headingId }: { markdown: string; headingId: string }) {
  return (
    <Markdown
      skipHtml
      components={{
        h1: ({ children }) => (
          <h2 id={headingId} className="text-base font-semibold">
            {children}
          </h2>
        ),
        h2: ({ children }) => <h3 className="mt-3 font-semibold">{children}</h3>,
        h3: ({ children }) => <h4 className="mt-2 font-medium">{children}</h4>,
        p: ({ children }) => <p className="my-2 text-sm leading-relaxed">{children}</p>,
        blockquote: ({ children }) => (
          <blockquote className="my-2 rounded-lg border border-dashed border-line bg-raised px-3 py-1 text-sm text-muted">
            {children}
          </blockquote>
        ),
        ul: ({ children }) => <ul className="list-disc space-y-1 pl-5 text-sm">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5 text-sm">{children}</ol>,
        a: ({ children, href, title }) => (
          <a href={href} title={title} className="text-accent underline">
            {children}
          </a>
        ),
        pre: ({ children }) => <pre className="my-2 overflow-x-auto rounded-lg bg-raised p-3 text-xs">{children}</pre>,
        img: ({ src, alt, title }) => <img src={src} alt={alt} title={title} className="max-w-full" loading="lazy" />
      }}
    >
      {markdown}
    </Markdown>
  );
}
