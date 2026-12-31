import React from 'react';

interface MolinoLogoProps {
  size?: number;
  className?: string;
}

export function MolinoLogo({ size = 44, className = '' }: MolinoLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer emblem circle */}
      <circle cx="32" cy="32" r="30" fill="#1A1412" stroke="#D9A05B" strokeWidth="2" />
      <circle cx="32" cy="32" r="25.5" stroke="#D9A05B" strokeWidth="0.75" strokeDasharray="2 2.5" opacity="0.7" />

      {/* Wood-fired oven arch */}
      <path
        d="M17 44V31C17 22.7157 23.7157 16 32 16C40.2843 16 47 22.7157 47 31V44H17Z"
        fill="#2A1F1B"
        stroke="#D9A05B"
        strokeWidth="1.6"
      />

      {/* Stylized millstone / pizza wheel inside arch */}
      <circle cx="32" cy="32" r="9.5" fill="#B93824" stroke="#F4D3A1" strokeWidth="1.4" />
      <path d="M32 22.5V41.5M22.5 32H41.5M25.3 25.3L38.7 38.7M38.7 25.3L25.3 38.7" stroke="#F4D3A1" strokeWidth="0.9" opacity="0.85" />

      {/* Center basil & burrata dot */}
      <circle cx="32" cy="32" r="3.2" fill="#FAF6F0" />
      <path d="M32 29.8C33.4 29.8 34.4 30.8 34.4 32C33.1 32 32 31.1 32 29.8Z" fill="#35543B" />

      {/* Oven hearth base */}
      <path d="M13 44H51" stroke="#D9A05B" strokeWidth="2" strokeLinecap="round" />
      {/* Subtle Italian tricolor accent bar */}
      <rect x="22" y="47.5" width="6.5" height="2.2" rx="1.1" fill="#35543B" />
      <rect x="28.75" y="47.5" width="6.5" height="2.2" rx="1.1" fill="#FAF6F0" />
      <rect x="35.5" y="47.5" width="6.5" height="2.2" rx="1.1" fill="#B93824" />
    </svg>
  );
}
