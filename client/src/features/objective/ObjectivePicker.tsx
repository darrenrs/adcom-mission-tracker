import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { industryName, resourceName } from '@/domain/gameText';
import type { ObjectiveChoice } from '@/domain/objectives';
import { useSession } from '@/state/store';

interface Group {
  key: string;
  label: string;
  choices: ObjectiveChoice[];
}

/** The objectives under their industry (its resource, then its generators); comrades get a group of their own. */
function groupChoices(choices: readonly ObjectiveChoice[], labelOf: (industryId: string) => string, comradesLabel: string): Group[] {
  const groups: Group[] = [];
  for (const choice of choices) {
    const key = choice.kind === 'comrades' ? 'comrades' : choice.industryId;
    let group = groups.find((candidate) => candidate.key === key);
    if (!group) {
      group = { key, label: choice.kind === 'comrades' ? comradesLabel : labelOf(choice.industryId), choices: [] };
      groups.push(group);
    }
    group.choices.push(choice);
  }
  return groups;
}

/**
 * A searchable list of objectives: an input that filters, with a small list anchored under it (not a modal), grouped
 * by industry and with each option's icon. Arrows move, Enter chooses, Escape closes.
 */
export function ObjectivePicker({
  choices,
  value,
  onChange
}: {
  choices: readonly ObjectiveChoice[];
  value: string;
  onChange: (id: string) => void;
}) {
  const { text: ctx, assets } = useSession();
  const base = useId();
  const listId = `${base}-list`;
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const selected = choices.find((choice) => choice.id === value);
  const iconOf = (choice: ObjectiveChoice) => assets.iconUrl(`${choice.kind === 'comrades' ? 'comrade' : choice.id}.png`);

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = needle ? choices.filter((choice) => choice.name.toLowerCase().includes(needle)) : choices;
    return groupChoices(matching, (id) => industryName(ctx, id) ?? id, String(resourceName(ctx, 'comrade', true)));
  }, [choices, query, ctx]);
  const flat = useMemo(() => groups.flatMap((group) => group.choices), [groups]);

  const show = () => {
    if (!open) {
      setOpen(true);
      setQuery('');
      setActive(
        Math.max(
          0,
          choices.findIndex((choice) => choice.id === value)
        )
      );
    }
  };
  const close = () => {
    setOpen(false);
    setQuery('');
  };
  const pick = (choice: ObjectiveChoice) => {
    onChange(choice.id);
    close();
  };

  // The highlighted row stays in view as the arrows move.
  useEffect(() => {
    if (open) {
      list.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [open, active, flat.length]);

  const move = (delta: number) => {
    if (flat.length) {
      setActive((current) => (Math.min(current, flat.length - 1) + delta + flat.length) % flat.length);
    }
  };

  let position = -1;
  return (
    <div
      ref={root}
      className="relative"
      onBlur={(event) => {
        if (!root.current?.contains(event.relatedTarget as Node | null)) {
          close();
        }
      }}
    >
      <div className="flex min-h-control items-center gap-1.5 rounded-lg border border-line bg-raised px-2">
        {selected && !open && <img src={iconOf(selected)} alt="" width={24} height={24} className="size-6 shrink-0 object-contain" />}
        <input
          type="text"
          role="combobox"
          aria-label="Objective"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && flat[active] ? `${base}-opt-${active}` : undefined}
          autoComplete="off"
          placeholder={open ? 'Search…' : undefined}
          className="min-h-control min-w-0 flex-1 bg-transparent outline-none"
          value={open ? query : (selected?.name ?? '')}
          onFocus={(event) => {
            show();
            event.target.select();
          }}
          onClick={show}
          onChange={(event) => {
            setOpen(true);
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              if (open) move(event.key === 'ArrowDown' ? 1 : -1);
              else show();
            } else if (event.key === 'Enter' && open) {
              event.preventDefault();
              const choice = flat[Math.min(active, flat.length - 1)];
              if (choice) pick(choice);
            } else if (event.key === 'Escape' && open) {
              event.preventDefault();
              event.stopPropagation();
              close();
            }
          }}
        />
        <ChevronDown aria-hidden size={16} className="shrink-0 text-muted" />
      </div>
      {open && (
        <div
          ref={list}
          id={listId}
          role="listbox"
          aria-label="Objectives"
          // The list never takes focus, so the input keeps the keyboard.
          onMouseDown={(event) => event.preventDefault()}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-lg"
        >
          {flat.length === 0 && <p className="px-2 py-2 text-sm text-muted">Nothing matches.</p>}
          {groups.map((group) => (
            <div key={group.key} role="group" aria-labelledby={`${base}-group-${group.key}`}>
              <p id={`${base}-group-${group.key}`} className="px-2 pt-2 pb-1 text-xs font-medium text-muted uppercase">
                {group.label}
              </p>
              {group.choices.map((choice) => {
                position += 1;
                const index = position;
                return (
                  <div
                    key={choice.id}
                    id={`${base}-opt-${index}`}
                    role="option"
                    aria-selected={choice.id === value}
                    data-active={index === active}
                    data-objective-id={choice.id}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => pick(choice)}
                    className={`flex min-h-control cursor-pointer items-center gap-2 rounded-md px-2 ${choice.kind === 'generator' ? 'pl-6' : ''} ${
                      index === active ? 'bg-raised' : ''
                    } ${choice.id === value ? 'font-semibold text-accent' : ''}`}
                  >
                    <img src={iconOf(choice)} alt="" width={24} height={24} loading="lazy" className="size-6 shrink-0 object-contain" />
                    <span className="min-w-0 flex-1 truncate">{choice.name}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
