import { PagePlaceholder } from '@/components/PagePlaceholder';

export function ChatPage() {
  return (
    <PagePlaceholder
      title="Tin nhắn"
      description="Trò chuyện với các match để lên kèo."
      owner="feature/matches-chat"
      todos={['Danh sách hội thoại + khung chat', 'Lưu tin nhắn (electron store)', 'Gợi ý câu mở đầu bằng AI']}
    />
  );
}
