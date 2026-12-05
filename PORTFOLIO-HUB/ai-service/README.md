  `# Portfolio Hub AI Service

Stateless FastAPI microservice for AI features. The Node.js backend will be its
HTTP client; this service does not connect directly to the frontend or a
database.

## Requirements

- Python 3.10 or newer
- Windows PowerShell

## Set up and run

From the `PORTFOLIO-HUB` project root:

```powershell
cd .\ai-service
py -3 -m venv .venv
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (-not (Select-String -Path .env -Pattern '^SERVICE_KEY=.{32,}$' -Quiet)) {
    $serviceKey = .\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_hex(32))"
    $serviceKeyLine = "SERVICE_KEY=$($serviceKey.Trim())"
    if (Select-String -Path .env -Pattern '^SERVICE_KEY=' -Quiet) {
        $envContent = Get-Content .env | ForEach-Object {
            if ($_ -match '^SERVICE_KEY=') { $serviceKeyLine } else { $_ }
        }
        Set-Content .env -Value $envContent
    } else {
        Add-Content .env $serviceKeyLine
    }
}
.\.venv\Scripts\python.exe -m app.main
```

Open the interactive API docs at <http://127.0.0.1:8000/docs>. Stop the server
with `Ctrl+C`.

`ALLOWED_ORIGINS` is a comma-separated list of exact backend origins (the local
backend defaults to `http://localhost:5000`). Keep `SERVICE_KEY` private and
configure the same value in the backend. Set `AI_API_KEY` in `.env` to your
OpenAI API key; `OPENAI_MODEL` defaults to `gpt-4o-mini`. `/health` is public
for health checks; `/api/*` requests require the `x-service-key` header. The
root route and API docs are available for local development.

## Phase 7: tests and manual checks

From `PORTFOLIO-HUB\ai-service`, run the automated tests. All OpenAI calls are
mocked in pytest; tests do not require a key or make network requests.

```powershell
.\.venv\Scripts\python.exe -m pytest
```

For manual checks, start the service in one terminal. From `PORTFOLIO-HUB`:

```powershell
Set-Location .\ai-service
.\.venv\Scripts\python.exe -m app.main
```

In a second terminal, from `PORTFOLIO-HUB\ai-service`:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/
Invoke-RestMethod http://127.0.0.1:8000/health

$serviceKey = (Select-String -Path .env -Pattern '^SERVICE_KEY=').Line.Split('=', 2)[1]
$headers = @{ 'x-service-key' = $serviceKey }
$validBody = @{ text = 'Text to summarize.' } | ConvertTo-Json
Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/summarize' -Method Post -Headers $headers -ContentType 'application/json' -Body $validBody

$invalidBody = @{ text = ' ' } | ConvertTo-Json
try {
    Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/summarize' -Method Post -Headers $headers -ContentType 'application/json' -Body $invalidBody
} catch {
    Write-Output "Invalid-input HTTP status: $([int]$_.Exception.Response.StatusCode)"
}

try {
    Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/chat' -Method Post -ContentType 'application/json' -Body '{"message":"Hello"}'
} catch {
    Write-Output "Missing-key HTTP status: $([int]$_.Exception.Response.StatusCode)"
}
```

Expected manual results: root and health return JSON, valid AI requests return
the standard success envelope (requires a valid OpenAI key), invalid text
returns HTTP 422, and a missing service key returns HTTP 401. Provider outage
handling is simulated by a mocked connection error in pytest; no external
failure is needed for testing.

The root endpoint returns:

```json
{
  "message": "AI service is running."
}
```

The health endpoint returns:

```json
{
  "status": "ok"
}
```

## Docker

From `PORTFOLIO-HUB\ai-service` in PowerShell:

```powershell
docker build -t portfolio-hub-ai-service .
docker run --rm -p 8000:8000 --env-file .env portfolio-hub-ai-service
```

The image runs as a non-root user and excludes `.env`, tests, and local
development files. Open <http://127.0.0.1:8000/docs> or check
<http://127.0.0.1:8000/health>. `SERVICE_KEY` must be configured in `.env`
before the container starts.

## Deploy the AI service to Render

The repository Blueprint at `render.yaml` adds a separate Python web service
with root directory `ai-service`, build command `pip install -r
requirements.txt`, start command `uvicorn app.main:app --host 0.0.0.0 --port
$PORT`, and health check `/health`. Render supplies `PORT`.

For a manual Render service, choose **Web Service**, set the root directory to
`ai-service`, runtime to Python, then use those same build and start commands.
Set these service environment variables in Render:

- `AI_API_KEY` — OpenAI API key; secret.
- `SERVICE_KEY` — secret shared with the Node backend; use the same value on
  both services.
- `ALLOWED_ORIGINS` — exact backend origin, without a path.
- `OPENAI_MODEL` — optional; defaults to `gpt-4o-mini`.
- `PORT` — supplied by Render; do not hardcode it.

Render's Free web services spin down after 15 minutes without inbound traffic.
Waking a sleeping service can take about a minute, so the first backend request
after idle may be slow or time out. Free instances are intended for testing
and hobby projects, not production; use an appropriate paid instance if
consistent availability and latency are required. The in-memory rate limit
and response cache reset when the service restarts or spins down.

## AI feature APIs

All feature routes are under `/api/v1` and require `x-service-key`. Each
successful response uses `{ "success": true, "data": {}, "error": null }`.
These routes use OpenAI and return responses validated against their Pydantic
schemas. Request content, including resume text, is sent to OpenAI for
processing; avoid sending content you are not permitted to share with that
provider. Successful responses are cached in memory for up to five minutes
(maximum 128 entries); cache keys contain only a SHA-256 digest of the request.
Inputs must be non-empty: chat messages are limited to 8,000 characters, chat
history to 20 messages of up to 4,000 characters each, summaries to 30,000
characters, resumes to 50,000 characters, and translations to 20,000
characters. Translations currently support English, Telugu, and Hindi
(case-insensitive names).

Feature API errors use the same envelope with `success: false`, `data: null`,
and a safe error message. Requests are limited to 60 per client IP per minute;
health checks and CORS preflights are exempt. OpenAI calls have a 30-second
timeout and up to two SDK retries. The rate limiter is process-local, so each
worker maintains its own limit.

- `POST /api/v1/chat` — `{ "message": "...", "history": [] }`
- `POST /api/v1/summarize` — `{ "text": "..." }`
- `POST /api/v1/analyze-resume` — `{ "resume_text": "..." }`
- `POST /api/v1/translate` — `{ "text": "...", "target_language": "Telugu" }`

