#!/usr/bin/env python3
"""
AI Corp 로컬 서버
- 정적 파일 서빙 (index.html 등)
- Data/config.json 읽기/쓰기 (API 키, 모델 설정)
- Data/ai-corp.db SQLite DB (작업 이력)

실행: python3 server.py
브라우저: http://localhost:3000
"""

import http.server
import json
import os
import sqlite3
import urllib.parse
from pathlib import Path

PORT = 3000
BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "Data"
CONFIG_FILE = DATA_DIR / "config.json"
DB_FILE = DATA_DIR / "ai-corp.db"

# ═══════════════════════════════════════════
# 기본 설정
# ═══════════════════════════════════════════
DEFAULT_CONFIG = {
    "providers": {
        "claude": {"apiKey": ""},
        "openai": {"apiKey": ""},
        "gemini": {"apiKey": ""},
        "groq": {"apiKey": ""},
        "google-aistudio": {"apiKey": ""},
        "ollama": {"baseUrl": "http://localhost:11434"}
    },
    "models": {
        "admin":     {"provider": "groq", "model": "llama-3.1-8b-instant"},
        "analyst":   {"provider": "google-aistudio", "model": "gemini-2.5-flash-aistudio"},
        "educator":  {"provider": "google-aistudio", "model": "gemini-2.5-pro-aistudio"},
        "marketer":  {"provider": "groq", "model": "llama-3.1-8b-instant"},
        "pm":        {"provider": "groq", "model": "llama-3.1-8b-instant"},
        "planner":   {"provider": "google-aistudio", "model": "gemini-2.5-flash-aistudio"},
        "developer": {"provider": "google-aistudio", "model": "gemini-2.5-pro-aistudio"},
        "qa":        {"provider": "google-aistudio", "model": "gemini-2.5-flash-aistudio"}
    },
    "usdToKrw": 1380,
    "language": "ko"
}

# ═══════════════════════════════════════════
# Data 폴더 + config.json 초기화
# ═══════════════════════════════════════════
def init_data():
    """Data 폴더 없으면 생성, config.json 없으면 생성"""
    DATA_DIR.mkdir(exist_ok=True)

    if not CONFIG_FILE.exists():
        with open(CONFIG_FILE, "w", encoding="utf-8") as f:
            json.dump(DEFAULT_CONFIG, f, ensure_ascii=False, indent=2)
        print(f"[초기화] {CONFIG_FILE} 생성됨")
    else:
        print(f"[로드] {CONFIG_FILE} 존재함")


def load_config():
    """config.json 읽기"""
    try:
        with open(CONFIG_FILE, "r", encoding="utf-8") as f:
            config = json.load(f)
        # 누락된 키 채우기
        for key, val in DEFAULT_CONFIG.items():
            if key not in config:
                config[key] = val
        for key, val in DEFAULT_CONFIG["providers"].items():
            if key not in config.get("providers", {}):
                config["providers"][key] = val
        for key, val in DEFAULT_CONFIG["models"].items():
            if key not in config.get("models", {}):
                config["models"][key] = val
        return config
    except Exception as e:
        print(f"[오류] config 로드 실패: {e}")
        return DEFAULT_CONFIG.copy()


def save_config(config):
    """config.json 쓰기"""
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        json.dump(config, f, ensure_ascii=False, indent=2)


