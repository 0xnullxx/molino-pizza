import React from 'react';

interface MolinoLogoProps {
  size?: number;
  className?: string;
}

export function MolinoLogo({ size = 40, className = '' }: MolinoLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Obsidian luxury medallion */}
      <circle cx="40" cy="40" r="38" fill="#141210" />
      <circle cx="40" cy="40" r="36.5" stroke="#C9AB78" strokeWidth="1.2" />
      <circle cx="40" cy="40" r="32.5" stroke="#C9AB78" strokeWidth="0.6" opacity="0.55" />

      {/* Subtle top star / crown diamond */}
      <path d="M40 13L41.8 16.2L45 18L41.8 19.8L40 23L38.2 19.8L35 18L38.2 16.2L40 13Z" fill="#C9AB78" />

      {/* Minimalist Roman oven arch framing the monogram */}
      <path
        d="M21 55V38C21 27.5066 29.5066 19 40 19C50.4934 19 59 27.5066 59 38V55"
        stroke="#C9AB78"
        strokeWidth="0.9"
        opacity="0.45"
      />

      {/* High-contrast luxury serif "M" monogram */}
      <path
        d="M24.5 53V31.5H27.8L40 46.8L52.2 31.5H55.5V53H52V36.8L40.6 51.2H39.4L28 36.8V53H24.5Z"
        fill="#FBF9F6"
      />
      {/* Refined serif feet */}
      <path d="M22.5 53H29.8M50.2 53H57.5M22.5 31.5H28.5M51.5 31.5H57.5" stroke="#FBF9F6" strokeWidth="1.1" />

      {/* Delicate architectural base hairline + XVII accent */}
      <line x1="22" y1="59.5" x2="58" y2="59.5" stroke="#C9AB78" strokeWidth="0.9" opacity="0.8" />
      <circle cx="40" cy="64.5" r="1.4" fill="#C9AB78" />
    </svg>
  );
}
