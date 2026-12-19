const LOCAL_API_URL = 'http://localhost:5000';
const LOOPBACK_HOST = /^(?:localhost|127(?:\.\d{1,3}){3}|\[?::1\]?)$/i;
const LOOPBACK_URL = /^https?:\/\/(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?(?:\/api)?$/i;

export const resolveApiBaseUrl = ({ apiUrl, currentHostname }) => {
  let configuredUrl = (apiUrl || '').trim().replace(/\/+$/, '');
  const isLocalApp = LOOPBACK_HOST.test(currentHostname || '');

  if (configuredUrl && LOOPBACK_URL.test(configuredUrl) && !isLocalApp) {
    configuredUrl = '';
  }

  const selectedUrl = configuredUrl || (isLocalApp ? LOCAL_API_URL : '');

  if (!selectedUrl) return '/api';
  return selectedUrl.endsWith('/api') ? selectedUrl : `${selectedUrl}/api`;
};
