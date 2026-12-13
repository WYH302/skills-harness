import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Download, KeyRound, Lock, Play, RefreshCw, ShieldCheck, ShieldHalf } from 'lucide-react';
import type { PrivacyAuditReport, PrivacyCategory } from '../core/privacy-vault';
import { useApp } from './context';
import { Modal } from './components';

const SAMPLE_PRIVACY_SNIPPET = [
  'Connect DB: postgres://ops_admin:S3cr3tP@ss99@prod-db.internal:5432/billing',
  'OpenAI key: sk-proj-9A8b7C6d5E4f3G2h1I0jK9lM8nO7pQ6rS5tU4vW3xY2z',
  'Contact: zhangsan.eng@corp-real.cn | Phone: 13812345678',
  'Benign code (kept intact): commit a1b2c3d4e5f67890abcdef1234567890abcdef12, release v2.4.1, uuid 550e8400-e29b-41d4-a716-446655440000, doc email demo@example.com'
].join('\n');

const CATEGORY_LABELS: Record<PrivacyCategory, { zh: string; en: string }> = {
  API_KEY: { zh: 'API 密钥', en: 'API Key' },
  PRIVATE_KEY: { zh: 'PEM 私钥', en: 'Private Key' },
  DB_URI: { zh: '数据库连接串', en: 'DB URI' },
  JWT_BEARER: { zh: 'JWT 令牌', en: 'JWT Bearer' },
  EMAIL: { zh: '电子邮箱', en: 'Email' },
  PHONE_CN_INTL: { zh: '手机/电话', en: 'Phone' },
  ID_CARD_SSN: { zh: '身份证/SSN', en: 'ID / SSN' },
  BANK_CARD: { zh: '银行卡号', en: 'Bank Card' },
  HOME_ADDRESS: { zh: '家庭住址', en: 'Home Address' },
  PERSONAL_SECRET: { zh: '个人隐私披露', en: 'Personal Info' }
};

