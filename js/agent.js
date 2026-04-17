/**
 * Agent — 에이전트 기본 클래스
 * 모든 에이전트의 부모 클래스. 시스템 프롬프트 + LLM 호출 + 이벤트 발행
 */
import { eventBus } from './eventbus.js';
import { llmProvider } from './llm/provider.js';
import { saveAgentHistory, getConfig } from './storage.js';

export class Agent {
  /**
   * @param {Object} opts
   * @param {string} opts.name - 표시 이름 ("PM김")
   * @param {string} opts.role - 역할 키 (pm, developer, admin 등)
   * @param {string} opts.emoji - 캐릭터 이모지
   * @param {string} opts.department - 소속 부서 (business | dev)
   * @param {string} opts.team - 소속 팀 (admin, analyst, educator, marketer, dev)
   * @param {string} opts.systemPrompt - 역할 정의 프롬프트
   * @param {string} opts.description - 역할 설명 (UI 표시용)
   */
  constructor({ name, role, emoji, department, team, systemPrompt, description }) {
    this.name = name;
    this.role = role;
    this.emoji = emoji;
    this.department = department;
    this.team = team;
    this.systemPrompt = systemPrompt;
    this.description = description;
    this.status = 'idle'; // idle | working | done | error
    this.lastOutput = null;
  }

  async run(input, context = {}) {
    this.status = 'working';
    eventBus.emit('agent:start', {
      agent: this.name,
      role: this.role,
      emoji: this.emoji,
      message: `${this.description} 시작...`
    });

    try {
      // 컨텍스트가 있으면 입력에 추가
      let fullInput = input;
      if (context.previousOutput) {
        fullInput = `## 이전 단계 결과:\n${context.previousOutput}\n\n## 현재 요청:\n${input}`;
      }

      const response = await llmProvider.call({
        role: this.role,
        systemPrompt: this.systemPrompt,
        messages: [{ role: 'user', content: fullInput }]
      });

      this.status = 'done';
      this.lastOutput = response.text;

      // DB에 작업 이력 저장
      const modelConfig = getConfig().models[this.role] || {};
      saveAgentHistory({
        role: this.role,
        user_input: input.slice(0, 500),
        output: response.text,
        input_tokens: response.inputTokens,
        output_tokens: response.outputTokens,
        model: modelConfig.model || '',
        provider: modelConfig.provider || '',
        cost_krw: 0,
        elapsed_ms: 0
      });

      eventBus.emit('agent:done', {
        agent: this.name,
        role: this.role,
        emoji: this.emoji,
        output: response.text,
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
        message: `${this.description} 완료`
      });

      return {
        text: response.text,
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens
      };
    } catch (error) {
      this.status = 'error';
      eventBus.emit('agent:error', {
        agent: this.name,
        role: this.role,
        emoji: this.emoji,
        error: error.message,
        message: `오류 발생: ${error.message}`
      });
      throw error;
    }
  }

  reset() {
    this.status = 'idle';
    this.lastOutput = null;
  }
}
