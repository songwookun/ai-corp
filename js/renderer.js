/**
 * OfficeRenderer — 픽셀아트 사무실 + 스프라이트 캐릭터
 * assets/ 폴더의 PNG 스프라이트시트를 사용
 */
import { eventBus } from './eventbus.js';

// ═══════════════════════════════════════════
// 스프라이트시트 프레임 인덱스
// [idle0, idle1, working0, working1, done0, done1, error0, error1]
// ═══════════════════════════════════════════
const FRAME_MAP = {
  idle:    [0, 1],
  working: [2, 3],
  done:    [4, 5],
  error:   [6, 7],
};

const SPRITE_W = 16 * 4;  // 원본 16px * 4배 스케일
const SPRITE_H = 24 * 4;

// 캐릭터 정보
const CHARACTERS = {
  admin:     { name: '민지', file: 'admin' },
  analyst:   { name: '준호', file: 'analyst' },
  educator:  { name: '서연', file: 'educator' },
  marketer:  { name: '하은', file: 'marketer' },
  pm:        { name: '태현', file: 'pm' },
  planner:   { name: '수빈', file: 'planner' },
  developer: { name: '지훈', file: 'developer' },
  qa:        { name: '예린', file: 'qa' },
};

// 사무실 좌석 배치 (비율 0~1)
const SEAT_POSITIONS = {
  admin:     { x: 0.10, y: 0.35 },
  analyst:   { x: 0.10, y: 0.58 },
  educator:  { x: 0.30, y: 0.35 },
  marketer:  { x: 0.30, y: 0.58 },
  pm:        { x: 0.60, y: 0.35 },
  planner:   { x: 0.60, y: 0.58 },
  developer: { x: 0.80, y: 0.35 },
  qa:        { x: 0.80, y: 0.58 },
};

// ═══════════════════════════════════════════
// 캐릭터 상태
// ═══════════════════════════════════════════
class CharacterState {
  constructor(role) {
    this.role = role;
    this.seat = SEAT_POSITIONS[role];
    this.x = this.seat.x;
    this.y = this.seat.y;
    this.status = 'idle';
    this.animFrame = 0;
    this.animTimer = 0;
    this.bubble = null;
    this.doneTimer = 0;
    this.spritesheet = null;  // Image 객체
  }

  showBubble(text, duration = 3000) {
    this.bubble = { text: text.slice(0, 18), timer: duration };
  }
}

// ═══════════════════════════════════════════
// 이미지 로더
// ═══════════════════════════════════════════
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`이미지 로드 실패: ${src}`));
    img.src = src;
  });
}

// ═══════════════════════════════════════════
// 메인 렌더러
// ═══════════════════════════════════════════
export class OfficeRenderer {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.characters = {};
    this.particles = [];
    this.time = 0;
    this.running = false;
    this.assetsLoaded = false;

    // 사무실 가구 이미지
    this.images = {};

