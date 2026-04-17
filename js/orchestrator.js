/**
 * Orchestrator — 에이전트 실행 순서 관리 및 데이터 전달
 * 사용자 입력 → 부서 판별 → 워크플로우 실행 → 결과 반환
 */
import { eventBus } from './eventbus.js';
import { getConfig } from './storage.js';
import {
  adminAgent, analystAgent, educatorAgent, marketerAgent,
  pmAgent, plannerAgent, developerAgent, qaAgent
} from './agents/index.js';

// 무료 프로바이더 목록
const FREE_PROVIDERS = ['groq', 'google-aistudio', 'ollama'];

// 워크플로우 정의
const WORKFLOWS = {
  // 사업팀 — 단일 에이전트로 바로 처리
  admin: {
    name: '행정팀',
    department: 'business',
    steps: [{ agent: adminAgent }]
  },
  analyst: {
    name: '분석팀',
    department: 'business',
    steps: [{ agent: analystAgent }]
  },
  educator: {
    name: '교육팀',
    department: 'business',
    steps: [{ agent: educatorAgent }]
  },
  marketer: {
    name: '홍보팀',
    department: 'business',
    steps: [{ agent: marketerAgent }]
  },
  // 개발팀 — PM → 기획 → 개발 → QA 파이프라인
  dev: {
    name: '개발팀',
    department: 'dev',
    steps: [
      { agent: pmAgent },
      { agent: plannerAgent },
      { agent: developerAgent },
      { agent: qaAgent, retry: { agent: developerAgent, maxRetries: 2 } }
    ]
  }
};

// 부서 자동 판별 키워드
const ROUTE_RULES = [
  { workflow: 'dev',      keywords: ['만들어', '개발', '프로그램', '코드', '코딩', '앱', '웹', '사이트', '스크립트', '자동화', '매크로', '구현', '빌드', 'build', 'develop', 'code', 'app', 'program'] },
  { workflow: 'analyst',  keywords: ['분석', '통계', '데이터', '정리', '리포트', '엑셀', '수치', '매출', '설문', 'data', 'analysis', 'report', 'excel'] },
  { workflow: 'educator', keywords: ['교안', '시험', '문제', '학습', '수업', '퀴즈', '강의', '요약', 'quiz', 'lesson', 'study', 'teach'] },
  { workflow: 'marketer', keywords: ['홍보', 'SNS', '블로그', '인스타', '마케팅', '소개', '카피', '광고', 'marketing', 'blog', 'post', 'promote'] },
  { workflow: 'admin',    keywords: ['안내', '공지', '문자', '서식', '통보', '알림', '편지', '메일', 'notice', 'announcement', 'email', 'letter'] }
];

export class Orchestrator {
  constructor() {
    this.isRunning = false;
    this.currentWorkflow = null;
    this.abortController = null;
  }

  /**
   * 사용자 입력으로부터 적절한 워크플로우 판별
   */
  detectWorkflow(input) {
    const lower = input.toLowerCase();
    let bestMatch = null;
    let bestScore = 0;

    for (const rule of ROUTE_RULES) {
      const score = rule.keywords.filter(kw => lower.includes(kw)).length;
      if (score > bestScore) {
        bestScore = score;
        bestMatch = rule.workflow;
      }
    }

    return bestMatch || 'admin'; // 기본값: 행정팀
  }

