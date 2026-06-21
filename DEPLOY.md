# Deploy (free / no credit card)

This setup costs nothing and needs no cloud account or card:

- **Frontend** → Netlify (static; see `netlify.toml`)
- **Backend** → runs on your laptop, exposed publicly via a free tunnel
- **LLM** → Groq's free API (no GPU, no card)

The browser talks **only** to the orchestrator API. The orchestrator calls the
three Python services itself over localhost, so you expose **one** port.

---

## 1. Prerequisites

- Docker (for Qdrant + MinIO via `infra/docker-compose.yml`)
- Node 20 + pnpm, and `uv` for the Python services
- A free **Groq** API key — https://console.groq.com (no card)
- A tunnel tool — either:
  - **ngrok** (free, 1 static domain): https://ngrok.com — or
  - **cloudflared** (free quick tunnel, no account): `cloudflared tunnel --url …`

## 2. Configure env

```bash
cp infra/.env.example infra/.env
```

Edit `infra/.env`:

```ini
# Use the free hosted LLM instead of local Ollama (no GPU needed)
LLM_PROVIDER=groq
GROQ_API_KEY=gsk_your_key_here
LLM_MODEL=llama-3.3-70b-versatile     # a valid Groq model id (not the Ollama one)

# Allow your Netlify site to call the API from the browser
CORS_ORIGINS=https://your-site.netlify.app

# If port 8080 is taken locally (e.g. Apache), pick another and tunnel that one
PORT=8080
```

Embedding/rerank can stay on the dependency-light fallback (`EMBEDDING_PROVIDER=local`,
`RERANK_PROVIDER=local`) for a no-cost run — quality is degraded and the brief says so.

## 3. Start the backend

```bash
docker compose -f infra/docker-compose.yml up -d   # Qdrant, Redis, MinIO
./run.sh                                           # the 3 services + orchestrator API
```

The orchestrator API comes up on `http://localhost:8080` (or your `PORT`).

## 4. Expose the orchestrator publicly

```bash
# ngrok (stable URL with a reserved free domain):
ngrok http 8080 --domain=your-name.ngrok-free.app

# or cloudflared (random URL, no account, no interstitial):
cloudflared tunnel --url http://localhost:8080
```

Copy the public HTTPS URL it prints.

## 5. Point the frontend at it

In Netlify → **Site config → Environment variables**:

```
VITE_API_BASE = https://your-name.ngrok-free.app
```

`VITE_API_BASE` is **build-time** — trigger a redeploy after setting/changing it.
Make sure `CORS_ORIGINS` in `infra/.env` matches your Netlify origin, then restart
the orchestrator so the new value takes effect.

## 6. Verify

```bash
curl https://your-name.ngrok-free.app/health        # 200
```

Open the Netlify site, run a query, and confirm the progress (SSE) stream updates.

---

## Notes & gotchas

- **Laptop must stay on** and the tunnel running for the demo. This is great for a
  shareable preview, not a production deployment.
- **Port 8080** is the default and may collide with a local Apache (`httpd`). Set
  `PORT` to a free port and tunnel that one.
- **ngrok free interstitial**: the frontend already sends `ngrok-skip-browser-warning`
  on `fetch`. The SSE `EventSource` can't send headers but uses `Accept: text/event-stream`,
  which normally passes — if the stream gets blocked, use `cloudflared` instead.
- **Groq model id**: when `LLM_PROVIDER=groq`, `LLM_MODEL` must be a Groq model
  (e.g. `llama-3.3-70b-versatile`), not the Ollama `qwen2.5:...` id.
- **Moving off the laptop later** (still no card): a Hugging Face Docker Space can host
  the same backend (16 GB RAM, no card, no request timeout — works with SSE).
