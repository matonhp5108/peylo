import type { CSSProperties, JSX, SVGProps } from "react";

export type PeyloIconProps = Omit<SVGProps<SVGSVGElement>, "width" | "height"> & {
  size?: number;
  strokeWidth?: number;
};

export type PeyloIcon = (props: PeyloIconProps) => JSX.Element;

type IconName =
  | "arrow-right"
  | "award"
  | "badge-check"
  | "banknote"
  | "bar-chart"
  | "book-open"
  | "brain"
  | "building"
  | "calculator"
  | "chart"
  | "check"
  | "check-circle"
  | "chevron-right"
  | "circle-dollar"
  | "circle-user"
  | "clock"
  | "copy"
  | "crown"
  | "download"
  | "flame"
  | "gem"
  | "gift"
  | "graduation-cap"
  | "hand-coins"
  | "heart"
  | "heart-crack"
  | "home"
  | "house"
  | "landmark"
  | "link"
  | "lock"
  | "logout"
  | "medal"
  | "menu-dots"
  | "moon"
  | "node-crown"
  | "node-heart-crack"
  | "node-lock"
  | "node-play"
  | "node-star"
  | "play"
  | "receipt"
  | "search"
  | "share"
  | "smartphone"
  | "sparkles"
  | "star"
  | "sun"
  | "target"
  | "trophy"
  | "user-plus"
  | "users"
  | "volume"
  | "volume-off"
  | "wallet"
  | "x"
  | "zap";

const palette = {
  green: "#58cc02",
  greenDark: "#46a302",
  blue: "#4bb9f6",
  blueDark: "#2476b8",
  yellow: "#ffc800",
  yellowDark: "#b97810",
  red: "#ff6f7f",
  redDark: "#b84655",
  purple: "#b985ff",
  purpleDark: "#7550bd",
  teal: "#55cfc4",
  tealDark: "#1d837e",
  ink: "var(--peylo-icon-ink)",
  cream: "#fff8df",
  white: "#ffffff",
  shadow: "var(--peylo-icon-shadow)",
};

function cartoonIcon(name: IconName): PeyloIcon {
  return function Icon({
    size = 24,
    strokeWidth = 3.4,
    className,
    style,
    ...props
  }: PeyloIconProps) {
    const usesCurrentColor =
      name.startsWith("node-") || name === "check" || name === "circle-user" || name === "x";
    const mergedStyle = {
      "--peylo-icon-stroke": Math.max(strokeWidth, usesCurrentColor ? 4 : 3.2),
      ...style,
    } as CSSProperties;

    return (
      <svg
        viewBox="0 0 48 48"
        width={size}
        height={size}
        aria-hidden="true"
        focusable="false"
        className={className ? `peylo-icon ${className}` : "peylo-icon"}
        style={mergedStyle}
        {...props}
      >
        {!usesCurrentColor && (
          <g
            fill="none"
            opacity="0.28"
            stroke={palette.shadow}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="var(--peylo-icon-stroke)"
            transform="translate(0 3)"
          >
            {glyphs[name]}
          </g>
        )}
        <g
          fill="none"
          stroke={usesCurrentColor ? "currentColor" : palette.ink}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="var(--peylo-icon-stroke)"
        >
          {glyphs[name]}
        </g>
      </svg>
    );
  };
}

