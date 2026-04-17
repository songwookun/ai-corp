/**
 * Storage — 서버 API 기반 설정/이력 관리
 * Data/config.json 에서 설정 로드/저장
 * Data/ai-corp.db 에 작업 이력 저장
 */

const API_BASE = '';  // 같은 서버

let _configCache = null;

const DEFAULT_CONFIG = {
  providers: {
    claude: { apiKey: '' },
    openai: { apiKey: '' },
    gemini: { apiKey: '' },
    groq: { apiKey: '' },
    'google-aistudio': { apiKey: '' },
    ollama: { baseUrl: 'http://localhost:11434' }
  },
  models: {
    admin:     { provider: 'groq', model: 'llama-3.1-8b-instant' },
    analyst:   { provider: 'google-aistudio', model: 'gemini-2.5-flash-aistudio' },
    educator:  { provider: 'google-aistudio', model: 'gemini-2.5-pro-aistudio' },
    marketer:  { provider: 'groq', model: 'llama-3.1-8b-instant' },
    pm:        { provider: 'groq', model: 'llama-3.1-8b-instant' },
    planner:   { provider: 'google-aistudio', model: 'gemini-2.5-flash-aistudio' },
    developer: { provider: 'google-aistudio', model: 'gemini-2.5-pro-aistudio' },
    qa:        { provider: 'google-aistudio', model: 'gemini-2.5-flash-aistudio' }
  },
  usdToKrw: 1380,
  language: 'ko'
};

// ── 설정 (Data/config.json) ──

export async function loadConfigFromServer() {
  try {
    const res = await fetch(`${API_BASE}/api/config`);
    if (res.ok) {
      _configCache = await res.json();
      // localStorage에도 캐싱 (오프라인 폴백)
      localStorage.setItem('ai-corp-config', JSON.stringify(_configCache));
      return _configCache;
    }
  } catch (e) {
    console.warn('서버에서 설정 로드 실패, localStorage 폴백:', e.message);
  }
  // 폴백: localStorage
  return getConfig();
}

export function getConfig() {
  if (_configCache) return _configCache;
  try {
    const raw = localStorage.getItem('ai-corp-config');
    if (raw) {
      _configCache = JSON.parse(raw);
      return _configCache;
    }
  } catch {}
  return { ...DEFAULT_CONFIG };
}

export async function saveConfig(config) {
  _configCache = config;
  localStorage.setItem('ai-corp-config', JSON.stringify(config));

  // 서버에도 저장 (Data/config.json)
  try {
    await fetch(`${API_BASE}/api/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    });
  } catch (e) {
    console.warn('서버에 설정 저장 실패:', e.message);
  }
}

export function getProviderConfig(provider) {
  const config = getConfig();
  return config.providers[provider] || {};
}

export function getModelConfig(role) {
  const config = getConfig();
  return config.models[role] || config.models.admin;
}

// ── 작업 이력 (Data/ai-corp.db) ──

export async function saveAgentHistory(record) {
  try {
    await fetch(`${API_BASE}/api/history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...record,
        timestamp: new Date().toISOString()
      })
    });
  } catch (e) {
    console.warn('작업 이력 저장 실패:', e.message);
  }
}

export async function saveWorkflowHistory(record) {
  try {
    await fetch(`${API_BASE}/api/workflow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...record,
        timestamp: new Date().toISOString()
      })
    });
  } catch (e) {
    console.warn('워크플로우 이력 저장 실패:', e.message);
  }
}

export async function getAgentHistory(role, limit = 50) {
  try {
    const url = role
      ? `${API_BASE}/api/history?role=${role}&limit=${limit}`
      : `${API_BASE}/api/history?limit=${limit}`;
    const res = await fetch(url);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('작업 이력 로드 실패:', e.message);
  }
  return [];
}

export async function getWorkflowHistory(limit = 20) {
  try {
    const res = await fetch(`${API_BASE}/api/workflow-history?limit=${limit}`);
    if (res.ok) return await res.json();
  } catch (e) {
    console.warn('워크플로우 이력 로드 실패:', e.message);
  }
  return [];
}

// ── 사용량 기록 ──

export async function addUsageRecord(record) {
  // localStorage 캐시 (즉시 UI 반영용)
  const history = getUsageHistory();
  history.push({ ...record, date: new Date().toISOString() });
  localStorage.setItem('ai-corp-usage', JSON.stringify(history));

  // 서버 DB에도 저장
  try {
    await fetch(`${API_BASE}/api/usage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...record,
        date: new Date().toISOString()
      })
    });
  } catch (e) {
    console.warn('사용량 기록 실패:', e.message);
  }
}

export function getUsageHistory() {
  try {
    const raw = localStorage.getItem('ai-corp-usage');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getMonthlyUsage() {
  const history = getUsageHistory();
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return history.filter(r => r.date.startsWith(thisMonth));
}

export { DEFAULT_CONFIG };
