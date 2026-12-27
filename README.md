# Train Anywhere

Next.js (UI) + Python FastAPI (workout generator).

## Setup
    npx create-next-app@latest gym --ts --tailwind --app --no-src-dir --eslint --use-npm

Place the files:

    gym/next.config.ts        (replace)
    gym/app/page.tsx          (replace)
    gym/app/layout.tsx        (replace)
    gym/app/globals.css       (replace)
    gym/app/Session.tsx       (new)
    gym/api/main.py           (new)
    gym/api/jimmy.py          (new)
    gym/api/requirements.txt  (new)

## Run (two terminals, from gym/)
    cd api && python -m venv .venv && source .venv/bin/activate
    pip install -r requirements.txt && uvicorn main:app --reload --port 8000

    npm run dev

Open http://localhost:3000. On Windows, activate with `.venv\Scripts\activate`.
In production, host the API separately and set API_URL before building the Next.js app.

## Jimmy
Uses the unofficial chatjimmy.ai API (no key, no uptime promise). Ask Taalas before launching on it.
The goal text is sent to their server.