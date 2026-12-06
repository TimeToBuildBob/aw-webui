import { createPinia } from 'pinia';
import { createClient, getClient } from '~/util/awclient';
import { useSettingsStore } from '~/stores/settings';

// Real AWClient + real axios instance; only the transport adapter is faked.
// It honours config.signal like the XHR adapter does and has a little latency.
let serverSettings: Record<string, any>;
let posted: string[];
function installAdapter() {
  getClient().req.defaults.adapter = (config: any) =>
    new Promise((resolve, reject) => {
      const url: string = config.url;
      const method = (config.method || 'get').toLowerCase();
      const respond = () => {
        if (method === 'post' && url.startsWith('/0/settings/')) {
          serverSettings[url.replace('/0/settings/', '')] = JSON.parse(config.data);
          posted.push(url);
          return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
        }
        return {
          data: JSON.parse(JSON.stringify(serverSettings)),
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        };
      };
      const t = setTimeout(() => resolve(respond()), 20);
      config.signal?.addEventListener('abort', () => {
        clearTimeout(t);
        const e: any = new Error('canceled');
        e.code = 'ERR_CANCELED';
        e.config = config;
        reject(e);
      });
    });
}

describe('settings write vs. shared-client abort (Activity navigation)', () => {
  beforeEach(() => {
    serverSettings = {};
    posted = [];
    localStorage.clear();
    createClient(true);
    installAdapter();
    jest.spyOn(console, 'log').mockImplementation(jest.fn());
    jest.spyOn(console, 'info').mockImplementation(jest.fn());
  });

  test('dismissing a hint is not lost when Activity aborts the shared client during the save', async () => {
    const store = useSettingsStore(createPinia());
    await store.load();
    const data = { isEnabled: false, minTotalSeconds: 3600, minRatio: 0.3 };
    const p = store.update({ uncategorizedNotificationData: data });
    // User changes the date/host: Activity.ensure_loaded() -> getClient().abort()
    await new Promise(r => setTimeout(r, 5));
    getClient().abort();
    const outcome = await p.then(
      () => 'resolved',
      e => 'rejected: ' + (e && e.message)
    );
    // Expected: the preference is saved (or at least the caller is told it was not)
    expect(outcome).toBe('resolved');
    expect(serverSettings.uncategorizedNotificationData).toEqual(data);
  });

  test('after the aborted save, local state must not claim a value the server never got', async () => {
    const store = useSettingsStore(createPinia());
    await store.load();
    const data = { isEnabled: false, minTotalSeconds: 3600, minRatio: 0.3 };
    const p = store.update({ uncategorizedNotificationData: data });
    await new Promise(r => setTimeout(r, 5));
    getClient().abort();
    await p.catch(() => undefined);
    // Either persisted or rolled back; never "dismissed locally, not on server"
    const local = store.uncategorizedNotificationData.isEnabled;
    const remote = serverSettings.uncategorizedNotificationData?.isEnabled ?? true;
    expect(local).toBe(remote);
  });
});