const glyphs: Record<IconName, JSX.Element> = {
  "arrow-right": (
    <>
      <rect x="8" y="14" width="32" height="20" rx="10" fill={palette.green} />
      <path d="M17 24h15" stroke={palette.white} strokeWidth="4.8" />
      <path d="M27 17l8 7-8 7" stroke={palette.white} strokeWidth="4.8" />
    </>
  ),
  award: (
    <>
      <path d="M16 7h16l3 15c1.3 7-3.8 14-11 14s-12.3-7-11-14z" fill={palette.purple} />
      <path d="M15 31l-3 10 9-5 3 3 3-3 9 5-3-10" fill={palette.yellow} />
      <circle cx="24" cy="22" r="8" fill={palette.white} />
      <path d="M24 15l2 4 4.5.6-3.3 3.1.8 4.4-4-2.2-4 2.2.8-4.4-3.3-3.1 4.5-.6z" fill={palette.yellow} stroke="none" />
    </>
  ),
  "badge-check": (
    <>
      <path d="M24 5l5 4 6.4.6 1.7 6.2 4 5-2.3 6 1 6.3-5.7 3.2-3.4 5.4-6.7-1.4-6.7 1.4-3.4-5.4-5.7-3.2 1-6.3-2.3-6 4-5 1.7-6.2L19 9z" fill={palette.green} />
      <path d="M16 24l5 5 11-13" stroke={palette.white} strokeWidth="4" />
    </>
  ),
  banknote: (
    <>
      <rect x="6" y="13" width="36" height="24" rx="8" fill={palette.green} />
      <circle cx="24" cy="25" r="7" fill={palette.cream} />
      <path d="M14 22h.1M34 28h.1" stroke={palette.white} strokeWidth="5" opacity="0.75" />
      <path d="M24 20v10M21 25h6" strokeWidth="3" />
      <path d="M12 18c3 0 5-1 6-3M30 35c1-3 3-4 6-4" stroke={palette.white} strokeWidth="2.8" opacity="0.7" />
    </>
  ),
  "bar-chart": (
    <>
      <rect x="9" y="25" width="8" height="13" rx="4" fill={palette.blue} />
      <rect x="20" y="16" width="8" height="22" rx="4" fill={palette.green} />
      <rect x="31" y="9" width="8" height="29" rx="4" fill={palette.yellow} />
      <path d="M8 40h32" />
      <path d="M24 21v11" stroke={palette.white} strokeWidth="3" opacity="0.75" />
    </>
  ),
  "book-open": (
    <>
      <path d="M24 13c-5-4-12-4-17-1v25c5-3 12-3 17 1 5-4 12-4 17-1V12c-5-3-12-3-17 1z" fill={palette.blue} />
      <path d="M24 13v25" />
      <path d="M12 19h7M12 25h7M29 19h7M29 25h7" stroke={palette.white} strokeWidth="4" />
      <path d="M10 13c4-2 9-1 14 2 5-3 10-4 14-2" stroke={palette.white} strokeWidth="2.8" opacity="0.85" />
    </>
  ),
  brain: (
    <>
      <path d="M18 10c-5 0-8 4-7 8-4 2-5 9-1 13-1 5 3 9 8 8 2 4 10 4 12 0 5 1 9-3 8-8 4-4 3-11-1-13 1-4-2-8-7-8-2-4-10-4-12 0z" fill={palette.purple} />
      <path d="M24 10v24M17 18c3-2 6-1 7 2M31 18c-3-2-6-1-7 2M16 29c3 2 6 1 8-1M32 29c-3 2-6 1-8-1" stroke={palette.white} strokeWidth="3.2" />
    </>
  ),
  building: (
    <>
      <rect x="10" y="16" width="28" height="24" rx="5" fill={palette.teal} />
      <path d="M9 17l4-8h22l4 8z" fill={palette.yellow} />
      <path d="M15 17v5M21 17v5M27 17v5M33 17v5" stroke={palette.white} strokeWidth="3" />
      <path d="M18 30h12M18 36h12" stroke={palette.white} strokeWidth="3.2" />
      <path d="M7 41h34" />
    </>
  ),
  calculator: (
    <>
      <rect x="12" y="7" width="24" height="34" rx="8" fill={palette.blue} />
      <rect x="17" y="12" width="14" height="8" rx="3" fill={palette.cream} />
      <path d="M18 27h.1M24 27h.1M30 27h.1M18 34h.1M24 34h.1M30 34h.1" stroke={palette.white} strokeWidth="4.8" />
      <path d="M19 16h10" stroke={palette.green} strokeWidth="2.5" />
    </>
  ),
  chart: (
    <>
      <rect x="8" y="9" width="32" height="30" rx="8" fill={palette.cream} />
      <path d="M13 31l8-8 6 5 10-13" stroke={palette.green} strokeWidth="5" />
      <circle cx="21" cy="23" r="4" fill={palette.yellow} />
      <circle cx="27" cy="28" r="4" fill={palette.red} />
    </>
  ),
  check: <path d="M10 25l9 9 19-21" strokeWidth="6" />,
  "check-circle": (
    <>
      <circle cx="24" cy="24" r="17" fill={palette.green} />
      <path d="M15 24l6 7 13-15" stroke={palette.white} strokeWidth="5.2" />
      <path d="M16 14c4-3 10-4 15-2" stroke={palette.white} strokeWidth="2.7" opacity="0.75" />
    </>
  ),
  "chevron-right": (
    <>
      <circle cx="24" cy="24" r="15" fill={palette.yellow} />
      <path d="M21 16l8 8-8 8" stroke={palette.white} strokeWidth="5" />
    </>
  ),
  "circle-dollar": (
    <>
      <circle cx="24" cy="24" r="17" fill={palette.green} />
      <path d="M24 13v22M18 19c2-4 12-4 12 1 0 6-12 2-12 8 0 5 10 5 13 1" stroke={palette.white} strokeWidth="4" />
      <path d="M16 14c4-3 10-4 15-2" stroke={palette.white} strokeWidth="2.7" opacity="0.75" />
    </>
  ),
  "circle-user": (
    <>
      <circle cx="24" cy="24" r="17" />
      <circle cx="24" cy="19" r="6" />
      <path d="M13 36c3-7 19-7 22 0" />
    </>
  ),
  clock: (
    <>
      <circle cx="24" cy="24" r="17" fill={palette.blue} />
      <path d="M24 14v10l8 5" stroke={palette.white} strokeWidth="5" />
      <path d="M16 14c4-3 10-4 15-2" stroke={palette.white} strokeWidth="2.7" opacity="0.72" />
    </>
  ),
  copy: (
    <>
      <rect x="15" y="8" width="22" height="27" rx="7" fill={palette.blue} />
      <rect x="10" y="14" width="22" height="27" rx="7" fill={palette.cream} />
      <path d="M16 22h10M16 29h8" stroke={palette.blue} strokeWidth="3.2" />
    </>
  ),
  crown: (
    <>
      <path d="M8 18l9 7 7-14 7 14 9-7-4 20H12z" fill={palette.yellow} />
      <circle cx="24" cy="11" r="3.5" fill={palette.red} />
      <circle cx="17" cy="25" r="2.3" fill={palette.white} stroke="none" />
      <circle cx="31" cy="25" r="2.3" fill={palette.white} stroke="none" />
      <path d="M16 33h16" stroke={palette.white} strokeWidth="3.5" />
    </>
  ),
  download: (
    <>
      <rect x="9" y="32" width="30" height="9" rx="4.5" fill={palette.blue} />
      <path d="M24 8v21" strokeWidth="5.2" />
      <path d="M15 22l9 9 9-9" fill={palette.green} />
      <path d="M17 36h14" stroke={palette.white} strokeWidth="3" />
    </>
  ),
  flame: (
    <>
      <path d="M27 5c3 8-5 10-1 17 2-4 6-6 10-3 3 5 2 13-3 18-5 5-13 5-18 1-6-5-7-13-3-19 3-5 9-7 8-14 3 2 5 4 7 8z" fill={palette.red} />
      <path d="M24 24c4 5 1 9-3 10 6 4 12-2 10-8-1-3-3-4-4-8-2 3-4 4-3 6z" fill={palette.yellow} />
      <path d="M17 20c2-3 5-5 5-9" stroke={palette.white} strokeWidth="2.8" opacity="0.65" />
    </>
  ),
  gem: (
    <>
      <path d="M13 8h22l7 11-18 22L6 19z" fill={palette.purple} />
      <path d="M8 19h32M18 8l-4 11 10 22 10-22-4-11" stroke={palette.white} strokeWidth="3" opacity="0.78" />
      <path d="M17 13h8" stroke={palette.white} strokeWidth="3" opacity="0.82" />
    </>
  ),
  gift: (
    <>
      <rect x="8" y="20" width="32" height="20" rx="6" fill={palette.yellow} />
      <path d="M24 20v20M8 27h32" stroke={palette.white} strokeWidth="4" />
      <path d="M24 20c-8-2-10-11-4-11 4 0 4 6 4 11zm0 0c8-2 10-11 4-11-4 0-4 6-4 11z" fill={palette.red} />
    </>
  ),
  "graduation-cap": (
    <>
      <path d="M5 19l19-9 19 9-19 10z" fill={palette.blue} />
      <path d="M14 25v8c5 5 15 5 20 0v-8" fill={palette.green} />
      <path d="M37 22v11" />
      <circle cx="37" cy="36" r="3" fill={palette.yellow} />
      <path d="M18 30h12" stroke={palette.white} strokeWidth="3" />
    </>
  ),
  "hand-coins": (
    <>
      <path d="M7 31c6-4 11-4 17-1l5 2c3 1 5 0 7-2l5-4" strokeWidth="5" />
      <path d="M9 38h18c6 0 10-2 14-8" strokeWidth="5" />
      <circle cx="27" cy="15" r="7" fill={palette.yellow} />
      <circle cx="39" cy="14" r="5" fill={palette.green} />
      <path d="M27 11v8M24 15h6" stroke={palette.white} strokeWidth="2.6" />
    </>
  ),
  heart: (
    <>
      <path d="M24 40S8 31 8 18.5C8 12 12.5 8 18 8c3 0 5 1.3 6 4 1-2.7 3-4 6-4 5.5 0 10 4 10 10.5C40 31 24 40 24 40z" fill={palette.red} />
      <path d="M16 13c2-1.6 5-1.6 7 .7" stroke={palette.white} strokeWidth="3" opacity="0.72" />
    </>
  ),
  "heart-crack": (
    <>
      <path d="M24 40S8 31 8 18.5C8 12 12.5 8 18 8c3 0 5 1.3 6 4 1-2.7 3-4 6-4 5.5 0 10 4 10 10.5C40 31 24 40 24 40z" fill={palette.red} />
      <path d="M25 12l-4 8 6 4-5 10" stroke={palette.cream} strokeWidth="4.2" />
    </>
  ),
  home: (
    <>
      <path d="M7 24L24 9l17 15" fill={palette.red} />
      <path d="M13 22v18h22V22" fill={palette.yellow} />
      <path d="M20 40V29h8v11" fill={palette.blue} />
      <circle cx="24" cy="25" r="3" fill={palette.white} stroke="none" />
    </>
  ),
  house: (
    <>
      <path d="M7 24L24 9l17 15" fill={palette.red} />
      <path d="M13 22v18h22V22" fill={palette.cream} />
      <path d="M19 31h10" stroke={palette.blue} strokeWidth="5" />
      <circle cx="24" cy="25" r="3" fill={palette.yellow} stroke="none" />
    </>
  ),
  landmark: (
    <>
      <path d="M6 18L24 8l18 10z" fill={palette.blue} />
      <path d="M12 21v14M20 21v14M28 21v14M36 21v14" strokeWidth="5" />
      <path d="M8 36h32M6 41h36" />
      <path d="M20 15h8" stroke={palette.white} strokeWidth="3" />
    </>
  ),
  link: (
    <>
      <path d="M19 30l-2 2a8 8 0 0 1-11-11l5-5a8 8 0 0 1 11 0" strokeWidth="5" />
      <path d="M29 18l2-2a8 8 0 0 1 11 11l-5 5a8 8 0 0 1-11 0" strokeWidth="5" />
      <path d="M18 30l12-12" stroke={palette.green} strokeWidth="5" />
    </>
  ),
  lock: (
    <>
      <rect x="10" y="21" width="28" height="19" rx="7" fill={palette.yellow} />
      <path d="M17 21v-5a7 7 0 0 1 14 0v5" strokeWidth="5" />
      <path d="M24 29v5" stroke={palette.white} strokeWidth="5" />
    </>
  ),
  logout: (
    <>
      <rect x="8" y="10" width="18" height="28" rx="6" fill={palette.blue} />
      <path d="M24 24h17" strokeWidth="5" />
      <path d="M33 16l8 8-8 8" fill={palette.red} />
    </>
  ),
  medal: (
    <>
      <path d="M15 6l9 13 9-13" fill={palette.blue} />
      <circle cx="24" cy="30" r="12" fill={palette.yellow} />
      <path d="M24 23l2 5 5 .5-4 3 1.2 5-4.2-2.8-4.2 2.8 1.2-5-4-3 5-.5z" fill={palette.white} />
      <path d="M19 10l5 8 5-8" stroke={palette.white} strokeWidth="3" opacity="0.8" />
    </>
  ),
  "menu-dots": (
    <>
      <circle cx="24" cy="11" r="5" fill={palette.blue} />
      <circle cx="24" cy="24" r="5" fill={palette.green} />
      <circle cx="24" cy="37" r="5" fill={palette.yellow} />
    </>
  ),
  moon: (
    <>
      <path d="M33 36c-12 3-23-7-20-19 1-5 4-9 9-11-3 12 6 22 18 19-1 5-3 9-7 11z" fill={palette.purple} />
      <path d="M30 10l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill={palette.yellow} />
      <path d="M19 17c-1 5 1 10 5 13" stroke={palette.white} strokeWidth="3" opacity="0.55" />
    </>
  ),
  "node-crown": (
    <>
      <path d="M8 18l9 7 7-14 7 14 9-7-4 20H12z" />
      <circle cx="24" cy="11" r="3" fill="currentColor" />
      <path d="M14 32h20" />
    </>
  ),
  "node-heart-crack": (
    <>
      <path d="M24 40S8 30 8 18c0-6 4-10 10-10 3 0 5 1 6 4 1-3 3-4 6-4 6 0 10 4 10 10 0 12-16 22-16 22z" />
      <path d="M25 12l-4 8 6 4-5 10" />
    </>
  ),
  "node-lock": (
    <>
      <rect x="11" y="21" width="26" height="19" rx="6" />
      <path d="M17 21v-5a7 7 0 0 1 14 0v5" />
      <path d="M24 29v4" />
    </>
  ),
  "node-play": <path d="M17 10l24 14-24 14z" fill="currentColor" />,
  "node-star": (
    <path d="M24 6l5.2 11 12 1.5-8.8 8.1 2.3 11.8L24 32.5l-10.7 5.9 2.3-11.8-8.8-8.1 12-1.5z" />
  ),
  play: (
    <>
      <circle cx="24" cy="24" r="17" fill={palette.green} />
      <path d="M19 14l17 10-17 10z" fill={palette.white} />
      <path d="M16 14c4-3 10-4 15-2" stroke={palette.white} strokeWidth="2.7" opacity="0.72" />
    </>
  ),
  receipt: (
    <>
      <path d="M13 7h22v34l-5-3-6 3-6-3-5 3z" fill={palette.yellow} />
      <path d="M18 17h12M18 24h12M18 31h8" stroke={palette.white} strokeWidth="4" />
      <path d="M18 12h12" stroke={palette.white} strokeWidth="2.5" opacity="0.7" />
    </>
  ),
  search: (
    <>
      <circle cx="21" cy="21" r="12" fill={palette.cream} />
      <path d="M31 31l9 9" strokeWidth="5" />
      <circle cx="21" cy="21" r="5" fill={palette.blue} stroke="none" />
    </>
  ),
  share: (
    <>
      <rect x="11" y="27" width="26" height="12" rx="5" fill={palette.blue} />
      <path d="M24 34V9" strokeWidth="5" />
      <path d="M15 18l9-9 9 9" fill={palette.green} />
      <path d="M17 32h14" stroke={palette.white} strokeWidth="3" />
    </>
  ),
  smartphone: (
    <>
      <rect x="14" y="5" width="20" height="38" rx="7" fill={palette.blue} />
      <rect x="18" y="12" width="12" height="17" rx="3" fill={palette.cream} />
      <path d="M21 10h6M24 36h.1" stroke={palette.white} strokeWidth="4.5" />
    </>
  ),
  sparkles: (
    <>
      <path d="M20 5l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill={palette.yellow} />
      <path d="M35 26l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill={palette.purple} />
      <path d="M17 15l3-5 3 5" stroke={palette.white} strokeWidth="2.7" opacity="0.78" />
    </>
  ),
  star: (
    <>
      <path d="M24 6l5.2 11 12 1.5-8.8 8.1 2.3 11.8L24 32.5l-10.7 5.9 2.3-11.8-8.8-8.1 12-1.5z" fill={palette.yellow} />
      <path d="M18 18l3-6M28 12l2 5" stroke={palette.white} strokeWidth="3" opacity="0.78" />
    </>
  ),
  sun: (
    <>
      <circle cx="24" cy="24" r="11" fill={palette.yellow} />
      <path d="M24 5v6M24 37v6M5 24h6M37 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4" strokeWidth="4.5" />
    </>
  ),
  target: (
    <>
      <circle cx="24" cy="24" r="17" fill={palette.green} />
      <circle cx="24" cy="24" r="11" fill={palette.cream} />
      <circle cx="24" cy="24" r="5" fill={palette.greenDark} />
      <path d="M24 9v6M24 33v6M9 24h6M33 24h6" />
    </>
  ),
  trophy: (
    <>
      <path d="M15 9h18v11c0 8-4 13-9 13s-9-5-9-13z" fill={palette.yellow} />
      <path d="M15 14H8c0 8 3 12 9 12M33 14h7c0 8-3 12-9 12" />
      <path d="M24 33v6M16 41h16" />
      <path d="M20 14h8" stroke={palette.white} strokeWidth="3" opacity="0.8" />
    </>
  ),
  "user-plus": (
    <>
      <circle cx="19" cy="17" r="8" fill={palette.blue} />
      <path d="M7 39c3-11 21-11 24 0z" fill={palette.cream} />
      <circle cx="36" cy="24" r="8" fill={palette.green} />
      <path d="M36 18v12M30 24h12" stroke={palette.white} strokeWidth="4" />
    </>
  ),
  users: (
    <>
      <circle cx="18" cy="18" r="8" fill={palette.blue} />
      <circle cx="31" cy="19" r="7" fill={palette.green} />
      <path d="M7 39c3-11 22-11 25 0z" fill={palette.cream} />
      <path d="M27 37c2-6 11-7 15 0z" fill={palette.cream} />
    </>
  ),
  volume: (
    <>
      <path d="M7 29V19h8l10-8v26l-10-8z" fill={palette.blue} />
      <path d="M31 18c3 4 3 8 0 12M36 13c6 7 6 15 0 22" strokeWidth="4.5" />
    </>
  ),
  "volume-off": (
    <>
      <path d="M7 29V19h8l10-8v26l-10-8z" fill={palette.blue} />
      <path d="M32 18l10 12M42 18L32 30" stroke={palette.red} strokeWidth="5" />
    </>
  ),
  wallet: (
    <>
      <rect x="7" y="13" width="34" height="25" rx="8" fill={palette.green} />
      <path d="M33 21h8v11h-8a5.5 5.5 0 0 1 0-11z" fill={palette.yellow} />
      <circle cx="34" cy="26.5" r="2.3" fill={palette.white} stroke="none" />
      <path d="M13 20h12" stroke={palette.white} strokeWidth="3" opacity="0.7" />
    </>
  ),
  x: (
    <>
      <path d="M14 14l20 20" />
      <path d="M34 14L14 34" />
    </>
  ),
  zap: (
    <>
      <path d="M28 5L10 28h13l-3 15 18-24H25z" fill={palette.yellow} />
    </>
  ),
};

