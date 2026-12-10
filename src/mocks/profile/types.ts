// Đặc tả: design/api/profile.md
import type { Id, IsoDateTime } from '../common/types';

export const SPECIES = ['dog', 'cat', 'rabbit', 'bird', 'other'] as const;
export type Species = (typeof SPECIES)[number];

export const PET_SIZES = ['S', 'M', 'L'] as const;
export type PetSize = (typeof PET_SIZES)[number];

export const PET_SEXES = ['male', 'female', 'unknown'] as const;
export type PetSex = (typeof PET_SEXES)[number];

export type Energy = 1 | 2 | 3 | 4 | 5;

export const LIMITS = {
  displayName: { min: 2, max: 40 },
  city: { min: 2, max: 60 },
  district: { max: 60 },
  profileBio: { max: 300 },
  interests: { maxItems: 10, maxLen: 30 },
  petName: { min: 1, max: 30 },
  breed: { max: 50 },
  ageMonths: { min: 0, max: 360 },
  temperament: { maxItems: 6, maxLen: 20 },
  petBio: { max: 200 },
  photos: { maxItems: 6 },
  petsPerOwner: { min: 1, max: 5 },
} as const;

export interface Pet {
  id: Id;
  ownerId: Id;
  name: string;
  species: Species;
  breed: string | null;
  ageMonths: number;
  sex: PetSex;
  size: PetSize;
  energy: Energy;
  vaccinated: boolean;
  neutered: boolean;
  temperament: string[];
  bio: string | null;
  /** URL ảnh `media://photos/<file>` do main process phục vụ. Ảnh đầu tiên là ảnh đại diện. */
  photos: string[];
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

/** Hồ sơ người khác nhìn thấy (Discover, Match). */
export interface PublicProfile {
  id: Id;
  displayName: string;
  avatarUrl: string | null;
  city: string;
  district: string | null;
  bio: string | null;
  interests: string[];
  pets: Pet[];
  lastActiveAt: IsoDateTime;
}

/** Hồ sơ của chính người dùng (máy hiện tại). */
export interface MyProfile extends PublicProfile {
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export interface CreatePetInput {
  name: string;
  species: Species;
  breed?: string | null;
  ageMonths: number;
  sex: PetSex;
  size: PetSize;
  energy: Energy;
  vaccinated: boolean;
  neutered: boolean;
  temperament?: string[];
  bio?: string | null;
}

/** `photos` chỉ được là tập con (đổi thứ tự / xoá bớt) của ảnh đang có. Ảnh mới thêm qua `addPetPhoto`. */
export type UpdatePetInput = Partial<CreatePetInput> & { photos?: string[] };

export interface CreateProfileInput {
  displayName: string;
  city: string;
  district?: string | null;
  bio?: string | null;
  interests: string[];
  firstPet: CreatePetInput;
}

export type UpdateProfileInput = Partial<Pick<CreateProfileInput, 'displayName' | 'city' | 'district' | 'bio' | 'interests'>>;

export interface AddPhotoResult {
  pet: Pet;
  /** false = người dùng đóng hộp thoại chọn file, không có gì thay đổi. */
  added: boolean;
}