# ═══════════════════════════════════════════
# SQLite DB 초기화
# ═══════════════════════════════════════════
def init_db():
    """DB 없으면 생성, 테이블 없으면 생성"""
    conn = sqlite3.connect(str(DB_FILE))
    c = conn.cursor()

    # 에이전트별 작업 이력 테이블
    agents = ["admin", "analyst", "educator", "marketer", "pm", "planner", "developer", "qa"]
    for agent in agents:
        c.execute(f"""
            CREATE TABLE IF NOT EXISTS {agent}_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                user_input TEXT NOT NULL,
                output TEXT NOT NULL,
                input_tokens INTEGER DEFAULT 0,
                output_tokens INTEGER DEFAULT 0,
                model TEXT DEFAULT '',
                provider TEXT DEFAULT '',
                cost_krw INTEGER DEFAULT 0,
                elapsed_ms INTEGER DEFAULT 0
            )
        """)

    # 전체 워크플로우 이력
    c.execute("""
        CREATE TABLE IF NOT EXISTS workflow_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            workflow TEXT NOT NULL,
            user_input TEXT NOT NULL,
            final_output TEXT NOT NULL,
            total_input_tokens INTEGER DEFAULT 0,
            total_output_tokens INTEGER DEFAULT 0,
            total_cost_krw INTEGER DEFAULT 0,
            elapsed_ms INTEGER DEFAULT 0,
            steps TEXT DEFAULT '[]'
        )
    """)

    # 월별 사용량 집계
    c.execute("""
        CREATE TABLE IF NOT EXISTS usage_summary (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            role TEXT NOT NULL,
            provider TEXT DEFAULT '',
            model TEXT DEFAULT '',
            input_tokens INTEGER DEFAULT 0,
            output_tokens INTEGER DEFAULT 0,
            cost_krw INTEGER DEFAULT 0
        )
    """)

    conn.commit()
    conn.close()
    print(f"[DB] {DB_FILE} 준비 완료")


def get_db():
    return sqlite3.connect(str(DB_FILE))


