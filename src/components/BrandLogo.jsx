"use client";

export default function BrandLogo({ size = 36 }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-xl bg-gradient-to-br from-[#1B4332] to-[#2D6A4F] text-[#FFFDF9] flex items-center justify-center shadow-sm shrink-0 border border-[#1B4332]/20"
    >
      <svg
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.56)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M4 20V7.5C4 6.67 4.67 6 5.5 6H11.5C12.33 6 13 6.67 13 7.5V20"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 11H18.5C19.33 11 20 11.67 20 12.5V20"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M2.5 20H21.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M7.5 10H9.5M7.5 14H9.5M16 15H17" stroke="#B7E4C7" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}
