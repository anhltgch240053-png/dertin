import { useState } from 'react';
import type { Route } from '@/lib/types';
import { Sidebar } from '@/components/Sidebar';
import { DiscoverPage } from '@/features/discover/DiscoverPage';
import { MatchesPage } from '@/features/matches/MatchesPage';
import { ChatPage } from '@/features/chat/ChatPage';
import { PlaydatesPage } from '@/features/playdates/PlaydatesPage';
import { ProfilePage } from '@/features/onboarding/ProfilePage';
import { AssistantWidget } from '@/features/assistant/AssistantWidget';

const PAGES: Record<Route, () => React.JSX.Element> = {
  discover: DiscoverPage,
  matches: MatchesPage,
  chat: ChatPage,
  playdates: PlaydatesPage,
  profile: ProfilePage,
};

export default function App() {
  const [route, setRoute] = useState<Route>('discover');
  const Page = PAGES[route];
  return (
    <div className="app">
      <Sidebar current={route} onNavigate={setRoute} />
      <main className="main">
        <Page />
      </main>
      <AssistantWidget />
    </div>
  );
}
