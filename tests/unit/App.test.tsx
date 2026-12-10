import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';

describe('App shell', () => {
  it('mở trang Khám phá mặc định và điều hướng được', async () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Khám phá' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Hẹn đi chơi/ }));
    expect(screen.getByRole('heading', { name: 'Hẹn đi chơi' })).toBeInTheDocument();
  });

  it('chatbot PawPal trả lời (web fallback)', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: /Hỏi PawPal/ }));
    await userEvent.type(screen.getByLabelText('Câu hỏi cho PawPal'), 'xin chào{enter}');
    expect(await screen.findByText(/chế độ web/)).toBeInTheDocument();
  });
});
