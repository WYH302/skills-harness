import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { strToU8, zipSync } from 'fflate';
import type { AppearanceSettings } from '../shared/types';
import type { CompiledHarnessBundle } from '../core/harness-compiler';
import { Store } from '../core/store';

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  themeMode: 'system',
  accent: 'teal',
  fontScale: 'default',
  density: 'comfortable',
  reducedMotion: false
};

export interface WindowBounds {
  x?: number;
  y?: number;
  width: number;
  height: number;
  maximized?: boolean;
}

export interface UiPrefsFile {
  appearance: AppearanceSettings;
  bounds?: WindowBounds;
}

export function parseAppearance(raw: unknown): AppearanceSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_APPEARANCE };
  const input = raw as Record<string, unknown>;
  const themeMode = input.themeMode === 'light' || input.themeMode === 'dark' || input.themeMode === 'system'
    ? input.themeMode
    : DEFAULT_APPEARANCE.themeMode;
  const accent = input.accent === 'teal' || input.accent === 'graphite' || input.accent === 'cobalt' || input.accent === 'emerald' || input.accent === 'amber'
    ? input.accent
    : DEFAULT_APPEARANCE.accent;
  const fontScale = input.fontScale === 'compact' || input.fontScale === 'default' || input.fontScale === 'comfortable'
    ? input.fontScale
    : DEFAULT_APPEARANCE.fontScale;
  const density = input.density === 'comfortable' || input.density === 'compact'
    ? input.density
    : DEFAULT_APPEARANCE.density;
  const reducedMotion = input.reducedMotion === true;
  return { themeMode, accent, fontScale, density, reducedMotion };
}

export function loadUiPrefs(filePath: string): UiPrefsFile {
  try {
    if (!existsSync(filePath)) return { appearance: { ...DEFAULT_APPEARANCE } };
    const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as { appearance?: unknown; bounds?: WindowBounds };
    const bounds = parsed.bounds && typeof parsed.bounds.width === 'number' && typeof parsed.bounds.height === 'number'
      ? {
          x: typeof parsed.bounds.x === 'number' && Number.isFinite(parsed.bounds.x) ? Math.round(parsed.bounds.x) : undefined,
          y: typeof parsed.bounds.y === 'number' && Number.isFinite(parsed.bounds.y) ? Math.round(parsed.bounds.y) : undefined,
          width: Math.max(900, Math.min(3840, Math.round(parsed.bounds.width))),
          height: Math.max(680, Math.min(2160, Math.round(parsed.bounds.height))),
          maximized: parsed.bounds.maximized === true
        }
      : undefined;
    return { appearance: parseAppearance(parsed.appearance), bounds };
  } catch {
    return { appearance: { ...DEFAULT_APPEARANCE } };
  }
}

export function saveUiPrefs(filePath: string, prefs: UiPrefsFile): void {
  try {
    mkdirSync(path.dirname(filePath), { recursive: true });
    writeFileSync(filePath, JSON.stringify(prefs, null, 2), { mode: 0o600 });
  } catch {
    // Keep desktop usable even if preference storage is temporarily read-only.
  }
}

export function resolveEffectiveTheme(mode: AppearanceSettings['themeMode'], osDark: boolean): 'light' | 'dark' {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  return osDark ? 'dark' : 'light';
}

export function windowChromeForTheme(theme: 'light' | 'dark'): { backgroundColor: string; overlayColor: string; symbolColor: string } {
  return theme === 'dark'
    ? { backgroundColor: '#0B0D12', overlayColor: '#0F131A', symbolColor: '#C1C9D8' }
    : { backgroundColor: '#F4F5F7', overlayColor: '#FAFBFD', symbolColor: '#3A4252' };
}

export function canonicalRendererUrl(devUrl: string | undefined, indexHtmlPath: string): string {
  if (devUrl) return devUrl;
  return pathToFileURL(path.resolve(indexHtmlPath)).href;
}

