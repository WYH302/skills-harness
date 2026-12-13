import { useEffect, useState, type ReactNode } from 'react';
import {
  Activity,
  ChevronDown,
  Cpu,
  ExternalLink,
  FileText,
  Folder,
  FolderOpen,
  Globe2,
  Heart,
  KeyRound,
  LockKeyhole,
  Monitor,
  Moon,
  Palette,
  Save,
  SlidersHorizontal,
  Sun,
  Trash2,
  Wifi
} from 'lucide-react';
import type { AccentPreset, AppearanceSettings, BootDiagnostics, DensityMode, FontScale, Settings, ThemeMode } from '../shared/types';
import { useApp } from './context';
import { Checkbox, Modal, PlatformIcon } from './components';
import { localizeNotice } from '../shared/localization';
import wechatSponsorImg from './assets/wechat-sponsor.jpg';

const ACCENT_OPTIONS: { id: AccentPreset; zh: string; en: string; swatch: string }[] = [
  { id: 'teal', zh: '澄青', en: 'Teal', swatch: '#0F766E' },
  { id: 'graphite', zh: '石墨', en: 'Graphite', swatch: '#18181B' },
  { id: 'cobalt', zh: '钴蓝', en: 'Cobalt', swatch: '#1D4ED8' },
  { id: 'emerald', zh: '翡翠', en: 'Emerald', swatch: '#047857' },
  { id: 'amber', zh: '琥珀', en: 'Amber', swatch: '#B45309' }
];

const REPO_URL = 'https://github.com/WYH302/skills-harness';

