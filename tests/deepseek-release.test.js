import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
test('DeepSeek is the only text/chat AI provider',()=>{assert.match(server,/https:\/\/api\.deepseek\.com\/chat\/completions/);assert.match(server,/DEEPSEEK_API_KEY/);assert.match(server,/const AI_PROVIDERS=\{deepseek:requestDeepSeek\}/);assert.doesNotMatch(server,/OPENROUTER_API_KEY|GEMINI_API_KEY|OPENAI_API_KEY|XAI_API_KEY/);});
test('AI settings explain DeepSeek and separate TinyFish research',()=>{assert.match(app,/DeepSeek AI configuration/);assert.match(app,/TinyFish complements DeepSeek/);});
test('feature-wide motion honours reduced-motion accessibility',()=>{assert.match(app,/feature-motion-surface/);assert.match(css,/wsmFeatureGlow/);assert.match(css,/prefers-reduced-motion:reduce/);});
