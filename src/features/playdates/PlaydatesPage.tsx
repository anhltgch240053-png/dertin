import { PagePlaceholder } from '@/components/PagePlaceholder';

export function PlaydatesPage() {
  return (
    <PagePlaceholder
      title="Hẹn đi chơi"
      description="Lên lịch dắt boss đi dạo, cafe thú cưng, công viên…"
      owner="feature/playdates"
      todos={['Form tạo lịch hẹn (hoạt động, địa điểm, thời gian)', 'Danh sách sắp tới / đã qua', 'Nhắc lịch bằng Notification của hệ điều hành']}
    />
  );
}
