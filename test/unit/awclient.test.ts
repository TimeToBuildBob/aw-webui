jest.mock('aw-client', () => ({
  AWClient: jest.fn().mockImplementation(() => ({
    req: {
      defaults: {
        headers: {
          common: {},
        },
      },
      interceptors: {
        response: { use: jest.fn() },
      },
    },
  })),
}));

describe('awclient auth bootstrap', () => {
  let AWClient;
  let createClient, getApiTokenFromLocation, getStoredApiToken, loadApiTokenFromBrowser;

  beforeEach(async () => {
    jest.resetModules();
    ({ AWClient } = await import('aw-client'));
    ({ createClient, getApiTokenFromLocation, getStoredApiToken, loadApiTokenFromBrowser } =
      await import('~/util/awclient'));
    sessionStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  test('reads token from the URL query string', () => {
    expect(getApiTokenFromLocation({ search: '?token=secret&foo=bar' })).toBe('secret');
    expect(getApiTokenFromLocation({ search: '?token=   ' })).toBeNull();
    expect(getApiTokenFromLocation({ search: '?foo=bar' })).toBeNull();
  });

  test('loads token from URL, stores it for the tab, and strips it from the address bar', () => {
    window.history.replaceState({}, '', '/settings?token=secret&foo=bar#hash');

    expect(loadApiTokenFromBrowser()).toBe('secret');
    expect(getStoredApiToken()).toBe('secret');
    expect(window.location.pathname).toBe('/settings');
    expect(window.location.search).toBe('?foo=bar');
    expect(window.location.hash).toBe('#hash');
  });

  test('falls back to the stored token when the URL has none', () => {
    sessionStorage.setItem('aw-api-token', 'stored-secret');

    expect(loadApiTokenFromBrowser()).toBe('stored-secret');
  });

  test('createClient applies the Bearer token to default request headers', () => {
    window.history.replaceState({}, '', '/?token=secret');

    const client = createClient(true);

    expect(AWClient).toHaveBeenCalledWith(
      'aw-webui',
      expect.objectContaining({
        baseURL: 'http://127.0.0.1:5666',
        testing: true,
      })
    );
    expect(client.req.defaults.headers.common.Authorization).toBe('Bearer secret');
    expect(window.location.search).toBe('');
    expect(client.req.interceptors.response.use).toHaveBeenCalledTimes(1);
  });

  test('reads a one-time code from the URL fragment, not the query string', () => {
    const { getOneTimeCodeFromLocation } = require('~/util/awclient');
    expect(getOneTimeCodeFromLocation({ hash: '#code=abc123' })).toBe('abc123');
    expect(getOneTimeCodeFromLocation({ hash: '#/activity' })).toBeNull();
    expect(getOneTimeCodeFromLocation({ hash: '' })).toBeNull();
  });

  test('redeems the code for the key, stores it for the tab and clears the address', async () => {
    const { redeemOneTimeCode } = require('~/util/awclient');
    window.history.replaceState({}, '', '/?foo=bar#code=abc123');
    const client = createClient(true);
    client.req.post = jest.fn().mockResolvedValue({ data: { token: 'secret' } });

    await expect(redeemOneTimeCode(client)).resolves.toBe('secret');

    expect(client.req.post).toHaveBeenCalledWith('/0/auth/exchange', { code: 'abc123' });
    expect(client.req.defaults.headers.common.Authorization).toBe('Bearer secret');
    expect(getStoredApiToken()).toBe('secret');
    expect(window.location.search).toBe('?foo=bar');
    expect(window.location.hash).toBe('');
  });

  test('a refused code leaves the client without a key and the address clean', async () => {
    const { redeemOneTimeCode } = require('~/util/awclient');
    window.history.replaceState({}, '', '/#code=used');
    const client = createClient(true);
    client.req.post = jest.fn().mockRejectedValue(new Error('401'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    await expect(redeemOneTimeCode(client)).resolves.toBeNull();

    expect(client.req.defaults.headers.common.Authorization).toBeUndefined();
    expect(getStoredApiToken()).toBeNull();
    expect(window.location.hash).toBe('');
    warn.mockRestore();
  });

  test('does nothing when there is no code', async () => {
    const { redeemOneTimeCode } = require('~/util/awclient');
    const client = createClient(true);
    client.req.post = jest.fn();

    await expect(redeemOneTimeCode(client)).resolves.toBeNull();
    expect(client.req.post).not.toHaveBeenCalled();
  });
});
