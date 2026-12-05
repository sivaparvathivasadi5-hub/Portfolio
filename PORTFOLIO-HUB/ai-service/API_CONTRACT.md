# AI Service API Contract

Handover contract for the Node.js backend. The frontend should call the
backend, not this service directly.

## Base URL and authentication

Set `AI_SERVICE_URL` in the backend to the deployed AI-service origin, without
a trailing slash. For local development:

```text
http://127.0.0.1:8000
```

For local PowerShell examples below, initialize the URL and read the local
service key without printing it:

```powershell
$env:AI_SERVICE_URL = 'http://127.0.0.1:8000'
$env:AI_SERVICE_KEY = (Select-String -Path .\ai-service\.env -Pattern '^SERVICE_KEY=').Line.Split('=', 2)[1]
```

Every feature route requires:

```http
x-service-key: <shared-secret>
Content-Type: application/json
```

Store the same `SERVICE_KEY` in the AI service and backend secret
configuration. Never expose it to the frontend or include it in logs. The
service-key header authenticates API requests; CORS is not authentication.

All feature endpoints return JSON. There is no file upload or streaming
endpoint in this contract.

## Standard response envelopes

Success:

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

Error:

```json
{
  "success": false,
  "data": null,
  "error": "Safe error message."
}
```

`error` is a string, not an error-code object. Use the HTTP status code to
classify failures.

## Feature endpoints

### Chat

`POST {AI_SERVICE_URL}/api/v1/chat`

Request:

```json
{
  "message": "How can I improve my portfolio?",
  "history": [
    { "role": "user", "content": "I am a frontend developer." },
    { "role": "assistant", "content": "What would you like help with?" }
  ]
}
```

`message` is required, non-empty, and at most 8,000 characters.
`history` is optional (defaults to `[]`), with at most 20 messages. Each
history message requires `role` (`user` or `assistant`) and non-empty
`content` of at most 4,000 characters.

Success response:

```json
{
  "success": true,
  "data": { "reply": "Highlight measurable results in your project descriptions." },
  "error": null
}
```

PowerShell `curl.exe` example:

```powershell
curl.exe -sS -X POST "$env:AI_SERVICE_URL/api/v1/chat" `
  -H "x-service-key: $env:AI_SERVICE_KEY" `
  -H "Content-Type: application/json" `
  --data-raw '{"message":"How can I improve my portfolio?","history":[]}'
```

### Summarize

`POST {AI_SERVICE_URL}/api/v1/summarize`

Request:

```json
{ "text": "Text to summarize goes here." }
```

`text` is required, non-empty, and at most 30,000 characters.

Success response:

```json
{
  "success": true,
  "data": { "summary": "A concise summary of the supplied text." },
  "error": null
}
```

PowerShell `curl.exe` example:

```powershell
curl.exe -sS -X POST "$env:AI_SERVICE_URL/api/v1/summarize" `
  -H "x-service-key: $env:AI_SERVICE_KEY" `
  -H "Content-Type: application/json" `
  --data-raw '{"text":"Text to summarize goes here."}'
```

### Analyze resume

`POST {AI_SERVICE_URL}/api/v1/analyze-resume`

Request:

```json
{ "resume_text": "Resume text goes here." }
```

`resume_text` is required, non-empty, and at most 50,000 characters.

Success response:

```json
{
  "success": true,
  "data": {
    "summary": "An experienced software engineer.",
    "skills": ["Python", "FastAPI"],
    "strengths": ["API development"],
    "improvement_suggestions": ["Add measurable project outcomes."]
  },
  "error": null
}
```

PowerShell `curl.exe` example:

```powershell
curl.exe -sS -X POST "$env:AI_SERVICE_URL/api/v1/analyze-resume" `
  -H "x-service-key: $env:AI_SERVICE_KEY" `
  -H "Content-Type: application/json" `
  --data-raw '{"resume_text":"Resume text goes here."}'
```

Resume text is sent to OpenAI for processing. The backend should only forward
resume data that it is permitted to share with that provider.

### Translate

`POST {AI_SERVICE_URL}/api/v1/translate`

Request:

```json
{
  "text": "Hello, how are you?",
  "target_language": "Telugu",
  "source_language": "English"
}
```

`text` is required, non-empty, and at most 20,000 characters.
`target_language` is required; `source_language` is optional. Supported
languages are `English`, `Telugu`, and `Hindi`. Language names are
case-insensitive; responses use the canonical capitalization.

Success response:

```json
{
  "success": true,
  "data": {
    "translated_text": "నమస్కారం, మీరు ఎలా ఉన్నారు?",
    "target_language": "Telugu"
  },
  "error": null
}
```

PowerShell `curl.exe` example:

```powershell
curl.exe -sS -X POST "$env:AI_SERVICE_URL/api/v1/translate" `
  -H "x-service-key: $env:AI_SERVICE_KEY" `
  -H "Content-Type: application/json" `
  --data-raw '{"text":"Hello, how are you?","target_language":"Telugu","source_language":"English"}'
```

## Status codes and error behavior

| HTTP status | Meaning | Example response error |
| --- | --- | --- |
| `400` | Browser CORS preflight from an origin outside `ALLOWED_ORIGINS` | CORS middleware response; not the feature error envelope |
| `401` | Missing or incorrect `x-service-key` | `Unauthorized.` |
| `422` | Missing field, invalid value, empty text, or text over its limit | `Invalid request.` |
| `429` | More than 60 authenticated API requests per client IP in a 60-second window | `Too many requests. Please retry later.` |
| `502` | AI provider returned empty or schema-invalid output | `AI provider returned an invalid response.` |
| `503` | AI key is missing or the provider is unavailable | `AI service is not configured.` or `AI provider is temporarily unavailable.` |
| `500` | Unexpected internal error | `Internal server error.` |
| `404` | Unknown path | `Not found.` |
| `405` | Unsupported method | `Method not allowed.` |

`429` responses include a `Retry-After` header in seconds. Rate-limit counters
are in memory, per process, and reset when a worker restarts. Do not retry
`401` or `422` automatically. Retry `429` after `Retry-After`; retry transient
`502`/`503` failures with bounded backoff in the backend.

## Public operational endpoints

These endpoints do not require `x-service-key`:

| Method | URL | Success response |
| --- | --- | --- |
| `GET` | `{AI_SERVICE_URL}/` | `{"message":"AI service is running."}` |
| `GET` | `{AI_SERVICE_URL}/health` | `{"status":"ok"}` |
| `GET` | `{AI_SERVICE_URL}/docs` | Interactive Swagger UI |
| `GET` | `{AI_SERVICE_URL}/openapi.json` | OpenAPI document |

Health checks are exempt from the API rate limit. CORS preflights are also
exempt; CORS does not replace the required service key.

## Backend integration notes

- Keep `AI_SERVICE_URL` and `SERVICE_KEY` in backend server-side configuration.
- Send `x-service-key` only from backend-to-AI-service requests.
- Use a finite backend HTTP timeout; a cold Render Free service can take about
  a minute to wake, longer than the AI service's 30-second OpenAI timeout.
- The AI service retries OpenAI requests up to two times. Avoid unbounded
  backend retries, which can multiply latency and provider usage.
- Successful identical feature requests may return a cached result for up to
  five minutes. The cache is process-local and is not durable.
