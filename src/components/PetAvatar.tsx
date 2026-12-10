import { useState } from 'react';
import { speciesIcon } from '@/lib/format';

/**
 * Scheme ảnh mà app tải được hiện nay. Ảnh thú cưng dùng `media://` (design/api/README.md §3) nhưng
 * electron/main.cjs CHƯA đăng ký protocol này → thêm 'media:' vào đây khi main process phục vụ ảnh,
 * nếu không mỗi ảnh sẽ là một request lỗi (ERR_UNKNOWN_URL_SCHEME) trong console.
 */
const LOADABLE_SCHEMES = ['http:', 'https:', 'data:', 'blob:', 'file:'];

export function canLoadPhoto(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    return LOADABLE_SCHEMES.includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

/**
 * Ảnh đại diện tròn. Không có ảnh, ảnh chưa tải được (scheme chưa hỗ trợ) hoặc ảnh lỗi → icon theo loài trên nền mềm.
 */
export function PetAvatar({ photoUrl, species, label }: { photoUrl: string | null | undefined; species: string; label: string }) {
  const [failed, setFailed] = useState(false);
  const showPhoto = canLoadPhoto(photoUrl) && !failed;
  return (
    <span className="avatar" role="img" aria-label={label}>
      {showPhoto ? (
        <img className="avatar__img" src={photoUrl ?? undefined} alt="" onError={() => setFailed(true)} />
      ) : (
        <span className="avatar__icon" aria-hidden="true">{speciesIcon(species)}</span>
      )}
    </span>
  );
}
