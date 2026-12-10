// Đặc tả: design/api/assistant.md

export interface AssistantMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AskAssistantInput {
  /** 1–20 tin, tin cuối phải là của `user`, mỗi tin ≤ 2000 ký tự. */
  messages: AssistantMessage[];
}

export interface AssistantReply {
  reply: string;
  source: 'claude' | 'offline';
}

export interface AppInfo {
  version: string;
  aiEnabled: boolean;
  platform: 'win32' | 'darwin' | 'linux' | 'web';
}
