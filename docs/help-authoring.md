# Editing Help

The tracker serves `?view=help`, linked from Settings. Topic files live in `client/src/content/help/`; edit their Markdown directly. They are bundled at build time, so deploy a new frontend build after editing. Each file currently has its heading and the same searchable marker:

```text
OWNER_HELP_PLACEHOLDER
```

The owner writes all player-facing Help prose. Replace the blockquote containing that marker with the final Markdown. Retain the file's initial level-one heading; it supplies the Contents label and the page's section heading. Use level-two headings for subsections. Paragraphs, emphasis, lists, links, code blocks and images render through `react-markdown`. Raw HTML remains disabled. No JSX or app code is needed for text changes.

`topics.ts` sets topic order and stable anchor IDs. Add a file and its ID there only when adding a topic. Placeholder sections carry a deliberate dashed, muted blockquote and a `data-help-placeholder` marker. Normal authored blockquotes use the same reading style, and sections stop advertising placeholder status when the marker is removed.

Tests adapt to the remaining markers, so replacing a placeholder with owner-authored Markdown requires no code or test edits. The catalogue test retains required topics and initial headings, and checks deliberate marker-only content only while a topic is still pending. Renderer tests cover headings, links, lists, code and disabled raw HTML.
