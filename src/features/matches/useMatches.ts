import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import type { ApiResult } from '@/mocks/common/types';
import type { Match, MatchListQuery, UnmatchResult } from '@/mocks/matches/types';

export const MATCH_PAGE_SIZE = 20;
export type MatchSort = NonNullable<MatchListQuery['sort']>;

interface MatchesState {
  /** `loading` = lần tải đầu, chưa có gì để hiện. Tải lại sau đó giữ danh sách cũ và bật `busy`. */
  status: 'loading' | 'ready' | 'error';
  busy: boolean;
  items: Match[];
  total: number;
  page: number;
  error: string | null;
}

const INITIAL: MatchesState = { status: 'loading', busy: true, items: [], total: 0, page: 1, error: null };

/** Danh sách match theo tìm kiếm + sắp xếp, có "Xem thêm", tự tải lại khi có match / tin nhắn mới. */
export function useMatches({ query, sort }: { query: string; sort: MatchSort }) {
  const [state, setState] = useState<MatchesState>(INITIAL);
  // Mỗi lần gọi có số thứ tự; chỉ kết quả của lần gọi mới nhất được dùng (gõ nhanh không hiện kết quả cũ).
  const requestId = useRef(0);

  const load = useCallback(async (page: number) => {
    const id = ++requestId.current;
    setState((s) => ({ ...s, busy: true }));
    const res = await api.listMatches({ query: query || undefined, sort, page, pageSize: MATCH_PAGE_SIZE });
    if (id !== requestId.current) return;
    if (!res.ok) {
      setState((s) => ({ ...s, status: 'error', busy: false, error: res.error.message }));
      return;
    }
    setState((s) => ({
      status: 'ready',
      busy: false,
      items: page === 1 ? res.data : [...s.items, ...res.data],
      total: res.meta.total,
      page,
      error: null,
    }));
  }, [query, sort]);

  useEffect(() => {
    void load(1);
  }, [load]);

  useEffect(() => {
    const off = api.onEvent((e) => {
      if (e.type === 'match:new' || e.type === 'chat:message') void load(1);
    });
    return () => { off(); };
  }, [load]);

  const unmatch = useCallback(async (matchId: string): Promise<ApiResult<UnmatchResult>> => {
    const res = await api.unmatch(matchId);
    if (res.ok) {
      setState((s) => ({ ...s, items: s.items.filter((m) => m.id !== matchId), total: Math.max(0, s.total - 1) }));
    }
    return res;
  }, []);

  return {
    ...state,
    hasMore: state.status === 'ready' && state.items.length < state.total,
    reload: () => load(1),
    loadMore: () => load(state.page + 1),
    unmatch,
  };
}
