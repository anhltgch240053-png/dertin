import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { api } from '@/lib/api';

describe('App shell', () => {
  it('mở trang Khám phá mặc định và điều hướng được', async () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Khám phá' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Hẹn đi chơi/ }));
    expect(screen.getByRole('heading', { name: 'Hẹn đi chơi' })).toBeInTheDocument();
  });

  it('chatbot PawPal trả lời (web fallback dùng mock offline)', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /Hỏi PawPal/ }));
    await userEvent.type(screen.getByLabelText('Câu hỏi cho PawPal'), 'làm sao để quẹt?{enter}');
    expect(await screen.findByText(/Quẹt phải/)).toBeInTheDocument();
  });

  it('PawPal gửi { messages } không kèm lời chào và hiện message khi API báo lỗi', async () => {
    const spy = vi.spyOn(api, 'askAssistant').mockResolvedValue({
      ok: false, error: { code: 'RATE_LIMITED', message: 'Bạn hỏi PawPal hơi nhanh, chờ một chút rồi thử lại nhé.' },
    });
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /Hỏi PawPal/ }));
    await userEvent.type(screen.getByLabelText('Câu hỏi cho PawPal'), 'xin chào{enter}');
    expect(await screen.findByText(/hơi nhanh/)).toBeInTheDocument();
    expect(spy).toHaveBeenCalledWith({ messages: [{ role: 'user', content: 'xin chào' }] });
    spy.mockRestore();
  });
});
