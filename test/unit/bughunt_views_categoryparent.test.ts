import { setActivePinia, createPinia } from 'pinia';
import CategoryEditModal from '~/components/CategoryEditModal.vue';
import { useCategoryStore } from '~/stores/categories';

const Modal: any = CategoryEditModal;

function setup() {
  setActivePinia(createPinia());
  const store = useCategoryStore();
  store.load([
    { name: ['Work'], rule: { type: 'none' } },
    { name: ['Work', 'Programming'], rule: { type: 'regex', regex: 'vim' } },
    { name: ['Media'], rule: { type: 'none' } },
  ] as any);
  return store;
}

test('parent picker for "Work" must not offer Work itself or its descendants', () => {
  const store = setup();
  const work = store.get_category(['Work']);
  const vm: any = {
    categoryStore: store,
    categoryId: work.id,
    $t: (k: string) => k,
  };
  const options = Modal.computed.allCategories.call(vm).map((o: any) => o.value.join('>'));
  expect(options).toContain('Media'); // sanity
  expect(options).not.toContain('Work');
  expect(options).not.toContain('Work>Programming');
});

test('re-parenting "Work" under its own child must not corrupt names', () => {
  const store = setup();
  const work = store.get_category(['Work']);
  // what handleSubmit does for parent=['Work','Programming'], name='Work'
  store.updateClass({ id: work.id, name: ['Work', 'Programming', 'Work'], rule: { type: 'none' } } as any);
  const names = store.classes.map(c => c.name.join('>'));
  // a category must never end up as a descendant of itself / of a renamed copy of itself
  expect(names).not.toContain('Work>Programming>Work>Programming');
});

test('renaming a category onto an existing sibling name must not create two categories with the same path', () => {
  const store = setup();
  const media = store.get_category(['Media']);
  store.updateClass({ id: media.id, name: ['Work'], rule: { type: 'none' } } as any);
  const names = store.classes.map(c => c.name.join('>'));
  expect(new Set(names).size).toBe(names.length);
});
