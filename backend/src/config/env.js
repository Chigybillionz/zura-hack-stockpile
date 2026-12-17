const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const REQUIRED_VARIABLES = ['MONGO_URI', 'JWT_SECRET', 'GEMINI_API_KEY'];

function validateEnvironment() {
  const missing = REQUIRED_VARIABLES.filter((name) => !process.env[name]?.trim());
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  if (process.env.NODE_ENV === 'production' && !process.env.CORS_ORIGINS?.trim()) {
    throw new Error('CORS_ORIGINS is required in production.');
  }
}

module.exports = { validateEnvironment };
