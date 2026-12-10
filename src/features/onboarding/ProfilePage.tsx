import { PagePlaceholder } from '@/components/PagePlaceholder';

export function ProfilePage() {
  return (
    <PagePlaceholder
      title="Hồ sơ"
      description="Thông tin của bạn và các bé thú cưng."
      owner="feature/onboarding-profile"
      todos={['Onboarding lần đầu mở app', 'Form chủ nuôi + nhiều thú cưng (types.ts)', 'Upload ảnh thú cưng', 'Sở thích / hoạt động muốn tham gia']}
    />
  );
}
