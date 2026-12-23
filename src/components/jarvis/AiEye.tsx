import { useId } from "react";

import { cn } from "@/lib/utils";

export type AiEyeState = "idle" | "thinking" | "listening" | "speaking" | "error";

interface AiEyeProps {
  /** Must mirror the real assistant state. Pass "listening" only while the microphone is truly active. */
  state?: AiEyeState;
  /** Accessible name; omit for decorative use (logo). */
  label?: string;
  className?: string;
}

/**
 * Layered holographic AI eye. Pure SVG + CSS, so it renders on every device and
 * serves as the fallback if a 3D version is added later.
 */
export function AiEye({ state = "idle", label, className }: AiEyeProps) {
  const id = useId();
  const irisId = `${id}-iris`;
  const pupilId = `${id}-pupil`;

  return (
    <svg
      viewBox="0 0 200 200"
      data-state={state}
      className={cn("ai-eye", className)}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <defs>
        <radialGradient id={irisId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--eye-color)" stopOpacity="0.95" />
          <stop offset="55%" stopColor="var(--eye-accent)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--eye-accent)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={pupilId} cx="42%" cy="40%" r="60%">
          <stop offset="0%" stopColor="var(--eye-color)" stopOpacity="0.5" />
          <stop offset="60%" stopColor="var(--background)" stopOpacity="1" />
        </radialGradient>
      </defs>

      {/* Listening pulse (animated only in the listening state) */}
      <circle className="eye-ring eye-wave" cx="100" cy="100" r="94" fill="none" stroke="currentColor" strokeWidth="1.5" />

      {/* Outer calibration ticks */}
      <circle
        className="eye-ring eye-spin"
        cx="100"
        cy="100"
        r="92"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="5"
        strokeDasharray="1 7.03"
      />
      <circle cx="100" cy="100" r="84" fill="none" stroke="var(--silver)" strokeOpacity="0.18" strokeWidth="0.75" />

      {/* Segmented arcs */}
      <circle
        className="eye-ring eye-spin-rev"
        cx="100"
        cy="100"
        r="76"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="92 27.4 40 27.4 132 27.4 60 71"
      />
      <circle
        className="eye-ring eye-spin-fast"
        cx="100"
        cy="100"
        r="66"
        fill="none"
        stroke="var(--eye-accent)"
        strokeWidth="6"
        strokeOpacity="0.55"
        strokeDasharray="58 149.3"
      />
      <circle cx="100" cy="100" r="58" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="0.75" />

      {/* Iris */}
      <g className="eye-ring eye-core">
        <circle cx="100" cy="100" r="50" fill={`url(#${irisId})`} />
        <circle
          cx="100"
          cy="100"
          r="37"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.7"
          strokeWidth="18"
          strokeDasharray="1.2 4.61"
        />
        <circle cx="100" cy="100" r="47" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="24" fill={`url(#${pupilId})`} stroke="currentColor" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="9" fill="currentColor" />
        <circle cx="92" cy="91" r="3" fill="var(--foreground)" fillOpacity="0.85" />
      </g>

      {/* Crosshair marks */}
      <g stroke="var(--silver)" strokeOpacity="0.5" strokeWidth="1">
        <line x1="100" y1="2" x2="100" y2="12" />
        <line x1="100" y1="188" x2="100" y2="198" />
        <line x1="2" y1="100" x2="12" y2="100" />
        <line x1="188" y1="100" x2="198" y2="100" />
      </g>
    </svg>
  );
}
