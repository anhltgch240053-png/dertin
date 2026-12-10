// Domain model dùng chung toàn app. Thêm field mới ở đây trước khi dùng trong feature.
export type Species = 'dog' | 'cat' | 'rabbit' | 'bird' | 'other';

export interface Pet {
  id: string;
  name: string;
  species: Species;
  breed?: string;
  ageYears: number;
  size: 'S' | 'M' | 'L';
  energy: 1 | 2 | 3 | 4 | 5;
}

export interface OwnerProfile {
  id: string;
  displayName: string;
  city: string;
  bio?: string;
  interests: string[]; // vd. 'đi dạo', 'cafe thú cưng', 'chạy bộ'
  pets: Pet[];
}

export interface Match {
  id: string;
  profileIds: [string, string];
  createdAt: string;
}

export interface Playdate {
  id: string;
  matchId: string;
  activity: string;
  place: string;
  startsAt: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export type Route = 'discover' | 'matches' | 'chat' | 'playdates' | 'profile';