export const ArrowRight = cartoonIcon("arrow-right");
export const Award = cartoonIcon("award");
export const BadgeCheck = cartoonIcon("badge-check");
export const Banknote = cartoonIcon("banknote");
export const BarChart3 = cartoonIcon("bar-chart");
export const BookOpen = cartoonIcon("book-open");
export const Brain = cartoonIcon("brain");
export const Building2 = cartoonIcon("building");
export const Calculator = cartoonIcon("calculator");
export const ChartNoAxesCombined = cartoonIcon("chart");
export const Check = cartoonIcon("check");
export const CheckCircle2 = cartoonIcon("check-circle");
export const ChevronRight = cartoonIcon("chevron-right");
export const CircleDollarSign = cartoonIcon("circle-dollar");
export const CircleUserRound = cartoonIcon("circle-user");
export const Clock3 = cartoonIcon("clock");
export const Copy = cartoonIcon("copy");
export const Crown = cartoonIcon("crown");
export const Download = cartoonIcon("download");
export const Flame = cartoonIcon("flame");
export const Gem = cartoonIcon("gem");
export const Gift = cartoonIcon("gift");
export const GraduationCap = cartoonIcon("graduation-cap");
export const HandCoins = cartoonIcon("hand-coins");
export const Heart = cartoonIcon("heart");
export const HeartCrack = cartoonIcon("heart-crack");
export const Home = cartoonIcon("home");
export const House = cartoonIcon("house");
export const Landmark = cartoonIcon("landmark");
export const Link2 = cartoonIcon("link");
export const LockKeyhole = cartoonIcon("lock");
export const LogOut = cartoonIcon("logout");
export const Medal = cartoonIcon("medal");
export const MoreVertical = cartoonIcon("menu-dots");
export const Moon = cartoonIcon("moon");
export const NodeCrown = cartoonIcon("node-crown");
export const NodeHeartCrack = cartoonIcon("node-heart-crack");
export const NodeLockKeyhole = cartoonIcon("node-lock");
export const NodePlay = cartoonIcon("node-play");
export const NodeStar = cartoonIcon("node-star");
export const Play = cartoonIcon("play");
export const ReceiptText = cartoonIcon("receipt");
export const Search = cartoonIcon("search");
export const Share = cartoonIcon("share");
export const Smartphone = cartoonIcon("smartphone");
export const Sparkles = cartoonIcon("sparkles");
export const Star = cartoonIcon("star");
export const Sun = cartoonIcon("sun");
export const Target = cartoonIcon("target");
export const Trophy = cartoonIcon("trophy");
export const UserPlus = cartoonIcon("user-plus");
export const Users = cartoonIcon("users");
export const Volume2 = cartoonIcon("volume");
export const VolumeX = cartoonIcon("volume-off");
export const WalletCards = cartoonIcon("wallet");
export const X = cartoonIcon("x");
export const Zap = cartoonIcon("zap");
