"""Client for chatjimmy.ai. Unofficial, undocumented API: it can change at any time."""
import json
import os
import re

import httpx

URL = os.getenv("JIMMY_URL", "https://chatjimmy.ai")


def ask(system: str, prompt: str) -> str:
    res = httpx.post(
        f"{URL}/api/chat",
        json={
            "messages": [{"role": "user", "content": prompt}],
            "chatOptions": {"selectedModel": "llama3.1-8B", "systemPrompt": system, "topK": 8},
            "attachment": None,
        },
        timeout=10,
    )
    res.raise_for_status()
    # The reply ends with a <|stats|>{...}<|/stats|> block.
    return res.text.split("<|stats|>")[0].strip()


def pick(names: list[str], goal: str, focus: str, count: int) -> tuple[list[str], str]:
    """Return (exercise names, coaching tip). Raises if the reply is unusable."""
    reply = ask(
        'You are a gym coach. Reply with JSON only: {"exercises": ["name"], "tip": "one sentence"}. '
        "Use only names from the allowed list, spelled exactly.",
        f"Allowed: {json.dumps(names)}\nFocus: {focus}\nGoal: {goal or 'general fitness'}\n"
        f"Pick exactly {count} exercises.",
    )
    data = json.loads(re.search(r"\{.*\}", reply, re.S).group(0))
    chosen = list(dict.fromkeys(n for n in data["exercises"] if n in names))[:count]
    if len(chosen) < count:
        raise ValueError("too few valid exercises")
    return chosen, str(data.get("tip", ""))[:200]
