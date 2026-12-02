import { useRegle } from '@regle/core';
import { required } from '@regle/rules';
import { nextTick, ref } from 'vue';

function setup() {
  const form = ref({
    items: [
      { id: 1, name: 'foo' },
      { id: 2, name: 'bar' },
    ],
    user: { name: 'foo' },
  });
  const { r$ } = useRegle(form, {
    items: { $each: (item) => ({ $key: item.value.id, name: { required } }) },
    user: { name: { required } },
  });
  return { form, r$ };
}

describe('#416', () => {
  it('A: replacing keyed item marks it dirty', async () => {
    const { form, r$ } = setup();
    form.value.items = form.value.items.map((i) => (i.id === 1 ? { ...i, name: '' } : i));
    await nextTick();
    expect(r$.items.$each[0].name.$dirty).toBe(true);
    expect(r$.items.$each[0].name.$error).toBe(true);
    expect(r$.items.$each[1].name.$dirty).toBe(false);
  });

  it('A2: reorder does not dirty', async () => {
    const { form, r$ } = setup();
    form.value.items = [form.value.items[1], form.value.items[0]];
    await nextTick();
    expect(r$.items.$each[0].name.$dirty).toBe(false);
    expect(r$.items.$each[1].name.$dirty).toBe(false);
  });

  it('B: restoring original item validates current value', async () => {
    const { form, r$ } = setup();
    const original = form.value.items[0];
    form.value.items = [{ ...original, name: '' }, form.value.items[1]];
    await nextTick();
    form.value.items = [original, form.value.items[1]];
    await nextTick();
    expect(r$.items.$each[0].name.$value).toBe('foo');
    expect(r$.items.$each[0].name.$invalid).toBe(false);
    expect(r$.$validateSync()).toBe(true);
    expect((await r$.$validate()).valid).toBe(true);
  });
});
