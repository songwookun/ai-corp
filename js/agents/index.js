/**
 * 에이전트 레지스트리 — 모든 에이전트를 한 곳에서 관리
 */
export { adminAgent } from './admin.js';
export { analystAgent } from './analyst.js';
export { educatorAgent } from './educator.js';
export { marketerAgent } from './marketer.js';
export { pmAgent } from './pm.js';
export { plannerAgent } from './planner.js';
export { developerAgent } from './developer.js';
export { qaAgent } from './qa.js';

import { adminAgent } from './admin.js';
import { analystAgent } from './analyst.js';
import { educatorAgent } from './educator.js';
import { marketerAgent } from './marketer.js';
import { pmAgent } from './pm.js';
import { plannerAgent } from './planner.js';
import { developerAgent } from './developer.js';
import { qaAgent } from './qa.js';

// 전체 에이전트 목록
export const allAgents = [
  adminAgent, analystAgent, educatorAgent, marketerAgent,
  pmAgent, plannerAgent, developerAgent, qaAgent
];

// 부서별 에이전트
export const businessAgents = {
  admin: adminAgent,
  analyst: analystAgent,
  educator: educatorAgent,
  marketer: marketerAgent
};

export const devAgents = {
  pm: pmAgent,
  planner: plannerAgent,
  developer: developerAgent,
  qa: qaAgent
};

// 역할 키로 에이전트 찾기
export function getAgentByRole(role) {
  return allAgents.find(a => a.role === role) || null;
}

// 팀 정보 (UI 표시용)
export const teams = {
  business: {
    name: '사업부',
    emoji: '🏢',
    teams: {
      admin:    { name: '행정팀', emoji: '📋', agent: adminAgent },
      analyst:  { name: '분석팀', emoji: '📊', agent: analystAgent },
      educator: { name: '교육팀', emoji: '📝', agent: educatorAgent },
      marketer: { name: '홍보팀', emoji: '📢', agent: marketerAgent }
    }
  },
  dev: {
    name: '개발부',
    emoji: '💻',
    agents: [
      { name: 'PM',   emoji: '💼', agent: pmAgent },
      { name: '기획', emoji: '📋', agent: plannerAgent },
      { name: '개발', emoji: '💻', agent: developerAgent },
      { name: 'QA',   emoji: '🔍', agent: qaAgent }
    ]
  }
};
