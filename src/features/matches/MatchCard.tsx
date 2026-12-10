import { useEffect, useRef, useState } from 'react';
import { PetAvatar } from '@/components/PetAvatar';
import { formatPlaydateTime, messagePreview, speciesIcon } from '@/lib/format';
import type { Match } from '@/mocks/matches/types';

/** id của nút ⋯ – trang dùng để trả focus về đúng thẻ sau khi đóng hộp thoại. */
export const matchMenuButtonId = (matchId: string) => `match-menu-${matchId}`;

export function MatchCard({
  match,
  onOpenChat,
  onPlanPlaydate,
  onRequestUnmatch,
}: {
  match: Match;
  onOpenChat: (match: Match) => void;
  onPlanPlaydate: (match: Match) => void;
  onRequestUnmatch: (match: Match) => void;
}) {
  const { profile, score, lastMessage, unreadCount, nextPlaydate } = match;
  const name = profile.displayName;
  const firstPet = profile.pets[0];
  const nameId = `match-name-${match.id}`;
  const place = [profile.district, profile.city].filter(Boolean).join(', ');

  return (
    <article className="card match-card" aria-labelledby={nameId}>
      <div className="match-card__head">
        <PetAvatar
          photoUrl={firstPet?.photos[0] ?? profile.avatarUrl}
          species={firstPet?.species ?? 'other'}
          label={firstPet ? `Ảnh của ${firstPet.name}` : `Ảnh của ${name}`}
        />
        <div className="match-card__who">
          <h2 id={nameId} className="match-card__name">{name}</h2>
          <p className="match-card__pets">{profile.pets.map((p) => `${speciesIcon(p.species)} ${p.name}`).join(' · ')}</p>
          {place && <p className="match-card__place">{place}</p>}
        </div>
        <span className="badge badge--score">{score}% hợp</span>
      </div>

      <p className={lastMessage ? 'match-card__preview' : 'match-card__preview match-card__preview--empty'}>
        {messagePreview(lastMessage, profile.id)}
        {unreadCount > 0 && <span className="badge badge--unread">{unreadCount} tin mới</span>}
      </p>
      {nextPlaydate && (
        <p className="match-card__playdate">
          <span aria-hidden="true">📅 </span>Hẹn {formatPlaydateTime(nextPlaydate.startsAt)}
        </p>
      )}

      <div className="match-card__actions">
        <button type="button" className="btn btn--primary" aria-label={`Nhắn tin với ${name}`} onClick={() => onOpenChat(match)}>
          Nhắn tin
        </button>
        <button type="button" className="btn btn--ghost" aria-label={`Hẹn đi chơi với ${name}`} onClick={() => onPlanPlaydate(match)}>
          Hẹn đi chơi
        </button>
        <CardMenu matchId={match.id} name={name} onUnmatch={() => onRequestUnmatch(match)} />
      </div>
    </article>
  );
}

/** Nút ⋯ và menu nhỏ chứa "Bỏ match". Esc hoặc bấm ra ngoài để đóng. */
function CardMenu({ matchId, name, onUnmatch }: { matchId: string; name: string; onUnmatch: () => void }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    itemRef.current?.focus();
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  return (
    <div className="menu-anchor" ref={wrapRef}>
      <button
        ref={buttonRef}
        id={matchMenuButtonId(matchId)}
        type="button"
        className="btn btn--ghost btn--icon"
        aria-label={`Tuỳ chọn cho match với ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">⋯</span>
      </button>
      {open && (
        <div className="menu" role="menu" aria-label={`Tuỳ chọn cho match với ${name}`} onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
          <button
            ref={itemRef}
            type="button"
            role="menuitem"
            className="menu-item menu-item--danger"
            onClick={() => { setOpen(false); onUnmatch(); }}
          >
            Bỏ match
          </button>
        </div>
      )}
    </div>
  );
}
