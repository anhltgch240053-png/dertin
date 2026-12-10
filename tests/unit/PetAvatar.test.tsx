import { fireEvent, render, screen } from '@testing-library/react';
import { canLoadPhoto, PetAvatar } from '@/components/PetAvatar';

describe('PetAvatar', () => {
  it('chỉ tải ảnh có scheme app hỗ trợ; media:// (chưa có protocol) → icon, không gửi request lỗi', () => {
    expect(canLoadPhoto('https://example.com/a.webp')).toBe(true);
    expect(canLoadPhoto('data:image/png;base64,AAAA')).toBe(true);
    expect(canLoadPhoto('media://photos/pet_bo0001-1.webp')).toBe(false);
    expect(canLoadPhoto(null)).toBe(false);
    expect(canLoadPhoto('không phải url')).toBe(false);
  });

  it('ảnh media:// hiện icon theo loài, có nhãn cho trình đọc màn hình', () => {
    const { container } = render(<PetAvatar photoUrl="media://photos/x.webp" species="rabbit" label="Ảnh của Bông" />);
    expect(screen.getByRole('img', { name: 'Ảnh của Bông' })).toHaveTextContent('🐰');
    expect(container.querySelector('img')).toBeNull();
  });

  it('ảnh https hiện <img>; ảnh lỗi thì chuyển sang icon', () => {
    const { container } = render(<PetAvatar photoUrl="https://example.com/bo.webp" species="dog" label="Ảnh của Bơ" />);
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    fireEvent.error(img!);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('img', { name: 'Ảnh của Bơ' })).toHaveTextContent('🐶');
  });
});
