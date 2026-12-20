import { getSvgPath } from "figma-squircle";
import { useLayoutEffect, useState, useRef } from "react";
// Measure once per size change so the smoothing stays constant at every width.
export function Surface({ radius = 26 }: { radius?: number }) {
  const el = useRef<SVGSVGElement>(null);
  const [d, setD] = useState("");
  useLayoutEffect(() => {
    const svg = el.current!;
    const measure = () => {
      const width = svg.clientWidth,
        height = svg.clientHeight;
      if (width && height)
        setD(
          getSvgPath({
            width: width - 1,
            height: height - 1,
            cornerRadius: radius,
            cornerSmoothing: 0.78,
            preserveSmoothing: true,
          }),
        );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    measure();
    return () => observer.disconnect();
  }, [radius]);
  return (
    <svg
      ref={el}
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full drop-shadow-[0_2px_5px_rgba(0,0,0,0.03)]"
    >
      <path
        transform="translate(.5 .5)"
        fill="var(--paper)"
        stroke="var(--border)"
        d={d}
      />
    </svg>
  );
}
