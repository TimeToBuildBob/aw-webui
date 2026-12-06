import { createPinia, setActivePinia } from 'pinia';
import { useSettingsStore } from '~/stores/settings';

describe('settings auto-save rollback', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  test('a rejected theme update restores the previous theme', async () => {
    const store: any = useSettingsStore();
    store.$patch({ _loaded: true, theme: 'auto' });
    jest.spyOn(store, 'save').mockRejectedValue(new Error('offline'));

    await expect(store.update({ theme: 'dark' })).rejects.toThrow('offline');
    expect(store.theme).toBe('auto');
  });
});
