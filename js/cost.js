/**
 * CostCalculator — 비용 계산기 (월급 시스템)
 */
import { getConfig } from './storage.js';

// 모델별 가격 (USD per 1M tokens)
const PRICES = {
  // Claude
  'claude-opus-4-6-20260416':    { input: 15,   output: 75,   name: 'Claude Opus 4.6' },
  'claude-sonnet-4-6-20260416':  { input: 3,    output: 15,   name: 'Claude Sonnet 4.6' },
  'claude-haiku-4-5-20251001':   { input: 0.8,  output: 4,    name: 'Claude Haiku 4.5' },
  // OpenAI
  'gpt-4o':                      { input: 2.5,  output: 10,   name: 'GPT-4o' },
  'gpt-4o-mini':                 { input: 0.15, output: 0.6,  name: 'GPT-4o mini' },
  // Gemini
  'gemini-2.5-pro':              { input: 1.25, output: 10,   name: 'Gemini 2.5 Pro' },
  'gemini-2.5-flash':            { input: 0.15, output: 0.6,  name: 'Gemini 2.5 Flash' },
  // Groq (무료 티어 — 과금 없음, 속도 제한만 있음)
  'llama-3.1-8b-instant':       { input: 0,    output: 0,    name: 'Llama 3.1 8B (Groq)' },
  'llama-3.3-70b-versatile':    { input: 0,    output: 0,    name: 'Llama 3.3 70B (Groq)' },
  'gemma2-9b-it':               { input: 0,    output: 0,    name: 'Gemma 2 9B (Groq)' },
  'mixtral-8x7b-32768':         { input: 0,    output: 0,    name: 'Mixtral 8x7B (Groq)' },
  // Google AI Studio (무료 티어)
  'gemini-2.5-flash-aistudio':  { input: 0,    output: 0,    name: 'Gemini 2.5 Flash (무료)' },
  'gemini-2.5-pro-aistudio':    { input: 0,    output: 0,    name: 'Gemini 2.5 Pro (무료)' },
};

export class CostCalculator {
  static getPrice(model) {
    return PRICES[model] || { input: 0, output: 0, name: model };
  }

  static getModelName(model) {
    return (PRICES[model]?.name) || model;
  }

  static getAllModels() {
    return Object.entries(PRICES).map(([id, info]) => ({
      id,
      ...info
    }));
  }

  // 1회 호출 비용 (원화)
  static calcOnce(model, inputTokens, outputTokens) {
    const price = this.getPrice(model);
    const config = getConfig();
    const costUSD = (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
    return Math.round(costUSD * config.usdToKrw);
  }

  // USD 비용
  static calcOnceUSD(model, inputTokens, outputTokens) {
    const price = this.getPrice(model);
    return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
  }

  // 월급 추정 (원화)
  static calcMonthlySalary(model, usagePerMonth, avgInput = 1000, avgOutput = 2000) {
    return this.calcOnce(model, avgInput, avgOutput) * usagePerMonth;
  }

  // Ollama 여부
  static isFree(model) {
    return model.startsWith('ollama') || !PRICES[model];
  }

  // 비용을 보기 좋게 포맷
  static formatKRW(won) {
    return won.toLocaleString('ko-KR') + '원';
  }

  static formatUSD(usd) {
    return '$' + usd.toFixed(4);
  }
}
