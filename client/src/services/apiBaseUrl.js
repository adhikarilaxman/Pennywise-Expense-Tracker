const LOCAL_API_URL = 'http://localhost:5000';
const LOOPBACK_URL = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/api)?$/i;

export const resolveApiBaseUrl = ({ apiUrl, isDevelopment, isProduction }) => {
  const configuredUrl = (apiUrl || '').trim().replace(/\/+$/, '');
  const usableUrl = isProduction && LOOPBACK_URL.test(configuredUrl)
    ? ''
    : configuredUrl;
  const selectedUrl = usableUrl || (isDevelopment ? LOCAL_API_URL : '');

  if (!selectedUrl) return '/api';
  return selectedUrl.endsWith('/api') ? selectedUrl : `${selectedUrl}/api`;
};
