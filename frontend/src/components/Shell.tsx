import { useEffect, useState, type ReactNode } from 'react';
import {
  Bell,
  CheckSquare,
  FileText,
  Home,
  LifeBuoy,
  MessageCircle,
  MoreHorizontal,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { SeraLogo, SeraMark } from './Logo';

export type PageKey = 'live' | 'dashboard' | 'documents' | 'missions' | 'risks' | 'approvals' | 'assistant';

type NavItem = { key: PageKey; label: string; short: string; icon: typeof Home; hint: string };

const NAV_ITEMS: NavItem[] = [
  { key: 'live', label: 'Live demo', short: 'Demo', icon: PhoneCall, hint: 'Sick student, doctor call' },
  { key: 'assistant', label: 'Ask Sera', short: 'Ask', icon: MessageCircle, hint: 'Questions in EN or HU' },
  { key: 'dashboard', label: 'Overview', short: 'Home', icon: Home, hint: 'What needs attention' },
  { key: 'documents', label: 'My documents', short: 'Docs', icon: FileText, hint: 'Letters and records' },
  { key: 'missions', label: 'Missions', short: 'Missions', icon: CheckSquare, hint: 'Next steps' },
  { key: 'risks', label: 'Risk check', short: 'Risks', icon: ShieldAlert, hint: 'Dates that clash' },
  { key: 'approvals', label: 'Approvals', short: 'Approvals', icon: Bell, hint: 'Nothing sent without you' },
];

/** On phones, four destinations sit in the tab bar and the rest open from "More". */
const TAB_KEYS: PageKey[] = ['live', 'assistant', 'dashboard', 'documents'];

export function Shell({
  page,
  onNavigate,
  onRefresh,
  refreshing,
  studentName,
  children,
}: {
  page: PageKey;
  onNavigate: (page: PageKey) => void;
  onRefresh: () => void;
  refreshing: boolean;
  studentName?: string | null;
  children: ReactNode;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const displayName = studentName || 'Demo student';
  const initials = displayName.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const current = NAV_ITEMS.find((item) => item.key === page) ?? NAV_ITEMS[0];

  useEffect(() => { setMoreOpen(false); window.scrollTo({ top: 0 }); }, [page]);
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMoreOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreOpen]);

  const go = (key: PageKey) => onNavigate(key);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>

      <aside className="rail" aria-label="Sera">
        <button className="rail-brand" onClick={() => go('dashboard')} aria-label="Sera, go to overview">
          <SeraLogo tagline="Campus concierge · Debrecen" />
        </button>

        <nav className="rail-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item, index) => {
            const Icon = item.icon;
            return (
              <div key={item.key} className="rail-slot">
                {index === 2 && <div className="rail-section">Workspace</div>}
                <button className={`rail-item ${page === item.key ? 'active' : ''}`} aria-current={page === item.key ? 'page' : undefined} onClick={() => go(item.key)}>
                  <Icon size={18} strokeWidth={1.9} />
                  <span className="rail-item-text"><span>{item.label}</span><small>{item.hint}</small></span>
                  {item.key === 'risks' && <span className="rail-dot" aria-label="Needs attention" />}
                </button>
              </div>
            );
          })}
        </nav>

        <div className="rail-foot">
          <div className="rail-help">
            <LifeBuoy size={16} />
            <p>Emergency? Call <a href="tel:112">112</a>. Sera is not a doctor or a lawyer.</p>
          </div>
          <div className="rail-profile">
            <span className="avatar">{initials}</span>
            <span><strong>{displayName}</strong><small>Demo workspace</small></span>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-mobile-brand"><SeraMark size={28} /><span>{current.label}</span></div>
          <div className="topbar-title"><span>Sera</span><span aria-hidden="true">/</span><strong>{current.label}</strong></div>
          <div className="topbar-actions">
            <span className="env-pill"><span className="env-dot" /> Demo data</span>
            <button className="icon-button" title="Refresh data" aria-label="Refresh data" onClick={onRefresh} disabled={refreshing}>
              <RefreshCw size={16} className={refreshing ? 'spin' : ''} />
            </button>
          </div>
        </header>

        <main id="main" className="page-content">{children}</main>

        <footer className="footer">
          <span>Sera · GDG on Campus University of Debrecen hackathon prototype</span>
          <span>Demo data only. Nothing is sent without the student's approval.</span>
        </footer>
      </div>

      <nav className="tabbar" aria-label="Main navigation">
        {TAB_KEYS.map((key) => {
          const item = NAV_ITEMS.find((n) => n.key === key)!;
          const Icon = item.icon;
          return (
            <button key={key} className={page === key ? 'active' : ''} aria-current={page === key ? 'page' : undefined} onClick={() => go(key)}>
              <Icon size={20} strokeWidth={1.9} /><span>{item.short}</span>
            </button>
          );
        })}
        <button className={!TAB_KEYS.includes(page) ? 'active' : ''} onClick={() => setMoreOpen(true)} aria-haspopup="dialog" aria-expanded={moreOpen}>
          <MoreHorizontal size={20} /><span>More</span>
        </button>
      </nav>

      {moreOpen && (
        <div className="sheet-backdrop" onClick={() => setMoreOpen(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="More pages" onClick={(event) => event.stopPropagation()}>
            <div className="sheet-head"><strong>More</strong><button className="icon-button" onClick={() => setMoreOpen(false)} aria-label="Close"><X size={16} /></button></div>
            {NAV_ITEMS.filter((item) => !TAB_KEYS.includes(item.key)).map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.key} className={`sheet-item ${page === item.key ? 'active' : ''}`} onClick={() => go(item.key)}>
                  <span className="sheet-icon"><Icon size={18} /></span>
                  <span><strong>{item.label}</strong><small>{item.hint}</small></span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
