import { useId } from "react"

export const APP_NAME = "Eco"

export function BrandMark({ size = 28 }: { size?: number }) {
  // useId gera caracteres como «» que não são seguros dentro de url(#...).
  const gradientId = `mark-${useId().replace(/[^\w-]/g, "")}`
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C9B8FF" />
          <stop offset="0.55" stopColor="#7B5CFF" />
          <stop offset="1" stopColor="#FF6FA0" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      <circle cx="11" cy="16" r="2.6" fill="#07050C" />
      <g fill="none" stroke="#07050C" strokeWidth="2.2" strokeLinecap="round">
        <path d="M15.4 11.6a6.2 6.2 0 0 1 0 8.8" />
        <path d="M19.4 8.1a11 11 0 0 1 0 15.8" />
      </g>
    </svg>
  )
}

export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark />
      <span className="text-[17px] font-[640] tracking-[-0.03em]">
        {APP_NAME}
      </span>
    </div>
  )
}
