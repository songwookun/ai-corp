/**
 * AI Corp — 앱 초기화 및 UI 컨트롤러
 */
import { eventBus } from './eventbus.js';
import { getConfig, saveConfig, loadConfigFromServer, getMonthlyUsage, saveWorkflowHistory, DEFAULT_CONFIG } from './storage.js';
import { CostCalculator } from './cost.js';
import { orchestrator, Orchestrator } from './orchestrator.js';
import { allAgents, teams } from './agents/index.js';
import { OfficeRenderer } from './renderer.js';

// ═══════════════════════════════════════════
// DOM 요소 캐싱
// ═══════════════════════════════════════════
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const dom = {
  input: $('#user-input'),
  submit: $('#btn-submit'),
  abort: $('#btn-abort'),
  workflowSelect: $('#workflow-select'),
  logSection: $('#log-section'),
  logContainer: $('#log-container'),
  resultSection: $('#result-section'),
  resultContent: $('#result-content'),
  resultMeta: $('#result-meta'),
  elapsedTime: $('#elapsed-time'),
  totalCost: $('#total-cost'),
  // 모달
  settingsModal: $('#settings-modal'),
  costModal: $('#cost-modal'),
  welcomeOverlay: $('#welcome-overlay'),
  // 설정 입력
  keyClaude: $('#key-claude'),
  keyOpenai: $('#key-openai'),
  keyGemini: $('#key-gemini'),
  keyGroq: $('#key-groq'),
  keyGoogleAI: $('#key-google-aistudio'),
  keyOllama: $('#key-ollama'),
  usdKrw: $('#usd-krw'),
  modelSettings: $('#model-settings'),
  costContent: $('#cost-content'),
};

