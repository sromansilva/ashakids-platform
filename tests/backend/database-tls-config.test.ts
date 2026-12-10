import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const configModuleUrl = new URL('../../backend/dist/core/config.js', import.meta.url).href;

function runConfigInIsolatedProcess(envOverrides: Record<string, string | undefined>) {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    ASHAKIDS_ENV_FILE: '__ashakids_nonexistent_test__.env',
    ENVIRONMENT: 'production',
    DB_HOST: 'db.ashakids.internal',
    DB_PORT: '5432',
    DB_NAME: 'ashakids_prod',
    DB_USER: 'ashakids_app',
    DB_PASSWORD: 'valid-production-password-123456',
    CORS_ORIGINS: 'https://ashakids.life',
    SESSION_TEST_MODE_ENABLED: 'false',
    ...envOverrides,
  };

  for (const [key, value] of Object.entries(envOverrides)) {
    if (value === undefined) {
      delete env[key];
    }
  }

  return spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `const { settings } = await import(${JSON.stringify(configModuleUrl)}); console.log(JSON.stringify({ retentionDays: settings.WHATSAPP_RETENTION_DAYS, sessionTtlHours: settings.SESSION_TTL_HOURS, googleCalendarEnabled: settings.GOOGLE_CALENDAR_ENABLED, meetEnabled: settings.MEET_ENABLED }));`,
    ],
    {
      cwd: repoRoot,
      env,
      encoding: 'utf8',
    },
  );
}

test('ENVIRONMENT=production rejects DB_SSL_ENABLED=false before starting pool', () => {
  const result = runConfigInIsolatedProcess({ DB_SSL_ENABLED: 'false' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /DB_SSL_ENABLED/);
});

test('ENVIRONMENT=production accepts DB_SSL_ENABLED=true when required variables are valid', () => {
  const result = runConfigInIsolatedProcess({ DB_SSL_ENABLED: 'true' });
  assert.equal(result.status, 0, result.stderr);
});

test('remote DB_HOST in development rejects DB_SSL_ENABLED=false', () => {
  const result = runConfigInIsolatedProcess({
    ENVIRONMENT: 'development',
    DB_HOST: 'db.remote.example.com',
    DB_SSL_ENABLED: 'false',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /DB_SSL_ENABLED/);
});

test('remote DB_HOST in development accepts DB_SSL_ENABLED=true', () => {
  const result = runConfigInIsolatedProcess({
    ENVIRONMENT: 'development',
    DB_HOST: 'db.remote.example.com',
    DB_SSL_ENABLED: 'true',
  });
  assert.equal(result.status, 0, result.stderr);
});

test('loopback DB_HOST in development accepts DB_SSL_ENABLED=false', () => {
  const result = runConfigInIsolatedProcess({
    ENVIRONMENT: 'development',
    DB_HOST: '127.0.0.1',
    DB_SSL_ENABLED: 'false',
  });
  assert.equal(result.status, 0, result.stderr);
});

test('ENVIRONMENT=production accepts DB_SSL_ENABLED=false for internal compose host postgres (trim/case-insensitive)', () => {
  const result = runConfigInIsolatedProcess({
    ENVIRONMENT: 'production',
    DB_HOST: '  PoStGrEs  ',
    DB_SSL_ENABLED: 'false',
  });
  assert.equal(result.status, 0, result.stderr);
});

test('ENVIRONMENT=production rejects DB_SSL_ENABLED=false for loopback hosts', () => {
  for (const host of ['127.0.0.1', 'localhost']) {
    const result = runConfigInIsolatedProcess({
      ENVIRONMENT: 'production',
      DB_HOST: host,
      DB_SSL_ENABLED: 'false',
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /DB_SSL_ENABLED/);
  }
});

test('ENVIRONMENT=production still rejects DB_USER=postgres even when DB_HOST=postgres', () => {
  const result = runConfigInIsolatedProcess({
    ENVIRONMENT: 'production',
    DB_HOST: 'postgres',
    DB_USER: 'postgres',
    DB_SSL_ENABLED: 'false',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /DB_USER/);
});

test('remote DB_HOST in development rejects DB_SSL_ENABLED=false even if it contains postgres', () => {
  const result = runConfigInIsolatedProcess({
    ENVIRONMENT: 'development',
    DB_HOST: 'postgres.remote.internal',
    DB_SSL_ENABLED: 'false',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /DB_SSL_ENABLED/);
});

test('WHATSAPP_RETENTION_DAYS defaults to 30', () => {
  const result = runConfigInIsolatedProcess({
    DB_SSL_ENABLED: 'true',
    WHATSAPP_RETENTION_DAYS: undefined,
  });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout.trim()).retentionDays, 30);
});

test('WHATSAPP_RETENTION_DAYS accepts positive whole days', () => {
  const result = runConfigInIsolatedProcess({
    DB_SSL_ENABLED: 'true',
    WHATSAPP_RETENTION_DAYS: '7',
  });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout.trim()).retentionDays, 7);
});

test('WHATSAPP_RETENTION_DAYS accepts boundary values 1 and 30', () => {
  for (const days of ['1', '30']) {
    const result = runConfigInIsolatedProcess({
      DB_SSL_ENABLED: 'true',
      WHATSAPP_RETENTION_DAYS: days,
    });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout.trim()).retentionDays, Number(days));
  }
});

