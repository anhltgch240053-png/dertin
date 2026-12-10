import { beforeEach, describe, expect, it } from 'vitest';
import { configureMocks, mockApi, resetMockStore } from '@/mocks';
import type { CreatePetInput, CreateProfileInput, UpdatePetInput, UpdateProfileInput } from '@/mocks/profile/types';

const validPet: CreatePetInput = {
  name: 'Mít', species: 'cat', ageMonths: 12, sex: 'female', size: 'S', energy: 2, vaccinated: true, neutered: true,
};

beforeEach(() => {
  configureMocks({ latencyMs: 0, autoReply: false });
  resetMockStore();
});

describe('profile – đầu vào sai không làm crash', () => {
  it('createMe với firstPet = null → VALIDATION_ERROR (firstPet required), không throw', async () => {
    resetMockStore({ onboarded: false });
    const res = await mockApi.createMe({ displayName: 'Lan Anh', city: 'Hà Nội', interests: [], firstPet: null } as unknown as CreateProfileInput);
    expect(res).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(!res.ok && res.error.details).toEqual(expect.arrayContaining([{ field: 'firstPet', issue: 'required' }]));
  });

  it('createMe với firstPet không phải object → firstPet invalid_format', async () => {
    resetMockStore({ onboarded: false });
    const res = await mockApi.createMe({ displayName: 'Lan Anh', city: 'Hà Nội', interests: [], firstPet: 'mèo' } as unknown as CreateProfileInput);
    expect(!res.ok && res.error.details).toEqual(expect.arrayContaining([{ field: 'firstPet', issue: 'invalid_format' }]));
  });

  it('các lệnh profile/pet với body null hoặc undefined trả về BAD_REQUEST', async () => {
    const bad = { ok: false, error: { code: 'BAD_REQUEST' } };
    await expect(mockApi.updateMe(null as unknown as UpdateProfileInput)).resolves.toMatchObject(bad);
    await expect(mockApi.createPet(undefined as unknown as CreatePetInput)).resolves.toMatchObject(bad);
    await expect(mockApi.updatePet('pet_mochi1', null as unknown as UpdatePetInput)).resolves.toMatchObject(bad);
    resetMockStore({ onboarded: false });
    await expect(mockApi.createMe(undefined as unknown as CreateProfileInput)).resolves.toMatchObject(bad);
  });

  it('createMe hợp lệ vẫn tạo được hồ sơ', async () => {
    resetMockStore({ onboarded: false });
    const res = await mockApi.createMe({ displayName: 'Lan Anh', city: 'Hà Nội', interests: ['đi dạo'], firstPet: validPet });
    expect(res.ok && res.data.pets.map((p) => p.name)).toEqual(['Mít']);
  });
});

describe('profile – updatePet chỉ sửa field được phép', () => {
  it('bỏ qua id, ownerId, createdAt… gửi kèm', async () => {
    const before = await mockApi.getMe();
    if (!before.ok || !before.data) throw new Error('expected seeded profile');
    const mochi = before.data.pets[0];

    const res = await mockApi.updatePet(mochi.id, {
      energy: 5, id: 'pet_hacked', ownerId: 'own_other', createdAt: '2000-01-01T00:00:00.000Z', isAdmin: true,
    } as unknown as UpdatePetInput);
    if (!res.ok) throw new Error(res.error.message);
    expect(res.data.energy).toBe(5);
    expect(res.data.id).toBe(mochi.id);
    expect(res.data.ownerId).toBe(mochi.ownerId);
    expect(res.data.createdAt).toBe(mochi.createdAt);
    expect(res.data).not.toHaveProperty('isAdmin');
  });

  it('vẫn sửa được các field hợp lệ (tên, ảnh đổi thứ tự)', async () => {
    const me = await mockApi.getMe();
    if (!me.ok || !me.data) throw new Error('expected seeded profile');
    const mochi = me.data.pets[0];
    const reversed = [...mochi.photos].reverse();
    const res = await mockApi.updatePet(mochi.id, { name: '  Mochi Bé  ', photos: reversed, vaccinated: false });
    if (!res.ok) throw new Error(res.error.message);
    expect(res.data).toMatchObject({ name: 'Mochi Bé', photos: reversed, vaccinated: false });
  });
});
