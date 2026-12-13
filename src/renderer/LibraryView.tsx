import { sourceName } from '../shared/catalog';
import { localizeNotice } from '../shared/localization';
import { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Compass,
  Download,
  Edit3,
  ExternalLink,
  FileSearch,
  FileText,
  GitBranch,
  History,
  Layers3,
  LayoutGrid,
  LibraryBig,
  Link2,
  List,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Workflow,
  Wrench,
  X
} from 'lucide-react';
import { SOURCE_NAMES, type EvidenceView, type Skill, type SkillState, type SkillVersion } from '../shared/types';
import { useApp, formatDate } from './context';
import { Empty, Modal, PlatformIcon, StateBadge } from './components';
import { RevisionDiff } from './RevisionDiff';
import { HarnessPanel } from './HarnessPanel';
import { PrivacyVaultPanel } from './PrivacyVaultPanel';

export type LibraryChannel = 'skills' | 'harness' | 'privacy';

function displayText(text: string, language: 'zh' | 'en'): string {
  const separator = text.search(/\s+\/\s+(?=[A-Za-z])/);
  if (separator < 0 || !/[\u3400-\u9fff]/.test(text.slice(0, separator)) || /[\u3400-\u9fff]/.test(text.slice(separator))) return text;
  return language === 'zh' ? text.slice(0, separator) : text.slice(separator).replace(/^\s*\/\s*/, '');
}

function previewSteps(markdown: string): string[] {
  const procedure = markdown.match(/##\s+(?:执行步骤|Procedure)[^\n]*\n([\s\S]*?)(?=\n##\s|$)/i)?.[1] || markdown;
  return procedure
    .split('\n')
    .filter(line => /^\d+[.)]\s/.test(line))
    .map(line => line.replace(/^\d+[.)]\s+/, ''));
}

function SkillGlyph({ title }: { title: string }) {
  return /故障|修复|debug|fix/i.test(title) ? (
    <Wrench size={21} />
  ) : /文档|研究|document|research/i.test(title) ? (
    <FileSearch size={21} />
  ) : /评估|比较|evaluat|compar/i.test(title) ? (
    <Compass size={21} />
  ) : (
    <Workflow size={21} />
  );
}