  /**
   * 워크플로우 실행
   * @param {string} userInput - 사용자 요청
   * @param {string} [workflowKey] - 워크플로우 키 (없으면 자동 판별)
   * @returns {Promise<Object>} 실행 결과
   */
  async execute(userInput, workflowKey = null) {
    if (this.isRunning) {
      throw new Error('이미 작업이 진행 중입니다.');
    }

    const key = workflowKey || this.detectWorkflow(userInput);
    const workflow = WORKFLOWS[key];
    if (!workflow) throw new Error(`워크플로우를 찾을 수 없습니다: ${key}`);

    this.isRunning = true;
    this.currentWorkflow = key;
    this.abortController = new AbortController();

    const startTime = Date.now();
    const results = [];
    let totalInputTokens = 0;
    let totalOutputTokens = 0;

    eventBus.emit('workflow:start', {
      workflow: key,
      name: workflow.name,
      department: workflow.department,
      steps: workflow.steps.map(s => ({
        agent: s.agent.name,
        emoji: s.agent.emoji,
        role: s.agent.role
      })),
      userInput
    });

    try {
      let currentInput = userInput;

      for (let i = 0; i < workflow.steps.length; i++) {
        const step = workflow.steps[i];
        const agent = step.agent;

        // 중단 확인
        if (this.abortController.signal.aborted) {
          throw new Error('사용자에 의해 작업이 중단되었습니다.');
        }

        eventBus.emit('workflow:step', {
          workflow: key,
          stepIndex: i,
          totalSteps: workflow.steps.length,
          agent: agent.name,
          emoji: agent.emoji,
          role: agent.role
        });

        // 에이전트 실행
        const context = results.length > 0
          ? { previousOutput: results[results.length - 1].text }
          : {};

        let result = await agent.run(currentInput, context);
        results.push({ role: agent.role, ...result });
        totalInputTokens += result.inputTokens;
        totalOutputTokens += result.outputTokens;

        // QA 리트라이 로직 (무료 2회 / 유료 5회)
        if (step.retry && result.text.includes('❌')) {
          const config = getConfig();
          const qaProvider = config.models?.qa?.provider || 'groq';
          const maxRetries = FREE_PROVIDERS.includes(qaProvider) ? 2 : 5;

          let retryCount = 0;
          while (retryCount < maxRetries && result.text.includes('❌')) {
            retryCount++;
            eventBus.emit('workflow:retry', {
              workflow: key,
              agent: step.retry.agent.name,
              emoji: step.retry.agent.emoji,
              attempt: retryCount,
              maxRetries,
              qaFeedback: result.text
            });

            // 개발자에게 QA 피드백과 함께 재작업 지시
            const fixInput = `## QA 피드백 (수정 필요)\n${result.text}\n\n## 원래 요청\n${currentInput}`;
            const fixResult = await step.retry.agent.run(fixInput, {
              previousOutput: results.find(r => r.role === 'planner')?.text || ''
            });
            results.push({ role: step.retry.agent.role + '_fix', ...fixResult });
            totalInputTokens += fixResult.inputTokens;
            totalOutputTokens += fixResult.outputTokens;

            // QA 재검증
            result = await agent.run(userInput, { previousOutput: fixResult.text });
            results.push({ role: agent.role + '_recheck', ...result });
            totalInputTokens += result.inputTokens;
            totalOutputTokens += result.outputTokens;
          }
        }

        // 다음 에이전트에게 전달할 입력 업데이트
        currentInput = result.text;
      }

      const elapsed = Date.now() - startTime;

      const finalResult = {
        workflow: key,
        workflowName: workflow.name,
        results,
        finalOutput: results[results.length - 1].text,
        totalInputTokens,
        totalOutputTokens,
        elapsed,
        success: true
      };

      eventBus.emit('workflow:done', finalResult);

      return finalResult;
    } catch (error) {
      eventBus.emit('workflow:error', {
        workflow: key,
        error: error.message
      });
      throw error;
    } finally {
      this.isRunning = false;
      this.currentWorkflow = null;
      this.abortController = null;

      // 모든 에이전트 상태 초기화
      for (const step of workflow.steps) {
        step.agent.reset();
      }
    }
  }

  /**
   * 진행 중인 작업 중단
   */
  abort() {
    if (this.abortController) {
      this.abortController.abort();
      eventBus.emit('workflow:abort', { workflow: this.currentWorkflow });
    }
  }

  /**
   * 사용 가능한 워크플로우 목록
   */
  static getWorkflows() {
    return Object.entries(WORKFLOWS).map(([key, wf]) => ({
      key,
      name: wf.name,
      department: wf.department,
      steps: wf.steps.map(s => ({
        agent: s.agent.name,
        emoji: s.agent.emoji,
        role: s.agent.role
      }))
    }));
  }
}

export const orchestrator = new Orchestrator();
