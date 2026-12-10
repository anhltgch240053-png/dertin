import type { Route } from '@/lib/types';

const ITEMS: { route: Route; label: string }[] = [
  { route: 'discover', label: '🐾 Khám phá' },
  { route: 'matches', label: '💞 Match' },
  { route: 'chat', label: '💬 Tin nhắn' },
  { route: 'playdates', label: '📅 Hẹn đi chơi' },
  { route: 'profile', label: '🙂 Hồ sơ' },
];

export function Sidebar({ current, onNavigate }: { current: Route; onNavigate: (r: Route) => void }) {
  return (
    <nav className="sidebar" aria-label="Điều hướng chính">
      <div className="brand">PawMatch</div>
      {ITEMS.map((item) => (
        <button
          key={item.route}
          className="nav-item"
          aria-current={current === item.route ? 'page' : undefined}
          onClick={() => onNavigate(item.route)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}