export function LibraryView({
  onCollect,
  channel = 'skills',
  onChannel
}: {
  onCollect: () => void;
  channel?: LibraryChannel;
  onChannel?: (channel: LibraryChannel) => void;
}) {
  const { state, t, act } = useApp();
  const [localChannel, setLocalChannel] = useState<LibraryChannel>(channel);
  const activeChannel = onChannel ? channel : localChannel;
  const setActiveChannel = onChannel ?? setLocalChannel;

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | SkillState>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [routed, setRouted] = useState<Skill[] | null>(null);
  const [routeQuery, setRouteQuery] = useState('');
  const [routeOpen, setRouteOpen] = useState(false);

  const filtered = (routed ?? state.skills).filter(
    skill =>
      (filter === 'all' || skill.state === filter) &&
      (!query || `${skill.title} ${skill.description} ${skill.trigger} ${skill.name}`.toLowerCase().includes(query.toLowerCase()))
  );
  const selectedSkill = state.skills.find(skill => skill.id === selected);

  return (
    <div className="library-view">
      <div className="page-title-row">
        <h1>{t('你的技能库', 'Your skill library')}</h1>
        {activeChannel === 'skills' ? (
          <div className="button-group">
            <button className="button secondary" onClick={onCollect}>
              <Plus size={15} />
              {t('收集更多历史', 'Collect more')}
            </button>
            <button className="button secondary" onClick={() => setRouteOpen(true)}>
              <Sparkles size={15} />
              {t('按任务找技能', 'Find for a task')}
            </button>
            <button
              className="button primary"
              disabled={!state.skills.length}
              onClick={() => act('export', {}, t('技能库已导出。', 'Skill library exported.'))}
            >
              <Download size={15} />
              {t('导出技能', 'Export skills')}
            </button>
          </div>
        ) : (
          <div className="button-group">
            <button className="button secondary" onClick={onCollect}>
              <Plus size={15} />
              {t('收集更多历史', 'Collect more')}
            </button>
          </div>
        )}
      </div>

      <div className="channel-switcher" role="tablist" aria-label={t('三通道编译产物', 'Three-channel compilation artifacts')}>
        <button
          type="button"
          role="tab"
          aria-selected={activeChannel === 'skills'}
          className={`channel-tab ${activeChannel === 'skills' ? 'active' : ''}`}
          onClick={() => setActiveChannel('skills')}
        >
          <LibraryBig size={15} />
          <span>{t('技能手册 (K)', 'Skills (K)')}</span>
          <em className="channel-tab-count">{state.stats.skills}</em>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeChannel === 'harness'}
          className={`channel-tab ${activeChannel === 'harness' ? 'active' : ''}`}
          onClick={() => setActiveChannel('harness')}
        >
          <Shield size={15} />
          <span>{t('Agent 马具 (H)', 'Harness (H)')}</span>
          <em className="channel-tab-count">{state.threeChannel?.harnessRules ?? 0}</em>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeChannel === 'privacy'}
          className={`channel-tab ${activeChannel === 'privacy' ? 'active' : ''}`}
          onClick={() => setActiveChannel('privacy')}
        >
          <Lock size={15} />
          <span>{t('隐私保险箱 (P)', 'Privacy Vault (P)')}</span>
          <em className="channel-tab-count">{state.threeChannel?.privacyUnique ?? 0}</em>
        </button>
      </div>

      {activeChannel === 'harness' ? (
        <HarnessPanel />
      ) : activeChannel === 'privacy' ? (
        <PrivacyVaultPanel />
      ) : (
        <>
          <div className="library-toolbar">
            <label className="search-input">
              <Search size={16} />
              <input
                aria-label={t('搜索技能', 'Search skills')}
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder={t('搜索你的技能…', 'Search your skills…')}
              />
              {query && (
                <button className="icon-button" onClick={() => setQuery('')} aria-label={t('清除搜索', 'Clear search')}>
                  <X size={14} />
                </button>
              )}
            </label>
            <select
              aria-label={t('技能状态', 'Skill status')}
              value={filter}
              onChange={event => setFilter(event.target.value as 'all' | SkillState)}
            >
              <option value="all">{t('全部状态（含归档）', 'All states, including archived')}</option>
              <option value="candidate">{t('待确认', 'Candidate')}</option>
              <option value="active">{t('已启用', 'Active')}</option>
              <option value="dormant">{t('休眠', 'Dormant')}</option>
              <option value="archived">{t('已归档', 'Archived')}</option>
            </select>
            <span className="library-result-count">
              {filtered.length} {t('项技能', 'skills')}
            </span>
            <div className="view-switch">
              <button
                className={layout === 'grid' ? 'selected' : ''}
                aria-label={t('卡片视图', 'Grid view')}
                aria-pressed={layout === 'grid'}
                onClick={() => setLayout('grid')}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                className={layout === 'list' ? 'selected' : ''}
                aria-label={t('列表视图', 'List view')}
                aria-pressed={layout === 'list'}
                onClick={() => setLayout('list')}
              >
                <List size={18} />
              </button>
            </div>
          </div>

          {!!state.run?.selection && (state.run.selection.pendingGroups > 0 || state.run.selection.deferredGroups > 0) && (
            <div className="coverage-notice">
              <ShieldCheck size={17} />
              <span>
                {t(
                  `已有结果已保存；${state.run.selection.pendingGroups} 组等待生成，${state.run.selection.deferredGroups} 组保留待整理。`,
                  `Available results saved; ${state.run.selection.pendingGroups} groups await generation, ${state.run.selection.deferredGroups} are retained for review.`
                )}
              </span>
              <button className="text-button" onClick={onCollect}>
                {t('查看进度与用量', 'Progress and usage')}
                <ArrowRight size={14} />
              </button>
            </div>
          )}

          {routed && (
            <div className="inline-note">
              <Sparkles size={16} />
              <span>
                {t('与当前任务相关的技能', 'Skills related to this task')}: {routeQuery}
              </span>
              <button
                className="text-button"
                onClick={() => {
                  setRouted(null);
                  setRouteQuery('');
                }}
              >
                {t('显示全部', 'Show all')}
              </button>
            </div>
          )}

          {!state.skills.length ? (
            <section className="library-empty">
              <Empty
                icon={<LibraryBig size={34} />}
                title={t('下一个好方法，会在这里', 'Your next useful method starts here')}
                detail={t(
                  '连接历史后，Skills-Harness 会发现值得留下的做法。无需先想好要生成什么技能。',
                  'Connect your history to discover useful procedures. No need to decide on skill topics first.'
                )}
              >
                <button className="button primary" onClick={onCollect}>
                  {t('从历史中生成技能', 'Create skills from history')}
                  <ArrowRight size={15} />
                </button>
              </Empty>
            </section>
          ) : filtered.length === 0 ? (
            <Empty
              icon={<Search size={28} />}
              title={t('没有匹配的技能', 'No matching skills')}
              detail={t('尝试其他关键词或状态。', 'Try another query or status.')}
            />
          ) : (
            <div className={`skill-grid ${layout === 'list' ? 'skill-list-layout' : ''}`}>
              {filtered.map((skill, index) => {
                const steps = previewSteps(skill.markdown);
                return (
                  <button
                    className={`skill-card ${skill.state === 'archived' ? 'archived' : ''}`}
                    key={skill.id}
                    onClick={() => setSelected(skill.id)}
                  >
                    <div className="skill-card-top">
                      <span className={`skill-card-symbol glyph-${index % 3}`}>
                        <SkillGlyph title={skill.title} />
                      </span>
                      <span className="skill-card-index">SKILL {String(index + 1).padStart(2, '0')}</span>
                      <StateBadge state={skill.state} />
                    </div>
                    <h3>{skill.title}</h3>
                    <div className="skill-method-preview">
                      {steps.length ? (
                        steps.slice(0, 3).map((step, i) => (
                          <div key={i}>
                            <span>{String(i + 1).padStart(2, '0')}</span>
                            <p title={displayText(step, state.settings.language)}>
                              {displayText(step, state.settings.language).split(/[，。；]|,\s|;\s/)[0]}
                            </p>
                          </div>
                        ))
                      ) : (
                        <p>{displayText(skill.description, state.settings.language)}</p>
                      )}
                    </div>
                    <div className="skill-support">
                      <div className="source-stack">
                        {skill.sources.map(source => (
                          <PlatformIcon source={source} key={source} small />
                        ))}
                      </div>
                      <span>{skill.sources.map(source => sourceName(source, state.settings.language)).join(' · ')}</span>
                      <span className="method-step-count">
                        {steps.length} {t('个步骤', 'steps')}
                      </span>
                    </div>
                    <div className="skill-card-footer">
                      <span>
                        {formatDate(skill.updatedAt, state.settings.language)}
                        {skill.userEdited && ` · ${t('手动修改', 'Edited')}`}
                      </span>
                      <span className="skill-open">
                        {t('查看方法', 'Open skill')}
                        <ArrowRight size={14} />
                      </span>
                    </div>
                    {skill.proposedRevision && (
                      <span className="revision-dot" title={t('有待审阅的新版本', 'A revision is ready for review')} />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {selectedSkill && <SkillDetail skill={selectedSkill} onClose={() => setSelected(null)} />}
      {routeOpen && (
        <Modal title={t('为新任务找到合适的技能', 'Find skills for a new task')} onClose={() => setRouteOpen(false)}>
          <p className="muted">{t('描述你接下来要做的事，只返回相关且已启用的技能。', 'Describe your next task to find related, enabled skills.')}</p>
          <textarea
            className="task-query"
            value={routeQuery}
            onChange={event => setRouteQuery(event.target.value)}
            placeholder={t('例如：帮我评估一个开源工具是否适合新手安装…', 'For example: evaluate an open-source tool for a beginner…')}
            rows={4}
          />
          <p className="small muted">{t('匹配结果表示可用候选，不代表目标助手已实际使用。', 'Matches are suggestions; they do not indicate actual use by an agent.')}</p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setRouteOpen(false)}>
              {t('取消', 'Cancel')}
            </button>
            <button
              className="button primary"
              disabled={!routeQuery.trim()}
              onClick={async () => {
                const result = await act<Skill[]>('router', { query: routeQuery });
                if (result) {
                  setRouted(result);
                  setRouteOpen(false);
                }
              }}
            >
              <Search size={16} />
              {t('查找技能', 'Find skills')}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function SkillDetail({ skill, onClose }: { skill: Skill; onClose: () => void }) {
  const { state, t, act, confirm, pending } = useApp();
  const [tab, setTab] = useState<'preview' | 'resources' | 'evidence' | 'versions'>('preview');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(skill.markdown);
  const [versions, setVersions] = useState<SkillVersion[]>([]);
  const [evidence, setEvidence] = useState<EvidenceView | null>(null);
  const [installOpen, setInstallOpen] = useState(false);
  const [destination, setDestination] = useState('');
  const [revisionOpen, setRevisionOpen] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(skill.markdown);
  }, [skill.markdown, editing]);

  const loadVersions = async () => {
    setTab('versions');
    const result = await act<SkillVersion[]>('versions', { id: skill.id });
    if (result) setVersions(result);
  };

  const edit = () => {
    setDraft(skill.markdown);
    setEditing(true);
    setTab('preview');
  };

  const stateLabels: Record<SkillState, string> = {
    candidate: t('待确认', 'Candidate'),
    active: t('启用', 'Active'),
    dormant: t('休眠', 'Dormant'),
    archived: t('归档', 'Archived')
  };

  const close = async () => {
    if (
      editing &&
      draft !== skill.markdown &&
      !(await confirm(t('放弃未保存的修改？', 'Discard unsaved changes?'), t('已保存的版本不会受到影响。', 'Saved versions will be kept.')))
    ) {
      return;
    }
    onClose();
  };

  return (
    <Modal
      title={skill.title}
      onClose={() => {
        void close();
      }}
      wide
    >
      <div className="skill-detail-meta">
        <StateBadge state={skill.state} />
        <span className="muted small">
          v{skill.version} · {formatDate(skill.updatedAt, state.settings.language)}
        </span>
        <span className={`validation-label ${skill.validation.valid ? 'valid' : 'invalid'}`}>
          <ShieldCheck size={14} />
          {skill.validation.valid ? t('结构已验证', 'Structure validated') : t('需要修订', 'Needs revision')}
        </span>
      </div>
      <p className="skill-detail-description">
        {t(
          `包含 ${previewSteps(skill.markdown).length} 个执行步骤 · 来源：${skill.sources.map(source => sourceName(source, state.settings.language)).join('、')}`,
          `Contains ${previewSteps(skill.markdown).length} execution steps · Sources: ${skill.sources.map(source => sourceName(source, state.settings.language)).join(', ')}`
        )}
      </p>
      <div className="skill-detail-toolbar">
        <div className="tabs">
          <button className={tab === 'preview' ? 'selected' : ''} onClick={() => setTab('preview')}>
            <FileText size={15} />
            {t('技能内容', 'Content')}
          </button>
          {!!skill.resources?.length && (
            <button className={tab === 'resources' ? 'selected' : ''} onClick={() => setTab('resources')}>
              <BookOpen size={15} />
              {t('附加文件', 'Files')} ({skill.resources.length})
            </button>
          )}
          <button className={tab === 'evidence' ? 'selected' : ''} onClick={() => setTab('evidence')}>
            <Link2 size={15} />
            {t('来源依据', 'Evidence')} ({skill.evidenceIds.length})
          </button>
          <button
            className={tab === 'versions' ? 'selected' : ''}
            onClick={() => {
              void loadVersions();
            }}
          >
            <History size={15} />
            {t('版本', 'Versions')}
          </button>
        </div>
        <div className="button-group">
          {!editing && (
            <button className="button secondary small-button" onClick={edit}>
              <Edit3 size={14} />
              {t('编辑', 'Edit')}
            </button>
          )}
          <button
            className="icon-button"
            onClick={() => act('export', { id: skill.id }, t('技能已导出。', 'Skill exported.'))}
            aria-label={t('导出当前技能', 'Export this skill')}
          >
            <Download size={18} />
          </button>
        </div>
      </div>

      {skill.proposedRevision && (
        <div className="revision-banner">
          <GitBranch size={18} />
          <div>
            <strong>{t('新经验带来了一份修订建议', 'New experience suggests a revision')}</strong>
            <p>
              {t(
                '你修改过的内容已保留，确认后才会使用新版本。',
                'Your edits have been preserved. The revision is applied only after your approval.'
              )}
            </p>
          </div>
          <button className="button secondary small-button" onClick={() => setRevisionOpen(true)}>
            {t('审阅修订', 'Review revision')}
          </button>
        </div>
      )}

      {tab === 'preview' && (
        <>
          {editing ? (
            <div className="editor-wrap">
              <label htmlFor="skill-editor">{t('编辑 SKILL.md', 'Edit SKILL.md')}</label>
              <textarea
                id="skill-editor"
                spellCheck={false}
                className="markdown-editor"
                value={draft}
                onChange={event => setDraft(event.target.value)}
              />
              <div className="editor-footer">
                <span className="small muted">{t('保存时会验证格式并保留历史版本。', 'Saving validates the format and preserves prior versions.')}</span>
                <div className="button-group">
                  <button className="button secondary small-button" onClick={() => setEditing(false)}>
                    {t('取消', 'Cancel')}
                  </button>
                  <button
                    className="button primary small-button"
                    disabled={pending.has('saveSkill')}
                    onClick={async () => {
                      const result = await act<Skill>('saveSkill', { id: skill.id, markdown: draft }, t('修改已保存。', 'Changes saved.'));
                      if (result) setEditing(false);
                    }}
                  >
                    <Save size={14} />
                    {t('保存修改', 'Save changes')}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="markdown-preview" tabIndex={0}>
              <Markdown text={skill.markdown} title={skill.title} />
            </div>
          )}
          {skill.validation.issues.length > 0 && (
            <div className="validation-issues">
              <strong>{t('需要处理', 'Needs attention')}</strong>
              <ul>
                {skill.validation.issues.map(issue => (
                  <li key={issue}>{localizeNotice(issue, state.settings.language)}</li>
                ))}
              </ul>
            </div>
          )}
          {skill.validation.warnings.length > 0 && (
            <details className="warnings">
              <summary>{t('使用前的说明', 'Before using this skill')}</summary>
              <ul>
                {skill.validation.warnings.map(warning => (
                  <li key={warning}>{localizeNotice(warning, state.settings.language)}</li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      {tab === 'resources' && (
        <div className="evidence-list">
          <div className="info-box">
            <BookOpen size={17} />
            <span>
              {t(
                '辅助模板、核对清单和参考脚本均基于历史证据生成，随导出 ZIP 与助手安装目录一并交付；脚本仅供人工审阅参考，绝不自动运行。',
                'Bundled templates, checklists and reference scripts are backed by historical evidence and included in ZIP exports and agent installations. Scripts require manual review and are never executed automatically.'
              )}
            </span>
          </div>
          {skill.resources?.length ? (
            skill.resources.map(res => (
              <div className="version-row" key={res.path} style={{ flexDirection: 'column', alignItems: 'stretch', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                  <div>
                    <strong>{res.title}</strong> <code className="small">{res.path}</code>
                  </div>
                  <span className="small muted">
                    {res.kind === 'checklist'
                      ? t('核对清单', 'Checklist')
                      : res.kind === 'template'
                        ? t('模板', 'Template')
                        : res.kind === 'script'
                          ? t('待审阅脚本', 'Review script')
                          : t('参考资料', 'Reference')}{' '}
                    · {res.evidence.length} {t('处依据', 'citations')}
                  </span>
                </div>
                <p className="small muted">{res.purpose}</p>
                <pre className="md-code" style={{ maxHeight: '240px', overflow: 'auto', padding: '10px', borderRadius: '8px' }}>
                  {res.content}
                </pre>
              </div>
            ))
          ) : (
            <Empty
              icon={<BookOpen size={25} />}
              title={t('暂无附加文件', 'No bundled files')}
              detail={t('当技能包含核对项、输入输出结构或可复用代码片段时，会自动附上模板或清单。', 'Templates, checklists or scripts are attached when evidenced in the procedure.')}
            />
          )}
        </div>
      )}

      {tab === 'evidence' && (
        <div className="evidence-list">
          <div className="info-box">
            <Layers3 size={17} />
            <span>
              {t(
                `根据 ${skill.evidenceIds.length} 个任务片段提炼，来源涵盖 ${skill.sources.map(source => sourceName(source, state.settings.language)).join('、')}。`,
                `Distilled from ${skill.evidenceIds.length} episodes across ${skill.sources.map(source => sourceName(source, state.settings.language)).join(', ')}.`
              )}
            </span>
          </div>
          <p className="small muted">
            {t('原始对话只在本机查看，不会默认附入导出的技能包。', 'Original conversations stay local and are not included in exported skill packages by default.')}
          </p>
          {skill.evidenceIds.map((id, index) => (
            <button
              className="evidence-row"
              key={id}
              onClick={async () => {
                const result = await act<EvidenceView>('evidence', { id });
                if (result) setEvidence(result);
              }}
            >
              <span className="evidence-number">{index + 1}</span>
              <div>
                <strong>{t('查看任务及原始依据', 'View task and source evidence')}</strong>
                <span>{id.slice(0, 18)}</span>
              </div>
              <ChevronRight size={17} />
            </button>
          ))}
        </div>
      )}

      {tab === 'versions' && (
        <div className="versions-list">
          {versions.length ? (
            versions.map(version => (
              <div className="version-row" key={version.version}>
                <span className="version-symbol">
                  <Clock3 size={18} />
                </span>
                <div>
                  <strong>
                    v{version.version}
                    {version.version === skill.version ? ` · ${t('当前版本', 'Current')}` : ''}
                  </strong>
                  <p>{version.reason}</p>
                  <span className="small muted">{formatDate(version.createdAt, state.settings.language)}</span>
                </div>
                {version.version !== skill.version && (
                  <button
                    className="button secondary small-button"
                    onClick={async () => {
                      if (
                        await confirm(
                          t(`恢复到 v${version.version}？`, `Restore v${version.version}?`),
                          t('当前内容也会保留为历史版本。', 'Current content will also be preserved as a version.')
                        )
                      ) {
                        await act('rollback', { id: skill.id, version: version.version }, t('已恢复所选版本。', 'Selected version restored.'));
                        void loadVersions();
                      }
                    }}
                  >
                    <RotateCcw size={14} />
                    {t('恢复', 'Restore')}
                  </button>
                )}
              </div>
            ))
          ) : (
            <Empty
              icon={<History size={25} />}
              title={t('暂无历史版本', 'No earlier versions')}
              detail={t('保存编辑或更新经验时会自动保留版本。', 'Versions are saved when you edit or update a skill.')}
            />
          )}
        </div>
      )}

      <div className="skill-detail-bottom">
        <div className="button-group">
          <button
            className="text-button"
            onClick={() =>
              act(
                'skillState',
                { id: skill.id, enabled: !skill.enabled },
                skill.enabled ? t('已停用该技能。', 'Skill disabled.') : t('已启用该技能。', 'Skill enabled.')
              )
            }
          >
            {skill.enabled ? <ToggleRight size={23} /> : <ToggleLeft size={23} />}
            <span>{skill.enabled ? t('已启用', 'Enabled') : t('已停用', 'Disabled')}</span>
          </button>
          <select
            aria-label={t('调整技能状态', 'Change skill state')}
            value={skill.state}
            onChange={event => act('skillState', { id: skill.id, state: event.target.value })}
          >
            {(Object.keys(stateLabels) as SkillState[]).map(value => (
              <option key={value} value={value}>
                {stateLabels[value]}
              </option>
            ))}
          </select>
          <button
            className="icon-button danger-text"
            aria-label={t('删除技能', 'Delete skill')}
            onClick={async () => {
              if (
                await confirm(
                  t('删除这个技能？', 'Delete this skill?'),
                  t('技能及其版本将从库中删除；原始历史不受影响。', 'This skill and its versions will be removed. Source history is kept.'),
                  true
                )
              ) {
                await act('deleteSkill', { id: skill.id }, t('技能已删除。', 'Skill deleted.'));
                onClose();
              }
            }}
          >
            <Trash2 size={17} />
          </button>
        </div>
        <button className="button primary" onClick={() => setInstallOpen(true)} disabled={!skill.validation.valid}>
          <ArrowDownToLine size={16} />
          {t('安装到助手', 'Install to an agent')}
        </button>
      </div>

      {skill.installedTo?.length ? (
        <p className="small muted installed-note">
          {t('已安装位置', 'Installed destinations')}: {skill.installedTo.join(' · ')} ·{' '}
          {t('可用状态由目标助手决定，实际使用次数单独记录。', 'Availability depends on the agent. Actual use is tracked separately.')}
        </p>
      ) : null}

      {evidence && <EvidenceModal evidence={evidence} onClose={() => setEvidence(null)} />}

      {installOpen && (
        <Modal title={t('安装技能', 'Install skill')} onClose={() => setInstallOpen(false)}>
          <p className="muted">
            {t('选择已经检测到的兼容助手目录。安装后仍需目标助手加载技能。', 'Choose a detected compatible skills directory. The target agent still needs to load the skill.')}
          </p>
          <div className="destination-list">
            {state.destinations.map(item => (
              <label key={item.id} className={`destination ${destination === item.id ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="destination"
                  value={item.id}
                  checked={destination === item.id}
                  onChange={() => setDestination(item.id)}
                  disabled={!item.verified}
                />
                <div>
                  <strong>{item.title}</strong>
                  <code>{item.path}</code>
                  <p>{item.detail}</p>
                </div>
                {item.verified && <CheckCircle2 size={17} />}
              </label>
            ))}
          </div>
          {!state.destinations.some(item => item.verified) && (
            <div className="info-box">
              {t(
                '没有发现可验证的目标目录。你仍可导出技能包，按助手的说明手动导入。',
                'No verified destinations were found. Export the skill package and import it using the agent’s instructions.'
              )}
            </div>
          )}
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => act('export', { id: skill.id }, t('技能已导出。', 'Skill exported.'))}
            >
              <Download size={16} />
              {t('改为导出', 'Export instead')}
            </button>
            <button
              className="button primary"
              disabled={!destination || pending.has('install')}
              onClick={async () => {
                const result = await act(
                  'install',
                  { id: skill.id, destinationId: destination },
                  t('技能已安装；是否加载请在目标助手中确认。', 'Skill installed. Check the target agent to confirm it is loaded.')
                );
                if (result) setInstallOpen(false);
              }}
            >
              {t('安装', 'Install')}
            </button>
          </div>
        </Modal>
      )}

      {revisionOpen && skill.proposedRevision && (
        <Modal title={t('审阅建议版本', 'Review proposed revision')} onClose={() => setRevisionOpen(false)} wide>
          <RevisionDiff before={skill.markdown} after={skill.proposedRevision} />
          <div className="modal-actions">
            <button
              className="button secondary"
              disabled={pending.has('dismissRevision')}
              onClick={async () => {
                const result = await act(
                  'dismissRevision',
                  { id: skill.id },
                  t('已保留当前版本。相同建议不会反复提醒。', 'Current version kept. This proposal will not be repeated.')
                );
                if (result) setRevisionOpen(false);
              }}
            >
              {t('保留当前版本', 'Keep current version')}
            </button>
            <button
              className="button primary"
              disabled={pending.has('acceptRevision')}
              onClick={async () => {
                const result = await act(
                  'acceptRevision',
                  { id: skill.id },
                  t('修订已采用，原版本已保留。', 'Revision accepted. Previous version preserved.')
                );
                if (result) setRevisionOpen(false);
              }}
            >
              {t('采用建议版本', 'Accept revision')}
            </button>
          </div>
        </Modal>
      )}
    </Modal>
  );
}

export function EvidenceModal({ evidence, onClose }: { evidence: EvidenceView; onClose: () => void }) {
  const { t, act } = useApp();
  const { episode, conversation } = evidence;
  const citations = new Map<string, string[]>();
  for (const item of episode.evidence) {
    const key = JSON.stringify([item.conversationId || episode.conversationId, item.messageId]);
    const quotes = citations.get(key) || [];
    if (!quotes.includes(item.quote)) quotes.push(item.quote);
    citations.set(key, quotes);
  }
  return (
    <Modal title={t('任务与原始依据', 'Task and source evidence')} onClose={onClose} wide>
      <div className="evidence-heading">
        <PlatformIcon source={episode.source} />
        <div>
          <h3>{conversation?.title || episode.goal}</h3>
          <p>
            {SOURCE_NAMES[episode.source]} ·{' '}
            {episode.outcome === 'accepted'
              ? t('有明确认可', 'Explicitly accepted')
              : episode.outcome === 'failed'
                ? t('有失败证据', 'Failure evidence')
                : t('结果未确定', 'Outcome unknown')}
          </p>
        </div>
        {conversation?.url && (
          <button className="button secondary small-button" onClick={() => act('openExternal', { url: conversation.url })}>
            <ExternalLink size={14} />
            {t('原始对话', 'Original chat')}
          </button>
        )}
      </div>
      <div className="evidence-goal">
        <span className="eyebrow">{t('任务目标', 'TASK GOAL')}</span>
        <p>{episode.goal}</p>
      </div>
      {episode.steps.length > 0 && (
        <>
          <h3 className="subheading">{t('提炼出的操作', 'Extracted procedure')}</h3>
          <ol className="procedure-list">
            {episode.steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </>
      )}
      {episode.quality && (
        <section className="evidence-criteria">
          <h3>{t('历史中的验收要求', 'Historical acceptance criteria')}</h3>
          {episode.quality.rubric && <p>{episode.quality.rubric.text}</p>}
          {episode.quality.checks.length > 0 && (
            <ul>
              {episode.quality.checks.map((check, index) => (
                <li key={index}>{check.description}</li>
              ))}
            </ul>
          )}
          <small>
            {episode.quality.basis === 'format-only'
              ? t('这里只记录了格式要求，不能据此认定任务效果。', 'These are formatting requirements; they do not establish task usefulness.')
              : t('这些要求来自用户历史，尚未用于新任务评测。', 'These requirements come from user history. They have not been evaluated on a new task.')}
          </small>
        </section>
      )}
      <h3 className="subheading">{t('原文依据', 'Source excerpts')}</h3>
      {[...citations].map(([key, quotes]) => {
        const [conversationId, id] = JSON.parse(key) as string[];
        const sourceConversation = evidence.conversations?.find(c => c.id === conversationId) || conversation;
        const index = sourceConversation?.messages.findIndex(message => message.id === id) ?? -1;
        const sourceMessage = index >= 0 ? sourceConversation!.messages[index] : undefined;
        return (
          <blockquote className="evidence-quote" key={key}>
            <p>{quotes.join('\n\n')}</p>
            <span>
              {sourceConversation && `${SOURCE_NAMES[sourceConversation.source]} · `}
              {sourceMessage?.role === 'user'
                ? t('你的要求或反馈', 'Your request or feedback')
                : sourceMessage?.role === 'assistant'
                  ? t('助手的操作与交付', 'Assistant procedure and output')
                  : t('来源记录', 'Source record')}
              {index >= 0 && ` · ${t('第', 'Message ')}${index + 1}${t('条消息', '')}`}
            </span>
            {index >= 0 && (
              <details className="evidence-context">
                <summary>{t('展开这条消息的上下文', 'Show this message in context')}</summary>
                {sourceConversation!.messages.slice(Math.max(0, index - 1), index + 2).map((message, offset) => (
                  <div className={message.id === id ? 'context-message cited' : 'context-message'} key={`${message.id}-${offset}`}>
                    <strong>
                      {message.role === 'user'
                        ? t('你', 'You')
                        : message.role === 'assistant'
                          ? t('助手', 'Assistant')
                          : message.role === 'tool'
                            ? t('工具', 'Tool')
                            : t('系统', 'System')}
                      {message.id === id && ` · ${t('引用消息', 'Cited message')}`}
                    </strong>
                    <pre>{message.text}</pre>
                  </div>
                ))}
              </details>
            )}
          </blockquote>
        );
      })}
      {episode.preferences.length > 0 && (
        <div className="info-box">
          <span>
            {t('相关偏好', 'Related preferences')}: {episode.preferences.join(' · ')}
          </span>
        </div>
      )}
      <p className="small muted">
        {episode.analysis === 'extractive'
          ? t('由本机规则提取；没有调用模型。', 'Extracted locally without a model call.')
          : t('由你配置的模型分析，并保留原文引用。', 'Analyzed by your configured model, with source references.')}
      </p>
    </Modal>
  );
}

// Imported and model-authored content is rendered as text, never executable HTML.
function Markdown({ text, title }: { text: string; title: string }) {
  const { state, t } = useApp();
  const metadata = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  const rawBody = (metadata ? text.slice(metadata[0].length) : text).trimStart();
  const firstTitle = rawBody.match(/^# ([^\n]+)\n/);
  const body = firstTitle?.[1] === title ? rawBody.slice(firstTitle[0].length).trimStart() : rawBody;
  let fenced = false;
  return (
    <>
      {body.split('\n').map((line, index) => {
        if (line.startsWith('```')) {
          fenced = !fenced;
          return (
            <span className="md-fence" key={index}>
              {line}
            </span>
          );
        }
        if (fenced) {
          return (
            <span className="md-code" key={index}>
              {line || ' '}
            </span>
          );
        }
        const readable = displayText(line, state.settings.language);
        if (line.startsWith('### ')) return <h4 key={index}>{readable.slice(4)}</h4>;
        if (line.startsWith('## ')) return <h3 key={index}>{readable.slice(3)}</h3>;
        if (line.startsWith('# ')) return <h2 key={index}>{readable.slice(2)}</h2>;
        if (/^\d+[.)]\s/.test(line) || /^[-*]\s/.test(line)) {
          return (
            <p className="md-list" key={index}>
              {readable}
            </p>
          );
        }
        return (
          <p className={line ? '' : 'md-space'} key={index}>
            {readable || '\u00a0'}
          </p>
        );
      })}
      {metadata && (
        <details className="md-frontmatter">
          <summary>{t('技能文件信息', 'Skill file metadata')}</summary>
          <pre>{metadata[1]}</pre>
        </details>
      )}
    </>
  );
}
