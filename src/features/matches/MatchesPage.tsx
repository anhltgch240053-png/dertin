import { useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import type { PageProps } from '@/lib/types';
import type { Match } from '@/mocks/matches/types';
import { MatchCard, matchMenuButtonId } from './MatchCard';
import { useDebouncedValue } from './useDebouncedValue';
import { useMatches, type MatchSort } from './useMatches';

const SEARCH_DEBOUNCE_MS = 250;

/** Màn 💞 Match – docs/USER_FLOWS.md §5, design/api/matches.md. */
export function MatchesPage({ onNavigate }: PageProps) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<MatchSort>('recent');
  const query = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const { status, busy, items, total, error, hasMore, reload, loadMore, unmatch } = useMatches({ query, sort });

  const [target, setTarget] = useState<Match | null>(null);
  const [unmatching, setUnmatching] = useState(false);
  const [unmatchError, setUnmatchError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);

  const hasAnyMatch = total > 0 || query !== '';

  function requestUnmatch(match: Match) {
    setUnmatchError(null);
    setTarget(match);
  }

  async function confirmUnmatch() {
    if (!target) return;
    setUnmatching(true);
    const res = await unmatch(target.id);
    setUnmatching(false);
    if (!res.ok) {
      setUnmatchError(res.error.message);
      return;
    }
    setNotice(`Đã bỏ match với ${target.profile.displayName}.`);
    setTarget(null);
  }

  return (
    <section className="page" aria-labelledby="page-title" aria-busy={busy}>
      <h1 id="page-title" ref={headingRef} tabIndex={-1}>
        Match của bạn{status === 'ready' && !query ? ` (${total})` : ''}
      </h1>
      <p>Những người đã match với bạn. Nhắn tin để làm quen, rồi hẹn nhau cho các bé đi chơi.</p>
      <p className="status-line" role="status" aria-live="polite">{notice}</p>

      {hasAnyMatch && (
        <div className="toolbar">
          <input
            className="input"
            type="search"
            aria-label="Tìm theo tên chủ nuôi hoặc thú cưng"
            placeholder="Tìm theo tên chủ nuôi hoặc thú cưng…"
            maxLength={50}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <label className="toolbar__sort">
            Sắp xếp
            <select className="input" value={sort} onChange={(e) => setSort(e.target.value as MatchSort)}>
              <option value="recent">Gần đây</option>
              <option value="score">Hợp nhất</option>
            </select>
          </label>
        </div>
      )}

      {status === 'loading' && <p className="muted">Đang tải danh sách match…</p>}

      {status === 'error' && (
        <div className="card notice notice--error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn--ghost" onClick={() => void reload()}>Thử lại</button>
        </div>
      )}

      {status === 'ready' && total === 0 && !query && (
        <div className="empty-state">
          <span className="empty-state__icon" aria-hidden="true">🐾</span>
          <p className="empty-state__title">Chưa có match nào</p>
          <p>Quẹt phải những người bạn thích – khi họ cũng thích bạn, hai bạn sẽ gặp nhau ở đây.</p>
          <button type="button" className="btn btn--primary" onClick={() => onNavigate('discover')}>Đi quẹt thôi</button>
        </div>
      )}

      {status === 'ready' && items.length === 0 && query && (
        <div className="empty-state">
          <p className="empty-state__title">Không tìm thấy ai khớp “{query}”</p>
          <button type="button" className="btn btn--ghost" onClick={() => setSearch('')}>Xoá tìm kiếm</button>
        </div>
      )}

      {items.length > 0 && (
        <>
          {query && <p className="muted">{total} kết quả</p>}
          <div className="match-grid">
            {items.map((m) => (
              <MatchCard
                key={m.id}
                match={m}
                onOpenChat={(match) => onNavigate('chat', { matchId: match.id })}
                onPlanPlaydate={(match) => onNavigate('playdates', { matchId: match.id })}
                onRequestUnmatch={requestUnmatch}
              />
            ))}
          </div>
          {hasMore && (
            <div className="load-more">
              <button type="button" className="btn btn--ghost" onClick={() => void loadMore()} disabled={busy}>Xem thêm</button>
            </div>
          )}
        </>
      )}

      {target && (
        <ConfirmDialog
          title={`Bỏ match với ${target.profile.displayName}?`}
          description={
            <p>Toàn bộ tin nhắn sẽ bị xoá và các lịch hẹn sắp tới bị huỷ. Bạn sẽ không gặp lại người này ở Khám phá. Không thể hoàn tác.</p>
          }
          confirmLabel="Bỏ match"
          busy={unmatching}
          error={unmatchError}
          onConfirm={() => void confirmUnmatch()}
          onCancel={() => setTarget(null)}
          getReturnFocus={() => document.getElementById(matchMenuButtonId(target.id)) ?? headingRef.current}
        />
      )}
    </section>
  );
}
