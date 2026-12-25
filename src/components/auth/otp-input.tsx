"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

/**
 * 5-box verification code input — Figma "Verification Input" (node
 * 68:8596, part of the OTP step frames). Each box is an 80x64 pill-radius
 * field; typing a digit auto-advances, backspace on empty steps back, and
 * pasting a full code fills every box at once.
 */
export interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  disabled?: boolean;
}

export function OtpInput({ length = 5, value, onChange, error, disabled }: OtpInputProps) {
  const refs = React.useRef<(HTMLInputElement | null)[]>([]);
  const digits = React.useMemo(() => {
    const arr = value.split("").slice(0, length);
    while (arr.length < length) arr.push("");
    return arr;
  }, [value, length]);

  function setDigitAt(index: number, char: string) {
    const next = digits.slice();
    next[index] = char;
    onChange(next.join(""));
  }

  function handleChange(index: number, raw: string) {
    const digit = raw.replace(/\D/g, "").slice(-1);
    setDigitAt(index, digit);
    if (digit && index < length - 1) refs.current[index + 1]?.focus();
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
      setDigitAt(index - 1, "");
    } else if (e.key === "ArrowLeft" && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      refs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted.padEnd(length, "").slice(0, length));
    const focusIndex = Math.min(pasted.length, length - 1);
    refs.current[focusIndex]?.focus();
  }

  return (
    <div className="flex items-center justify-center gap-4">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={1}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          className={cn(
            "flex h-16 w-20 items-center justify-center rounded-[var(--radius-full)] border bg-white text-center text-[length:var(--text-display-xs,24px)] font-medium text-[var(--color-neutral-900)] shadow-[0px_1px_2px_0px_rgba(228,229,231,0.24)] outline-none transition-shadow",
            error
              ? "border-[var(--color-error-300)] shadow-focus-error"
              : "border-[var(--color-border-default)] focus:border-[var(--color-brand-500)] focus:shadow-focus-brand"
          )}
        />
      ))}
    </div>
  );
}
