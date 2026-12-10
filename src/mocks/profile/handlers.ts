// Mock cho design/api/profile.md
import { badInput, clone, delay, fail, ID_PATTERN, invalid, isPlainObject, newId, nowIso, ok, Validator } from '../common/helpers';
import type { ApiResult } from '../common/types';
import { isFailure, requireMe } from '../derive';
import { store } from '../store';
import { ME_ID } from './data';
import {
  LIMITS, PET_SEXES, PET_SIZES, SPECIES,
  type AddPhotoResult, type CreatePetInput, type CreateProfileInput, type MyProfile, type Pet, type UpdatePetInput, type UpdateProfileInput,
} from './types';

function validateProfileFields(v: Validator, input: Partial<CreateProfileInput>, partial: boolean): void {
  v.string('displayName', input.displayName, { ...LIMITS.displayName, optional: partial });
  v.string('city', input.city, { ...LIMITS.city, optional: partial });
  v.string('district', input.district, { max: LIMITS.district.max, optional: true, nullable: true });
  v.string('bio', input.bio, { max: LIMITS.profileBio.max, optional: true, nullable: true });
  v.stringList('interests', input.interests, { ...LIMITS.interests, optional: partial });
}

function validatePetFields(v: Validator, input: Partial<CreatePetInput>, partial: boolean): void {
  v.string('name', input.name, { ...LIMITS.petName, optional: partial });
  v.oneOf('species', input.species, SPECIES, partial);
  v.string('breed', input.breed, { max: LIMITS.breed.max, optional: true, nullable: true });
  v.int('ageMonths', input.ageMonths, LIMITS.ageMonths.min, LIMITS.ageMonths.max, partial);
  v.oneOf('sex', input.sex, PET_SEXES, partial);
  v.oneOf('size', input.size, PET_SIZES, partial);
  v.int('energy', input.energy, 1, 5, partial);
  v.bool('vaccinated', input.vaccinated, partial);
  v.bool('neutered', input.neutered, partial);
  v.stringList('temperament', input.temperament, { ...LIMITS.temperament, optional: true });
  v.string('bio', input.bio, { max: LIMITS.petBio.max, optional: true, nullable: true });
}

function trimOrNull(s: string | null | undefined): string | null {
  const t = s?.trim();
  return t ? t : null;
}

function buildPet(ownerId: string, input: CreatePetInput): Pet {
  const now = nowIso();
  return {
    id: newId('pet'),
    ownerId,
    name: input.name.trim(),
    species: input.species,
    breed: trimOrNull(input.breed),
    ageMonths: input.ageMonths,
    sex: input.sex,
    size: input.size,
    energy: input.energy,
    vaccinated: input.vaccinated,
    neutered: input.neutered,
    temperament: (input.temperament ?? []).map((t) => t.trim()),
    bio: trimOrNull(input.bio),
    photos: [],
    createdAt: now,
    updatedAt: now,
  };
}

function findMyPet(me: MyProfile, petId: string): Pet | undefined {
  return ID_PATTERN.test(petId) ? me.pets.find((p) => p.id === petId) : undefined;
}

const PET_NOT_FOUND = 'Không tìm thấy thú cưng này trong hồ sơ của bạn.';

/** `profile:get` – GET /me. data = null khi chưa onboarding. */
export async function getMe(): Promise<ApiResult<MyProfile | null>> {
  await delay();
  return ok(clone(store.me));
}

/** `profile:create` – POST /me (onboarding). */
export async function createMe(input: CreateProfileInput): Promise<ApiResult<MyProfile>> {
  await delay();
  if (store.me) return fail('CONFLICT', 'Bạn đã có hồ sơ. Hãy dùng chức năng chỉnh sửa.');
  if (!isPlainObject(input)) return badInput();
  const v = new Validator();
  validateProfileFields(v, input, false);
  if (input.firstPet === undefined || input.firstPet === null) v.add('firstPet', 'required');
  else if (!isPlainObject(input.firstPet)) v.add('firstPet', 'invalid_format');
  else {
    const pv = new Validator('firstPet.');
    validatePetFields(pv, input.firstPet, false);
    v.issues.push(...pv.issues);
  }
  if (!v.valid) return invalid(v.issues);

  const now = nowIso();
  store.me = {
    id: ME_ID,
    displayName: input.displayName.trim(),
    avatarUrl: null,
    city: input.city.trim(),
    district: trimOrNull(input.district),
    bio: trimOrNull(input.bio),
    interests: input.interests.map((i) => i.trim()),
    pets: [buildPet(ME_ID, input.firstPet)],
    lastActiveAt: now,
    createdAt: now,
    updatedAt: now,
  };
  return ok(clone(store.me));
}

