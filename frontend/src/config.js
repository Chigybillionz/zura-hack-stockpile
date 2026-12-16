const DEFAULT_API_URL = 'https://zura-hack-stockpile.onrender.com/api';
const configuredApiUrl = import.meta.env.VITE_API_URL || DEFAULT_API_URL;

export const API_BASE_URL = `${configuredApiUrl.trim().replace(/\/+$/, '').replace(/\/api$/i, '')}/api`;
