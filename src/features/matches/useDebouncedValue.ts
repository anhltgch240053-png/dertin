import { useEffect, useState } from 'react';

/** Trả về `value` sau khi nó đứng yên `delayMs` ms (dùng cho ô tìm kiếm, tránh gọi API mỗi phím gõ). */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}
