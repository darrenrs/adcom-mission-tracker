import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { HelpMarkdown } from './HelpMarkdown';
it('renders future owner-authored Markdown links, lists, emphasis and code without app edits', () => {
  const html = renderToStaticMarkup(
    <HelpMarkdown headingId="topic" markdown={'# Topic\n\nA **strong** [link](#target).\n\n- First\n- Second\n\n```text\n<code>\n```'} />
  );
  expect(html).toContain('id="topic"');
  expect(html).toContain('<strong>strong</strong>');
  expect(html).toMatch(/href="#target"[^>]*>link<\/a>/);
  expect(html).toContain('<li>First</li>');
  expect(html).toContain('&lt;code&gt;');
  expect(html).not.toContain('node=');
});
it('does not enable raw HTML or unsafe link protocols', () => {
  const html = renderToStaticMarkup(
    <HelpMarkdown headingId="topic" markdown={'# Topic\n\n<script>alert(1)</script>\n\n[unsafe](javascript:alert(1))'} />
  );
  expect(html).not.toContain('<script');
  expect(html).not.toContain('href="javascript:');
});
