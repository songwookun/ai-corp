/**
 * EventBus — 에이전트 ↔ UI 실시간 통신
 * 에이전트가 행동할 때마다 이벤트를 발행하고, UI가 구독하여 애니메이션 실행
 */
export class EventBus {
  constructor() {
    this.listeners = new Map();
    this.history = [];
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  off(event, callback) {
    if (!this.listeners.has(event)) return;
    const cbs = this.listeners.get(event);
    const idx = cbs.indexOf(callback);
    if (idx !== -1) cbs.splice(idx, 1);
  }

  emit(event, data) {
    const entry = {
      event,
      data,
      timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
    this.history.push(entry);

    if (this.listeners.has(event)) {
      for (const cb of this.listeners.get(event)) {
        cb(entry);
      }
    }
    // 와일드카드 '*' 리스너
    if (this.listeners.has('*')) {
      for (const cb of this.listeners.get('*')) {
        cb(entry);
      }
    }
  }

  getHistory() {
    return [...this.history];
  }

  clearHistory() {
    this.history = [];
  }
}

export const eventBus = new EventBus();
