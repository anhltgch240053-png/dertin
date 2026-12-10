import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MatchesPage } from '@/features/matches/MatchesPage';
import { api } from '@/lib/api';
import { clearListeners, configureMocks, mockApi, resetMockStore } from '@/mocks';
import { store } from '@/mocks/store';

const onNavigate = vi.fn();

beforeEach(() => {
  configureMocks({ latencyMs: 0, autoReply: false });
  resetMockStore();
  clearListeners();
  onNavigate.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const renderPage = () => render(<MatchesPage onNavigate={onNavigate} />);
const cards = () => screen.queryAllByRole('article');
const cardOf = (name: string) => screen.getByRole('article', { name });
const names = () => cards().map((c) => within(c).getByRole('heading', { level: 2 }).textContent);

describe('MatchesPage – danh sách', () => {
  it('hiện 4 match với tên, điểm, tin mới, lời chào đầu tiên và lịch hẹn sắp tới', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { level: 1, name: 'Match của bạn (4)' })).toBeInTheDocument();
    expect(cards()).toHaveLength(4);

    const lan = cardOf('Nguyễn Thu Lan');
    expect(within(lan).getByText('85% hợp')).toBeInTheDocument();
    expect(within(lan).getByText('2 tin mới')).toBeInTheDocument();
    expect(within(lan).getByText(/🐶 Bơ/)).toBeInTheDocument();
    expect(within(lan).getByRole('img', { name: 'Ảnh của Bơ' })).toBeInTheDocument();

    expect(within(cardOf('Phan Ngọc Mai')).getByText(/Gửi lời chào đầu tiên/)).toBeInTheDocument();
    const quan = cardOf('Trần Minh Quân');
    expect(within(quan).getByText(/^Hẹn (CN|T\d), \d{2}\/\d{2} · \d{2}:\d{2}$/)).toBeInTheDocument();
    expect(within(quan).getByText(/^Bạn: Chốt!/)).toBeInTheDocument();
  });

  it('mặc định hoạt động gần nhất trước; "Hợp nhất" sắp theo điểm giảm dần', async () => {
    renderPage();
    await screen.findByRole('heading', { level: 1, name: 'Match của bạn (4)' });
    expect(names()).toEqual(['Trần Minh Quân', 'Nguyễn Thu Lan', 'Phan Ngọc Mai', 'Phạm Anh Đức']);

    await userEvent.selectOptions(screen.getByRole('combobox'), 'score');
    await waitFor(() => expect(names()[0]).toBe('Nguyễn Thu Lan'));
    const scores = cards().map((c) => Number(within(c).getByText(/% hợp$/).textContent?.replace('% hợp', '')));
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it('tìm theo tên chủ nuôi hoặc thú cưng, không phân biệt dấu, và có trạng thái không tìm thấy', async () => {
    renderPage();
    await screen.findByRole('heading', { level: 1, name: 'Match của bạn (4)' });
    const search = screen.getByRole('searchbox', { name: 'Tìm theo tên chủ nuôi hoặc thú cưng' });

    // "duc" khớp "Phạm Anh Đức" (đ → d, bỏ dấu)
    await userEvent.type(search, 'duc');
    await waitFor(() => expect(names()).toEqual(['Phạm Anh Đức']));
    expect(screen.getByText('1 kết quả')).toBeInTheDocument();

    // "bo" khớp tên thú cưng: Bơ (Lan) và Bông (Đức)
    await userEvent.clear(search);
    await userEvent.type(search, 'bo');
    await waitFor(() => expect(names().sort()).toEqual(['Nguyễn Thu Lan', 'Phạm Anh Đức']));

    await userEvent.clear(search);
    await userEvent.type(search, 'zzz');
    expect(await screen.findByText('Không tìm thấy ai khớp “zzz”')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Xoá tìm kiếm' }));
    await waitFor(() => expect(cards()).toHaveLength(4));
  });

  it('"Xem thêm" tải trang tiếp theo khi có hơn 20 match', async () => {
    for (let i = 0; i < 20; i++) store.matches.push({ id: `mat_extra${i}`, profileId: 'own_hoa03', createdAt: '2026-11-01T00:00:00.000Z' });
    renderPage();
    await screen.findByRole('heading', { level: 1, name: 'Match của bạn (24)' });
    expect(cards()).toHaveLength(20);
    await userEvent.click(screen.getByRole('button', { name: 'Xem thêm' }));
    await waitFor(() => expect(cards()).toHaveLength(24));
    expect(screen.queryByRole('button', { name: 'Xem thêm' })).not.toBeInTheDocument();
  });

  it('match mới (sự kiện match:new) tự xuất hiện', async () => {
    renderPage();
    await screen.findByRole('heading', { level: 1, name: 'Match của bạn (4)' });
    await act(async () => { await mockApi.swipe({ targetProfileId: 'own_linh09', action: 'like' }); });
    expect(await screen.findByRole('article', { name: 'Ngô Khánh Linh' })).toBeInTheDocument();
  });
});

describe('MatchesPage – hành động', () => {
  it('Nhắn tin / Hẹn đi chơi mở đúng màn với matchId', async () => {
    renderPage();
    const lan = await screen.findByRole('article', { name: 'Nguyễn Thu Lan' });
    await userEvent.click(within(lan).getByRole('button', { name: 'Nhắn tin với Nguyễn Thu Lan' }));
    expect(onNavigate).toHaveBeenLastCalledWith('chat', { matchId: 'mat_lan01' });
    await userEvent.click(within(lan).getByRole('button', { name: 'Hẹn đi chơi với Nguyễn Thu Lan' }));
    expect(onNavigate).toHaveBeenLastCalledWith('playdates', { matchId: 'mat_lan01' });
  });

  it('Bỏ match: Huỷ / Esc giữ nguyên và trả focus về nút ⋯; xác nhận thì xoá thẻ và thông báo', async () => {
    renderPage();
    await screen.findByRole('heading', { level: 1, name: 'Match của bạn (4)' });
    const menuButton = screen.getByRole('button', { name: 'Tuỳ chọn cho match với Nguyễn Thu Lan' });

    // Huỷ
    await userEvent.click(menuButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Bỏ match' }));
    const dialog = screen.getByRole('dialog', { name: 'Bỏ match với Nguyễn Thu Lan?' });
    expect(within(dialog).getByText(/tin nhắn sẽ bị xoá/)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Huỷ' })).toHaveFocus();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Huỷ' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(menuButton).toHaveFocus();
    expect(cards()).toHaveLength(4);

    // Esc
    await userEvent.click(menuButton);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Bỏ match' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(menuButton).toHaveFocus();

    // Xác nhận
    await userEvent.click(menuButton);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Bỏ match' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Bỏ match' }));
    await waitFor(() => expect(screen.queryByRole('article', { name: 'Nguyễn Thu Lan' })).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('Đã bỏ match với Nguyễn Thu Lan.');
    expect(screen.getByRole('heading', { level: 1, name: 'Match của bạn (3)' })).toHaveFocus();
    expect(store.matches.some((m) => m.id === 'mat_lan01')).toBe(false);
  });

  it('menu ⋯ đóng bằng Esc', async () => {
    renderPage();
    await screen.findByRole('heading', { level: 1, name: 'Match của bạn (4)' });
    const menuButton = screen.getByRole('button', { name: 'Tuỳ chọn cho match với Phan Ngọc Mai' });
    await userEvent.click(menuButton);
    expect(screen.getByRole('menuitem', { name: 'Bỏ match' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(menuButton).toHaveFocus();
  });

  it('bỏ match lỗi → hộp thoại hiện lý do, thẻ vẫn còn', async () => {
    vi.spyOn(api, 'unmatch').mockResolvedValueOnce({ ok: false, error: { code: 'NOT_FOUND', message: 'Không tìm thấy match này.' } });
    renderPage();
    await screen.findByRole('heading', { level: 1, name: 'Match của bạn (4)' });
    await userEvent.click(screen.getByRole('button', { name: 'Tuỳ chọn cho match với Phạm Anh Đức' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Bỏ match' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Bỏ match' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Không tìm thấy match này.');
    expect(cards()).toHaveLength(4);
  });
});

describe('MatchesPage – trạng thái rỗng và lỗi', () => {
  it('chưa có match → "Chưa có match nào" + Đi quẹt thôi', async () => {
    store.matches = [];
    renderPage();
    expect(await screen.findByText('Chưa có match nào')).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Đi quẹt thôi' }));
    expect(onNavigate).toHaveBeenCalledWith('discover');
  });

  it('lỗi tải → hiện lý do + Thử lại tải lại được', async () => {
    vi.spyOn(api, 'listMatches').mockResolvedValueOnce({ ok: false, error: { code: 'INTERNAL_ERROR', message: 'Có lỗi xảy ra, thử lại sau.' } });
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Có lỗi xảy ra, thử lại sau.');
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Match của bạn (4)' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
