import type { Energy, MyProfile, Pet, PetSex, PetSize, PublicProfile, Species } from './types';

export const ME_ID = 'own_me0001';

type PetSeed = [
  id: string, name: string, species: Species, breed: string | null, ageMonths: number,
  sex: PetSex, size: PetSize, energy: Energy, temperament: string[], bio: string | null, photoCount: number,
];

function pet(ownerId: string, [id, name, species, breed, ageMonths, sex, size, energy, temperament, bio, photoCount]: PetSeed): Pet {
  return {
    id, ownerId, name, species, breed, ageMonths, sex, size, energy,
    vaccinated: ageMonths >= 3,
    neutered: ageMonths >= 12 && energy <= 3,
    temperament, bio,
    photos: Array.from({ length: photoCount }, (_, i) => `media://photos/${id}-${i + 1}.webp`),
    createdAt: '2026-09-14T03:20:00.000Z',
    updatedAt: '2026-11-02T12:45:00.000Z',
  };
}

export function seedMe(): MyProfile {
  return {
    id: ME_ID,
    displayName: 'Minh Anh',
    avatarUrl: null,
    city: 'Hà Nội',
    district: 'Cầu Giấy',
    bio: 'Sen của một bé corgi tăng động. Cuối tuần hay dắt Mochi ra công viên Nghĩa Đô, tìm bạn chạy cùng!',
    interests: ['đi dạo', 'cafe thú cưng', 'chụp ảnh'],
    pets: [pet(ME_ID, ['pet_mochi1', 'Mochi', 'dog', 'Corgi', 26, 'male', 'M', 4, ['thân thiện', 'ham ăn', 'thích bóng'], 'Mê bóng tennis, gặp ai cũng vẫy mông.', 3])],
    lastActiveAt: new Date(Date.now() - 5 * 60_000).toISOString(),
    createdAt: '2026-09-14T03:20:00.000Z',
    updatedAt: '2026-11-02T12:45:00.000Z',
  };
}

type OwnerSeed = Omit<PublicProfile, 'pets' | 'lastActiveAt'> & { pets: PetSeed[]; activeDaysAgo: number };

