import { PagePlaceholder } from '@/components/PagePlaceholder';

export function MatchesPage() {
  return (
    <PagePlaceholder
      title="Match của bạn"
      description="Danh sách những người đã match với bạn."
      owner="feature/matches-chat"
      todos={['Lưới thẻ match (avatar thú cưng, tên, điểm hợp)', 'Nút mở chat / tạo lịch hẹn', 'Bỏ match']}
    />
  );
}
