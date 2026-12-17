/**
 * Sera mark: a speech bubble whose tail points down-left, holding a small "s" path.
 * One colour, built from simple geometry so it stays sharp from 16px to poster size.
 */
export function SeraMark({ size = 36, tone = 'brand' }: { size?: number; tone?: 'brand' | 'ink' | 'light' }) {
  const fill = tone === 'light' ? '#ffffff' : tone === 'ink' ? 'var(--ink)' : 'var(--brand)';
  const stroke = tone === 'light' ? 'var(--brand)' : '#ffffff';
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Sera" className="sera-mark">
      <path d="M24 4c11.6 0 20 7.9 20 18.6S35.6 41.2 24 41.2c-2.2 0-4.3-.3-6.2-.8L8.4 44.6c-1 .4-2-.5-1.6-1.5l2.6-6.6C6 33.1 4 28.1 4 22.6 4 11.9 12.4 4 24 4z" fill={fill} />
      <path d="M29.6 15.6c-1.3-1.5-3.3-2.3-5.6-2.3-3.4 0-5.8 1.9-5.8 4.6 0 6 11.6 3.6 11.6 9.7 0 2.9-2.6 5-6.2 5-2.6 0-4.9-1-6.2-2.8"
        fill="none" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

/** Mark + wordmark. The wordmark is set in the display serif to give the concierge a human voice. */
export function SeraLogo({ tagline }: { tagline?: string }) {
  return (
    <span className="sera-logo">
      <SeraMark size={34} />
      <span className="sera-logo-text">
        <span className="sera-wordmark">Sera</span>
        {tagline && <small>{tagline}</small>}
      </span>
    </span>
  );
}
