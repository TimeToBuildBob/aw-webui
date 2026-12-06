import { downloadFile } from '~/util/export';

describe('Tauri export write failure', () => {
  const RealFunction = global.Function;
  afterEach(() => {
    (global as any).Function = RealFunction;
    delete (window as any).__TAURI__;
    jest.restoreAllMocks();
  });

  test('a failed writeTextFile is reported, not silently turned into a no-op browser download', async () => {
    (window as any).__TAURI__ = {};
    // Stand in for the Tauri-injected modules loaded via new Function('m','return import(m)')
    const modules: Record<string, any> = {
      '@tauri-apps/plugin-dialog': { save: async () => '/forbidden/path.json' },
      '@tauri-apps/plugin-fs': {
        writeTextFile: async () => {
          throw new Error('forbidden path: /forbidden/path.json');
        },
      },
    };
    (global as any).Function = function () {
      return (m: string) => Promise.resolve(modules[m]);
    };
    (URL as any).createObjectURL = jest.fn(() => 'blob:x');
    (URL as any).revokeObjectURL = jest.fn();
    jest.spyOn(console, 'warn').mockImplementation(jest.fn());
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    // Caller (Buckets.vue export_json) only shows export_error if this rejects.
    await expect(downloadFile('a.json', '{}', 'application/json')).rejects.toThrow(/forbidden/);
    expect(click).not.toHaveBeenCalled();
  });
});