# ═══════════════════════════════════════════
# HTTP 서버
# ═══════════════════════════════════════════
class AICORPHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/config":
            self.send_json(load_config())
        elif path == "/api/history":
            params = urllib.parse.parse_qs(parsed.query)
            role = params.get("role", [None])[0]
            limit = int(params.get("limit", [50])[0])
            self.get_history(role, limit)
        elif path == "/api/usage":
            params = urllib.parse.parse_qs(parsed.query)
            month = params.get("month", [None])[0]
            self.get_usage(month)
        elif path == "/api/workflow-history":
            params = urllib.parse.parse_qs(parsed.query)
            limit = int(params.get("limit", [20])[0])
            self.get_workflow_history(limit)
        else:
            # 정적 파일 서빙
            if path == "/":
                self.path = "/index.html"
            super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        body = self.read_body()

        if path == "/api/config":
            save_config(body)
            self.send_json({"ok": True})
        elif path == "/api/history":
            self.save_history(body)
        elif path == "/api/workflow":
            self.save_workflow(body)
        elif path == "/api/usage":
            self.save_usage(body)
        else:
            self.send_error(404)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def read_body(self):
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length)
        return json.loads(raw) if raw else {}

    def send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", len(body))
        self.end_headers()
        self.wfile.write(body)

    # ── 작업 이력 ──
    def save_history(self, data):
        role = data.get("role")
        if not role or role not in ["admin", "analyst", "educator", "marketer", "pm", "planner", "developer", "qa"]:
            self.send_json({"error": "invalid role"}, 400)
            return
        conn = get_db()
        c = conn.cursor()
        c.execute(f"""
            INSERT INTO {role}_history (timestamp, user_input, output, input_tokens, output_tokens, model, provider, cost_krw, elapsed_ms)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get("timestamp", ""),
            data.get("user_input", ""),
            data.get("output", ""),
            data.get("input_tokens", 0),
            data.get("output_tokens", 0),
            data.get("model", ""),
            data.get("provider", ""),
            data.get("cost_krw", 0),
            data.get("elapsed_ms", 0)
        ))
        conn.commit()
        conn.close()
        self.send_json({"ok": True, "id": c.lastrowid})

    def get_history(self, role, limit):
        if role and role in ["admin", "analyst", "educator", "marketer", "pm", "planner", "developer", "qa"]:
            conn = get_db()
            c = conn.cursor()
            c.execute(f"SELECT * FROM {role}_history ORDER BY id DESC LIMIT ?", (limit,))
            rows = c.fetchall()
            cols = [d[0] for d in c.description]
            conn.close()
            self.send_json([dict(zip(cols, r)) for r in rows])
        else:
            # 전체 에이전트 최근 이력
            conn = get_db()
            result = {}
            for agent in ["admin", "analyst", "educator", "marketer", "pm", "planner", "developer", "qa"]:
                c = conn.cursor()
                c.execute(f"SELECT * FROM {agent}_history ORDER BY id DESC LIMIT ?", (limit,))
                rows = c.fetchall()
                cols = [d[0] for d in c.description]
                result[agent] = [dict(zip(cols, r)) for r in rows]
            conn.close()
            self.send_json(result)

    def save_workflow(self, data):
        conn = get_db()
        c = conn.cursor()
        c.execute("""
            INSERT INTO workflow_history (timestamp, workflow, user_input, final_output, total_input_tokens, total_output_tokens, total_cost_krw, elapsed_ms, steps)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get("timestamp", ""),
            data.get("workflow", ""),
            data.get("user_input", ""),
            data.get("final_output", ""),
            data.get("total_input_tokens", 0),
            data.get("total_output_tokens", 0),
            data.get("total_cost_krw", 0),
            data.get("elapsed_ms", 0),
            json.dumps(data.get("steps", []), ensure_ascii=False)
        ))
        conn.commit()
        conn.close()
        self.send_json({"ok": True, "id": c.lastrowid})

    def get_workflow_history(self, limit):
        conn = get_db()
        c = conn.cursor()
        c.execute("SELECT * FROM workflow_history ORDER BY id DESC LIMIT ?", (limit,))
        rows = c.fetchall()
        cols = [d[0] for d in c.description]
        conn.close()
        self.send_json([dict(zip(cols, r)) for r in rows])

    def save_usage(self, data):
        conn = get_db()
        c = conn.cursor()
        c.execute("""
            INSERT INTO usage_summary (date, role, provider, model, input_tokens, output_tokens, cost_krw)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            data.get("date", ""),
            data.get("role", ""),
            data.get("provider", ""),
            data.get("model", ""),
            data.get("input_tokens", 0),
            data.get("output_tokens", 0),
            data.get("cost_krw", 0)
        ))
        conn.commit()
        conn.close()
        self.send_json({"ok": True})

    def get_usage(self, month):
        conn = get_db()
        c = conn.cursor()
        if month:
            c.execute("SELECT * FROM usage_summary WHERE date LIKE ? ORDER BY id DESC", (f"{month}%",))
        else:
            c.execute("SELECT * FROM usage_summary ORDER BY id DESC LIMIT 500")
        rows = c.fetchall()
        cols = [d[0] for d in c.description]
        conn.close()
        self.send_json([dict(zip(cols, r)) for r in rows])

    def log_message(self, format, *args):
        # API 호출만 로그
        if "/api/" in (args[0] if args else ""):
            super().log_message(format, *args)


# ═══════════════════════════════════════════
# 시작
# ═══════════════════════════════════════════
if __name__ == "__main__":
    init_data()
    init_db()

    # 포트 충돌 시 다른 포트 시도
    port = PORT
    server = None
    for attempt in range(5):
        try:
            server = http.server.HTTPServer(("", port), AICORPHandler)
            break
        except OSError:
            print(f"[경고] 포트 {port}이 사용 중입니다. {port + 1}번으로 시도합니다.")
            port += 1

    if server is None:
        print("[오류] 사용 가능한 포트를 찾을 수 없습니다.")
        input("아무 키나 누르면 종료합니다...")
        exit(1)

    print(f"""
╔═══════════════════════════════════════╗
║         🏢 AI Corp 서버 시작          ║
║                                       ║
║   http://localhost:{port}              ║
║                                       ║
║   설정: Data/config.json              ║
║   DB:   Data/ai-corp.db              ║
║                                       ║
║   종료: Ctrl+C                        ║
╚═══════════════════════════════════════╝
""")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n서버 종료")
        server.server_close()