export function PrivacyVaultPanel() {
  const { state, t, act } = useApp();
  const [audit, setAudit] = useState<PrivacyAuditReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [encryptOpen, setEncryptOpen] = useState(false);
  const [passphrase, setPassphrase] = useState('');

  const [testInput, setTestInput] = useState(SAMPLE_PRIVACY_SNIPPET);
  const [testResult, setTestResult] = useState<{ sanitizedText: string; audit: PrivacyAuditReport } | null>(null);
  const [testing, setTesting] = useState(false);

  const loadAudit = useCallback(async () => {
    setLoading(true);
    try {
      const report = await window.skillharbor.request<PrivacyAuditReport>('getPrivacyVault');
      setAudit(report);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAudit();
  }, [loadAudit, state.stats.conversations, state.demo]);

  const runSandbox = useCallback(async (textOverride?: string) => {
    const text = textOverride ?? testInput;
    if (!text.trim()) return;
    setTesting(true);
    try {
      const res = await window.skillharbor.request<{ sanitizedText: string; audit: PrivacyAuditReport }>('testPrivacyText', { text });
      setTestResult(res);
    } finally {
      setTesting(false);
    }
  }, [testInput]);

  const exportEncrypted = async () => {
    const res = await act<{ path?: string; cancelled?: boolean }>(
      'exportPrivacyVault',
      { mode: 'encrypted', passphrase },
      t('已使用 AES-256-GCM 加密导出隐私保险箱。', 'Encrypted privacy vault exported (AES-256-GCM).')
    );
    if (res && !res.cancelled) {
      setPassphrase('');
      setEncryptOpen(false);
    }
  };

  return (
    <div className="channel-panel privacy-panel">
      <div className="channel-hero">
        <div className="channel-hero-info">
          <span className="channel-tag channel-tag-p">Channel 1 · Privacy Vault (P)</span>
          <h2>{t('本地隐私保险箱与信息流隔离', 'Local Privacy Vault & Quarantine')}</h2>
          <p>
            {t(
              '在任何筛选与大模型调用之前，于本机识别并隔离 10 类中英双语密钥与个人隐私，替换为类型化占位符 [VAULT:TYPE_NN]，同时保留 Git SHA、UUID、SemVer 等合法工程文本。',
              'Quarantines 10 bilingual secret and PII classes locally before screening or LLM calls, replacing raw values with typed placeholders while keeping git SHAs, UUIDs, and SemVer intact.'
            )}
          </p>
        </div>
        <div className="button-group">
          <button className="button secondary small-button" onClick={() => void loadAudit()} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            {t('重新扫描', 'Rescan')}
          </button>
          <button
            className="button secondary small-button"
            onClick={() => void act('exportPrivacyVault', { mode: 'audit' }, t('脱敏审计报告已导出。', 'Redacted privacy audit exported.'))}
          >
            <Download size={14} />
            {t('导出审计报告', 'Export audit')}
          </button>
          <button className="button primary small-button" onClick={() => setEncryptOpen(true)}>
            <Lock size={14} />
            {t('AES-256 加密导出', 'Encrypted vault')}
          </button>
        </div>
      </div>

      <div className="channel-metrics-grid">
        <div className="channel-metric-card">
          <span>{t('拦截敏感命中', 'Total quarantined')}</span>
          <strong>{audit?.totalFindings ?? 0}</strong>
          <small>{t('覆盖当前工作空间对话', 'Across workspace history')}</small>
        </div>
        <div className="channel-metric-card">
          <span>{t('独立敏感实体', 'Unique entities')}</span>
          <strong>{audit?.uniqueEntities ?? 0}</strong>
          <small>{t('确定性映射为唯一占位符', 'Deterministic placeholders')}</small>
        </div>
        <div className="channel-metric-card">
          <span>{t('涉及对话数', 'Conversations touched')}</span>
          <strong>{audit?.conversationsTouched ?? 0}</strong>
          <small>{t('原文绝不离开本机', 'Raw secrets never leave device')}</small>
        </div>
        <div className="channel-metric-card">
          <span>{t('本地加密算法', 'Local cipher')}</span>
          <strong>GCM-256</strong>
          <small>AES-256-GCM · PBKDF2-SHA256</small>
        </div>
      </div>

      {audit && (
        <section className="panel channel-section">
          <div className="channel-section-header">
            <div>
              <h3>{t('10 类双语敏感实体检测矩阵', '10-Class Bilingual Detection Coverage')}</h3>
              <p>{t('内置校验位验证（GB 11643 身份证、Luhn 银行卡）与工程代码防误伤守卫。', 'Checksum-verified (national ID, Luhn bank cards) with benign-code lookalike guards.')}</p>
            </div>
          </div>
          <div className="privacy-category-grid">
            {(Object.keys(CATEGORY_LABELS) as PrivacyCategory[]).map(cat => {
              const count = audit.byCategory[cat] || 0;
              return (
                <div className={`privacy-cat-chip ${count > 0 ? 'has-hits' : ''}`} key={cat}>
                  <span>{state.settings.language === 'en' ? CATEGORY_LABELS[cat].en : CATEGORY_LABELS[cat].zh}</span>
                  <strong>{count}</strong>
                </div>
              );
            })}
          </div>

          {audit.entries.length > 0 ? (
            <div className="vault-table-wrap">
              <table className="vault-table">
                <thead>
                  <tr>
                    <th>{t('占位符', 'Placeholder')}</th>
                    <th>{t('类别', 'Category')}</th>
                    <th>{t('级别', 'Severity')}</th>
                    <th>{t('脱敏预览', 'Masked Preview')}</th>
                    <th>{t('命中次数', 'Hits')}</th>
                    <th>SHA-256</th>
                  </tr>
                </thead>
                <tbody>
                  {audit.entries.slice(0, 50).map(entry => (
                    <tr key={entry.placeholder}>
                      <td><code>{entry.placeholder}</code></td>
                      <td>{state.settings.language === 'en' ? CATEGORY_LABELS[entry.category].en : CATEGORY_LABELS[entry.category].zh}</td>
                      <td><span className={`severity-pill sev-${entry.severity}`}>{entry.severity}</span></td>
                      <td><code>{entry.redactedPreview}</code></td>
                      <td className="tabular">{entry.occurrences}</td>
                      <td><code className="muted">{entry.sha256.slice(0, 12)}</code></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="vault-clean-banner">
              <CheckCircle2 size={17} />
              <span>
                {t(
                  '当前工作空间对话未检出裸露密钥或个人隐私信息。你可以在下方沙盒粘贴任意片段验证实时脱敏效果。',
                  'No raw credentials or PII detected in the current workspace history. Test any snippet in the live sandbox below.'
                )}
              </span>
            </div>
          )}
        </section>
      )}

      <section className="panel channel-section">
        <div className="channel-section-header">
          <div>
            <h3>
              <ShieldHalf size={16} />
              {t('实时隐私隔离测试沙盒', 'Interactive Privacy Quarantine Sandbox')}
            </h3>
            <p>
              {t(
                '粘贴包含密钥、手机号和合法代码哈希的文本，验证真实敏感信息被精准替换且合法工程语法零误伤。',
                'Paste mixed text with credentials and benign code hashes to verify zero-leak quarantine and zero code corruption.'
              )}
            </p>
          </div>
          <button
            className="button primary small-button"
            disabled={testing || !testInput.trim()}
            onClick={() => void runSandbox()}
          >
            <Play size={14} />
            {t('运行隔离测试', 'Test quarantine')}
          </button>
        </div>

        <div className="privacy-sandbox-grid">
          <label className="field">
            <span>{t('输入测试文本（仅在本地内存运行）', 'Input snippet (processed in local memory only)')}</span>
            <textarea
              aria-label={t('输入测试文本', 'Input snippet')}
              rows={5}
              value={testInput}
              onChange={e => setTestInput(e.target.value)}
              spellCheck={false}
            />
          </label>
          <div className="field">
            <span>
              {t('隔离后的下游安全输出', 'Sanitized downstream output')}
              {testResult && (
                <em className="sandbox-hit-badge">
                  <ShieldCheck size={13} />
                  {t(`已隔离 ${testResult.audit.uniqueEntities} 项敏感实体`, `${testResult.audit.uniqueEntities} entities quarantined`)}
                </em>
              )}
            </span>
            <pre className="channel-code-block sandbox-output">
              {testResult
                ? testResult.sanitizedText
                : t('点击「运行隔离测试」查看类型化占位符替换结果…', 'Click "Test quarantine" to preview typed placeholder replacement…')}
            </pre>
          </div>
        </div>
      </section>

      {encryptOpen && (
        <Modal title={t('使用 AES-256-GCM 加密导出隐私保险箱', 'Export AES-256-GCM Encrypted Vault')} onClose={() => setEncryptOpen(false)}>
          <p className="muted">
            {t(
              '请设置至少 6 位口令。文件使用 PBKDF2-SHA256 (100,000 次迭代) 派生密钥并通过 AES-256-GCM 加密保存至你指定的本地路径。',
              'Set a passphrase of at least 6 characters. Derived with PBKDF2-SHA256 (100,000 iterations) and encrypted locally via AES-256-GCM.'
            )}
          </p>
          <label className="field" style={{ marginTop: 16 }}>
            <span>
              <KeyRound size={14} />
              {t('加密口令', 'Encryption passphrase')}
            </span>
            <input
              type="password"
              autoComplete="new-password"
              value={passphrase}
              onChange={e => setPassphrase(e.target.value)}
              placeholder={t('至少 6 个字符…', 'At least 6 characters…')}
            />
          </label>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setEncryptOpen(false)}>
              {t('取消', 'Cancel')}
            </button>
            <button className="button primary" disabled={passphrase.length < 6} onClick={() => void exportEncrypted()}>
              <Lock size={14} />
              {t('加密并保存', 'Encrypt & save')}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
