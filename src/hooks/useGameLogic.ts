import { useCallback, useEffect, useRef, useState } from 'react';
import type { Scores } from '../types/Scores';
import type { Team } from '../types/Team';

export const useGameLogic = (gameDurationSeconds: number) => {
  // ui state
  const [scores, setScores] = useState<Scores>({ blue: 0, orange: 0 });
  const [millisLeft, setMillisLeft] = useState<number>(gameDurationSeconds * 1000);
  const [isPaused, setIsPaused] = useState<boolean>(true); // true before start
  const [winner, setWinner] = useState<Team | null>(null);
  const [isProlongation, setIsProlongation] = useState<boolean>(false);
const [isInProgress, setIsInProgress] = useState(false);

  // refs for precise timekeeping (avoid races)
  const durationMsRef = useRef<number>(gameDurationSeconds * 1000);
  const elapsedRef = useRef<number>(0); // accumulated elapsed ms while not paused
  const lastResumeAtRef = useRef<number | null>(null); // timestamp of last resume/start
  const activeRef = useRef<boolean>(false); // game started & not ended

  // keep duration ref up to date if prop changes
  useEffect(() => {
    durationMsRef.current = gameDurationSeconds * 1000;
  }, [gameDurationSeconds]);

  // start / end
  const startGame = useCallback(() => {
    setWinner(null);
    setIsProlongation(false);
    setScores({ blue: 0, orange: 0 });
    elapsedRef.current = 0;
    lastResumeAtRef.current = Date.now();
    activeRef.current = true;
    setIsPaused(false);
    setMillisLeft(durationMsRef.current);
    setIsInProgress(true);
  }, []);

  const endGame = useCallback(() => {
    setWinner(() => (scores.blue > scores.orange ? 'blue' : scores.orange > scores.blue ? 'orange' : null));
    activeRef.current = false;
    lastResumeAtRef.current = null;
    setIsPaused(true);
    setIsInProgress(false);
  }, [scores]);

  // pause / resume (synchronous ref updates)
  const pause = useCallback(() => {
    if (!activeRef.current) return; // can't pause if not started
    if (!isPaused) {
      // going from running -> paused: accumulate elapsed and clear resume timestamp
      if (lastResumeAtRef.current != null) {
        elapsedRef.current += Date.now() - lastResumeAtRef.current;
        lastResumeAtRef.current = null;
      }
      setIsPaused(true);
    } else {
      // going from paused -> running: set resume timestamp
      lastResumeAtRef.current = Date.now();
      setIsPaused(false);
    }
  }, [isPaused]);

  // scoring: only allowed when running; freeze time when scoring (accumulate elapsed)
  const blueScores = useCallback(() => {
    if (winner || !activeRef.current || isPaused) return;
    setScores((s) => ({ ...s, blue: s.blue + 1 }));
    // freeze the clock immediately
    if (lastResumeAtRef.current != null) {
      elapsedRef.current += Date.now() - lastResumeAtRef.current;
      lastResumeAtRef.current = null;
    }
    setIsPaused(true);
  }, [winner, isPaused]);

  const orangeScores = useCallback(() => {
    if (winner || !activeRef.current || isPaused) return;
    setScores((s) => ({ ...s, orange: s.orange + 1 }));
    if (lastResumeAtRef.current != null) {
      elapsedRef.current += Date.now() - lastResumeAtRef.current;
      lastResumeAtRef.current = null;
    }
    setIsPaused(true);
  }, [winner, isPaused]);

  // interval to update millisLeft and detect end / prolongation
  useEffect(() => {
    const tickMs = 200;
    const id = setInterval(() => {
      if (!activeRef.current) return;

      const now = Date.now();
      const runningDelta = lastResumeAtRef.current ? now - lastResumeAtRef.current : 0;
      const elapsed = elapsedRef.current + runningDelta;
      const remaining = durationMsRef.current - elapsed;

      setMillisLeft(remaining);

      if (remaining < 0) {
        setIsProlongation(true);
      }

      // end game if time ran out and scores are not tied
      if (remaining <= 0 && scores.blue !== scores.orange) {
        endGame();
      }
    }, tickMs);

    return () => clearInterval(id);
    // we include scores & endGame because endGame uses scores; interval can remain stable otherwise.
  }, [scores, endGame]);

  // human-friendly minutes / seconds (absolute values; use isProlongation to show negative)
  const absMs = Math.abs(millisLeft);
  const totalSeconds = Math.floor(absMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return {
    blueScores,
    orangeScores,
    startGame,
    scores,
    winner,
    timeLeft: {
      minutes,
      seconds,
    },
    isProlongation,
    isInProgress,
    isPaused,
    pause, // toggles pause/resume
    // exposed for debugging if you want:
    _internal: {
      millisLeft,
      elapsedMs: elapsedRef.current + (lastResumeAtRef.current ? Date.now() - lastResumeAtRef.current : 0),
    },
  };
};
