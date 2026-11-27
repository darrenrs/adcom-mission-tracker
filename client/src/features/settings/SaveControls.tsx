import { useState } from 'react';
import { formatAmount } from '@/domain/inputSteps';
import { TITLES } from '@/domain/titles';
import type { SaveBundle } from '@/storage/documents';
import { useTracker } from '@/state/store';
const button = 'min-h-control rounded-lg border border-line px-3 py-2 text-sm font-medium hover:bg-raised';
export function SaveControls() {
  const exportSave = useTracker((s) => s.exportSave);
  const inspect = useTracker((s) => s.inspectImport);
  const importSave = useTracker((s) => s.importSave);
  const [candidate, setCandidate] = useState<{ raw: string; bundle: SaveBundle } | null>(null);
  const [message, setMessage] = useState('');
  const number = (n: number) => formatAmount(n, TITLES.adcom.powers);
  function download() {
    const url = URL.createObjectURL(new Blob([exportSave()], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'adcom-mission-tracker-save.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button className={`${button} flex-1`} onClick={download}>
          Export save
        </button>
        <label
          className={`${button} flex flex-1 cursor-pointer items-center justify-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent`}
        >
          Import save
          <input
            aria-label="Import save file"
            className="sr-only"
            type="file"
            accept=".json,application/json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              setCandidate(null);
              setMessage('');
              if (!file) return;
              if (file.size > 8 * 1_048_576) {
                setMessage('Save file is too large.');
                return;
              }
              void file
                .text()
                .then((raw) => {
                  try {
                    setCandidate({ raw, bundle: inspect(raw) });
                  } catch {
                    setMessage('This file is not a valid tracker v2 save.');
                  }
                })
                .catch(() => setMessage('The save file could not be read.'));
            }}
          />
        </label>
      </div>
      {candidate && (
        <div className="space-y-2 rounded-lg border border-line bg-canvas p-3">
          <p className="font-semibold">Save ready to import</p>
          {(['adcom', 'ages'] as const).map((key) => (
            <p className="text-sm" key={key}>
              {key === 'adcom' ? 'AdVenture Communist' : 'AdVenture Ages'}: Rank {number(candidate.bundle.games[key].rank)},{' '}
              {number(Object.keys(candidate.bundle.games[key].events).length)} saved events
            </p>
          ))}
          <p className="text-sm text-muted">This replaces your current saves for both games and your settings.</p>
          <div className="flex flex-wrap gap-2">
            <button
              className="min-h-control rounded-lg bg-danger px-3 text-sm text-white"
              onClick={() => {
                try {
                  importSave(candidate.raw);
                  setCandidate(null);
                  setMessage('Save imported.');
                } catch {
                  setMessage('The save could not be replaced. Your existing saves have been kept.');
                }
              }}
            >
              Replace saves
            </button>
            <button className={button} onClick={() => setCandidate(null)}>
              Cancel import
            </button>
          </div>
        </div>
      )}
      <p role="status" className="text-sm text-muted">
        {message}
      </p>
    </div>
  );
}
