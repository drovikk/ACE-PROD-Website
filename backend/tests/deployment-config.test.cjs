const { test } = require('node:test');
const assert = require('node:assert/strict');

const validEnv = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://user:password@postgres:5432/acedb',
  REDIS_URL: 'redis://redis:6379',
  JWT_SECRET: 'test-secret-with-more-than-thirty-two-characters',
  FRONTEND_URL: 'https://ace.vizyondigital.fr',
  FRONTEND_PUBLIC_URL: 'https://ace.vizyondigital.fr',
  ADMIN_EMAIL: 'admin@example.test',
  ADMIN_PASSWORD: 'test-admin-password',
  DISABLE_EMAILS: 'true',
  HCAPTCHA_SECRET: 'test-secret',
  NEXT_PUBLIC_HCAPTCHA_SITEKEY: 'test-sitekey',
  EVENT_START_TIME: '2027-01-15T13:00:00Z',
  EVENT_END_TIME: '2027-01-15T16:00:00Z',
  RESULTS_RELEASE_TIME: '2027-01-15T17:00:00Z',
};

function validate(overrides = {}) {
  const previous = process.env;
  process.env = { ...validEnv, ...overrides };
  const modulePath = require.resolve('../dist/config/env');
  delete require.cache[modulePath];
  try {
    require(modulePath).validateEnv();
  } finally {
    process.env = previous;
    delete require.cache[modulePath];
  }
}

test('production website starts without CTFd configuration', () => {
  assert.doesNotThrow(() => validate());
});

test('partially configured CTFd is rejected', () => {
  assert.throws(() => validate({ CTFD_API_URL: 'https://ctfd.vizyondigital.fr' }), /CTFD_API_URL and CTFD_API_TOKEN/);
});

test('production rejects missing, invalid and reversed event dates', () => {
  for (const overrides of [
    { EVENT_START_TIME: '' },
    { EVENT_START_TIME: 'CHANGEME' },
    { EVENT_END_TIME: '2027-01-15T12:00:00Z' },
    { RESULTS_RELEASE_TIME: '2027-01-15T15:00:00Z' },
  ]) {
    assert.throws(() => validate(overrides), /Configure all event dates/);
  }
});

test('production rejects placeholder secrets and missing captcha configuration', () => {
  assert.throws(() => validate({ JWT_SECRET: 'CHANGEME_JWT_SECRET' }), /JWT_SECRET/);
  assert.throws(() => validate({ HCAPTCHA_SECRET: '' }), /HCAPTCHA_SECRET/);
});

test('production email delivery requires SMTP configuration', () => {
  assert.throws(() => validate({ DISABLE_EMAILS: 'false' }), /SMTP_HOST/);
  assert.doesNotThrow(() => validate({
    DISABLE_EMAILS: 'false',
    SMTP_HOST: 'smtp.example.test',
    SMTP_FROM: 'ACE <ace@example.test>',
  }));
});
