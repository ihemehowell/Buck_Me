import { useEffect, useRef, useState } from "react";

// Counts against the clock, so it stays accurate when the tab is in the background.
export function useCountdown(onDone: () => void) {
  const [left, setLeft] = useState(0);
  // Each start or resume gets a new id, so back-to-back timers restart the interval.
  const [runId, setRunId] = useState(0);
  const [running, setRunning] = useState(false);
  const end = useRef(0);
  const remaining = useRef(0);
  const done = useRef(onDone);

  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const ms = end.current - Date.now();
      if (ms > 0) return setLeft(Math.ceil(ms / 1000));
      clearInterval(id);
      setLeft(0);
      setRunning(false);
      done.current();
    }, 100);
    return () => clearInterval(id);
  }, [running, runId]);

  return {
    left,
    running,
    start(seconds: number) {
      end.current = Date.now() + seconds * 1000;
      setLeft(seconds);
      setRunId((n) => n + 1);
      setRunning(true);
    },
    pause() {
      remaining.current = Math.max(0, end.current - Date.now());
      setRunning(false);
    },
    resume() {
      end.current = Date.now() + remaining.current;
      setRunning(true);
    },
    add(seconds: number) {
      end.current += seconds * 1000;
      remaining.current += seconds * 1000;
      setLeft((l) => l + seconds);
    },
    stop() {
      setRunning(false);
    },
  };
}
