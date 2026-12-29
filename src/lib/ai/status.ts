export function commanderStatus(opts: { apiKey?: string | null }) {
  const online = Boolean(opts.apiKey && opts.apiKey.trim());
  return {
    online,
    label: online ? "COMMANDER AI online" : "COMMANDER AI offline",
    reason: online ? null : "OPENROUTER_API_KEY is not set. Financial and task systems continue without AI.",
  };
}