const OWNERS: OwnerSeed[] = [
  {
    id: 'own_lan01', displayName: 'Nguyễn Thu Lan', avatarUrl: 'media://photos/own_lan01.webp', city: 'Hà Nội', district: 'Đống Đa',
    bio: 'Dân văn phòng, tối nào cũng dắt Bơ quanh hồ Ba Mẫu. Thích quán cafe có sân cho cún.',
    interests: ['đi dạo', 'cafe thú cưng', 'huấn luyện'], activeDaysAgo: 0,
    pets: [['pet_bo0001', 'Bơ', 'dog', 'Poodle', 18, 'female', 'S', 3, ['hiền', 'sạch sẽ'], 'Bơ nhút nhát lúc đầu, quen rồi thì bám lắm.', 2]],
  },
  {
    id: 'own_quan02', displayName: 'Trần Minh Quân', avatarUrl: 'media://photos/own_quan02.webp', city: 'Hà Nội', district: 'Tây Hồ',
    bio: 'Chạy bộ quanh Hồ Tây 6h sáng cùng Rocky. Cần đồng đội có cún khoẻ.',
    interests: ['chạy bộ', 'bơi', 'đi dạo'], activeDaysAgo: 1,
    pets: [['pet_rocky2', 'Rocky', 'dog', 'Golden Retriever', 40, 'male', 'L', 5, ['năng động', 'thích nước'], null, 4]],
  },
  {
    id: 'own_hoa03', displayName: 'Lê Phương Hoa', avatarUrl: null, city: 'TP. Hồ Chí Minh', district: 'Quận 3',
    bio: 'Hai bé mèo, một hiền một quậy. Hay đi cafe mèo ở Quận 1 vào thứ Bảy.',
    interests: ['cafe thú cưng', 'chụp ảnh', 'đọc sách'], activeDaysAgo: 2,
    pets: [
      ['pet_muop03', 'Mướp', 'cat', 'Mèo ta', 30, 'female', 'S', 2, ['điềm tĩnh'], null, 1],
      ['pet_sushi3', 'Sushi', 'cat', 'Anh lông ngắn', 14, 'male', 'M', 2, ['lười', 'thích ôm'], 'Ngủ 18 tiếng mỗi ngày.', 2],
    ],
  },
  {
    id: 'own_duc04', displayName: 'Phạm Anh Đức', avatarUrl: 'media://photos/own_duc04.webp', city: 'Hà Nội', district: 'Hai Bà Trưng',
    bio: 'Nuôi thỏ 3 năm, sẵn sàng chia sẻ kinh nghiệm chăm thỏ cho người mới.',
    interests: ['picnic', 'chụp ảnh', 'đi dạo'], activeDaysAgo: 0,
    pets: [['pet_bong04', 'Bông', 'rabbit', 'Holland Lop', 10, 'female', 'S', 2, ['hiền', 'thích cỏ'], null, 2]],
  },
  {
    id: 'own_vy05', displayName: 'Đỗ Tường Vy', avatarUrl: 'media://photos/own_vy05.webp', city: 'Đà Nẵng', district: 'Hải Châu',
    bio: 'Sáng chạy biển Mỹ Khê với Kem, chiều cafe. Ra Hà Nội công tác thường xuyên.',
    interests: ['chạy bộ', 'biển', 'cafe thú cưng'], activeDaysAgo: 3,
    pets: [['pet_kem005', 'Kem', 'dog', 'Shiba Inu', 22, 'female', 'M', 4, ['độc lập', 'hay ghen'], null, 3]],
  },
  {
    // Ca biên: không có breed, bio, sở thích, ảnh đại diện.
    id: 'own_khoa06', displayName: 'Hoàng Đăng Khoa', avatarUrl: null, city: 'Hà Nội', district: null,
    bio: null, interests: [], activeDaysAgo: 12,
    pets: [['pet_lucky6', 'Lucky', 'dog', null, 60, 'male', 'M', 3, [], null, 0]],
  },
  {
    // Ca biên: tên dài, bio dài gần giới hạn 300 ký tự.
    id: 'own_trang07', displayName: 'Vũ Nguyễn Huyền Trang Thanh', avatarUrl: 'media://photos/own_trang07.webp', city: 'Hà Nội', district: 'Ba Đình',
    bio: 'Mình là sinh viên năm cuối ngành thú y, nuôi một bé vẹt yến phụng biết huýt sáo bài Happy Birthday. Muốn làm quen các bạn nuôi chim hoặc thú nhỏ để trao đổi kinh nghiệm chăm sóc, dinh dưỡng và cùng đi các buổi hội chợ thú cưng cuối tuần ở Hà Nội. Ai có bé vẹt biết nói thì càng tốt nha!',
    interests: ['hội chợ thú cưng', 'đi dạo', 'chụp ảnh', 'đọc sách'], activeDaysAgo: 0,
    pets: [['pet_chip07', 'Chíp', 'bird', 'Vẹt yến phụng', 8, 'male', 'S', 3, ['lắm mồm', 'tò mò'], null, 1]],
  },
  {
    // Ca biên: 3 thú cưng, khác loài.
    id: 'own_nam08', displayName: 'Bùi Hải Nam', avatarUrl: 'media://photos/own_nam08.webp', city: 'TP. Hồ Chí Minh', district: 'Thủ Đức',
    bio: 'Nhà có vườn nhỏ, một cún một mèo một hamster sống hoà thuận (đa số thời gian).',
    interests: ['cắm trại', 'đi dạo'], activeDaysAgo: 5,
    pets: [
      ['pet_muc008', 'Mực', 'dog', 'Phốc sóc', 36, 'male', 'S', 4, ['sủa nhiều'], null, 1],
      ['pet_sua008', 'Sữa', 'cat', 'Ba Tư', 48, 'female', 'M', 1, ['kiêu kỳ'], null, 1],
      ['pet_tom008', 'Tôm', 'other', 'Hamster Winter White', 6, 'unknown', 'S', 3, ['hay đào'], null, 0],
    ],
  },
  {
    id: 'own_linh09', displayName: 'Ngô Khánh Linh', avatarUrl: 'media://photos/own_linh09.webp', city: 'Hà Nội', district: 'Long Biên',
    bio: 'Milo cũng là corgi! Đang tìm bạn cho Milo học lớp huấn luyện nhóm ở Long Biên.',
    interests: ['đi dạo', 'cafe thú cưng', 'huấn luyện'], activeDaysAgo: 0,
    pets: [['pet_milo09', 'Milo', 'dog', 'Corgi', 15, 'male', 'M', 5, ['tăng động', 'thông minh'], 'Biết ngồi, bắt tay và giả chết.', 3]],
  },
  {
    id: 'own_tuan10', displayName: 'Đặng Quốc Tuấn', avatarUrl: null, city: 'Hà Nội', district: 'Thanh Xuân',
    bio: 'Mèo nhà mình rất lười, chủ yếu tìm người trao đổi kinh nghiệm chăm mèo già.',
    interests: ['đọc sách', 'nấu ăn'], activeDaysAgo: 8,
    pets: [['pet_den010', 'Đen', 'cat', 'Mèo Mỹ lông ngắn', 120, 'male', 'M', 1, ['điềm tĩnh'], null, 1]],
  },
  {
    id: 'own_mai11', displayName: 'Phan Ngọc Mai', avatarUrl: 'media://photos/own_mai11.webp', city: 'Hà Nội', district: 'Cầu Giấy',
    bio: 'Gấu to xác nhưng rất hiền với cún nhỏ. Hay đi cắm trại ở Sóc Sơn.',
    interests: ['đi dạo', 'cắm trại'], activeDaysAgo: 1,
    pets: [['pet_gau011', 'Gấu', 'dog', 'Alaska Malamute', 36, 'male', 'L', 4, ['hiền', 'sợ sấm'], null, 2]],
  },
  {
    // Ca biên: thú cưng rất nhỏ tuổi (3 tháng).
    id: 'own_son12', displayName: 'Lý Thanh Sơn', avatarUrl: null, city: 'Hải Phòng', district: 'Lê Chân',
    bio: 'Mới đón Na về, cần lời khuyên cho người nuôi lần đầu.',
    interests: ['đi dạo'], activeDaysAgo: 4,
    pets: [['pet_na0012', 'Na', 'dog', 'Beagle', 3, 'female', 'S', 5, ['nghịch'], null, 1]],
  },
];

export function seedOthers(): PublicProfile[] {
  return OWNERS.map(({ pets, activeDaysAgo, ...owner }) => ({
    ...owner,
    pets: pets.map((p) => pet(owner.id, p)),
    lastActiveAt: new Date(Date.now() - activeDaysAgo * 86_400_000 - 45 * 60_000).toISOString(),
  }));
}

/** Những người đã like mình (ẩn với client – chỉ dùng để quyết định match). */
export const SEED_LIKED_ME = ['own_lan01', 'own_quan02', 'own_duc04', 'own_mai11', 'own_linh09', 'own_trang07'];