// ═══════════════════════════════════════════
// 설정 모달
// ═══════════════════════════════════════════
const MODEL_OPTIONS = [
  { group: 'Anthropic (Claude)', models: [
    { id: 'claude-sonnet-4-6-20260416', name: 'Claude Sonnet 4.6', provider: 'claude' },
    { id: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5', provider: 'claude' },
    { id: 'claude-opus-4-6-20260416', name: 'Claude Opus 4.6', provider: 'claude' },
  ]},
  { group: 'OpenAI', models: [
    { id: 'gpt-4o', name: 'GPT-4o', provider: 'openai' },
    { id: 'gpt-4o-mini', name: 'GPT-4o mini', provider: 'openai' },
  ]},
  { group: 'Google (Gemini)', models: [
    { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', provider: 'gemini' },
    { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'gemini' },
  ]},
  { group: 'Groq (무료)', models: [
    { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B', provider: 'groq' },
    { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B', provider: 'groq' },
    { id: 'gemma2-9b-it', name: 'Gemma 2 9B', provider: 'groq' },
    { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B', provider: 'groq' },
  ]},
  { group: 'Google AI Studio (무료)', models: [
    { id: 'gemini-2.5-flash-aistudio', name: 'Gemini 2.5 Flash', provider: 'google-aistudio' },
    { id: 'gemini-2.5-pro-aistudio', name: 'Gemini 2.5 Pro', provider: 'google-aistudio' },
  ]},
  { group: 'Ollama (로컬/무료)', models: [
    { id: 'llama3.1:8b', name: 'Llama 3.1 8B', provider: 'ollama' },
    { id: 'llama3.1:70b', name: 'Llama 3.1 70B', provider: 'ollama' },
    { id: 'qwen2.5:7b', name: 'Qwen 2.5 7B', provider: 'ollama' },
    { id: 'gemma2:9b', name: 'Gemma 2 9B', provider: 'ollama' },
  ]},
];

const ROLE_LABELS = {
  admin: '👩‍💼 민지 (행정)',
  analyst: '📊 준호 (분석)',
  educator: '👨‍🏫 서연 (교육)',
  marketer: '📢 하은 (홍보)',
  pm: '💼 태현 (PM)',
  planner: '📋 수빈 (기획)',
  developer: '💻 지훈 (개발)',
  qa: '🔍 예린 (QA)',
};

const ROLE_GROUPS = {
  '🏢 사업팀': ['admin', 'analyst', 'educator', 'marketer'],
  '💻 개발팀': ['pm', 'planner', 'developer', 'qa'],
};

function renderModelSettings() {
  const config = getConfig();
  dom.modelSettings.innerHTML = '';

  for (const [groupName, roles] of Object.entries(ROLE_GROUPS)) {
    // 부서 헤더
    const header = document.createElement('div');
    header.className = 'text-xs font-medium text-corp-accent mt-3 mb-1';
    header.textContent = groupName;
    dom.modelSettings.appendChild(header);

    for (const role of roles) {
      const label = ROLE_LABELS[role];
      const current = config.models[role] || {};
      const row = document.createElement('div');
      row.className = 'model-row';

      const lbl = document.createElement('label');
      lbl.textContent = label;

      const select = document.createElement('select');
      select.dataset.role = role;

      for (const group of MODEL_OPTIONS) {
        const optgroup = document.createElement('optgroup');
        optgroup.label = group.group;
        for (const m of group.models) {
          const opt = document.createElement('option');
          opt.value = JSON.stringify({ provider: m.provider, model: m.id });
          opt.textContent = m.name;
          if (current.model === m.id && current.provider === m.provider) {
            opt.selected = true;
          }
          optgroup.appendChild(opt);
        }
        select.appendChild(optgroup);
      }

      row.appendChild(lbl);
      row.appendChild(select);
      dom.modelSettings.appendChild(row);
    }
  }
}

function openSettings() {
  const config = getConfig();
  dom.keyClaude.value = config.providers.claude?.apiKey || '';
  dom.keyOpenai.value = config.providers.openai?.apiKey || '';
  dom.keyGemini.value = config.providers.gemini?.apiKey || '';
  dom.keyGroq.value = config.providers.groq?.apiKey || '';
  dom.keyGoogleAI.value = config.providers['google-aistudio']?.apiKey || '';
  dom.keyOllama.value = config.providers.ollama?.baseUrl || 'http://localhost:11434';
  dom.usdKrw.value = config.usdToKrw || 1380;
  renderModelSettings();
  dom.settingsModal.classList.remove('hidden');
}

function closeSettings() {
  dom.settingsModal.classList.add('hidden');
}

function saveSettings() {
  const config = getConfig();

  config.providers.claude.apiKey = dom.keyClaude.value.trim();
  config.providers.openai.apiKey = dom.keyOpenai.value.trim();
  config.providers.gemini.apiKey = dom.keyGemini.value.trim();
  config.providers.groq.apiKey = dom.keyGroq.value.trim();
  if (!config.providers['google-aistudio']) config.providers['google-aistudio'] = {};
  config.providers['google-aistudio'].apiKey = dom.keyGoogleAI.value.trim();
  config.providers.ollama.baseUrl = dom.keyOllama.value.trim() || 'http://localhost:11434';
  config.usdToKrw = parseInt(dom.usdKrw.value) || 1380;

  // 모델 설정
  const selects = dom.modelSettings.querySelectorAll('select');
  for (const sel of selects) {
    const role = sel.dataset.role;
    const val = JSON.parse(sel.value);
    config.models[role] = val;
  }

  saveConfig(config);
  closeSettings();
  updateCostDisplay();
}

// ═══════════════════════════════════════════
// 월급 명세서
// ═══════════════════════════════════════════
function openCostModal() {
  const usage = getMonthlyUsage();
  const config = getConfig();
  let html = '';

  // 역할별 집계
  const byRole = {};
  for (const record of usage) {
    if (!byRole[record.role]) {
      byRole[record.role] = { count: 0, inputTokens: 0, outputTokens: 0, model: record.model };
    }
    byRole[record.role].count++;
    byRole[record.role].inputTokens += record.inputTokens || 0;
    byRole[record.role].outputTokens += record.outputTokens || 0;
  }

  let totalCost = 0;

  if (Object.keys(byRole).length === 0) {
    html = '<div class="text-center text-corp-textDim py-8">아직 사용 기록이 없습니다.</div>';
  } else {
    html = '<div class="space-y-3">';
    for (const [role, data] of Object.entries(byRole)) {
      const cost = CostCalculator.calcOnce(data.model, data.inputTokens, data.outputTokens);
      totalCost += cost;
      const label = ROLE_LABELS[role] || role;
      const modelName = CostCalculator.getModelName(data.model);

      html += `
        <div class="bg-corp-bg rounded-lg p-3">
          <div class="flex justify-between items-center">
            <div>
              <span class="font-medium">${label}</span>
              <span class="text-xs text-corp-textDim ml-2">(${modelName})</span>
            </div>
            <span class="font-mono text-corp-accent">${CostCalculator.formatKRW(cost)}</span>
          </div>
          <div class="text-xs text-corp-textDim mt-1">
            사용: ${data.count}회 | 토큰: ${(data.inputTokens + data.outputTokens).toLocaleString()}
          </div>
        </div>`;
    }
    html += '</div>';
    html += `
      <div class="border-t border-corp-border mt-4 pt-4 flex justify-between items-center">
        <span class="font-bold">이번 달 합계</span>
        <span class="font-mono text-lg text-corp-accent font-bold">${CostCalculator.formatKRW(totalCost)}</span>
      </div>`;
  }

  dom.costContent.innerHTML = html;
  dom.costModal.classList.remove('hidden');
}

function updateCostDisplay() {
  const usage = getMonthlyUsage();
  let totalCost = 0;
  for (const record of usage) {
    totalCost += CostCalculator.calcOnce(record.model, record.inputTokens || 0, record.outputTokens || 0);
  }
  dom.totalCost.textContent = CostCalculator.formatKRW(totalCost);
}

// ═══════════════════════════════════════════
// 에이전트 카드 UI 업데이트
// ═══════════════════════════════════════════
function updateAgentCard(role, status, message = '') {
  // 상태 칩 업데이트 (캔버스 아래 바)
  const chip = $(`.agent-chip[data-role="${role}"]`);
  if (chip) {
    const dot = chip.querySelector('.agent-status-dot');
    if (dot) dot.dataset.status = status;
    chip.dataset.active = status === 'working' ? 'true' : 'false';
  }
}

function resetAllCards() {
  for (const agent of allAgents) {
    updateAgentCard(agent.role, 'idle');
  }
  // Canvas 캐릭터도 idle로
  if (officeRenderer) {
    for (const ch of Object.values(officeRenderer.characters)) {
      ch.status = 'idle';
    }
  }
}

// ═══════════════════════════════════════════
// 로그
// ═══════════════════════════════════════════
function switchPanel(panel) {
  const tabLog = $('#tab-log');
  const tabResult = $('#tab-result');
  const resultActions = $('#result-actions');

  if (panel === 'log') {
    tabLog.classList.add('active');
    tabResult.classList.remove('active');
    dom.logSection.classList.remove('hidden');
    dom.resultSection.classList.add('hidden');
    resultActions.classList.add('hidden');
  } else {
    tabResult.classList.add('active');
    tabLog.classList.remove('active');
    dom.resultSection.classList.remove('hidden');
    dom.logSection.classList.add('hidden');
    resultActions.classList.remove('hidden');
  }
}

function addLog(emoji, text, type = '') {
  dom.logSection.classList.remove('hidden');
  switchPanel('log');
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  const time = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  entry.innerHTML = `<span class="log-time">${time}</span><span class="log-emoji">${emoji}</span>${text}`;
  dom.logContainer.appendChild(entry);
  dom.logContainer.scrollTop = dom.logContainer.scrollHeight;
}

function clearLog() {
  dom.logContainer.innerHTML = '';
  dom.logSection.classList.add('hidden');
}

// ═══════════════════════════════════════════
// 결과 표시
// ═══════════════════════════════════════════
function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function markdownToHtml(text) {
  // 1) 코드블록을 먼저 추출해서 HTML 이스케이프 처리
  const codeBlocks = [];
  text = text.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre><code class="language-${lang}">${escapeHtml(code)}</code></pre>`);
    return `%%CODEBLOCK_${idx}%%`;
  });

  // 2) 인라인 코드도 이스케이프
  const inlineCodes = [];
  text = text.replace(/`([^`]+)`/g, (_, code) => {
    const idx = inlineCodes.length;
    inlineCodes.push(`<code>${escapeHtml(code)}</code>`);
    return `%%INLINE_${idx}%%`;
  });

  // 3) 나머지 마크다운 변환
  text = escapeHtml(text);
  text = text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^### (.+)$/gm, '<h3 style="color:#4ec9b0;margin:0.75rem 0 0.25rem;font-size:0.95rem;">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 style="color:#4ec9b0;margin:1rem 0 0.5rem;font-size:1rem;">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 style="color:#4ec9b0;margin:1rem 0 0.5rem;font-size:1.1rem;">$1</h1>')
    .replace(/\n/g, '<br>');

  // 4) 코드블록/인라인 코드 복원
  inlineCodes.forEach((code, i) => {
    text = text.replace(`%%INLINE_${i}%%`, code);
  });
  codeBlocks.forEach((block, i) => {
    text = text.replace(`%%CODEBLOCK_${i}%%`, block);
  });

  return text;
}

const ROLE_NAMES = {
  pm: '💼 PM 태현',
  planner: '📋 기획 수빈',
  developer: '💻 개발 지훈',
  qa: '🔍 QA 예린',
  admin: '👩‍💼 행정 민지',
  analyst: '📊 분석 준호',
  educator: '👨‍🏫 교육 서연',
  marketer: '📢 홍보 하은',
};

function showResult(result) {
  dom.resultSection.classList.remove('hidden');
  switchPanel('result');

  let html = '';

  // 여러 단계면 단계별 탭으로 표시
  if (result.results.length > 1) {
    // 단계 탭 바
    html += '<div class="step-tabs" style="display:flex;gap:0;border-bottom:1px solid #3c3c3c;margin-bottom:8px;">';
    result.results.forEach((r, i) => {
      const name = ROLE_NAMES[r.role] || r.role;
      const active = i === result.results.length - 1 ? 'active' : '';
      html += `<button class="step-tab ${active}" data-step="${i}" style="padding:4px 12px;font-size:11px;background:${active ? '#1e1e1e' : '#2d2d2d'};color:${active ? '#ccc' : '#858585'};border:none;border-bottom:${active ? '2px solid #007acc' : '1px solid transparent'};cursor:pointer;font-family:inherit;">${name}</button>`;
    });
    html += '</div>';

    // 단계별 내용
    result.results.forEach((r, i) => {
      const visible = i === result.results.length - 1 ? '' : 'display:none;';
      html += `<div class="step-content" data-step="${i}" style="${visible}">`;
      html += markdownToHtml(r.text);
      html += `</div>`;
    });
  } else {
    html = markdownToHtml(result.finalOutput);
  }

  dom.resultContent.innerHTML = html;

  // 단계 탭 클릭 이벤트
  dom.resultContent.querySelectorAll('.step-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const step = tab.dataset.step;
      // 탭 활성화
      dom.resultContent.querySelectorAll('.step-tab').forEach(t => {
        t.style.background = '#2d2d2d';
        t.style.color = '#858585';
        t.style.borderBottom = '1px solid transparent';
      });
      tab.style.background = '#1e1e1e';
      tab.style.color = '#ccc';
      tab.style.borderBottom = '2px solid #007acc';
      // 내용 전환
      dom.resultContent.querySelectorAll('.step-content').forEach(c => {
        c.style.display = c.dataset.step === step ? '' : 'none';
      });
    });
  });

  // 메타 정보
  const elapsed = (result.elapsed / 1000).toFixed(1);
  const totalTokens = result.totalInputTokens + result.totalOutputTokens;
  const config = getConfig();
  const model = config.models[result.results[result.results.length - 1]?.role]?.model || '';
  const cost = CostCalculator.calcOnce(model, result.totalInputTokens, result.totalOutputTokens);

  dom.resultMeta.innerHTML = `
    <span>⏱ ${elapsed}초</span>
    <span>📊 토큰: ${totalTokens.toLocaleString()}</span>
    <span>💰 비용: ${CostCalculator.formatKRW(cost)}</span>
    <span>🏢 ${result.workflowName}</span>
  `;
}

// ═══════════════════════════════════════════
// 워크플로우 실행
// ═══════════════════════════════════════════
let timerInterval = null;

async function executeWorkflow() {
  const input = dom.input.value.trim();
  if (!input) return;

  // UI 상태 전환
  dom.submit.classList.add('hidden');
  dom.abort.classList.remove('hidden');
  dom.input.disabled = true;
  clearLog();
  resetAllCards();

  // 타이머
  const startTime = Date.now();
  timerInterval = setInterval(() => {
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(0);
    dom.elapsedTime.textContent = `⏱ ${elapsed}초`;
  }, 1000);

  const workflowKey = dom.workflowSelect.value;
  const key = workflowKey === 'auto' ? null : workflowKey;

  // 자동 판별 시 로그
  if (!key) {
    const detected = orchestrator.detectWorkflow(input);
    const wfName = Orchestrator.getWorkflows().find(w => w.key === detected)?.name || detected;
    addLog('🤖', `자동 판별: <strong>${wfName}</strong>으로 전달합니다`, 'log-working');
  }

  try {
    const result = await orchestrator.execute(input, key);
    showResult(result);
    addLog('✅', `작업 완료! (${(result.elapsed / 1000).toFixed(1)}초)`, 'log-success');

    // DB에 워크플로우 이력 저장
    saveWorkflowHistory({
      workflow: result.workflow,
      user_input: input,
      final_output: result.finalOutput,
      total_input_tokens: result.totalInputTokens,
      total_output_tokens: result.totalOutputTokens,
      total_cost_krw: 0,
      elapsed_ms: result.elapsed,
      steps: result.results.map(r => ({ role: r.role, inputTokens: r.inputTokens, outputTokens: r.outputTokens }))
    });
  } catch (error) {
    addLog('❌', `오류: ${error.message}`, 'log-error');
  } finally {
    clearInterval(timerInterval);
    dom.submit.classList.remove('hidden');
    dom.abort.classList.add('hidden');
    dom.input.disabled = false;
    dom.input.focus();
    updateCostDisplay();
    // 3초 후 카드 초기화
    setTimeout(resetAllCards, 3000);
  }
}

// ═══════════════════════════════════════════
// 이벤트 버스 구독 (에이전트 이벤트 → UI)
// ═══════════════════════════════════════════
function setupEventListeners() {
  eventBus.on('agent:start', (e) => {
    updateAgentCard(e.data.role, 'working', e.data.message);
    addLog(e.data.emoji, `<strong>${e.data.agent}</strong> — ${e.data.message}`, 'log-working');
  });

  eventBus.on('agent:done', (e) => {
    updateAgentCard(e.data.role, 'done');
    const tokens = e.data.inputTokens + e.data.outputTokens;
    addLog(e.data.emoji, `<strong>${e.data.agent}</strong> — 완료 (${tokens.toLocaleString()} 토큰)`, 'log-success');
  });

  eventBus.on('agent:error', (e) => {
    updateAgentCard(e.data.role, 'error');
    addLog(e.data.emoji, `<strong>${e.data.agent}</strong> — ${e.data.message}`, 'log-error');
  });

  eventBus.on('workflow:step', (e) => {
    addLog('📌', `단계 ${e.data.stepIndex + 1}/${e.data.totalSteps}: ${e.data.emoji} ${e.data.agent}`);
  });

  eventBus.on('workflow:retry', (e) => {
    addLog('🔄', `QA 피드백 → ${e.data.emoji} ${e.data.agent} 수정 중 (${e.data.attempt}/${e.data.maxRetries})`, 'log-working');
  });
}

// ═══════════════════════════════════════════
// 복사 / 다운로드
// ═══════════════════════════════════════════
function copyResult() {
  const text = dom.resultContent.innerText;
  navigator.clipboard.writeText(text).then(() => {
    const btn = $('#btn-copy');
    btn.textContent = '✅ 복사됨!';
    setTimeout(() => btn.textContent = '📋 복사', 2000);
  });
}

function downloadResult() {
  const text = dom.resultContent.innerText;
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ai-corp-result-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

// ═══════════════════════════════════════════
// 초기화
// ═══════════════════════════════════════════
let officeRenderer = null;

async function init() {
  // 픽셀아트 사무실 렌더러 시작
  officeRenderer = new OfficeRenderer('office-canvas');
  officeRenderer.start();

  // 캔버스 컨테이너 크기 변경 시 캔버스도 리사이즈
  const canvasContainer = $('#canvas-container');
  if (canvasContainer && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => officeRenderer.resize()).observe(canvasContainer);
  }

  setupEventListeners();

  // 서버에서 설정 로드 (Data/config.json)
  await loadConfigFromServer();
  updateCostDisplay();

  // API 키 없으면 웰컴 화면 표시
  const config = getConfig();
  const hasAnyKey = config.providers.claude?.apiKey ||
                    config.providers.openai?.apiKey ||
                    config.providers.gemini?.apiKey ||
                    config.providers.groq?.apiKey ||
                    config.providers['google-aistudio']?.apiKey;
  if (!hasAnyKey) {
    dom.welcomeOverlay.classList.remove('hidden');
  }

  // 이벤트 바인딩
  dom.submit.addEventListener('click', executeWorkflow);
  dom.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      executeWorkflow();
    }
  });
  dom.abort.addEventListener('click', () => orchestrator.abort());

  // 설정 모달
  $('#btn-settings').addEventListener('click', openSettings);
  $('#btn-close-settings').addEventListener('click', closeSettings);
  $('#btn-cancel-settings').addEventListener('click', closeSettings);
  $('#btn-save-settings').addEventListener('click', saveSettings);

  // 월급 모달
  $('#btn-cost').addEventListener('click', openCostModal);
  $('#btn-close-cost').addEventListener('click', () => dom.costModal.classList.add('hidden'));

  // 웰컴 화면
  $('#btn-welcome-settings').addEventListener('click', () => {
    dom.welcomeOverlay.classList.add('hidden');
    openSettings();
  });
  $('#btn-welcome-skip').addEventListener('click', () => {
    dom.welcomeOverlay.classList.add('hidden');
  });

  // 패널 탭
  $('#tab-log').addEventListener('click', () => switchPanel('log'));
  $('#tab-result').addEventListener('click', () => switchPanel('result'));

  // 복사/다운로드
  $('#btn-copy').addEventListener('click', copyResult);
  $('#btn-download').addEventListener('click', downloadResult);

  // 모달 바깥 클릭 닫기
  dom.settingsModal.addEventListener('click', (e) => {
    if (e.target === dom.settingsModal) closeSettings();
  });
  dom.costModal.addEventListener('click', (e) => {
    if (e.target === dom.costModal) dom.costModal.classList.add('hidden');
  });

  // 패널 리사이즈 드래그
  initPanelResize();
}

function initPanelResize() {
  const handle = $('#panel-resize');
  const officeView = $('#office-view');
  const panelArea = $('#panel-area');
  const main = document.querySelector('main');
  if (!handle || !officeView || !panelArea) return;

  let dragging = false;

  handle.addEventListener('mousedown', (e) => {
    e.preventDefault();
    dragging = true;
    handle.classList.add('active');
    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';
  });

  document.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const mainRect = main.getBoundingClientRect();
    const offsetY = e.clientY - mainRect.top;
    const totalH = mainRect.height;
    const minOffice = 80;
    const minPanel = 120;
    const clampedY = Math.max(minOffice, Math.min(offsetY, totalH - minPanel));
    const officeFrac = clampedY / totalH;
    const panelFrac = 1 - officeFrac;
    officeView.style.flex = `0 0 ${officeFrac * 100}%`;
    panelArea.style.flex = `0 0 ${panelFrac * 100}%`;
  });

  document.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove('active');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  });
}

// 시작
init();
