import dotenv from 'dotenv';

// Only load .env file in development
// In production, variables are injected by Docker via env_file
if (process.env.NODE_ENV !== 'production') {
  dotenv.config();
}

export const config = {
  // Server
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),

  // Database
  databaseUrl: process.env.DATABASE_URL,

  // Redis
  redisUrl: process.env.REDIS_URL,

  // JWT
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  // CTFd
  ctfdApiUrl: process.env.CTFD_API_URL,
  ctfdApiToken: process.env.CTFD_API_TOKEN,
  ctfdUrl: process.env.CTFD_URL,

  // Email
  smtpHost: process.env.SMTP_HOST,
  smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  smtpFrom: process.env.SMTP_FROM,
  disableEmails: process.env.DISABLE_EMAILS === 'true',
  autoVerifyEmail: process.env.AUTO_VERIFY_EMAIL === 'true',

  // Frontend
  frontendUrl: process.env.FRONTEND_URL,
  frontendPublicUrl: process.env.FRONTEND_PUBLIC_URL,

  // Admin
  adminEmail: process.env.ADMIN_EMAIL,
  adminPassword: process.env.ADMIN_PASSWORD,
};

// Validate required environment variables
export const validateEnv = (): void => {
  const requiredVars = [
    'DATABASE_URL',
    'REDIS_URL',
    'JWT_SECRET',
    'FRONTEND_URL',
    'FRONTEND_PUBLIC_URL',
    'ADMIN_EMAIL',
    'ADMIN_PASSWORD'
  ];

  const missingVars = requiredVars.filter(key => !process.env[key]);

  if (missingVars.length > 0) {
    throw new Error(`❌ FATAL: Missing required environment variables: ${missingVars.join(', ')}`);
  }

  // CTFd is optional for testing the registration website on its own.
  if (Boolean(config.ctfdApiUrl) !== Boolean(config.ctfdApiToken)) {
    throw new Error('CTFD_API_URL and CTFD_API_TOKEN must both be set, or both be empty');
  }

  const eventDates = ['EVENT_START_TIME', 'EVENT_END_TIME', 'RESULTS_RELEASE_TIME'];
  const configuredDates = eventDates.filter(key => process.env[key]);
  if (configuredDates.length > 0 || config.nodeEnv === 'production') {
    const times = eventDates.map(key => Date.parse(process.env[key] || ''));
    if (times.some(time => !Number.isFinite(time)) || times[0] >= times[1] || times[1] > times[2]) {
      throw new Error('Configure all event dates with valid ISO dates: start < end <= results release');
    }
  }

  if (config.nodeEnv === 'production') {
    if (!config.jwtSecret || config.jwtSecret.length < 32 || /CHANGEME|change-me/i.test(config.jwtSecret)) {
      throw new Error('JWT_SECRET must be a generated secret of at least 32 characters in production');
    }
    const productionVars = ['HCAPTCHA_SECRET', 'NEXT_PUBLIC_HCAPTCHA_SITEKEY'];
    if (!config.disableEmails) productionVars.push('SMTP_HOST', 'SMTP_FROM');
    const missingProductionVars = productionVars.filter(key => !process.env[key]);
    if (missingProductionVars.length > 0) {
      throw new Error(`Missing production configuration: ${missingProductionVars.join(', ')}`);
    }
  }
};