test('WHATSAPP_RETENTION_DAYS rejects zero and values > 30 before startup', () => {
  for (const days of ['0', '31']) {
    const result = runConfigInIsolatedProcess({
      DB_SSL_ENABLED: 'true',
      WHATSAPP_RETENTION_DAYS: days,
    });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /WHATSAPP_RETENTION_DAYS/);
  }
});

test('SESSION_TTL_HOURS defaults to 3 and accepts boundary values 1 and 3', () => {
  const defaultResult = runConfigInIsolatedProcess({
    DB_SSL_ENABLED: 'true',
    SESSION_TTL_HOURS: undefined,
  });
  assert.equal(defaultResult.status, 0, defaultResult.stderr);
  assert.equal(JSON.parse(defaultResult.stdout.trim()).sessionTtlHours, 3);

  for (const hours of ['1', '3']) {
    const result = runConfigInIsolatedProcess({
      DB_SSL_ENABLED: 'true',
      SESSION_TTL_HOURS: hours,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout.trim()).sessionTtlHours, Number(hours));
  }
});

test('SESSION_TTL_HOURS rejects values < 1 or > 3 in production and development', () => {
  for (const envName of ['production', 'development']) {
    for (const hours of ['0', '4']) {
      const result = runConfigInIsolatedProcess({
        ENVIRONMENT: envName,
        DB_HOST: envName === 'development' ? '127.0.0.1' : 'db.ashakids.internal',
        DB_SSL_ENABLED: envName === 'development' ? 'false' : 'true',
        SESSION_TTL_HOURS: hours,
      });
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /SESSION_TTL_HOURS/);
    }
  }
});

test('GOOGLE_CALENDAR_ENABLED and MEET_ENABLED default to false and accept explicit true', () => {
  const defaultResult = runConfigInIsolatedProcess({
    DB_SSL_ENABLED: 'true',
    GOOGLE_CALENDAR_ENABLED: undefined,
    MEET_ENABLED: undefined,
  });
  assert.equal(defaultResult.status, 0, defaultResult.stderr);
  const defaults = JSON.parse(defaultResult.stdout.trim());
  assert.equal(defaults.googleCalendarEnabled, false);
  assert.equal(defaults.meetEnabled, false);

  const enabledResult = runConfigInIsolatedProcess({
    DB_SSL_ENABLED: 'true',
    GOOGLE_CALENDAR_ENABLED: 'true',
    MEET_ENABLED: 'true',
  });
  assert.equal(enabledResult.status, 0, enabledResult.stderr);
  const enabled = JSON.parse(enabledResult.stdout.trim());
  assert.equal(enabled.googleCalendarEnabled, true);
  assert.equal(enabled.meetEnabled, true);
});
