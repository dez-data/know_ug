export type IconName =
  | "bird"
  | "mic"
  | "send"
  | "down"
  | "right"
  | "check"
  | "speaker"
  | "menu"
  | "close";

type IconProps = {
  name: IconName;
  size?: number;
};

export function Icon({ name, size = 24 }: IconProps) {
  const common = {
    "aria-hidden": true as const,
    fill: "none",
    focusable: false as const,
    height: size,
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 1.8,
    viewBox: "0 0 24 24",
    width: size,
  };

  switch (name) {
    case "bird":
      return (
        <svg {...common}>
          <path
            d="M8.25 7.08V4.959C8.25 2.261 10.407.013 13.101 0c2.229-.011 4.181 1.49 4.743 3.646L20.25 5.25 18 6.75V9c0 4.971-4.029 9-9 9H.75a.75.75 0 0 1-.585-1.219L8.25 7.08Z"
            transform="translate(1.5 2.25)"
          />
          <circle cx="16.875" cy="6.375" r="1.125" fill="currentColor" stroke="none" />
          <path d="m6.625 12 6.875 8.25" />
        </svg>
      );
    case "mic":
      return (
        <svg {...common}>
          <rect x="9" y="3" width="6" height="12" rx="3" />
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3m-4 0h8" />
        </svg>
      );
    case "send":
      return (
        <svg {...common}>
          <path d="M12 19V5m-6 6 6-6 6 6" />
        </svg>
      );
    case "down":
      return (
        <svg {...common}>
          <path d="M12 4v15m-6-6 6 6 6-6" />
        </svg>
      );
    case "right":
      return (
        <svg {...common}>
          <path d="M4 12h16m-7-7 7 7-7 7" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path d="m5 12 4.5 4.5L19 7" />
        </svg>
      );
    case "speaker":
      return (
        <svg {...common}>
          <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
          <path d="M17 9a5 5 0 0 1 0 6m2.5-8.5a8.5 8.5 0 0 1 0 11" />
        </svg>
      );
    case "menu":
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    case "close":
      return (
        <svg {...common}>
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      );
  }
}
