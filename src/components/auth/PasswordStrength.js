"use client";

import { evaluatePasswordStrength } from "@/lib/auth/passwordStrength";

const COLORS = [
  "bg-red-500",
  "bg-orange-500",
  "bg-amber-500",
  "bg-lime-500",
  "bg-emerald-500",
];

export default function PasswordStrength({ password }) {
  const { score, label, checks } = evaluatePasswordStrength(password || "");
  const hasValue = Boolean(password);

  return (
    <div className="mt-2 space-y-2" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1">
          {[0, 1, 2, 3, 4].map((index) => (
            <span
              key={index}
              className={`h-1.5 flex-1 rounded-full ${
                hasValue && index <= score ? COLORS[score] : "bg-slate-200"
              }`}
            />
          ))}
        </div>
        {hasValue ? (
          <span className="text-xs font-semibold text-slate-600">{label}</span>
        ) : null}
      </div>
      {hasValue ? (
        <ul className="grid gap-1 text-xs text-slate-600 sm:grid-cols-2">
          <li className={checks.length ? "text-emerald-700" : ""}>
            At least 8 characters
          </li>
          <li className={checks.uppercase ? "text-emerald-700" : ""}>
            One uppercase letter
          </li>
          <li className={checks.lowercase ? "text-emerald-700" : ""}>
            One lowercase letter
          </li>
          <li className={checks.number ? "text-emerald-700" : ""}>One number</li>
          <li className={checks.special ? "text-emerald-700" : ""}>
            One special character
          </li>
        </ul>
      ) : null}
    </div>
  );
}