export function SettingsView({ onSetup }: { onSetup: () => void }) {
  const { state, t, act, pending, confirm, guardNavigation } = useApp();
  const [draft, setDraft] = useState<Settings>(state.settings);
  const [apiKey, setApiKey] = useState('');
  const [dirty, setDirty] = useState(false);
  const [diagnostics, setDiagnostics] = useState<BootDiagnostics | null>(null);
  const [sponsorOpen, setSponsorOpen] = useState(false);

  useEffect(() => {
    setDraft(previous =>
      dirty
        ? { ...previous, language: state.settings.language, apiKeySet: state.settings.apiKeySet, dataDir: state.settings.dataDir }
        : state.settings
    );
  }, [state.settings, dirty]);

  useEffect(
    () =>
      guardNavigation(
        async () =>
          !dirty ||
          (await confirm(
            t('离开前，保留这些设置？', 'Leave with unsaved settings?'),
            t(
              '继续编辑可保留草稿；放弃修改后再离开。尚未保存的密钥不会写入本机。',
              'Continue editing to keep your draft, or discard it to leave. Unsaved keys are not stored.'
            ),
            false,
            { confirm: t('放弃修改并离开', 'Discard and leave'), cancel: t('继续编辑', 'Keep editing') }
          ))
      ),
    [dirty, guardNavigation, confirm, t]
  );

  useEffect(() => {
    let active = true;
    void window.skillharbor
      .request<BootDiagnostics>('getDiagnostics')
      .then(result => {
        if (active) setDiagnostics(result);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [state.resolvedTheme]);

  const reset = () => {
    setDraft(state.settings);
    setApiKey('');
    setDirty(false);
  };

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setDraft(previous => ({
      ...previous,
      [key]: value,
      ...((key === 'endpoint' || key === 'analysisMode') && previous[key] !== value
        ? { remoteConsent: false, remoteConsentEndpoint: undefined, apiProvider: 'custom' }
        : {})
    }));
    setDirty(true);
  };

  const save = async () => {
    const { apiKeySet, dataDir, ...settings } = draft;
    const result = await act<Settings>(
      'saveSettings',
      {
        ...settings,
        ...(draft.analysisMode === 'remote' && draft.remoteConsent ? { consentEndpoint: draft.endpoint } : {}),
        ...(apiKey ? { apiKey } : {})
      },
      t('设置已保存。', 'Settings saved.')
    );
    if (result) {
      setDraft(result);
      setApiKey('');
      setDirty(false);
    }
  };

  const changeDirectory = async () => {
    const result = await act<{ path?: string; restartRequired?: boolean }>('chooseDataDir');
    if (result?.path && result.restartRequired) {
      if (
        await confirm(
          t('重新启动以使用新的存储位置？', 'Restart to use the new storage location?'),
          t(
            '应用会在重新启动时复制资料；原位置的资料会保留。也可以稍后手动重新打开。',
            'Your data will be copied on restart, and the original location will be kept. You can also reopen the app later.'
          )
        )
      ) {
        await act('restart');
      }
    }
  };

  const appearance: AppearanceSettings = state.appearance ?? {
    themeMode: 'system',
    accent: 'teal',
    fontScale: 'default',
    density: 'comfortable',
    reducedMotion: false
  };

  const setAppearance = (patch: Partial<AppearanceSettings>) => {
    void act('setAppearance', patch);
  };

  return (
    <div className="settings-view">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">{t('按照你的方式工作', 'WORK ON YOUR TERMS')}</span>
          <h1>{t('设置与隐私', 'Settings & privacy')}</h1>
          <p>{t('决定界面外观、经验存放位置以及分析方式。', 'Customize appearance, where your experience lives, and how it is analyzed.')}</p>
        </div>
        <button
          className="button primary"
          onClick={() => {
            void save();
          }}
          disabled={!dirty || pending.has('saveSettings') || state.run?.status === 'running'}
        >
          <Save size={16} />
          {t('保存设置', 'Save settings')}
        </button>
      </div>

      <section className="panel settings-section appearance-section">
        <div className="settings-heading">
          <span className="settings-icon">
            <Palette size={20} />
          </span>
          <div>
            <h2>{t('外观与显示', 'Appearance & display')}</h2>
            <p>{t('选择主题、强调色与阅读密度，修改立即生效并自动记住。', 'Choose theme, accent color, and reading density. Changes apply immediately and persist across launches.')}</p>
          </div>
        </div>

        <div className="settings-row">
          <div>
            <strong className="row-title">{t('外观主题', 'Color theme')}</strong>
            <p>{t('支持跟随系统深浅色自动切换，窗口标题栏也会同步着色。', 'Automatically tracks OS light/dark mode and syncs the native window title bar.')}</p>
          </div>
          <div className="segmented" role="radiogroup" aria-label={t('外观主题', 'Color theme')}>
            {([
              { id: 'system', icon: <Monitor size={13} />, zh: '跟随系统', en: 'System' },
              { id: 'light', icon: <Sun size={13} />, zh: '浅色', en: 'Light' },
              { id: 'dark', icon: <Moon size={13} />, zh: '深色', en: 'Dark' }
            ] as { id: ThemeMode; icon: ReactNode; zh: string; en: string }[]).map(opt => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={appearance.themeMode === opt.id}
                className={appearance.themeMode === opt.id ? 'selected' : ''}
                onClick={() => setAppearance({ themeMode: opt.id })}
              >
                {opt.icon}
                {t(opt.zh, opt.en)}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div>
            <strong className="row-title">{t('强调色', 'Accent palette')}</strong>
            <p>{t('用于主操作按钮、选中高亮与焦点环，深浅模式均保证高对比度。', 'Applied to primary actions, active highlights, and focus rings with accessible contrast.')}</p>
          </div>
          <div className="accent-picker" role="radiogroup" aria-label={t('强调色', 'Accent palette')}>
            {ACCENT_OPTIONS.map(opt => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={appearance.accent === opt.id}
                aria-label={t(opt.zh, opt.en)}
                className={`accent-swatch-btn ${appearance.accent === opt.id ? 'selected' : ''}`}
                onClick={() => setAppearance({ accent: opt.id })}
              >
                <span className={`accent-dot accent-dot-${opt.id}`} style={{ backgroundColor: opt.swatch }} />
                <span>{t(opt.zh, opt.en)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div>
            <strong className="row-title">{t('字号缩放', 'Text size')}</strong>
            <p>{t('按屏幕分辨率或个人阅读习惯微调正文与列表字号。', 'Adjust overall reading scale for your display.')}</p>
          </div>
          <div className="segmented" role="radiogroup" aria-label={t('字号缩放', 'Text size')}>
            {([
              { id: 'compact', zh: '紧凑', en: 'Compact' },
              { id: 'default', zh: '标准', en: 'Default' },
              { id: 'comfortable', zh: '较大', en: 'Large' }
            ] as { id: FontScale; zh: string; en: string }[]).map(opt => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={appearance.fontScale === opt.id}
                className={appearance.fontScale === opt.id ? 'selected' : ''}
                onClick={() => setAppearance({ fontScale: opt.id })}
              >
                {t(opt.zh, opt.en)}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div>
            <strong className="row-title">{t('界面密度与动效', 'Layout density & motion')}</strong>
            <p>{t('在宽敞留白与高信息密度之间切换，或减弱过渡动画。', 'Switch between airy spacing and denser panels, or reduce UI animations.')}</p>
          </div>
          <div className="appearance-inline-controls">
            <div className="segmented" role="radiogroup" aria-label={t('界面密度', 'Layout density')}>
              {([
                { id: 'comfortable', zh: '舒适', en: 'Comfortable' },
                { id: 'compact', zh: '紧凑', en: 'Compact' }
              ] as { id: DensityMode; zh: string; en: string }[]).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={appearance.density === opt.id}
                  className={appearance.density === opt.id ? 'selected' : ''}
                  onClick={() => setAppearance({ density: opt.id })}
                >
                  {t(opt.zh, opt.en)}
                </button>
              ))}
            </div>
            <Checkbox
              checked={appearance.reducedMotion}
              onChange={value => setAppearance({ reducedMotion: value })}
              label={t('减弱动效', 'Reduce motion')}
            />
          </div>
        </div>
      </section>

      <section className="panel settings-section">
        <div className="settings-heading">
          <span className="settings-icon">
            <Globe2 size={20} />
          </span>
          <div>
            <h2>{t('界面语言', 'Interface language')}</h2>
            <p>{t('切换后立即应用到界面。', 'Changes apply immediately to the interface.')}</p>
          </div>
        </div>
        <div className="settings-row">
          <span>{t('语言', 'Language')}</span>
          <div className="segmented">
            <button
              className={state.settings.language === 'zh' ? 'selected' : ''}
              disabled={pending.has('saveSettings')}
              onClick={() => act('setLanguage', { language: 'zh' })}
            >
              简体中文
            </button>
            <button
              className={state.settings.language === 'en' ? 'selected' : ''}
              disabled={pending.has('saveSettings')}
              onClick={() => act('setLanguage', { language: 'en' })}
            >
              English
            </button>
          </div>
        </div>
      </section>

      <section className="panel settings-section">
        <div className="settings-heading">
          <span className="settings-icon">
            <Globe2 size={21} />
          </span>
          <div>
            <h2>{t('Skill 输出语言', 'Skill output language')}</h2>
            <p>
              {t(
                '与界面语言分开；任务开始时固定，运行中切换界面不会改写原文或本轮输出。',
                'Separate from the interface. Fixed when a task starts; switching the interface does not alter source text or that task’s output.'
              )}
            </p>
          </div>
        </div>
        <label className="field">
          <span>{t('生成语言', 'Generation language')}</span>
          <select
            aria-label={t('Skill 输出语言', 'Skill output language')}
            value={draft.skillOutputLanguage || 'interface'}
            onChange={e => update('skillOutputLanguage', e.target.value as NonNullable<Settings['skillOutputLanguage']>)}
          >
            <option value="interface">{t('跟随界面', 'Follow interface')}</option>
            <option value="zh">简体中文</option>
            <option value="en">English</option>
            <option value="source">{t('保留来源语言', 'Keep source language')}</option>
          </select>
        </label>
      </section>

      {!state.demo && (
        <section className="panel settings-section">
          <div className="settings-heading">
            <span className="settings-icon">
              <Cpu size={21} />
            </span>
            <div>
              <h2>{t('已连接的生成工具', 'Connected generation tools')}</h2>
              <p>
                {t(
                  '历史来源和生成工具分别检测。可沿用已登录账户，无需另配 API。',
                  'History sources and generators are checked separately. Reuse an existing sign-in without extra API setup.'
                )}
              </p>
            </div>
          </div>
          {state.discovering && <p>{t('正在查找本机工具并检查登录…', 'Finding local tools and checking sign-in…')}</p>}
          {state.generators?.map(option => (
            <div className="settings-row" key={option.id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {option.brand && option.brand !== 'local' ? (
                  <PlatformIcon source={option.brand} small />
                ) : (
                  <span className="settings-icon">
                    <Cpu size={18} />
                  </span>
                )}
                <div>
                  <strong className="row-title">{option.title}</strong>
                  <p>{localizeNotice(option.detail, state.settings.language)}</p>
                </div>
              </div>
              <div className="button-group">
                <span className="small muted">{option.ready ? t('可以选择', 'Available') : t('需要连接', 'Connection needed')}</span>
                {!option.ready && option.kind !== 'ollama' && (
                  <button
                    className="button secondary small-button"
                    disabled={state.discovering || state.run?.status === 'running'}
                    onClick={() => act(option.kind === 'chatgpt-plan' ? 'connectChatGPT' : 'connectGenerator', { id: option.id })}
                  >
                    {t('连接', 'Connect')}
                  </button>
                )}
              </div>
            </div>
          ))}
          <p className="small muted">
            {t(
              '支持检测已登录的 ChatGPT (Codex)、Claude Code、谷歌反重力 (Google Antigravity / agy)、Gemini CLI、OpenClaw、Hermes Agent、DeepSeek Harness、Cursor 及本机 Ollama 模型。软件只检查状态，不会自动发送历史。',
              'Supports signed-in ChatGPT (Codex), Claude Code, Google Antigravity (agy), Gemini CLI, OpenClaw, Hermes Agent, DeepSeek Harness, Cursor, and local Ollama models. Checking status never sends history.'
            )}
          </p>
          <button
            className="button secondary small-button"
            disabled={state.discovering || state.run?.status === 'running'}
            onClick={() => act('discover')}
          >
            {t('重新检测生成工具', 'Check generation tools again')}
          </button>
        </section>
      )}

      <details className="panel advanced-generation">
        <summary>{t('高级 API 与处理设置', 'Advanced API and processing settings')}</summary>
        <section className="panel settings-section">
          <div className="settings-heading">
            <span className="settings-icon">
              <Cpu size={21} />
            </span>
            <div>
              <h2>{t('经验分析方式', 'How to analyze your history')}</h2>
              <p>{t('本地规则只做预处理，技能由已连接的大模型生成。', 'Local rules prepare evidence; a connected model generates skills.')}</p>
            </div>
          </div>
          <div className="model-options">
            {(
              [
                {
                  value: 'local',
                  icon: <Cpu size={20} />,
                  name: t('本地模型', 'Local model'),
                  detail: t('连接本机 Ollama 或兼容服务，执行位置取决于模型及服务设置。', 'Use a compatible service; execution location depends on the model.'),
                  tag: t('可选', 'Optional')
                },
                {
                  value: 'remote',
                  icon: <Globe2 size={20} />,
                  name: t('远程模型', 'Remote model'),
                  detail: t('使用你选择的服务商，需要明确同意发送历史片段。', 'Use your chosen provider with explicit transfer consent.'),
                  tag: t('需授权', 'Consent required')
                }
              ] as const
            ).map(option => (
              <label className={`model-option ${draft.analysisMode === option.value ? 'selected' : ''}`} key={option.value}>
                <input
                  type="radio"
                  name="analysis-mode"
                  value={option.value}
                  checked={draft.analysisMode === option.value}
                  onChange={() => {
                    update('analysisMode', option.value);
                    if (option.value === 'local' && (!draft.endpoint || !/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])/.test(draft.endpoint))) {
                      update('endpoint', 'http://127.0.0.1:11434/v1');
                    }
                    if (option.value === 'remote' && /^http:\/\/(127\.0\.0\.1|localhost)/.test(draft.endpoint)) {
                      update('endpoint', '');
                    }
                  }}
                />
                <span className="model-option-icon">{option.icon}</span>
                <div>
                  <h3>
                    {option.name}
                    <span>{option.tag}</span>
                  </h3>
                  <p>{option.detail}</p>
                </div>
                <span className="radio-visual">{draft.analysisMode === option.value && <span />}</span>
              </label>
            ))}
          </div>

          {(draft.analysisMode === 'local' || draft.analysisMode === 'remote') && (
            <div className="model-fields">
              <div className="form-grid">
                <label className="field">
                  <span>{t('服务地址', 'Service address')}</span>
                  <input
                    value={draft.endpoint}
                    onChange={event => update('endpoint', event.target.value)}
                    placeholder={draft.analysisMode === 'local' ? 'http://127.0.0.1:11434/v1' : 'https://your-provider.example/v1'}
                  />
                  <small>{t('使用兼容 OpenAI 的服务地址。', 'Use an OpenAI-compatible service endpoint.')}</small>
                </label>
                <label className="field">
                  <span>{t('模型名称', 'Model name')}</span>
                  <input
                    value={draft.model}
                    onChange={event => update('model', event.target.value)}
                    placeholder={draft.analysisMode === 'local' ? 'qwen3:8b' : t('服务商提供的模型名称', 'Model name from your provider')}
                  />
                </label>
              </div>
              <label className="field api-key-field">
                <span>
                  <KeyRound size={14} />
                  {t('访问密钥（如需要）', 'Access key, if required')}
                </span>
                <input
                  type="password"
                  autoComplete="off"
                  value={apiKey}
                  onChange={event => {
                    setApiKey(event.target.value);
                    setDirty(true);
                  }}
                  placeholder={
                    state.settings.apiKeySet
                      ? t('已保存；留空保留现有密钥', 'Saved; leave blank to keep the existing key')
                      : t('输入你的服务密钥', 'Enter your provider key')
                  }
                />
                {state.settings.apiKeySet && (
                  <button
                    className="text-button danger-text"
                    onClick={async () => {
                      if (await confirm(t('移除已保存的密钥？', 'Remove the saved key?'), t('之后可随时重新添加。', 'You can add it again later.'))) {
                        await act('saveSettings', { apiKey: '' }, t('密钥已移除。', 'Key removed.'));
                      }
                    }}
                  >
                    {t('移除密钥', 'Remove key')}
                  </button>
                )}
              </label>
              {draft.analysisMode === 'remote' && (
                <div className="remote-consent">
                  <LockKeyhole size={20} />
                  <div>
                    <strong>{t('发送前，请确认你理解传输范围', 'Understand the transfer before sending')}</strong>
                    <p>
                      {t(
                        '分析时将向上方服务地址发送任务相关的用户消息、助手回复及必要工具文本。脱敏会隐藏部分常见敏感信息，但不能保证移除所有个人内容。原始数据库不会上传。',
                        'Analysis sends task-related user messages, assistant responses, and necessary tool text to the endpoint above. Redaction hides common sensitive patterns but cannot remove all personal information. The original database is not uploaded.'
                      )}
                    </p>
                    <Checkbox
                      checked={draft.remoteConsent}
                      onChange={value => update('remoteConsent', value)}
                      label={t('我同意将分析所需的历史片段发送给所选服务。', 'I consent to sending the necessary history excerpts to this provider.')}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <details className="advanced-settings">
            <summary>
              <SlidersHorizontal size={16} />
              {t('用量预算与高级选项', 'Usage budget & advanced options')}
              <ChevronDown size={15} />
            </summary>
            <label className="field processing-strategy">
              <span>{t('材料处理方式', 'Evidence preparation')}</span>
              <select
                aria-label={t('材料处理方式', 'Evidence preparation')}
                value={draft.processingStrategy || 'representative'}
                onChange={event => update('processingStrategy', event.target.value as 'representative' | 'full')}
              >
                <option value="representative">{t('默认精选 · 先本地分组，再生成', 'Select first · prepare locally, then generate')}</option>
                <option value="full">{t('完整分析 · 更多模型阅读与用量', 'Full analysis · more model reading and usage')}</option>
              </select>
              <small>
                {t(
                  '精选使用本地词频与 CTSS 次模算法，不调用远程摘要或向量服务；未选片段留在本机。',
                  'Selection uses local CTSS submodular screening with no remote summary or embedding service. Unselected episodes stay local.'
                )}
              </small>
            </label>
            <div className="form-grid three">
              <label className="field">
                <span>{t('每次运行最多模型调用', 'Maximum model calls per run')}</span>
                <input
                  type="number"
                  min="0"
                  max="1000"
                  value={draft.maxModelCalls}
                  onChange={event => update('maxModelCalls', Number(event.target.value))}
                />
              </label>
              <label className="field">
                <span>{t('输入文字总上限（字符）', 'Total input limit, characters')}</span>
                <input
                  type="number"
                  min="1000"
                  max="20000000"
                  step="1000"
                  value={draft.maxInputChars}
                  onChange={event => update('maxInputChars', Number(event.target.value))}
                />
              </label>
              <label className="field">
                <span>{t('单次输出上限（tokens）', 'Output limit per call, tokens')}</span>
                <input
                  type="number"
                  min="256"
                  max="16000"
                  step="256"
                  value={draft.maxOutputTokens}
                  onChange={event => update('maxOutputTokens', Number(event.target.value))}
                />
              </label>
            </div>
            <p className="small muted">
              {t('达到预算后会保留已经完成的结果，并说明未处理内容。费用由你选择的服务商收取。', 'Completed results are preserved when the budget is reached. Unprocessed content is reported. Provider billing applies.')}
            </p>
            <div className="check-list">
              <Checkbox
                checked={draft.analysisDetail !== 'full'}
                onChange={value => update('analysisDetail', value ? 'focused' : 'full')}
                label={t('重点分析：优先对话与输出，保留部分工具和错误片段；关闭则分析完整工具记录', 'Focused analysis: prioritize dialog/output with selected tool/error excerpts; turn off for complete tool records')}
              />
              <Checkbox
                checked={draft.incremental}
                onChange={value => update('incremental', value)}
                label={t('增量处理：重用未变化历史的分析结果', 'Incremental processing: reuse analysis of unchanged history')}
              />
              <Checkbox
                checked={draft.redactSensitive}
                onChange={value => update('redactSensitive', value)}
                label={t('分析与导出前隐藏常见密钥、邮箱和路径信息', 'Redact common keys, email addresses, and paths before analysis and export')}
              />
              <Checkbox
                checked={draft.autoConsolidate}
                onChange={value => update('autoConsolidate', value)}
                label={t('整理兼容经验，合并重复候选技能', 'Consolidate compatible experience and overlapping candidates')}
              />
            </div>
          </details>
        </section>
      </details>

      <section className="panel settings-section">
        <div className="settings-heading">
          <span className="settings-icon">
            <Folder size={20} />
          </span>
          <div>
            <h2>{t('本地存储与连接', 'Local storage & connections')}</h2>
            <p>{t('历史和技能保存在本机，浏览器登录凭据不会被采集。', 'History and skills are stored on this device. Browser login credentials are never collected.')}</p>
          </div>
        </div>
        <div className="settings-row">
          <div>
            <strong className="row-title">{t('数据存储位置', 'Data storage location')}</strong>
            <code className="storage-path">
              {state.demo ? t('独立的示例资料库（与个人历史分开）', 'Separate sample library; isolated from personal history') : state.settings.dataDir}
            </code>
          </div>
          <button
            className="button secondary small-button"
            onClick={() => {
              void changeDirectory();
            }}
          >
            <FolderOpen size={15} />
            {t('更改位置', 'Change location')}
          </button>
        </div>
        <div className="settings-row">
          <div>
            <strong className="row-title">{t('浏览器扩展', 'Browser extension')}</strong>
            <p>
              {state.bridge.paired
                ? t('已连接到本机采集桥接', 'Connected to the local collection bridge')
                : t('首次采集网页历史前，请连接扩展', 'Connect the extension before collecting web history')}
            </p>
          </div>
          <button className="button secondary small-button" onClick={onSetup}>
            <Wifi size={15} />
            {state.bridge.paired ? t('管理连接', 'Manage connection') : t('连接浏览器', 'Connect browser')}
          </button>
        </div>
      </section>

      <section className="panel settings-section privacy-section">
        <div className="settings-heading">
          <span className="settings-icon">
            <Trash2 size={20} />
          </span>
          <div>
            <h2>{t('删除本地数据', 'Delete local data')}</h2>
            <p>{t('这些操作只影响 Skills-Harness 的数据，不会删除来源平台中的历史。', 'These actions affect Skills-Harness data, not history on the source platforms.')}</p>
          </div>
        </div>
        <div className="privacy-actions">
          {(
            [
              {
                scope: 'history',
                title: t('删除导入历史', 'Delete imported history'),
                detail: t('清除原始对话与依据；保留技能和版本，并标为待复核。', 'Remove source conversations and evidence; keep skills and versions pending review.')
              },
              {
                scope: 'derived',
                title: t('清除分析缓存', 'Clear analysis cache'),
                detail: t('下次运行时重新提取任务经验。', 'Extract task experience again on the next run.')
              },
              {
                scope: 'skills',
                title: t('删除技能库', 'Delete skill library'),
                detail: t('清除生成的技能和版本，请先导出备份。', 'Remove skills and versions. Export a backup first.')
              },
              {
                scope: 'all',
                title: t('清除全部工作空间资料', 'Erase workspace data'),
                detail: t(
                  '删除当前工作空间的历史、技能与版本；真实工作空间还会移除密钥并撤销配对。',
                  'Erase history, skills and versions. The real workspace also removes keys and revokes pairing.'
                )
              }
            ] as const
          ).map(item => (
            <div className="privacy-action" key={item.scope}>
              <div>
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </div>
              <button
                className="button danger-outline small-button"
                disabled={state.run?.status === 'running'}
                onClick={async () => {
                  if (
                    await confirm(
                      `${item.title}？`,
                      t('此操作无法撤销。请确认需要保留的内容已备份。', 'This cannot be undone. Back up anything you want to keep.'),
                      true
                    )
                  ) {
                    await act('forget', { scope: item.scope }, t('所选本地数据已删除。', 'Selected local data deleted.'));
                  }
                }}
              >
                {t('删除', 'Delete')}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="panel settings-section diagnostics-section">
        <div className="settings-heading">
          <span className="settings-icon">
            <Activity size={20} />
          </span>
          <div>
            <h2>{t('运行诊断与开源社区', 'Startup diagnostics & open source')}</h2>
            <p>{t('启动耗时、本地日志与 GitHub 开源仓库入口，欢迎提交 Issue 与 PR 共建改进。', 'Boot latency, local startup log, and open-source GitHub links. Forks, issues, and PRs are warmly welcome.')}</p>
          </div>
        </div>
        <div className="diagnostics-grid">
          <div className="diag-item">
            <span>{t('应用版本', 'App version')}</span>
            <strong>v{diagnostics?.version || state.appVersion || '1.0.0'}</strong>
          </div>
          <div className="diag-item">
            <span>{t('本次启动耗时', 'Boot latency')}</span>
            <strong>{diagnostics ? `${diagnostics.bootMs} ms` : '—'}</strong>
          </div>
          <div className="diag-item">
            <span>{t('数据库加载', 'Store open')}</span>
            <strong>{diagnostics ? `${diagnostics.storeMs} ms` : '—'}</strong>
          </div>
          <div className="diag-item">
            <span>{t('运行环境', 'Runtime')}</span>
            <strong>{diagnostics ? `Electron ${diagnostics.electron}` : 'Electron'}</strong>
          </div>
        </div>
        <div className="settings-row">
          <div>
            <strong className="row-title">{t('启动诊断日志', 'Startup diagnostic log')}</strong>
            <p>{t('如遇启动异常或窗口问题，可打开此日志定位原因。', 'Inspect this local rotating log if startup ever behaves unexpectedly.')}</p>
          </div>
          <div className="button-group">
            <button className="button secondary small-button" onClick={() => void act('openStartupLog')}>
              <FileText size={14} />
              {t('打开启动日志', 'Open startup log')}
            </button>
            <button className="button secondary small-button" onClick={() => void act('openExternal', { url: REPO_URL })}>
              <ExternalLink size={14} />
              GitHub
            </button>
            <button
              className="button secondary small-button"
              onClick={() => void act('openExternal', { url: `${REPO_URL}/issues` })}
            >
              <ExternalLink size={14} />
              {t('反馈与建议', 'Issues & PRs')}
            </button>
            <button
              className="button secondary small-button sponsor-trigger-btn"
              onClick={() => setSponsorOpen(true)}
            >
              <Heart size={14} />
              {t('打赏支持', 'Buy a coffee')}
            </button>
          </div>
        </div>
      </section>

      {sponsorOpen && (
        <Modal
          title={t('请作者喝杯咖啡 · 支持开源维护', 'Support Skills-Harness')}
          onClose={() => setSponsorOpen(false)}
        >
          <div className="sponsor-modal-body">
            <div className="sponsor-qr-frame">
              <img src={wechatSponsorImg} alt={t('微信赞赏码', 'WeChat Reward QR Code')} />
            </div>
            <div className="sponsor-copy">
              <p>
                {t(
                  'Skills-Harness 采用 MIT 协议完全免费开源，也非常欢迎直接白嫖使用或二次修改！',
                  'Skills-Harness is 100% free and open-source under the MIT license—feel free to use, fork, and modify it!'
                )}
              </p>
              <p className="muted small">
                {t(
                  '如果它帮你省下了整理历史和调试 Agent 的时间，欢迎微信扫码随缘请作者喝杯咖啡，或在 GitHub 点个 Star 鼓励一下。',
                  'If it saves you time distilling chat histories and guarding agents, scan via WeChat to buy the author a coffee or drop a Star on GitHub.'
                )}
              </p>
            </div>
          </div>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => void act('openExternal', { url: REPO_URL })}
            >
              <ExternalLink size={14} />
              {t('去 GitHub 点 Star', 'Star on GitHub')}
            </button>
            <button className="button primary" onClick={() => setSponsorOpen(false)}>
              {t('知道了', 'Done')}
            </button>
          </div>
        </Modal>
      )}

      {dirty && (
        <div className="settings-save-bar" role="status">
          <span>
            {state.run?.status === 'running'
              ? t('当前任务结束后可保存；草稿已在此页保留', 'Save when the current task finishes; your draft is kept here')
              : t('你有未保存的设置', 'You have unsaved settings')}
          </span>
          <div className="button-group">
            <button className="button secondary" onClick={reset} disabled={pending.has('saveSettings')}>
              {t('放弃修改', 'Discard changes')}
            </button>
            <button
              className="button primary"
              onClick={() => {
                void save();
              }}
              disabled={pending.has('saveSettings') || state.run?.status === 'running'}
            >
              <Save size={15} />
              {t('保存设置', 'Save settings')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
