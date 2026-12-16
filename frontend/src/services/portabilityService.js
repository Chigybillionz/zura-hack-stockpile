import apiClient from './api';

/**
 * Check if the authenticated user has a Trade PIN configured
 */
export const checkPinRequirement = async () => {
  return apiClient('/portability/check-pin', {
    method: 'GET',
  });
};

/**
 * Fetch all export history records for the current user
 */
export const getExportHistory = async () => {
  return apiClient('/portability/history', {
    method: 'GET',
  });
};

/**
 * Request a new data export with optional Trade PIN authorization
 */
export const requestDataExport = async (format = 'CSV', pin = null) => {
  return apiClient('/portability/export', {
    method: 'POST',
    body: JSON.stringify({
      format,
      pin,
    }),
  });
};

/**
 * Download a previously saved export file
 */
export const downloadExportFile = async (exportId, fileName) => {
  try {
    const blob = await apiClient(`/portability/download/${encodeURIComponent(exportId)}`, {
      method: 'GET',
      responseType: 'blob',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || 'Stockpile_Export';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch (err) {
    console.error('Error downloading export file:', err);
    throw err;
  }
};
