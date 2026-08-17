"use client";

const RADII = [
  { label: "100 m", meters: 100 },
  { label: "500 m", meters: 500 },
  { label: "1 km", meters: 1000 },
  { label: "5 km", meters: 5000 },
  { label: "10 km", meters: 10000 },
];

export default function RadiusSelector({
  value,
  onChange,
}: {
  value: number;
  onChange: (meters: number) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Find jobs within"
      className="flex gap-2 overflow-x-auto no-scrollbar"
    >
      {RADII.map((r) => {
        const active = value === r.meters;
        return (
          <button
            key={r.meters}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(r.meters)}
            className="shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={
              active
                ? {
                    background: "var(--signal)",
                    borderColor: "var(--signal)",
                    color: "white",
                  }
                : {
                    background: "transparent",
                    borderColor: "var(--line)",
                    color: "var(--ink)",
                  }
            }
          >
            {r.label}
          </button>
        );
      })}
    </div>
  );
}
