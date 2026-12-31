# Model Configuration

SDialog supports provider-prefixed model names:

- `openai:gpt-4.1` (`OPENAI_API_KEY`)
- `anthropic:claude-3-5-sonnet-20241022` (`ANTHROPIC_API_KEY`)
- `google:gemini-2.5-flash` (`GOOGLE_API_KEY`)
- `azure:...` (`AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_ENDPOINT`)
- `amazon:...` (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`)
- `ollama:qwen3:14b` (`OLLAMA_HOST`)

Configure these values via server-side environment variables listed in `.env.example`.