    // 캐릭터 초기화
    for (const role of Object.keys(CHARACTERS)) {
      this.characters[role] = new CharacterState(role);
    }

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.setupEvents();
    this.loadAssets();
  }

  async loadAssets() {
    try {
      // 캐릭터 스프라이트시트
      for (const [role, info] of Object.entries(CHARACTERS)) {
        const img = await loadImage(`assets/characters/${info.file}.png`);
        this.characters[role].spritesheet = img;
      }
      // 가구
      this.images.desk = await loadImage('assets/office/desk.png');
      this.images.chair = await loadImage('assets/office/chair.png');
      this.images.plant = await loadImage('assets/office/plant.png');
      this.images.floor = await loadImage('assets/office/floor_tile.png');
      this.images.wall = await loadImage('assets/office/wall_tile.png');

      this.assetsLoaded = true;
      console.log('에셋 로드 완료');
    } catch (e) {
      console.warn('에셋 로드 실패, 폴백 렌더링 사용:', e.message);
    }
  }

  resize() {
    const container = this.canvas.parentElement;
    const w = container.clientWidth;
    const h = Math.max(120, container.clientHeight || Math.min(460, window.innerHeight * 0.42));
    this.canvas.width = w * window.devicePixelRatio;
    this.canvas.height = h * window.devicePixelRatio;
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    this.w = w;
    this.h = h;
    // 픽셀아트에 중요: 이미지 스무딩 끄기
    this.ctx.imageSmoothingEnabled = false;
  }

  setupEvents() {
    eventBus.on('agent:start', (e) => {
      const ch = this.characters[e.data.role];
      if (!ch) return;
      ch.status = 'working';
      ch.showBubble(e.data.message || '작업 시작!');
    });

    eventBus.on('agent:done', (e) => {
      const ch = this.characters[e.data.role];
      if (!ch) return;
      ch.status = 'done';
      ch.doneTimer = 2500;
      ch.showBubble('완료!', 2000);
      this.spawnParticles(ch.x * this.w, ch.y * this.h, '#4ec9b0', 10);
    });

    eventBus.on('agent:error', (e) => {
      const ch = this.characters[e.data.role];
      if (!ch) return;
      ch.status = 'error';
      ch.showBubble('오류!', 3000);
      this.spawnParticles(ch.x * this.w, ch.y * this.h, '#f44747', 6);
    });

    eventBus.on('workflow:retry', (e) => {
      const dev = this.characters['developer'];
      if (dev) {
        dev.status = 'working';
        dev.showBubble('수정 중...', 2000);
      }
    });

    eventBus.on('workflow:done', () => {
      setTimeout(() => {
        for (const ch of Object.values(this.characters)) {
          ch.status = 'idle';
        }
      }, 3000);
    });
  }

  // ── 파티클 ──
  spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 4,
        vy: -Math.random() * 3 - 1.5,
        life: 1,
        color,
        size: 3 + Math.random() * 4
      });
    }
  }

  // ═══════════════════════════════════════════
  // 배경 그리기
  // ═══════════════════════════════════════════
  drawBackground() {
    const ctx = this.ctx;
    const w = this.w, h = this.h;

    // 바닥
    if (this.images.floor) {
      const tw = this.images.floor.width;
      const th = this.images.floor.height;
      for (let x = 0; x < w; x += tw) {
        for (let y = h * 0.25; y < h; y += th) {
          ctx.drawImage(this.images.floor, x, y);
        }
      }
    } else {
      ctx.fillStyle = '#3d3a50';
      ctx.fillRect(0, h * 0.25, w, h * 0.75);
    }

    // 벽
    if (this.images.wall) {
      const tw = this.images.wall.width;
      const th = this.images.wall.height;
      for (let x = 0; x < w; x += tw) {
        for (let y = 0; y < h * 0.25; y += th) {
          ctx.drawImage(this.images.wall, x, y);
        }
      }
    } else {
      ctx.fillStyle = '#35335a';
      ctx.fillRect(0, 0, w, h * 0.25);
    }

    // 벽 하단 라인
    ctx.fillStyle = '#4a4878';
    ctx.fillRect(0, h * 0.25 - 2, w, 4);

    // 중앙 구분선
    ctx.fillStyle = '#4a4868';
    ctx.fillRect(w * 0.47, h * 0.25, 4, h * 0.75);
    ctx.fillStyle = '#007acc';
    ctx.fillRect(w * 0.47, h * 0.25, 4, 3);

    // 사업팀 간판
    this.drawSign(w * 0.08, h * 0.03, w * 0.22, h * 0.16, '🏢 사업팀', '문서 / 보고서 / 정리');
    // 개발팀 간판
    this.drawSign(w * 0.58, h * 0.03, w * 0.22, h * 0.16, '💻 개발팀', '코드 / 자동화 / 도구');

    // 시계
    this.drawClock(w * 0.93, h * 0.10);
  }

  drawSign(x, y, w, h, title, sub) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(37, 37, 38, 0.85)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();
    ctx.strokeStyle = '#3c3c3c';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#cccccc';
    ctx.font = 'bold 12px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, x + w / 2, y + h * 0.45);
    ctx.font = '9px Pretendard, sans-serif';
    ctx.fillStyle = '#858585';
    ctx.fillText(sub, x + w / 2, y + h * 0.75);
  }

  drawClock(cx, cy) {
    const ctx = this.ctx;
    ctx.fillStyle = '#3c3c3c';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#252526';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();

    const now = new Date();
    const ha = (now.getHours() % 12 + now.getMinutes() / 60) * (Math.PI * 2 / 12) - Math.PI / 2;
    const ma = now.getMinutes() * (Math.PI * 2 / 60) - Math.PI / 2;

    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ha) * 5, cy + Math.sin(ha) * 5);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ma) * 8, cy + Math.sin(ma) * 8);
    ctx.stroke();

    // 초침 점
    ctx.fillStyle = '#007acc';
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // ── 가구 그리기 ──
  drawFurniture() {
    const w = this.w, h = this.h;
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    for (const [role, seat] of Object.entries(SEAT_POSITIONS)) {
      const px = seat.x * w;
      const py = seat.y * h;

      // 책상 (캐릭터 옆에)
      if (this.images.desk) {
        const dw = this.images.desk.width * 0.7;
        const dh = this.images.desk.height * 0.7;
        const isLeft = seat.x < 0.5;
        const deskX = isLeft ? px + 15 : px - dw - 10;
        ctx.drawImage(this.images.desk, deskX, py - dh * 0.3, dw, dh);
      }

      // 의자
      if (this.images.chair) {
        const cw = this.images.chair.width * 0.55;
        const ch2 = this.images.chair.height * 0.55;
        ctx.drawImage(this.images.chair, px - cw / 2, py + 10, cw, ch2);
      }
    }

    // 화분
    if (this.images.plant) {
      const pw = this.images.plant.width * 0.7;
      const ph = this.images.plant.height * 0.7;
      ctx.drawImage(this.images.plant, 10, h * 0.72, pw, ph);
      ctx.drawImage(this.images.plant, w * 0.46, h * 0.72, pw, ph);
      ctx.drawImage(this.images.plant, w * 0.52, h * 0.72, pw, ph);
      ctx.drawImage(this.images.plant, w - pw - 10, h * 0.72, pw, ph);
    }
  }

  // ── 캐릭터 스프라이트 그리기 ──
  drawCharacter(charState) {
    const ctx = this.ctx;
    const x = charState.x * this.w;
    const y = charState.y * this.h;

    ctx.imageSmoothingEnabled = false;

    // 바운스
    let bobY = 0;
    if (charState.status === 'working') {
      bobY = Math.sin(this.time * 5) * 2;
    } else if (charState.status === 'idle') {
      bobY = Math.sin(this.time * 1.5 + charState.seat.x * 10) * 1;
    }

    // 스프라이트시트에서 프레임 선택
    const frames = FRAME_MAP[charState.status] || FRAME_MAP.idle;
    const frameIdx = frames[charState.animFrame % frames.length];

    if (charState.spritesheet) {
      // 스프라이트시트에서 해당 프레임 잘라서 그리기
      const srcX = frameIdx * SPRITE_W;
      const drawW = SPRITE_W * 0.65;
      const drawH = SPRITE_H * 0.65;
      ctx.drawImage(
        charState.spritesheet,
        srcX, 0, SPRITE_W, SPRITE_H,  // 소스
        x - drawW / 2, y - drawH / 2 + bobY, drawW, drawH  // 대상
      );
    } else {
      // 에셋 없을 때 폴백 (원형)
      ctx.fillStyle = charState.status === 'working' ? '#007acc' : '#4ec9b0';
      ctx.beginPath();
      ctx.arc(x, y + bobY, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // 상태 글로우
    if (charState.status === 'working') {
      ctx.fillStyle = 'rgba(0, 122, 204, 0.15)';
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // 이름 태그
    const name = CHARACTERS[charState.role]?.name || '';
    ctx.font = '10px Pretendard, sans-serif';
    const tw = ctx.measureText(name).width + 8;
    ctx.fillStyle = 'rgba(30, 30, 30, 0.85)';
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, y + 30 + bobY, tw, 15, 3);
    ctx.fill();
    ctx.fillStyle = '#cccccc';
    ctx.textAlign = 'center';
    ctx.fillText(name, x, y + 41 + bobY);
  }

  // ── 말풍선 ──
  drawBubble(charState) {
    if (!charState.bubble || charState.bubble.timer <= 0) return;

    const ctx = this.ctx;
    const x = charState.x * this.w;
    const y = charState.y * this.h;
    const text = charState.bubble.text;

    ctx.font = '10px Pretendard, sans-serif';
    const tw = ctx.measureText(text).width + 14;
    const bx = x - tw / 2;
    const by = y - 48;

    // VS Code 팝업 스타일
    ctx.fillStyle = 'rgba(37, 37, 38, 0.95)';
    ctx.strokeStyle = '#3c3c3c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 22, 3);
    ctx.fill();
    ctx.stroke();

    // 꼬리
    ctx.fillStyle = 'rgba(37, 37, 38, 0.95)';
    ctx.beginPath();
    ctx.moveTo(x - 4, by + 22);
    ctx.lineTo(x, by + 28);
    ctx.lineTo(x + 4, by + 22);
    ctx.fill();

    // 텍스트
    ctx.fillStyle = '#cccccc';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, by + 15);
  }

  // ── 파티클 ──
  drawParticles(dt) {
    const ctx = this.ctx;
    this.particles = this.particles.filter(p => p.life > 0);
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.15;
      p.life -= dt * 1.8;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      // 픽셀아트 스타일 사각형 파티클
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  // ── 업데이트 ──
  update(dt) {
    for (const ch of Object.values(this.characters)) {
      ch.animTimer += dt;

      // 프레임 전환 (0.5초마다)
      if (ch.animTimer > 0.5) {
        ch.animTimer = 0;
        ch.animFrame = (ch.animFrame + 1) % 2;
      }

      // 말풍선 타이머
      if (ch.bubble) {
        ch.bubble.timer -= dt * 1000;
        if (ch.bubble.timer <= 0) ch.bubble = null;
      }

      // 완료 타이머
      if (ch.doneTimer > 0) {
        ch.doneTimer -= dt * 1000;
        if (ch.doneTimer <= 0) ch.status = 'idle';
      }
    }
  }

  // ── 메인 루프 ──
  start() {
    if (this.running) return;
    this.running = true;
    let lastTime = performance.now();

    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      this.time += dt;

      this.update(dt);
      this.render(dt);

      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
  }

  render(dt) {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.w, this.h);

    this.drawBackground();
    this.drawFurniture();

    // 캐릭터 (y순 정렬)
    const sorted = Object.values(this.characters).sort((a, b) => a.y - b.y);
    for (const ch of sorted) {
      this.drawCharacter(ch);
    }

    // 말풍선
    for (const ch of sorted) {
      this.drawBubble(ch);
    }

    // 파티클
    this.drawParticles(dt);
  }
}
