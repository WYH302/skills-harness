import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import {
  DEFAULT_APPEARANCE,
  StartupLogger,
  canonicalRendererUrl,
  exportHarnessBundleZip,
  isTrustedRendererUrl,
  loadUiPrefs,
  openStoreWithRetry,
  parseAppearance,
  resolveEffectiveTheme,
  saveUiPrefs,
  windowChromeForTheme
} from '../src/main/startup-utils';
import { compileOpenSourceHarness } from '../src/core/harness-compiler';
import { readFileSync } from 'node:fs';

describe('startup reliability & appearance preferences', () => {
  it('parses valid and malformed appearance configs safely', () => {
    assert.deepEqual(parseAppearance(null), DEFAULT_APPEARANCE);
    assert.deepEqual(parseAppearance({ themeMode: 'invalid', accent: 'neon', fontScale: 'huge', density: 'ultra', reducedMotion: 'yes' }), DEFAULT_APPEARANCE);
    assert.deepEqual(
      parseAppearance({ themeMode: 'dark', accent: 'cobalt', fontScale: 'comfortable', density: 'compact', reducedMotion: true }),
      { themeMode: 'dark', accent: 'cobalt', fontScale: 'comfortable', density: 'compact', reducedMotion: true }
    );
  });

  it('persists and clamps ui-prefs.json safely across restarts', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'sh-uiprefs-'));
    try {
      const file = path.join(dir, 'ui-prefs.json');
      assert.deepEqual(loadUiPrefs(file), { appearance: DEFAULT_APPEARANCE });

      saveUiPrefs(file, {
        appearance: { themeMode: 'dark', accent: 'emerald', fontScale: 'compact', density: 'compact', reducedMotion: true },
        bounds: { x: 120, y: 80, width: 400, height: 300, maximized: false }
      });

      const reloaded = loadUiPrefs(file);
      assert.equal(reloaded.appearance.themeMode, 'dark');
      assert.equal(reloaded.appearance.accent, 'emerald');
      assert.equal(reloaded.appearance.fontScale, 'compact');
      assert.equal(reloaded.appearance.density, 'compact');
      assert.equal(reloaded.appearance.reducedMotion, true);
      // Clamped to safe minimum desktop dimensions
      assert.equal(reloaded.bounds?.width, 900);
      assert.equal(reloaded.bounds?.height, 680);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('resolves effective theme and matches chrome tokens', () => {
    assert.equal(resolveEffectiveTheme('system', true), 'dark');
    assert.equal(resolveEffectiveTheme('system', false), 'light');
    assert.equal(resolveEffectiveTheme('dark', false), 'dark');
    assert.equal(resolveEffectiveTheme('light', true), 'light');

    const darkChrome = windowChromeForTheme('dark');
    const lightChrome = windowChromeForTheme('light');
    assert.notEqual(darkChrome.backgroundColor, lightChrome.backgroundColor);
    assert.notEqual(darkChrome.overlayColor, lightChrome.overlayColor);
  });

  it('validates Windows drive-casing and CJK renderer file URLs without false rejections', () => {
    const samplePath =
      process.platform === 'win32'
        ? 'D:\\Projects\\把聊天记录做成skill\\dist\\renderer\\index.html'
        : '/tmp/把聊天记录做成skill/dist/renderer/index.html';
    const expected = canonicalRendererUrl(undefined, samplePath);
    assert.equal(isTrustedRendererUrl(expected, expected), true);
    assert.equal(isTrustedRendererUrl(`${expected}#settings`, expected), true);

    if (process.platform === 'win32') {
      const lowerDrive = expected.replace(/^file:\/\/\/[A-Z]:/, m => m.toLowerCase());
      assert.equal(isTrustedRendererUrl(lowerDrive, expected), true);
    }
    assert.equal(isTrustedRendererUrl('https://evil.example/index.html', expected), false);
    assert.equal(isTrustedRendererUrl('file:///other/index.html', expected), false);
  });

  it('opens Store with retry and writes rotating startup log', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'sh-boot-'));
    try {
      const logger = new StartupLogger(dir);
      logger.log('boot:start', { pid: process.pid });
      logger.log('boot:window_shown', { totalBootMs: 185 });
      const text = readFileSync(logger.logPath, 'utf8');
      assert.match(text, /boot:start/);
      assert.match(text, /boot:window_shown/);

      const store = await openStoreWithRetry(path.join(dir, 'data'));
      try {
        assert.ok(store.settings().language === 'zh' || store.settings().language === 'en');
      } finally {
        store.close();
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('exports a complete drop-in Agent Harness ZIP pack with ECC hooks, Codex rules, and exit-2 runner', () => {
    const bundle = compileOpenSourceHarness([
      {
        id: 'conv-1',
        externalId: 'conv-1',
        source: 'codex',
        title: 'billing migration rules',
        completeness: 'full',
        warnings: [],
        messages: [
          {
            id: 'm1',
            role: 'user',
            text: 'Only in repo billing, never pass `db-migrate --force`. Always run `db-migrate --dry-run` before `db-migrate --up`.'
          }
        ]
      }
    ]);
    const zipBytes = exportHarnessBundleZip(bundle);
    const files = unzipSync(zipBytes);
    assert.ok(files['README.md']);
    assert.ok(files['.claude/settings.hooks.json']);
    assert.ok(files['.claude/hooks/skills-harness-guard.mjs']);
    assert.ok(files['.codex/rules/skills-harness.rules']);
    assert.ok(files['compiled-rules.json']);
    const hooksJson = JSON.parse(strFromU8(files['.claude/settings.hooks.json']));
    assert.ok(hooksJson.hooks?.PreToolUse);
  });
});
