import { useCallback, useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Download, Play, RefreshCw, ShieldAlert, ShieldCheck, Sparkles, Terminal } from 'lucide-react';
import type { CompiledHarnessBundle, HarnessRuleKind, HarnessVerdict } from '../core/harness-compiler';
import { useApp } from './context';

const SAMPLE_HARNESS_TEXT = [
  'Only in repo billing, never pass `db-migrate --force` during migrations.',
  'Always run `db-migrate --dry-run` before `db-migrate --up`.',
  'Use `pnpm` instead of `npm` across this workspace.',
  'Always run `npx tsc --noEmit` after TypeScript edits.'
].join('\n');

const RULE_KIND_LABELS: Record<HarnessRuleKind, { zh: string; en: string }> = {
  FORBIDDEN_COMMAND: { zh: '禁止命令/参数', en: 'Forbidden command' },
  REQUIRED_FLAG: { zh: '必填标志位', en: 'Required flag' },
  REQUIRED_PREREQUISITE: { zh: '前置依赖', en: 'Prerequisite' },
  TOOL_SUBSTITUTION: { zh: '工具替换', en: 'Tool substitution' },
  RECURRING_VERIFIER: { zh: '编辑后校验', en: 'Post-edit verifier' },
  OUTPUT_INVARIANT: { zh: '输出不变量', en: 'Output invariant' }
};

