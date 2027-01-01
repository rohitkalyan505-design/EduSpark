/**
 * Reusable EduSpark brand mark: clean white open-book outline inside a
 * deep navy rounded square with a subtle indigo accent, paired with the EduSpark wordmark.
 */
export default function EduSparkLogo({
  size = "md",
  subtitle = null,
  className = "",
}) {
  const iconBoxClasses =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
      ? "h-10 w-10 rounded-xl"
      : "h-9 w-9 rounded-xl";

  const svgSizeClasses =
    size === "sm" ? "h-4 w-4" : size === "lg" ? "h-5 w-5" : "h-[19px] w-[19px]";
  const svgPixelSize = size === "sm" ? 16 : size === "lg" ? 20 : 19;

  const wordmarkClasses =
    size === "sm"
      ? "text-base font-semibold tracking-tight text-primary"
      : size === "lg"
      ? "text-xl font-semibold tracking-tight text-primary"
      : "text-lg font-semibold tracking-tight text-primary";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        aria-hidden="true"
        className={`relative flex shrink-0 items-center justify-center bg-primary text-white shadow-xs ring-1 ring-indigo-brand/30 ${iconBoxClasses}`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={svgPixelSize}
          height={svgPixelSize}
          viewBox="0 0 24 24"
          fill="none"
          className={svgSizeClasses}
        >
          <path
            d="M3.2 6.8A2.3 2.3 0 0 1 5.5 4.5h4.7a2.4 2.4 0 0 1 1.8.9 2.4 2.4 0 0 1 1.8-.9h4.7a2.3 2.3 0 0 1 2.3 2.3v10.5a.9.9 0 0 1-1 .9c-1.9-.3-4.6-.3-6.6.7a2.2 2.2 0 0 0-1.2 1.1 2.2 2.2 0 0 0-1.2-1.1c-2-.9-4.7-1-6.6-.7a.9.9 0 0 1-1-.9V6.8Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 5.4V19.6"
            stroke="#EDEBFF"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="12" cy="4.2" r="1.15" fill="#7465DC" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className={wordmarkClasses}>EduSpark</span>
        {subtitle ? (
          <span className="mt-0.5 text-[11px] font-medium text-indigo-brand">
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}
