/**
 * LLMProvider — 통합 LLM API 호출 인터페이스
 * Claude, OpenAI, Gemini, Groq, Google AI Studio, Ollama 지원
 */
import { getConfig, addUsageRecord } from '../storage.js';
import { eventBus } from '../eventbus.js';

export class LLMProvider {
  /**
   * LLM API 호출
   * @param {Object} opts
   * @param {string} opts.role - 에이전트 역할 (admin, developer 등)
   * @param {string} opts.systemPrompt - 시스템 프롬프트
   * @param {Array} opts.messages - 메시지 배열 [{role, content}]
   * @returns {Promise<{text: string, inputTokens: number, outputTokens: number}>}
   */
  async call({ role, systemPrompt, messages }) {
    const config = getConfig();
    const modelConfig = config.models[role];
    if (!modelConfig) throw new Error(`모델 설정을 찾을 수 없습니다: ${role}`);

    const { provider, model } = modelConfig;
    const providerConfig = config.providers[provider];
    if (!providerConfig) throw new Error(`프로바이더 설정을 찾을 수 없습니다: ${provider}`);

    let result;
    switch (provider) {
      case 'claude':
        result = await this.callClaude(providerConfig.apiKey, model, systemPrompt, messages);
        break;
      case 'openai':
        result = await this.callOpenAI(providerConfig.apiKey, model, systemPrompt, messages);
        break;
      case 'gemini':
        result = await this.callGemini(providerConfig.apiKey, model, systemPrompt, messages);
        break;
      case 'groq':
        result = await this.callGroq(providerConfig.apiKey, model, systemPrompt, messages);
        break;
      case 'google-aistudio':
        result = await this.callGoogleAIStudio(providerConfig.apiKey, model, systemPrompt, messages);
        break;
      case 'ollama':
        result = await this.callOllama(providerConfig.baseUrl || 'http://localhost:11434', model, systemPrompt, messages);
        break;
      default:
        throw new Error(`지원하지 않는 프로바이더: ${provider}`);
    }

    // 사용 기록 저장
    addUsageRecord({
      role,
      provider,
      model,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens
    });

    eventBus.emit('llm:response', { role, provider, model, tokens: result.inputTokens + result.outputTokens });

    return result;
  }

  async callClaude(apiKey, model, systemPrompt, messages) {
    if (!apiKey) throw new Error('Claude API 키가 설정되지 않았습니다. 설정에서 입력해주세요.');

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model,
        system: systemPrompt,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        max_tokens: 4096
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`Claude API 오류 (${res.status}): ${err.error?.message || res.statusText}`);
    }

    const data = await res.json();
    return {
      text: data.content[0].text,
      inputTokens: data.usage?.input_tokens || 0,
      outputTokens: data.usage?.output_tokens || 0
    };
  }

  async callOpenAI(apiKey, model, systemPrompt, messages) {
    if (!apiKey) throw new Error('OpenAI API 키가 설정되지 않았습니다. 설정에서 입력해주세요.');

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.map(m => ({ role: m.role, content: m.content }))
        ]
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`OpenAI API 오류 (${res.status}): ${err.error?.message || res.statusText}`);
    }

    const data = await res.json();
    return {
      text: data.choices[0].message.content,
      inputTokens: data.usage?.prompt_tokens || 0,
      outputTokens: data.usage?.completion_tokens || 0
    };
  }

  async callGemini(apiKey, model, systemPrompt, messages) {
    if (!apiKey) throw new Error('Gemini API 키가 설정되지 않았습니다. 설정에서 입력해주세요.');

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: messages.map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
          }))
        })
      }
    );

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`Gemini API 오류 (${res.status}): ${err.error?.message || res.statusText}`);
    }

    const data = await res.json();
    const usage = data.usageMetadata || {};
    return {
      text: data.candidates[0].content.parts[0].text,
      inputTokens: usage.promptTokenCount || 0,
      outputTokens: usage.candidatesTokenCount || 0
    };
  }

  async callGroq(apiKey, model, systemPrompt, messages) {
    if (!apiKey) throw new Error('Groq API 키가 설정되지 않았습니다. 설정에서 입력해주세요. (console.groq.com 에서 무료 발급)');

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.map(m => ({ role: m.role, content: m.content }))
        ]
      })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      if (res.status === 429) {
        throw new Error('Groq 무료 티어 속도 제한에 걸렸습니다. 잠시 후 다시 시도해주세요. (분당 30요청)');
      }
      throw new Error(`Groq API 오류 (${res.status}): ${err.error?.message || res.statusText}`);
    }

    const data = await res.json();
    return {
      text: data.choices[0].message.content,
      inputTokens: data.usage?.prompt_tokens || 0,
      outputTokens: data.usage?.completion_tokens || 0
    };
  }

  async callGoogleAIStudio(apiKey, model, systemPrompt, messages) {
    if (!apiKey) throw new Error('Google AI Studio API 키가 설정되지 않았습니다. 설정에서 입력해주세요. (aistudio.google.com 에서 무료 발급)');

    // Google AI Studio는 gemini API와 동일한 엔드포인트, 모델명만 매핑
    const modelMap = {
      'gemini-2.5-flash-aistudio': 'gemini-2.5-flash',
      'gemini-2.5-pro-aistudio': 'gemini-2.5-pro',
    };
    const actualModel = modelMap[model] || model;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${actualModel}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: messages.map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
          }))
        })
      }
    );

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      if (res.status === 429) {
        throw new Error('Google AI Studio 무료 티어 속도 제한에 걸렸습니다. 잠시 후 다시 시도해주세요. (분당 15요청)');
      }
      throw new Error(`Google AI Studio API 오류 (${res.status}): ${err.error?.message || res.statusText}`);
    }

    const data = await res.json();
    const usage = data.usageMetadata || {};
    return {
      text: data.candidates[0].content.parts[0].text,
      inputTokens: usage.promptTokenCount || 0,
      outputTokens: usage.candidatesTokenCount || 0
    };
  }

  async callOllama(baseUrl, model, systemPrompt, messages) {
    try {
      const res = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            ...messages.map(m => ({ role: m.role, content: m.content }))
          ],
          stream: false
        })
      });

      if (!res.ok) {
        throw new Error(`Ollama 오류 (${res.status}): ${res.statusText}`);
      }

      const data = await res.json();
      return {
        text: data.message.content,
        inputTokens: data.prompt_eval_count || 0,
        outputTokens: data.eval_count || 0
      };
    } catch (e) {
      if (e.message.includes('Failed to fetch') || e.message.includes('NetworkError')) {
        throw new Error('Ollama에 연결할 수 없습니다. Ollama가 실행 중인지 확인해주세요. (ollama serve)');
      }
      throw e;
    }
  }
}

export const llmProvider = new LLMProvider();
