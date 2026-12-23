import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { playTimerChime } from "@/lib/sound";
import {
  createStudySession,
  updateStudySession,
  useStudyData,
} from "@/lib/study-store";
import type { StudySessionRow, StudyStage } from "@/lib/supabase";

export interface ActiveTimer {
  id: string;
  subject_id: string | null;
  stage: StudyStage;
  planned_seconds: number;
  stretch_started_at: number | null;
  accumulated_seconds: number;
  break_started_at: number | null;
  break_seconds: number;
  mode: "focus" | "paused" | "break";
  notes: string;
}

const STORAGE_KEY = "jarvis.focus.timer";

function load(): ActiveTimer | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ActiveTimer) : null;
  } catch {
    return null;
  }
}

function save(timer: ActiveTimer | null) {
  if (typeof window === "undefined") return;
  try {
    if (timer) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(timer));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage can be blocked
  }
}

function currentElapsed(timer: ActiveTimer): number {
  if (timer.mode !== "focus" || !timer.stretch_started_at) return timer.accumulated_seconds;
  return (
    timer.accumulated_seconds + Math.max(0, Math.floor((Date.now() - timer.stretch_started_at) / 1000))
  );
}

function currentBreakElapsed(timer: ActiveTimer): number {
  if (timer.mode !== "break" || !timer.break_started_at) return timer.break_seconds;
  return timer.break_seconds + Math.max(0, Math.floor((Date.now() - timer.break_started_at) / 1000));
}

export function useFocusTimer() {
  const { settings } = useStudyData();
  const [timer, setTimer] = useState<ActiveTimer | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [breakElapsed, setBreakElapsed] = useState(0);
  const chimePlayedRef = useRef<string | null>(null);

  useEffect(() => {
    const restored = load();
    if (restored) {
      setTimer(restored);
      setElapsed(currentElapsed(restored));
      setBreakElapsed(currentBreakElapsed(restored));
    }
  }, []);

  useEffect(() => {
    if (!timer) return;
    const interval = window.setInterval(() => {
      const nextElapsed = currentElapsed(timer);
      setElapsed(nextElapsed);
      setBreakElapsed(currentBreakElapsed(timer));
      if (
        timer.mode === "focus" &&
        nextElapsed >= timer.planned_seconds &&
        chimePlayedRef.current !== timer.id
      ) {
        chimePlayedRef.current = timer.id;
        if (settings.sound_enabled) playTimerChime();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timer, settings.sound_enabled]);

  const persist = useCallback((next: ActiveTimer | null) => {
    setTimer(next);
    save(next);
    if (next) {
      setElapsed(currentElapsed(next));
      setBreakElapsed(currentBreakElapsed(next));
    } else {
      setElapsed(0);
      setBreakElapsed(0);
    }
  }, []);

  const start = useCallback(
    async (subjectId: string | null, stage: StudyStage, plannedSeconds: number) => {
      chimePlayedRef.current = null;
      const row = await createStudySession({
        subject_id: subjectId,
        stage,
        planned_seconds: plannedSeconds,
      });
      persist({
        id: row.id,
        subject_id: row.subject_id,
        stage: row.stage,
        planned_seconds: row.planned_seconds,
        stretch_started_at: Date.now(),
        accumulated_seconds: 0,
        break_started_at: null,
        break_seconds: 0,
        mode: "focus",
        notes: "",
      });
      return row;
    },
    [persist],
  );

  const pause = useCallback(async () => {
    if (!timer || timer.mode !== "focus") return;
    const nextAccumulated = currentElapsed(timer);
    const next: ActiveTimer = {
      ...timer,
      mode: "paused",
      stretch_started_at: null,
      break_started_at: null,
      accumulated_seconds: nextAccumulated,
    };
    persist(next);
    await updateStudySession(next.id, {
      actual_seconds: nextAccumulated,
      break_seconds: next.break_seconds,
    });
  }, [timer, persist]);

  const resume = useCallback(() => {
    if (!timer || timer.mode === "focus") return;
    const nextBreak = currentBreakElapsed(timer);
    const next: ActiveTimer = {
      ...timer,
      mode: "focus",
      stretch_started_at: Date.now(),
      break_started_at: null,
      break_seconds: nextBreak,
    };
    persist(next);
  }, [timer, persist]);

  const startBreak = useCallback(async () => {
    if (!timer || timer.mode === "break") return;
    const nextAccumulated = currentElapsed(timer);
    const next: ActiveTimer = {
      ...timer,
      mode: "break",
      stretch_started_at: null,
      break_started_at: Date.now(),
      accumulated_seconds: nextAccumulated,
    };
    persist(next);
    await updateStudySession(next.id, {
      actual_seconds: nextAccumulated,
      break_seconds: next.break_seconds,
    });
  }, [timer, persist]);

  const end = useCallback(async (): Promise<StudySessionRow | null> => {
    if (!timer) return null;
    const actual = currentElapsed(timer);
    const totalBreak = currentBreakElapsed(timer);
    const completedAt = new Date().toISOString();
    const saved = await updateStudySession(timer.id, {
      ended_at: completedAt,
      actual_seconds: actual,
      break_seconds: totalBreak,
      notes: timer.notes,
      status: "completed",
    });
    persist(null);
    return saved;
  }, [timer, persist]);

  const abandon = useCallback(async () => {
    await end();
  }, [end]);

  const updateNotes = useCallback(
    async (notes: string) => {
      if (!timer) return;
      const next = { ...timer, notes };
      persist(next);
      await updateStudySession(timer.id, { notes });
    },
    [timer, persist],
  );

  return useMemo(
    () => ({
      timer,
      elapsed,
      breakElapsed,
      start,
      pause,
      resume,
      startBreak,
      end,
      abandon,
      updateNotes,
    }),
    [timer, elapsed, breakElapsed, start, pause, resume, startBreak, end, abandon, updateNotes],
  );
}
