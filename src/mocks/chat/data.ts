import { vnTime } from '../common/helpers';
import { ME_ID } from '../profile/data';
import type { Message } from './types';

type MessageSeed = [id: string, matchId: string, senderId: string, text: string, createdAt: string, read: boolean];

const SEED: MessageSeed[] = [
  ['msg_lan001', 'mat_lan01', 'own_lan01', 'Chào bạn! Mochi nhìn đáng yêu quá 😍', vnTime(-19, 20, 10), true],
  ['msg_lan002', 'mat_lan01', ME_ID, 'Cảm ơn bạn! Bơ cũng xinh lắm. Bạn hay dắt Bơ đi đâu?', vnTime(-19, 20, 25), true],
  ['msg_lan003', 'mat_lan01', 'own_lan01', 'Mình hay đi quanh hồ Ba Mẫu buổi tối, cuối tuần thì ra Paw Cafe Trúc Bạch.', vnTime(-19, 20, 31), true],
  ['msg_lan004', 'mat_lan01', ME_ID, 'Hay thế, cuối tuần này mình rủ Mochi đi cùng được không?', vnTime(-4, 21, 0), true],
  ['msg_lan005', 'mat_lan01', 'own_lan01', 'Tiếc quá, Bơ đang bị đau chân nên mình phải huỷ hẹn hôm trước 😢', vnTime(-2, 19, 40), false],
  ['msg_lan006', 'mat_lan01', 'own_lan01', 'Tuần sau Bơ khoẻ rồi, mình đặt lịch lại ở Paw Cafe nha?', vnTime(-1, 21, 50), false],

  ['msg_duc001', 'mat_duc04', ME_ID, 'Chào Đức, mình chưa nuôi thỏ bao giờ nhưng Mochi rất tò mò về Bông 😄', vnTime(-14, 9, 0), true],
  ['msg_duc002', 'mat_duc04', 'own_duc04', 'Haha, Bông hiền lắm, chỉ cần cún không đuổi là được.', vnTime(-14, 9, 12), true],
  ['msg_duc003', 'mat_duc04', ME_ID, 'Mochi sẽ được dạy dỗ nghiêm túc trước khi gặp!', vnTime(-14, 9, 15), true],
  ['msg_duc004', 'mat_duc04', 'own_duc04', 'Hôm picnic vui quá, lần sau mình mang thêm thảm cỏ cho Bông nhé.', vnTime(-6, 19, 30), true],
  ['msg_duc005', 'mat_duc04', ME_ID, 'Ok bạn, ảnh hôm đó mình gửi qua Zalo rồi nhé.', vnTime(-6, 19, 45), true],

  ['msg_qua001', 'mat_quan02', 'own_quan02', 'Rocky cần bạn chạy cùng, Mochi chạy nổi 5km không? 🏃', vnTime(-8, 6, 50), true],
  ['msg_qua002', 'mat_quan02', ME_ID, 'Chân ngắn nhưng bền lắm, thử 3km trước nhé 😂', vnTime(-8, 7, 5), true],
  ['msg_qua003', 'mat_quan02', 'own_quan02', 'Ok, sáng thứ Bảy 6h ở cổng Công viên Thống Nhất nhé.', vnTime(-1, 22, 0), true],
  ['msg_qua004', 'mat_quan02', ME_ID, 'Chốt! Mình đặt lịch trong app rồi.', vnTime(-1, 22, 5), true],
];

export function seedMessages(): Message[] {
  return SEED.map(([id, matchId, senderId, text, createdAt, read]) => ({
    id, matchId, senderId, text, createdAt,
    readAt: read ? new Date(new Date(createdAt).getTime() + 5 * 60_000).toISOString() : null,
    clientId: senderId === ME_ID ? `cli-${id.slice(4)}-seed` : null,
  }));
}

/** Câu đối phương tự trả lời trong mock (chỉ khi `autoReply` bật). */
export const AUTO_REPLIES = [
  'Hay quá! Để mình hỏi lịch rồi báo bạn nhé 🐾',
  'Bé nhà mình chắc thích lắm đó!',
  'Ok bạn, cuối tuần này mình rảnh.',
  'Haha đáng yêu ghê 😆',
];