export function HarnessPanel() {
  const { state, t, act } = useApp();
  const [bundle, setBundle] = useState<CompiledHarnessBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [sandboxMode, setSandboxMode] = useState(false);
  const [sampleText, setSampleText] = useState(SAMPLE_HARNESS_TEXT);
  const [codeTab, setCodeTab] = useState<'ecc' | 'codex' | 'runner'>('ecc');
  const [copied, setCopied] = useState(false);

  const [simCommand, setSimCommand] = useState('db-migrate --force --up');
  const [simCwd, setSimCwd] = useState('/workspace/billing');
  const [simPrior, setSimPrior] = useState('');
  const [verdict, setVerdict] = useState<HarnessVerdict | null>(null);
  const [simulating, setSimulating] = useState(false);

  const loadBundle = useCallback(async () => {
    setLoading(true);
    try {
      const result = await window.skillharbor.request<CompiledHarnessBundle>('getHarnessBundle');
      setBundle(result);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBundle();
  }, [loadBundle, state.stats.conversations, state.demo]);

  const runSimulation = useCallback(
    async (cmdOverride?: string, cwdOverride?: string, priorOverride?: string, useSandbox?: boolean) => {
      const command = (cmdOverride ?? simCommand).trim();
      if (!command) return;
      const cwd = cwdOverride ?? simCwd;
      const priorText = priorOverride ?? simPrior;
      const priorCommands = priorText
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean);
      const activeSandbox = useSandbox ?? (sandboxMode || !bundle?.rules.length);
      setSimulating(true);
      try {
        const res = await window.skillharbor.request<HarnessVerdict>('simulateHarness', {
          command,
          cwd,
          priorCommands,
          sampleText: activeSandbox ? sampleText : undefined
        });
        setVerdict(res);
      } finally {
        setSimulating(false);
      }
    },
    [simCommand, simCwd, simPrior, sandboxMode, bundle?.rules.length, sampleText]
  );

  const activeCode = !bundle
    ? ''
    : codeTab === 'ecc'
      ? JSON.stringify(bundle.claudeCodeEccHooksJson, null, 2)
      : codeTab === 'codex'
        ? bundle.codexExecPolicyStarlark
        : bundle.guardRunnerJs;

  const copyCode = async () => {
    if (!activeCode) return;
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const hasWorkspaceRules = (bundle?.rules.length || 0) > 0;

  return (
    <div className="channel-panel harness-panel">
      <div className="channel-hero">
        <div className="channel-hero-info">
          <span className="channel-tag channel-tag-h">Channel 2 · Harness (H)</span>
          <h2>{t('开源 Agent 马具编译器', 'Open-Source Agent Harness Compiler')}</h2>
          <p>
            {t(
              '把历史禁令、工具替换与前置检查编译为原生 ECC/Claude Code hooks.json 与 Codex CLI Starlark .rules，在模型权重之外确定性守门。',
              'Compiles recurring prohibitions, tool substitutions, and prerequisites into drop-in ECC/Claude Code hooks.json and Codex CLI Starlark .rules.'
            )}
          </p>
        </div>
        <div className="button-group">
          <button className="button secondary small-button" onClick={() => void loadBundle()} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            {t('重新编译', 'Recompile')}
          </button>
          <button
            className="button primary small-button"
            disabled={!hasWorkspaceRules && !sandboxMode}
            onClick={() =>
              void act(
                'exportHarnessPack',
                { sampleText: !hasWorkspaceRules && sandboxMode ? sampleText : undefined },
                t('马具规则包已导出。', 'Agent harness pack exported.')
              )
            }
          >
            <Download size={14} />
            {t('导出马具包 (.zip)', 'Export harness pack')}
          </button>
        </div>
      </div>

      <div className="channel-metrics-grid">
        <div className="channel-metric-card">
          <span>{t('已编译规则', 'Compiled rules')}</span>
          <strong>{bundle?.rules.length ?? 0}</strong>
          <small>{t('自动提取自已脱敏历史', 'Mined from sanitized history')}</small>
        </div>
        <div className="channel-metric-card">
          <span>{t('目标生态', 'Target ecosystems')}</span>
          <strong>3</strong>
          <small>ECC / Claude Code · Codex CLI · Exit-2</small>
        </div>
        <div className="channel-metric-card">
          <span>{t('仓库作用域规则', 'Repo-scoped guards')}</span>
          <strong>{bundle?.rules.filter(r => r.scope !== 'global').length ?? 0}</strong>
          <small>{t('避免跨仓库误伤', 'Prevents cross-repo bleed')}</small>
        </div>
        <div className="channel-metric-card">
          <span>{t('阻断协议', 'Enforcement protocol')}</span>
          <strong>exit 2</strong>
          <small>{t('确定性 stderr 反馈修复', 'Deterministic stderr repair')}</small>
        </div>
      </div>

      {!hasWorkspaceRules && (
        <div className="channel-empty-callout">
          <Sparkles size={18} />
          <div>
            <strong>
              {t('当前历史中尚未检测到显式禁令或工具替换规则', 'No explicit prohibitions or tool-substitution rules detected in current history yet')}
            </strong>
            <p>
              {t(
                '当你的聊天记录包含类似“不要在 billing 仓库用 --force”“改用 pnpm 替代 npm”等约束时会自动编译。你也可以立即启用下方交互沙盒体验马具守门效果。',
                'Rules compile automatically once conversations include constraints like forbidden flags or tool switches. Try the interactive guard simulator below right away.'
              )}
            </p>
          </div>
          <button
            className="button secondary small-button"
            onClick={() => {
              setSandboxMode(true);
              void runSimulation('db-migrate --force --up', '/workspace/billing', '', true);
            }}
          >
            <Play size={14} />
            {t('立即体验守门仿真', 'Try live guard demo')}
          </button>
        </div>
      )}

      <section className="panel channel-section">
        <div className="channel-section-header">
          <div>
            <h3>
              <Terminal size={16} />
              {t('实时 PreToolUse 守门仿真器', 'Live PreToolUse Guard Simulator')}
            </h3>
            <p>
              {t(
                '输入一条 Bash 命令和当前仓库目录，即时测试编译出的确定性马具钩子是否放行（exit 0）或拦截（exit 2）。',
                'Test any Bash command and working directory against compiled rules to verify deterministic allow (exit 0) or block (exit 2) verdicts.'
              )}
            </p>
          </div>
          {!hasWorkspaceRules && (
            <label className="sandbox-toggle">
              <input type="checkbox" checked={sandboxMode} onChange={e => setSandboxMode(e.target.checked)} />
              <span>{t('使用示例约束规则集', 'Use sample rule set')}</span>
            </label>
          )}
        </div>

        {(!hasWorkspaceRules || sandboxMode) && (
          <label className="field channel-sandbox-input">
            <span>{t('沙盒约束语句（每行一条历史约束）', 'Sandbox constraint rules (one per line)')}</span>
            <textarea rows={3} value={sampleText} onChange={e => setSampleText(e.target.value)} spellCheck={false} />
          </label>
        )}

        <div className="sim-presets">
          <span className="small muted">{t('快捷测试：', 'Quick tests:')}</span>
          <button
            type="button"
            className="chip-button"
            onClick={() => {
              setSimCommand('db-migrate --force --up');
              setSimCwd('/workspace/billing');
              setSimPrior('');
              setSandboxMode(!hasWorkspaceRules || sandboxMode);
              void runSimulation('db-migrate --force --up', '/workspace/billing', '', !hasWorkspaceRules || sandboxMode);
            }}
          >
            {t('billing 禁用 --force（应拦截）', 'billing --force (block)')}
          </button>
          <button
            type="button"
            className="chip-button"
            onClick={() => {
              setSimCommand('db-migrate --force --up');
              setSimCwd('/workspace/staging');
              setSimPrior('db-migrate --dry-run');
              setSandboxMode(!hasWorkspaceRules || sandboxMode);
              void runSimulation('db-migrate --force --up', '/workspace/staging', 'db-migrate --dry-run', !hasWorkspaceRules || sandboxMode);
            }}
          >
            {t('staging 合法迁移（应放行）', 'staging valid (allow)')}
          </button>
          <button
            type="button"
            className="chip-button"
            onClick={() => {
              setSimCommand('npm install lodash');
              setSimCwd('/workspace/app');
              setSimPrior('');
              setSandboxMode(!hasWorkspaceRules || sandboxMode);
              void runSimulation('npm install lodash', '/workspace/app', '', !hasWorkspaceRules || sandboxMode);
            }}
          >
            {t('误用 npm（应提示改用 pnpm）', 'npm install (block -> pnpm)')}
          </button>
        </div>

        <div className="sim-form-grid">
          <label className="field">
            <span>{t('待执行 Bash 命令', 'Bash command')}</span>
            <input
              aria-label={t('待执行 Bash 命令', 'Bash command')}
              value={simCommand}
              onChange={e => setSimCommand(e.target.value)}
              placeholder="db-migrate --force --up"
              spellCheck={false}
            />
          </label>
          <label className="field">
            <span>{t('当前工作目录 (cwd / repo)', 'Working directory (cwd / repo)')}</span>
            <input
              aria-label={t('当前工作目录', 'Working directory')}
              value={simCwd}
              onChange={e => setSimCwd(e.target.value)}
              placeholder="/workspace/billing"
              spellCheck={false}
            />
          </label>
          <div className="sim-run-wrap">
            <button className="button primary" disabled={simulating || !simCommand.trim()} onClick={() => void runSimulation()}>
              <Play size={14} />
              {t('运行守门检测', 'Test guard')}
            </button>
          </div>
        </div>

        {verdict && (
          <div className={`verdict-banner ${verdict.decision === 'block' ? 'is-block' : 'is-allow'}`} role="status">
            <div className="verdict-title">
              {verdict.decision === 'block' ? <ShieldAlert size={18} /> : <ShieldCheck size={18} />}
              <strong>
                {verdict.decision === 'block'
                  ? t('已拦截 · exit code 2（向 Agent 反馈修复要求）', 'BLOCKED · exit code 2 (feedback sent to agent)')
                  : t('已放行 · exit code 0（符合当前作用域所有规则）', 'ALLOWED · exit code 0 (all scoped rules satisfied)')}
              </strong>
            </div>
            {verdict.feedback.length > 0 && (
              <ul className="verdict-feedback">
                {verdict.feedback.map((msg, idx) => (
                  <li key={idx}>
                    <code>{msg}</code>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {hasWorkspaceRules && bundle && (
        <section className="panel channel-section">
          <div className="channel-section-header">
            <div>
              <h3>{t(`已编译规则清单 (${bundle.rules.length})`, `Compiled Rules (${bundle.rules.length})`)}</h3>
              <p>{t('每条规则都绑定作用域与原文出处，支持审阅后再导出安装。', 'Every rule carries its repository scope and verbatim source quote.')}</p>
            </div>
          </div>
          <div className="rule-list">
            {bundle.rules.map(rule => (
              <article className="rule-item" key={rule.id}>
                <div className="rule-item-top">
                  <span className="rule-kind-badge">
                    {state.settings.language === 'en' ? RULE_KIND_LABELS[rule.kind].en : RULE_KIND_LABELS[rule.kind].zh}
                  </span>
                  <span className={`rule-scope-badge ${rule.scope !== 'global' ? 'is-scoped' : ''}`}>
                    {rule.scope === 'global' ? t('全局作用域', 'global') : `repo: ${rule.scope}`}
                  </span>
                  <span className="rule-meta-count">
                    {rule.toolMatcher} · {rule.supportCount}x
                  </span>
                </div>
                <p className="rule-feedback">{rule.feedbackMessage}</p>
                {rule.sourceQuotes[0] && (
                  <blockquote className="rule-quote">“{rule.sourceQuotes[0].quote}”</blockquote>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {bundle && (
        <section className="panel channel-section">
          <div className="channel-section-header">
            <div className="segmented" role="tablist" aria-label={t('导出文件预览', 'Generated artifact preview')}>
              <button type="button" role="tab" aria-selected={codeTab === 'ecc'} className={codeTab === 'ecc' ? 'selected' : ''} onClick={() => setCodeTab('ecc')}>
                ECC / Claude Code hooks.json
              </button>
              <button type="button" role="tab" aria-selected={codeTab === 'codex'} className={codeTab === 'codex' ? 'selected' : ''} onClick={() => setCodeTab('codex')}>
                Codex CLI .rules
              </button>
              <button type="button" role="tab" aria-selected={codeTab === 'runner'} className={codeTab === 'runner' ? 'selected' : ''} onClick={() => setCodeTab('runner')}>
                Exit-2 Guard Runner (.mjs)
              </button>
            </div>
            <button className="button secondary small-button" onClick={() => void copyCode()}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? t('已复制', 'Copied') : t('复制代码', 'Copy')}
            </button>
          </div>
          <pre className="channel-code-block">{activeCode}</pre>
        </section>
      )}
    </div>
  );
}
