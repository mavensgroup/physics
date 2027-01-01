const PATHS = {
  play: "M8 5.5v13l10.5-6.5z",
  pause: "M8.5 5.5v13M15.5 5.5v13",
  stepForward: "M6 5.5v13l9-6.5zM18.5 5.5v13",
  reset: "M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4.2h4.2",
  expand: "M4.5 9.5v-5h5M19.5 14.5v5h-5M14.5 4.5h5v5M9.5 19.5h-5v-5",
  collapse: "M9.5 4.5v5h-5M14.5 19.5v-5h5M19.5 9.5h-5v-5M4.5 14.5h5v5",
  chevronDown: "M7 10l5 5 5-5",
  chevronLeft: "M14 7l-5 5 5 5",
  chevronRight: "M10 7l5 5-5 5",
  arrowLeft: "M19 12H5.5M11.5 6l-6 6 6 6",
  external: "M8 16L16.5 7.5M9.5 7.5h7v7",
  download: "M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14",
  check: "M5.5 12.5l4.2 4.2 8.8-9.4",
  people: "M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11zM3 19c0-3 2.6-5 6-5s6 2 6 5M16 4.9a3.2 3.2 0 0 1 0 5.9M17.5 14.3c2.1.6 3.5 2.3 3.5 4.7",
  webPage: "M4 5h16v14H4zM4 9h16M6.7 7v.01M9 7v.01M7.5 12.5h9M7.5 15.5h6",
  pdf: "M14.5 2H4v20h16V7.5zM14.5 2v5.5H20M7 18.5v-6h1.4a1.7 1.7 0 0 1 0 3.4H7M11.2 12.5v6h.6a2.2 2.2 0 0 0 2.2-2.2v-1.6a2.2 2.2 0 0 0-2.2-2.2zM16.2 18.5v-6h2M16.2 15.5h1.6",
  orbit: "M19.4 9A8 8 0 1 1 15 4.6M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M16.2 6.3a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0",
  sliders: "M4 8h9M17 8h3M4 16h3M11 16h9M13 8a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 16a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  pencil: "M5 19l1-4L16.5 4.5l3 3L9 18zM14 7l3 3",
  moon: "M20 13.5A8 8 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5z",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v1.5M12 19.5V21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M3 12h1.5M19.5 12H21M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  const solid = name === "play" || name === "stepForward";
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill={solid ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={name === "pause" ? 3 : name === "pdf" ? 1.2 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
