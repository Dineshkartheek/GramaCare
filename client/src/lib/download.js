import api from './api';

/**
 * Downloads a protected API file. We fetch with the JWT-bearing Axios client
 * and hand the blob to the browser, because a plain <a href> cannot send the
 * Authorization header.
 */
export async function downloadFromApi(path, filename) {
  const response = await api.get(path, { responseType: 'blob' });
  const url = URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || 'download';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
