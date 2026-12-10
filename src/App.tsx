import { useState } from 'react';
import type { NavParams, PageProps, Route } from '@/lib/types';
import { Sidebar } from '@/components/Sidebar';
import { DiscoverPage } from '@/features/discover/DiscoverPage';
import { MatchesPage } from '@/features/matches/MatchesPage';
import { ChatPage } from '@/features/chat/ChatPage';
import { PlaydatesPage } from '@/features/playdates/PlaydatesPage';
import { ProfilePage } from '@/features/onboarding/ProfilePage';
import { AssistantWidget } from '@/features/assistant/AssistantWidget';

const PAGES: Record<Route, (props: PageProps) => React.JSX.Element> = {
  discover: DiscoverPage,
  matches: MatchesPage,
  chat: ChatPage,
  playdates: PlaydatesPage,
  profile: ProfilePage,
};

export default function App() {
  // Màn hiện tại + ngữ cảnh (vd. matchId khi bấm "Nhắn tin" trên thẻ match). Sidebar chuyển màn không kèm ngữ cảnh.
  const [nav, setNav] = useState<{ route: Route } & NavParams>({ route: 'discover' });
  const navigate = (route: Route, params: NavParams = {}) => setNav({ route, ...params });
  const Page = PAGES[nav.route];
  return (
    <div className="app">
      <Sidebar current={nav.route} onNavigate={(route) => navigate(route)} />
      <main className="main">
        <Page key={`${nav.route}:${nav.matchId ?? ''}`} matchId={nav.matchId} onNavigate={navigate} />
      </main>
      <AssistantWidget />
    </div>
  );
}
