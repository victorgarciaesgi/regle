import { nextTick, ref } from 'vue';
import type { RegleStorage } from '../../../../useStorage';
import { useRegle } from '../../../useRegle';

// The storage is internal to `useRootStorage` and not exposed on `r$`.
// Wrap the real `useStorage` to capture each instance so the tests can inspect it.
const storages: RegleStorage[] = [];

vi.mock('../../../../useStorage', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../../../useStorage')>();
  return {
    ...mod,
    useStorage: () => {
      const storage = mod.useStorage();
      storages.push(storage);
      return storage;
    },
  };
});

describe('collection array status storage', () => {
  beforeEach(() => {
    storages.length = 0;
  });

  it('should delete the stored status of removed items', async () => {
    const form = ref({ items: [{ name: 'a' }, { name: 'b' }, { name: 'c' }] });
    const { r$ } = useRegle(form, { items: { $each: { name: { required: () => true } } } });

    const storage = storages.at(-1)!;
    const keysFor = () => [...storage.arrayStatusStorage.value.keys()];
    const removedId = r$.items.$each[1].$id;

    expect(keysFor()).toHaveLength(3);
    expect(keysFor().some((key) => key.endsWith(`-${removedId}`))).toBe(true);

    form.value.items.splice(1, 1);
    await nextTick();

    expect(keysFor()).toHaveLength(2);
    expect(keysFor().some((key) => key.endsWith(`-${removedId}`))).toBe(false);
  });

  it('should delete the stored status of removed keyed items', async () => {
    const form = ref({ items: [{ id: 0 }, { id: 1 }, { id: 2 }] });
    const { r$ } = useRegle(form, {
      items: { $each: (item) => ({ $key: item.value.id, id: { required: () => true } }) },
    });

    const storage = storages.at(-1)!;
    const keysFor = () => [...storage.arrayStatusStorage.value.keys()];

    form.value.items = form.value.items.filter((item) => item.id !== 2);
    await nextTick();

    expect(r$.items.$each).toHaveLength(2);
    expect(keysFor()).toHaveLength(2);
    expect(keysFor().some((key) => key.endsWith('-2'))).toBe(false);
  });
});