/** `profile:update` – PATCH /me. */
export async function updateMe(input: UpdateProfileInput): Promise<ApiResult<MyProfile>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  if (!isPlainObject(input)) return badInput();
  const v = new Validator();
  validateProfileFields(v, input, true);
  if (!v.valid) return invalid(v.issues);

  if (input.displayName !== undefined) me.displayName = input.displayName.trim();
  if (input.city !== undefined) me.city = input.city.trim();
  if (input.district !== undefined) me.district = trimOrNull(input.district);
  if (input.bio !== undefined) me.bio = trimOrNull(input.bio);
  if (input.interests !== undefined) me.interests = input.interests.map((i) => i.trim());
  me.updatedAt = nowIso();
  return ok(clone(me));
}

/** `pet:create` – POST /me/pets. */
export async function createPet(input: CreatePetInput): Promise<ApiResult<Pet>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  if (!isPlainObject(input)) return badInput();
  const v = new Validator();
  validatePetFields(v, input, false);
  if (!v.valid) return invalid(v.issues);
  if (me.pets.length >= LIMITS.petsPerOwner.max) return invalid([{ field: 'pets', issue: 'too_many' }]);

  const pet = buildPet(me.id, input);
  me.pets.push(pet);
  me.updatedAt = pet.createdAt;
  return ok(clone(pet));
}

/** `pet:update` – PATCH /me/pets/:petId. */
export async function updatePet(petId: string, input: UpdatePetInput): Promise<ApiResult<Pet>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  if (!isPlainObject(input)) return badInput();
  const pet = findMyPet(me, petId);
  if (!pet) return fail('NOT_FOUND', PET_NOT_FOUND);

  const v = new Validator();
  validatePetFields(v, input, true);
  if (input.photos !== undefined) {
    if (!Array.isArray(input.photos) || input.photos.some((p) => !pet.photos.includes(p)) || new Set(input.photos).size !== input.photos.length) {
      v.add('photos', 'invalid_value');
    }
  }
  if (!v.valid) return invalid(v.issues);

  // Chỉ chép các field được phép sửa: dữ liệu qua IPC có thể kèm id, ownerId, createdAt… không được ghi đè.
  if (input.name !== undefined) pet.name = input.name.trim();
  if (input.species !== undefined) pet.species = input.species;
  if (input.breed !== undefined) pet.breed = trimOrNull(input.breed);
  if (input.ageMonths !== undefined) pet.ageMonths = input.ageMonths;
  if (input.sex !== undefined) pet.sex = input.sex;
  if (input.size !== undefined) pet.size = input.size;
  if (input.energy !== undefined) pet.energy = input.energy;
  if (input.vaccinated !== undefined) pet.vaccinated = input.vaccinated;
  if (input.neutered !== undefined) pet.neutered = input.neutered;
  if (input.temperament !== undefined) pet.temperament = input.temperament.map((t) => t.trim());
  if (input.bio !== undefined) pet.bio = trimOrNull(input.bio);
  if (input.photos !== undefined) pet.photos = [...input.photos];
  pet.updatedAt = nowIso();
  return ok(clone(pet));
}

/** `pet:delete` – DELETE /me/pets/:petId. Phải còn ít nhất 1 thú cưng. */
export async function deletePet(petId: string): Promise<ApiResult<{ petId: string }>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const pet = findMyPet(me, petId);
  if (!pet) return fail('NOT_FOUND', PET_NOT_FOUND);
  if (me.pets.length <= LIMITS.petsPerOwner.min) {
    return fail('LAST_PET', 'Hồ sơ cần ít nhất 1 thú cưng. Hãy thêm bé khác trước khi xoá bé này.');
  }
  me.pets = me.pets.filter((p) => p.id !== petId);
  me.updatedAt = nowIso();
  return ok({ petId });
}

/**
 * `pet:addPhoto` – POST /me/pets/:petId/photos.
 * Bản thật: main process mở hộp thoại chọn file, kiểm tra (JPEG/PNG/WebP, ≤ 5 MB), chuyển sang WebP và lưu vào userData.
 * Mock: luôn thêm 1 ảnh giả.
 */
export async function addPetPhoto(petId: string): Promise<ApiResult<AddPhotoResult>> {
  await delay();
  const me = requireMe();
  if (isFailure(me)) return me;
  const pet = findMyPet(me, petId);
  if (!pet) return fail('NOT_FOUND', PET_NOT_FOUND);
  if (pet.photos.length >= LIMITS.photos.maxItems) return invalid([{ field: 'photos', issue: 'too_many' }]);

  pet.photos.push(`media://photos/${pet.id}-${newId('img').slice(4, 12)}.webp`);
  pet.updatedAt = nowIso();
  return ok({ pet: clone(pet), added: true });
}
