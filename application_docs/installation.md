# Installation

## Node.js Studio (Google AI Studio & Local)

```bash
npm install
npm run build
npm run dev
```

## Optional Python Integration Service

Requires Python >= 3.9 and `pip`:

```bash
python3 -m pip install -r python_service/requirements.txt
cd python_service
uvicorn app:app --host 0.0.0.0 --port 8000
```

> Note: Google AI Studio's default container runs Node.js 22 without `pip3` in `$PATH`. Deploy `python_service/` separately (see `deployment/Dockerfile.python`) to enable live SDialog execution against a remote `PYTHON_SERVICE_URL`.
