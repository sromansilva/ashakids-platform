import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const configModuleUrl = new URL('../../backend/dist/core/config.js', import.meta.url).href;

function checkBypassInIsolatedProcess(envOverrides: Record<string, string | undefined>): boolean {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    ASHAKIDS_ENV_FILE: '__ashakids_nonexistent_test__.env',
    ENVIRONMENT: 'development',
    HOST: '127.0.0.1',
    DB_HOST: '127.0.0.1',
    DB_PORT: '5432',
    DB_NAME: 'ashakids_dev',
    DB_USER: 'ashakids_app',
    DB_PASSWORD: 'valid-local-test-password-123456',
    CORS_ORIGINS: 'http://localhost:5173',
    SESSION_TEST_MODE_ENABLED: 'false',
    DEVELOPMENT_AUTH_BYPASS_ENABLED: 'true',
    ...envOverrides,
  };

  for (const [key, value] of Object.entries(envOverrides)) {
    if (value === undefined) {
      delete env[key];
    }
  }

  const result = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `const { isDevelopmentAuthBypassActive } = await import(${JSON.stringify(configModuleUrl)}); console.log(JSON.stringify({ active: isDevelopmentAuthBypassActive() }));`,
    ],
    {
      cwd: repoRoot,
      env,
      encoding: 'utf8',
    },
  );

  assert.equal(result.status, 0, result.stderr);
  const parsed = JSON.parse(result.stdout.trim()) as { active: boolean };
  return parsed.active;
}

test('ENVIRONMENT=development disables bypass when HOST=0.0.0.0', () => {
  assert.equal(checkBypassInIsolatedProcess({ HOST: '0.0.0.0' }), false);
});

test('ENVIRONMENT=development enables bypass when HOST=127.0.0.1 and all requirements are met', () => {
  assert.equal(checkBypassInIsolatedProcess({ HOST: '127.0.0.1' }), true);
});

test('ENVIRONMENT=development disables bypass when DB_HOST is remote', () => {
  assert.equal(
    checkBypassInIsolatedProcess({
      HOST: '127.0.0.1',
      DB_HOST: 'db.remote.example.com',
      DB_SSL_ENABLED: 'true',
    }),
    false,
  );
});

test('ENVIRONMENT=development disables bypass when DB_NAME is not isolated (ashakids)', () => {
  assert.equal(
    checkBypassInIsolatedProcess({
      HOST: '127.0.0.1',
      DB_NAME: 'ashakids',
    }),
    false,
  );
});

test('ENVIRONMENT=development disables bypass when DEVELOPMENT_AUTH_BYPASS_ENABLED=false', () => {
  assert.equal(
    checkBypassInIsolatedProcess({
      HOST: '127.0.0.1',
      DEVELOPMENT_AUTH_BYPASS_ENABLED: 'false',
    }),
    false,
  );
});

test('ENVIRONMENT=test keeps bypass active with loopback DB and _test suffix even if HOST=0.0.0.0', () => {
  assert.equal(
    checkBypassInIsolatedProcess({
      ENVIRONMENT: 'test',
      HOST: '0.0.0.0',
      DB_HOST: '127.0.0.1',
      DB_NAME: 'ashakids_test',
      DEVELOPMENT_AUTH_BYPASS_ENABLED: 'false',
    }),
    true,
  );
});

test('ENVIRONMENT=production never enables bypass', () => {
  assert.equal(
    checkBypassInIsolatedProcess({
      ENVIRONMENT: 'production',
      HOST: '127.0.0.1',
      DB_HOST: '127.0.0.1',
      DB_NAME: 'ashakids_dev',
      DB_SSL_ENABLED: 'true',
      CORS_ORIGINS: 'https://ashakids.life',
      DEVELOPMENT_AUTH_BYPASS_ENABLED: 'true',
    }),
    false,
  );
});
