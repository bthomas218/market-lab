const paths = {
  moon: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  guide: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  reset: "M3 4v6h6M3 10a9 9 0 1 1 1 7",
  controls:
    "M2 5h3m4 0h13M2 12h13m4 0h3M2 19h6m4 0h10M9 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  insight:
    "M9 18c0-4-5-4-5-10a8 8 0 0 1 16 0c0 6-5 6-5 10ZM10 22h4M8 8q0-3 3-4",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
