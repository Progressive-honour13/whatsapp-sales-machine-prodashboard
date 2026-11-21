import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const server = await readFile(new URL('../server.js', import.meta.url), 'utf8');
const frontend = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
const rootFrontend = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const env = await readFile(new URL('../.env.example', import.meta.url), 'utf8');
const publicServerExists = await import('node:fs').then(fs => fs.existsSync(new URL('../public/server.js', import.meta.url)));

test('OpenRouter is a server-side fallback in the existing AI gateway', () => {
  assert.match(server, /requestOpenRouter/);
  assert.match(server, /openrouter\/auto/);
  assert.match(server, /AI_PROVIDERS=\{llm7:requestLLM7,openrouter:requestOpenRouter,deepseek:requestDeepSeek\}/);
  assert.match(env, /OPENROUTER_API_KEY=/);
});

test('Sentry optional monitoring captures server exceptions and disables PII', () => {
  assert.match(server, /Sentry\.init\(/);
  assert.match(server, /sendDefaultPii:false/);
  assert.match(server, /Sentry\.captureException\(err\)/);
  assert.match(server, /\/api\/integrations\/sentry\/test/);
  assert.match(env, /SENTRY_DSN=/);
});

test('Resend test endpoint is authenticated and restricted to the account email', () => {
  assert.match(server, /\/api\/integrations\/resend\/test',auth/);
  assert.match(server, /to=String\(req\.user\.email\|\|''\)\.trim\(\)/);
  assert.doesNotMatch(server, /req\.body\?\.to/);
  assert.match(env, /RESEND_API_KEY=/);
  assert.match(env, /RESEND_FROM_EMAIL=/);
});

test('PostHog test sends synthetic data and automatic tracking stays disabled', () => {
  assert.match(server, /wsm_api_integration_test/);
  assert.match(server, /wsm-pro-integration-test/);
  assert.match(server, /automaticProductAnalytics:false/);
  assert.match(env, /POSTHOG_PROJECT_API_KEY=/);
});

test('Operational API test buttons exist in the served integrations screen', () => {
  assert.match(frontend, /data-action="resend-test"/);
  assert.match(frontend, /data-action="sentry-test"/);
  assert.match(frontend, /data-action="posthog-test"/);
  assert.match(frontend, /OpenRouter · Flexible fallback/);
});

test('Root and public frontend copies remain synchronized', () => {
  assert.equal(rootFrontend, frontend);
});

test('Backend server source is not shipped in the public static directory', () => {
  assert.equal(publicServerExists, false);
});