/**
 * Windows-safe renderer origin check: avoids false "Unauthorized renderer" rejections caused by
 * drive-letter casing (`file:///D:/` vs `file:///d:/`), percent-encoded CJK paths, or URL hash fragments.
 */
export function isTrustedRendererUrl(actualUrl: string, expectedUrl: string): boolean {
  if (!actualUrl || !expectedUrl) return false;
  if (actualUrl === expectedUrl) return true;
  try {
    const a = new URL(actualUrl);
    const e = new URL(expectedUrl);
    if (a.protocol !== e.protocol) return false;
    if (a.protocol === 'file:') {
      const pa = path.resolve(fileURLToPath(a));
      const pe = path.resolve(fileURLToPath(e));
      return process.platform === 'win32' ? pa.toLowerCase() === pe.toLowerCase() : pa === pe;
    }
    return a.origin === e.origin && a.pathname === e.pathname;
  } catch {
    return false;
  }
}

export async function openStoreWithRetry(dir: string, retries = 4, delayMs = 150): Promise<Store> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return new Store(dir);
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const transient = /SQLITE_BUSY|database is locked|EBUSY|locked/i.test(msg);
      if (!transient || attempt === retries) throw error;
      await new Promise(resolve => setTimeout(resolve, delayMs * (attempt + 1)));
    }
  }
  throw lastError;
}

export class StartupLogger {
  readonly logPath: string;
  constructor(userDataDir: string) {
    const logsDir = path.join(userDataDir, 'logs');
    this.logPath = path.join(logsDir, 'startup.log');
    try {
      mkdirSync(logsDir, { recursive: true });
      if (existsSync(this.logPath) && statSync(this.logPath).size > 256 * 1024) {
        const tail = readFileSync(this.logPath, 'utf8').slice(-64 * 1024);
        writeFileSync(this.logPath, tail, 'utf8');
      }
    } catch {
      // Logging must never block startup.
    }
  }
  log(stage: string, detail?: Record<string, unknown>): void {
    try {
      const payload = detail ? ` ${JSON.stringify(detail)}` : '';
      appendFileSync(this.logPath, `[${new Date().toISOString()}] ${stage}${payload}\n`, 'utf8');
    } catch {
      // Ignore write failures.
    }
  }
}

export function exportHarnessBundleZip(bundle: CompiledHarnessBundle): Uint8Array {
  const readme = [
    '# Skills-Harness · Compiled Agent Harness Pack (Channel 2)',
    '',
    `Generated at: ${bundle.generatedAt}`,
    `Compiled rules: ${bundle.rules.length}`,
    '',
    '## Drop-In Installation',
    '',
    '1. **Claude Code / Everything Claude Code (ECC)**',
    '   - Copy `.claude/hooks/skills-harness-guard.mjs` into your repository or `~/.claude/hooks/`.',
    '   - Merge `.claude/settings.hooks.json` into your `.claude/settings.json` (or `~/.claude/settings.json`).',
    '',
    '2. **OpenAI Codex CLI (`execpolicy`)**',
    '   - Copy `.codex/rules/skills-harness.rules` into `~/.codex/rules/skills-harness.rules`.',
    '',
    '3. **Audit Rules**',
    '   - Review `compiled-rules.json` for full verbatim provenance quotes before enabling.',
    ''
  ].join('\n');

  return zipSync(
    {
      'README.md': strToU8(readme),
      '.claude/settings.hooks.json': strToU8(JSON.stringify(bundle.claudeCodeEccHooksJson, null, 2) + '\n'),
      '.claude/hooks/skills-harness-guard.mjs': strToU8(bundle.guardRunnerJs + '\n'),
      '.codex/rules/skills-harness.rules': strToU8(bundle.codexExecPolicyStarlark),
      'compiled-rules.json': strToU8(JSON.stringify(bundle.rules, null, 2) + '\n')
    },
    { level: 6 }
  );
}
