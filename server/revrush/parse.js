const text = (value) => (typeof value === 'string' && !/http|www\.|\/\//i.test(value) ? value.slice(0, 300) : '');
const key = (value) => (typeof value === 'string' && /^[a-z0-9_.-]+$/i.test(value) ? value : '');
function modification(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.ModificationType !== 'string') return null;
  const overrides = (Array.isArray(raw.Overrides) ? raw.Overrides : []).flatMap((entry) => {
    const value = entry?.Value;
    return typeof entry?.Key === 'string' &&
      key(entry.Key.replaceAll(':', '.')) &&
      (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) || (typeof value === 'string' && key(value)))
      ? [{ key: entry.Key, value }]
      : [];
  });
  const conditions = (
    raw.EnableConditions === undefined
      ? []
      : Array.isArray(raw.EnableConditions)
        ? raw.EnableConditions
        : [{ ConditionType: 'Unsupported' }]
  ).map((entry) => ({
    type: text(entry?.ConditionType),
    threshold: typeof entry?.Threshold === 'number' && entry.Threshold >= 0 ? entry.Threshold : NaN
  }));
  return {
    type: text(raw.ModificationType),
    icon: key(raw.Visuals?.IconKey),
    localizationKey: key(raw.Visuals?.LocalizationKey),
    conditions: conditions.map((entry) => ({ ...entry, threshold: Number.isFinite(entry.threshold) ? entry.threshold : null })),
    overrides
  };
}
/** Whitelist shape: upstream URLs, auth metadata and arbitrary nested fields never reach the browser. */
export function parseRevRushEvents(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .flatMap((entry) => {
      const start = Date.parse(entry?.startTime),
        end = Date.parse(entry?.endTime);
      const placement = entry?.data?.Placement === 'Evergreen' ? 'evergreen' : entry?.data?.Placement === 'LTE' ? 'lte' : null;
      if (
        entry?.type !== 'rev_rush' ||
        !key(entry.id) ||
        !placement ||
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        end <= start ||
        entry.isActive === false
      )
        return [];
      return [
        {
          id: key(entry.id),
          name: text(entry.displayName) || 'RevRush',
          start,
          end,
          placement,
          titleKey: key(entry.data.Modal?.TitleLocKey),
          icon: key(entry.data.EventIconKey || entry.data.Modal?.IconKey),
          pairs: (Array.isArray(entry.data.ModificationPairs) ? entry.data.ModificationPairs : [])
            .map((pair) => ({ free: modification(pair?.Original), premium: modification(pair?.Premium) }))
            .filter((pair) => pair.free || pair.premium)
        }
      ];
    })
    .sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
}
