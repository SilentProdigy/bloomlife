import { useEffect, useRef } from "react";
// A short original, procedural Lottie burst when a quest crosses its target.
export function Petals() {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let dispose = () => {},
      active = true;
    import("lottie-web/build/player/lottie_light").then(
      ({ default: lottie }) => {
        if (!active || !container.current) return;
        const layers = Array.from({ length: 16 }, (_, i) => {
          const a = (i * Math.PI) / 8,
            r = 96 + (i % 3) * 24;
          return {
            ty: 4,
            ind: i + 1,
            ip: 0,
            op: 36,
            st: 0,
            sr: 1,
            ks: {
              o: {
                a: 1,
                k: [
                  { t: 0, s: [100], h: 1 },
                  { t: 17, s: [100], i: { x: 0.6, y: 1 }, o: { x: 0.4, y: 0 } },
                  { t: 33, s: [0] },
                ],
              },
              p: {
                a: 1,
                k: [
                  {
                    t: 0,
                    s: [160, 160, 0],
                    i: { x: 0.25, y: 1 },
                    o: { x: 0.2, y: 0.6 },
                  },
                  {
                    t: 35,
                    s: [160 + Math.cos(a) * r, 160 + Math.sin(a) * r, 0],
                  },
                ],
              },
              a: { a: 0, k: [0, 0, 0] },
              s: { a: 0, k: [100, 100, 100] },
              r: { a: 0, k: i * 32 },
            },
            shapes: [
              {
                ty: "el",
                p: { a: 0, k: [0, 0] },
                s: { a: 0, k: [8, 15] },
                d: 1,
              },
              {
                ty: "fl",
                o: { a: 0, k: 100 },
                c: {
                  a: 0,
                  k: [
                    [1, 0.6, 0.3, 1],
                    [0.4, 0.75, 0.48, 1],
                    [1, 0.8, 0.27, 1],
                  ][i % 3],
                },
              },
            ],
          };
        });
        const anim = lottie.loadAnimation({
          container: container.current,
          renderer: "svg",
          loop: false,
          autoplay: true,
          animationData: {
            v: "5.12.0",
            fr: 30,
            ip: 0,
            op: 36,
            w: 320,
            h: 320,
            layers,
            assets: [],
          },
        });
        dispose = () => anim.destroy();
      },
    );
    return () => {
      active = false;
      dispose();
    };
  }, []);
  return (
    <div
      ref={container}
      aria-hidden
      className="pointer-events-none fixed left-1/2 top-1/2 z-10 w-80 -translate-x-1/2 -translate-y-1/2"
    />
  );
}
