<div align="center">

# AI Corp

### AI 멀티 에이전트 가상 회사 시뮬레이터

8명의 AI 직원이 사무실에서 협업하는 모습을 보면서, 업무를 지시하고 결과물을 받아보세요.

**멀티 에이전트가 뭔지 궁금하다면, 직접 돌려보는 게 가장 빠릅니다.**

![AI Corp Demo](assets/demo.gif)

[시작하기](#-시작하기) · [API 키 발급](#-api-키-발급-가이드) · [커스터마이징](#-커스터마이징) · [아키텍처](#-아키텍처)

</div>

---

## AI Corp이 뭔가요?

AI Corp은 **멀티 에이전트 시스템을 눈으로 보고 체험**할 수 있는 오픈소스 프로젝트입니다.

- 업무를 지시하면 AI 팀이 **자동으로 역할을 나눠서 협업**합니다
- PM이 분석하고, 기획자가 설계하고, 개발자가 코드를 짜고, QA가 검수합니다
- 픽셀아트 사무실에서 캐릭터들이 **실시간으로 일하는 모습**이 보입니다
- **완전 무료**로 시작할 수 있습니다 (Groq, Google AI Studio 무료 API 지원)

> 멀티 에이전트 학습용으로 만들었지만, 실제로 써봐도 꽤 쓸만합니다.
> 재밌게 가지고 놀아보세요!

---

## 부서 구조

```
🏢 AI Corp

┌──────────────────────┐    ┌──────────────────────┐
│       사업팀           │    │       개발팀           │
│                      │    │                      │
│  👩‍💼 민지 — 행정       │    │  💼 태현 — PM          │
│  📊 준호 — 분석       │    │  📋 수빈 — 기획        │
│  👨‍🏫 서연 — 교육       │    │  💻 지훈 — 개발        │
│  📢 하은 — 홍보       │    │  🔍 예린 — QA          │
└──────────────────────┘    └──────────────────────┘
```

**사업팀** — 에이전트 1명이 바로 처리 (안내문, 분석, 교안, 홍보글)

**개발팀** — 4명이 파이프라인으로 협업:
```
PM(분석) → 기획(설계) → 개발(코드) → QA(검수)
                                       ↓
                              버그 발견 시 개발로 재전달
                              (무료 API: 최대 2회 / 유료 API: 최대 5회)
```

---

## 시작하기

### 필요한 것

- **Python 3** (추가 패키지 설치 없음, 표준 라이브러리만 사용)
- **API 키 1개** (무료 가능)

### 설치 & 실행

```bash
# 1. 다운로드
git clone https://github.com/your-username/ai-corp.git
cd ai-corp

# 2. 실행
python3 server.py
```

브라우저에서 `http://localhost:3000` 이 자동으로 열립니다.

또는 OS별 실행 스크립트를 사용하세요:

| OS | 실행 방법 |
|----|-----------|
| **Windows** | `start.bat` 더블클릭 |
| **Mac** | `start.command` 더블클릭 (또는 `./start.sh`) |
| **Linux** | `./start.sh` |

> Python이 없다면? [python.org](https://www.python.org/downloads/)에서 설치하세요.
> 설치 시 **"Add Python to PATH" 체크 필수!**

### 첫 실행

1. 서버가 시작되면 브라우저가 열립니다
2. 설정(⚙️)에서 API 키를 입력합니다
3. 하단 입력창에 업무를 입력하고 **Run** 클릭!

```
예시 입력:
  "가위바위보 웹 게임 만들어줘"          → 개발팀이 처리
  "인스타그램 홍보글 써줘"              → 홍보팀이 처리
  "이번 달 매출 데이터 분석해줘"         → 분석팀이 처리
  "수학 시험문제 10개 만들어줘"   → 교육팀이 처리
```

---

## API 키 발급 가이드

### 무료 API (추천 — 바로 시작 가능)

#### Groq (무료)
1. [console.groq.com](https://console.groq.com) 접속
2. 구글/깃허브 계정으로 가입
3. 좌측 메뉴 **API Keys** → **Create API Key**
4. 생성된 키(`gsk_...`)를 AI Corp 설정에 입력
- 제한: 분당 30요청, 일 14,400요청
- 모델: Llama 3.3 70B, Llama 3.1 8B 등

#### Google AI Studio (무료)
1. [aistudio.google.com](https://aistudio.google.com) 접속
2. 구글 계정으로 로그인
3. 좌측 메뉴 **Get API Key** → **Create API Key**
4. 생성된 키를 AI Corp 설정에 입력
- 제한: 분당 15요청
- 모델: Gemini 2.5 Flash, Gemini 2.5 Pro

#### Ollama (로컬 — 완전 무료, 인터넷 불필요)
1. [ollama.ai](https://ollama.ai) 에서 설치
2. 터미널에서 모델 다운로드:
   ```bash
   ollama pull llama3.1:8b
   ```
3. AI Corp 설정에서 Ollama 주소 확인 (`http://localhost:11434`)
- 제한: 없음 (본인 PC 성능에 의존)
- RAM 8GB 이상 권장

### 유료 API (더 높은 품질)

#### Anthropic (Claude)
1. [console.anthropic.com](https://console.anthropic.com) 접속 → 가입
2. **API Keys** → **Create Key**
3. 생성된 키(`sk-ant-...`)를 AI Corp 설정에 입력
- 모델: Claude Opus 4.6, Sonnet 4.6, Haiku 4.5

#### OpenAI (GPT)
1. [platform.openai.com](https://platform.openai.com) 접속 → 가입
2. **API Keys** → **Create new secret key**
3. 생성된 키(`sk-...`)를 AI Corp 설정에 입력
- 모델: GPT-4o, GPT-4o mini

#### Google Gemini (유료 티어)
1. [ai.google.dev](https://ai.google.dev) 접속
2. **Get API Key** → 프로젝트 선택 → 키 생성
3. AI Corp 설정에 입력
- 모델: Gemini 2.5 Pro, Gemini 2.5 Flash

### 모델별 가격 비교

| 모델 | 입력 (1M 토큰) | 출력 (1M 토큰) | 비고 |
|------|:-:|:-:|------|
| **Groq Llama 3.3 70B** | 무료 | 무료 | 속도 제한 있음 |
| **Google AI Studio Gemini 2.5 Flash** | 무료 | 무료 | 속도 제한 있음 |
| **Ollama (로컬)** | 무료 | 무료 | PC 성능 필요 |
| Claude Haiku 4.5 | $0.80 | $4 | 빠르고 저렴 |
| GPT-4o mini | $0.15 | $0.60 | 초저가 |
| Gemini 2.5 Flash | $0.15 | $0.60 | 초저가 |
| Claude Sonnet 4.6 | $3 | $15 | 성능/가격 균형 |
| GPT-4o | $2.50 | $10 | 범용 |
| Gemini 2.5 Pro | $1.25 | $10 | 긴 문맥 강함 |
| Claude Opus 4.6 | $15 | $75 | 최상급 |

> 한글 1글자 ≈ 2~3토큰. 1회 작업 평균 약 1,000~3,000 토큰 소모.
> 무료 API로도 충분히 사용 가능합니다!

---

## 커스터마이징

### 캐릭터 에셋 바꾸기

`assets/characters/` 폴더의 이미지를 교체하면 사무실의 캐릭터가 바뀝니다.

```
assets/characters/
├── admin.png              ← 행정 민지 스프라이트시트
├── admin_portrait.png     ← 행정 민지 초상화
├── analyst.png            ← 분석 준호
├── analyst_portrait.png
├── educator.png           ← 교육 서연
├── developer.png          ← 개발 지훈
├── pm.png                 ← PM 태현
├── planner.png            ← 기획 수빈
├── qa.png                 ← QA 예린
├── marketer.png           ← 홍보 하은
└── ...
```

**스프라이트시트 규격:**
- 가로 8프레임 (2프레임 x 4상태: idle, working, done, error)
- 프레임 크기: 16x24 픽셀
- 화면에서 4배 확대(64x96)로 렌더링

본인만의 캐릭터를 그려서 넣어보세요! 같은 규격만 맞추면 됩니다.

### 사무실 에셋 바꾸기

```
assets/office/
├── desk.png         ← 책상
├── chair.png        ← 의자
├── plant.png        ← 화분
├── floor_tile.png   ← 바닥 타일
└── wall_tile.png    ← 벽 타일
```

픽셀아트 타일을 교체하면 사무실 분위기가 바뀝니다.

### 에이전트 프롬프트 수정

`js/agents/` 폴더에서 각 에이전트의 시스템 프롬프트를 자유롭게 수정할 수 있습니다.

```javascript
// js/agents/developer.js — 개발자 에이전트 예시
export const developerAgent = new Agent({
  name: '개발 지훈',
  role: 'developer',
  emoji: '💻',
  systemPrompt: `당신은 시니어 개발자 "지훈"입니다.
    // ... 여기를 수정하면 에이전트 성격이 바뀝니다
  `
});
```

### 부서별 모델 설정

설정(⚙️) 화면에서 부서별로 다른 모델을 배정할 수 있습니다.

```
예시 전략:
  행정/홍보 → 무료 모델 (Groq Llama) — 단순 작업이라 충분
  분석/교육 → 중급 모델 (Gemini Flash) — 정확도 필요
  개발/QA  → 고급 모델 (Claude Sonnet) — 코드 품질 중요
```

---

## 아키텍처

관심 있는 분들을 위한 기술 상세입니다.

### 전체 구조

```
┌──────────────────────────────────────────────────┐
│                  브라우저 (로컬)                    │
│                                                  │
│  ┌──────────┐   ┌──────────────┐   ┌──────────┐ │
│  │ UI/Canvas│◄─►│ Orchestrator │◄─►│ LLM      │ │
│  │ renderer │   │ (워크플로우)  │   │ Provider │ │
│  └────▲─────┘   └──────▲───────┘   └────┬─────┘ │
│       │                │                 │       │
│       │          ┌─────▼─────┐           ▼       │
│       └──────────│ EventBus  │     외부 API 호출  │
│                  └───────────┘     (Claude/GPT/   │
│                                    Gemini/Groq/   │
│  ┌──────────┐   ┌──────────┐      Ollama)        │
│  │ Storage  │   │   Cost   │                     │
│  │ (config) │   │Calculator│                     │
│  └──────────┘   └──────────┘                     │
└──────────────────────────────────────────────────┘
         │
         ▼
   Python 서버 (server.py)
   - 정적 파일 서빙
   - Data/config.json 읽기/쓰기
   - Data/ai-corp.db (SQLite 이력 저장)
```

### 프로젝트 구조

```
ai-corp/
├── index.html                 ← 메인 페이지 (VS Code 테마 UI)
├── server.py                  ← 로컬 서버 (Python 표준 라이브러리만 사용)
├── start.bat / .sh / .command ← OS별 실행 스크립트
│
├── css/
│   └── style.css              ← VS Code 스타일 커스텀 CSS
│
├── js/
│   ├── app.js                 ← UI 컨트롤러 (모달, 이벤트 바인딩, 패널 관리)
│   ├── orchestrator.js        ← 워크플로우 실행 엔진 (자동 라우팅, QA 리트라이)
│   ├── agent.js               ← Agent 기본 클래스
│   ├── agents/
│   │   ├── index.js           ← 에이전트 목록 & 팀 구성 export
│   │   ├── admin.js           ← 행정 에이전트 (민지)
│   │   ├── analyst.js         ← 분석 에이전트 (준호)
│   │   ├── educator.js        ← 교육 에이전트 (서연)
│   │   ├── marketer.js        ← 홍보 에이전트 (하은)
│   │   ├── pm.js              ← PM 에이전트 (태현)
│   │   ├── planner.js         ← 기획 에이전트 (수빈)
│   │   ├── developer.js       ← 개발 에이전트 (지훈)
│   │   └── qa.js              ← QA 에이전트 (예린)
│   ├── llm/
│   │   └── provider.js        ← 멀티 프로바이더 LLM 호출 (Claude/OpenAI/Gemini/Groq/Ollama)
│   ├── eventbus.js            ← 이벤트 버스 (에이전트 상태 → UI 실시간 반영)
│   ├── renderer.js            ← 픽셀아트 사무실 캔버스 렌더링 & 캐릭터 애니메이션
│   ├── cost.js                ← 토큰 비용 계산기 (모델별 가격, 원화 변환)
│   └── storage.js             ← 설정/이력 관리 (서버 API + localStorage 캐시)
│
├── assets/
│   ├── characters/            ← 캐릭터 스프라이트시트 (16x24px, 8프레임)
│   └── office/                ← 사무실 타일 에셋 (바닥, 벽, 책상, 의자, 화분)
│
└── Data/                      ← 자동 생성됨 (.gitignore 처리)
    ├── config.json            ← API 키, 모델 설정 (첫 실행 시 자동 생성)
    └── ai-corp.db             ← SQLite DB - 작업 이력 (첫 실행 시 자동 생성)
```

### 핵심 모듈 설명

#### Orchestrator — 워크플로우 엔진 (`js/orchestrator.js`)

사용자 입력을 받아 적절한 부서로 라우팅하고, 에이전트 실행 순서를 관리합니다.

**자동 라우팅:** 키워드 기반으로 부서를 자동 판별합니다.
```
"웹 만들어줘"     → 개발팀 (키워드: 만들어, 웹, 코드, 앱 ...)
"매출 분석해줘"   → 분석팀 (키워드: 분석, 데이터, 리포트 ...)
"시험문제 내줘"   → 교육팀 (키워드: 시험, 문제, 학습 ...)
"홍보글 써줘"     → 홍보팀 (키워드: 홍보, SNS, 마케팅 ...)
"공지사항 작성"   → 행정팀 (키워드: 안내, 공지, 서식 ...)
```

**QA 리트라이:** QA가 `❌`를 포함한 피드백을 주면 개발자에게 자동 재전달합니다.
- 무료 프로바이더 (Groq, Google AI Studio, Ollama): 최대 **2회**
- 유료 프로바이더 (Claude, OpenAI, Gemini): 최대 **5회**
무한루프 방지용으로 각 최대 횟수 지정

#### Agent — 에이전트 기본 클래스 (`js/agent.js`)

모든 에이전트의 공통 로직을 담당합니다.

```
실행 흐름:
1. agent.run(input, context) 호출
2. EventBus에 agent:start 이벤트 발생 → 캐릭터 애니메이션 시작
3. LLM Provider를 통해 API 호출
4. 서버 DB에 이력 저장
5. EventBus에 agent:done 이벤트 발생 → 캐릭터 완료 애니메이션
6. {text, inputTokens, outputTokens} 반환
```

#### LLM Provider — 멀티 프로바이더 (`js/llm/provider.js`)

6개 프로바이더를 통일된 인터페이스로 호출합니다.

| 프로바이더 | API 형식 | 특이사항 |
|-----------|---------|---------|
| Claude | Anthropic Messages API | `anthropic-dangerous-direct-browser-access` 헤더 필요 |
| OpenAI | Chat Completions API | 표준 형식 |
| Gemini | GenerateContent API | `system_instruction` 별도 필드 |
| Groq | OpenAI 호환 API | rate limit 에러 감지 & 한국어 안내 |
| Google AI Studio | Gemini API (무료 티어) | 모델명 매핑 처리 |
| Ollama | Local REST API | 오프라인 감지 & 안내 |

#### EventBus — 실시간 이벤트 시스템 (`js/eventbus.js`)

에이전트 행동을 UI에 실시간으로 전달하는 Pub/Sub 패턴입니다.

```
주요 이벤트:
  agent:start    → 캐릭터 working 애니메이션, 로그 추가
  agent:done     → 캐릭터 done 이펙트 (초록 파티클)
  agent:error    → 캐릭터 error 이펙트 (빨강 파티클)
  workflow:step  → "단계 2/4" 로그 표시
  workflow:retry → "QA 피드백 → 개발 수정 중" 로그 표시
```

#### Renderer — 픽셀아트 사무실 (`js/renderer.js`)

Canvas 2D API로 사무실을 렌더링합니다.

- 타일 기반 배경 (벽, 바닥)
- 가구 배치 (책상, 의자, 화분)
- 캐릭터 스프라이트 애니메이션 (idle/working/done/error)
- 말풍선, 파티클 이펙트
- 실시간 시계
- `ResizeObserver`로 반응형 대응

#### Cost Calculator — 비용 계산기 (`js/cost.js`)

모델별 토큰 가격을 기반으로 원화 비용을 계산합니다.
설정에서 USD→KRW 환율을 변경할 수 있습니다 (기본값: 1,380원).

### 기술 스택

| 영역 | 기술 | 선택 이유 |
|------|------|----------|
| **프론트엔드** | HTML + Tailwind CSS (CDN) + Vanilla JS (ES6 Modules) | 빌드 도구 없이 바로 실행 |
| **캔버스** | Canvas 2D API | 픽셀아트 렌더링, 스프라이트 애니메이션 |
| **백엔드** | Python 3 (`http.server` + `sqlite3`) | 추가 패키지 설치 없음 |
| **폰트** | Pretendard (본문) + JetBrains Mono (코드) | 한국어 최적화 |
| **테마** | VS Code Dark Theme 색상 체계 | 개발자 친화적 |

### 데이터 흐름

```
사용자 입력
    ↓
Orchestrator.detectWorkflow()  ← 키워드로 부서 자동 판별
    ↓
Orchestrator.execute()
    ↓
┌─ 사업팀이면 ─── Agent 1개 실행 ──→ 결과 반환
│
└─ 개발팀이면 ─── PM → Planner → Developer → QA
                                                ↓
                                    QA 통과(✅) → 결과 반환
                                    QA 실패(❌) → Developer 재실행
                                                  (무료 2회 / 유료 5회)
```

---

## 라이선스

MIT License — 자유롭게 사용, 수정, 배포하세요.

---

<div align="center">

멀티 에이전트가 어떻게 돌아가는지 직접 보고 싶다면, 지금 바로 clone해서 돌려보세요.

**Star를 눌러주시면 개발에 큰 힘이 됩니다!**

</div>
