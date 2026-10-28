import React from "react";
const PawMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" focusable="false">
    <ellipse cx="12" cy="24" rx="6" ry="9" transform="rotate(-20 12 24)" />
    <ellipse cx="25" cy="13" rx="6" ry="9" transform="rotate(-7 25 13)" />
    <ellipse cx="40" cy="13" rx="6" ry="9" transform="rotate(10 40 13)" />
    <ellipse cx="53" cy="25" rx="6" ry="9" transform="rotate(24 53 25)" />
    <path d="M32 30c-6.7 0-10.3 5.6-14.5 10.1C13 45.1 14.8 54 22.2 55.4c3.1.6 6-1.2 9.8-1.2s6.7 1.8 9.8 1.2c7.4-1.4 9.2-10.3 4.7-15.3C42.3 35.6 38.7 30 32 30Z" />
  </svg>
);
export default PawMark;