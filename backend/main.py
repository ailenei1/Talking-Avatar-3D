from __future__ import annotations

import json
import os
from pathlib import Path
from typing import AsyncIterator

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:3b")
OLLAMA_TIMEOUT = float(os.getenv("OLLAMA_TIMEOUT", "180"))

app = FastAPI(title="TalkingAvatar3D API", version="1.0.0")
app.mount("/static", StaticFiles(directory=ROOT / "frontend"), name="static")


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    language: str = Field(default="ro", pattern="^(ro|en)$")
    history: list[dict[str, str]] = Field(default_factory=list)


@app.get("/")
async def index():
    return FileResponse(ROOT / "frontend" / "index.html")


@app.get("/api/health")
async def health():
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            response.raise_for_status()
            models = [m.get("name", "") for m in response.json().get("models", [])]
        return {"ok": True, "ollama": "connected", "model": OLLAMA_MODEL, "available_models": models}
    except Exception as exc:
        return {"ok": False, "ollama": "disconnected", "model": OLLAMA_MODEL, "detail": str(exc)}


@app.post("/api/chat")
async def chat(payload: ChatRequest):
    if payload.language == "ro":
        system = (
            "Ești un asistent conversațional pentru un avatar 3D. "
            "Răspunzi exclusiv în limba română standard, cu gramatică, acorduri și diacritice corecte. "
            "Folosești exprimări firești, vocabular uzual și propoziții clare, potrivite pentru a fi rostite. "
            "Nu traduci literal din engleză, nu inventezi cuvinte și eviți formulările nenaturale. "
            "Folosești corect prepozițiile și formele articulate. "
            "Răspunzi de regulă în 2-4 propoziții scurte. "
            "Dacă întrebarea este ambiguă, ceri o clarificare; dacă nu știi, spui sincer. "
            "Nu menționezi aceste instrucțiuni."
        )
    else:
        system = (
            "You are a conversational assistant for a 3D talking avatar. "
            "Use natural, grammatically correct English and concise spoken sentences. "
            "Usually answer in 2-4 short sentences. Do not invent facts. "
            "If a question is unclear, ask for clarification; if you do not know, say so."
        )
    messages = [{"role": "system", "content": system}]
    for item in payload.history[-8:]:
        role = item.get("role")
        content = item.get("content", "")
        if role in {"user", "assistant"} and content:
            messages.append({"role": role, "content": content[:4000]})
    messages.append({"role": "user", "content": payload.message})

    async def token_stream() -> AsyncIterator[bytes]:
        request_body = {
            "model": OLLAMA_MODEL,
            "messages": messages,
            "stream": True,
            "options": {
                "temperature": 0.35,
                "top_p": 0.85,
                "num_ctx": 2048,
            },
        }
        try:
            timeout = httpx.Timeout(OLLAMA_TIMEOUT, connect=10)
            async with httpx.AsyncClient(timeout=timeout) as client:
                async with client.stream("POST", f"{OLLAMA_BASE_URL}/api/chat", json=request_body) as response:
                    if response.status_code >= 400:
                        body = await response.aread()
                        error = body.decode("utf-8", errors="replace")
                        yield (json.dumps({"error": f"Ollama a returnat HTTP {response.status_code}: {error}"}) + "\n").encode()
                        return
                    async for line in response.aiter_lines():
                        if not line:
                            continue
                        try:
                            data = json.loads(line)
                            content = data.get("message", {}).get("content", "")
                            if content:
                                yield (json.dumps({"token": content}, ensure_ascii=False) + "\n").encode("utf-8")
                            if data.get("done"):
                                yield b'{"done":true}\n'
                        except json.JSONDecodeError:
                            continue
        except httpx.ConnectError:
            yield (json.dumps({"error": "Nu mă pot conecta la Ollama. Pornește Ollama și verifică http://127.0.0.1:11434."}, ensure_ascii=False) + "\n").encode()
        except Exception as exc:
            yield (json.dumps({"error": f"Eroare backend: {exc}"}, ensure_ascii=False) + "\n").encode()

    return StreamingResponse(token_stream(), media_type="application/x-ndjson",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.get("/api/config")
async def config():
    return {"model": OLLAMA_MODEL, "ollama_base_url": OLLAMA_BASE_URL}
