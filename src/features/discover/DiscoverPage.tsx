import { PagePlaceholder } from '@/components/PagePlaceholder';

export function DiscoverPage() {
  return (
    <PagePlaceholder
      title="Khám phá"
      description="Quẹt trái/phải các bạn nuôi thú cưng gần bạn."
      owner="feature/discover-swipe"
      todos={[
        'Card stack hiển thị hồ sơ + thú cưng + điểm hợp nhau (lib/matching.ts)',
        'Like / Pass bằng nút, kéo thả và phím ← →',
        'Bộ lọc: loài, thành phố, hoạt động',
        'Modal "It\'s a Pawty!" khi match',
      ]}
    />
  );
}
