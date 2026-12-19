"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

interface LoaderProps {
  onFinish: () => void;
}

const Loader = ({ onFinish }: LoaderProps) => {
  const loaderRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onFinish();
      return;
    }

    const tl = gsap.timeline({
      defaults: { ease: "power3.out" },
      onComplete: () => {
        gsap.to(loaderRef.current, {
          opacity: 0,
          duration: 0.35,
          ease: "power2.inOut",
          onComplete: onFinish,
        });
      },
    });

    tl.fromTo(
      textRef.current,
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 0.5 }
    )
      .fromTo(
        lineRef.current,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 0.7,
          transformOrigin: "left center",
        },
        "-=0.2"
      )
      .to(textRef.current, {
        opacity: 0.7,
        duration: 0.15,
        yoyo: true,
        repeat: 1,
      });

    return () => {
      tl.kill();
    };
  }, [onFinish]);

  return (
    <div
      ref={loaderRef}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black"
    >
      <p
        ref={textRef}
        className="text-[var(--text)] text-[20px] font-semibold"
      >
        LOADING
      </p>

      <div className="w-40 h-[2px] bg-[var(--fill)] mt-6 overflow-hidden rounded-full">
        <div ref={lineRef} className="h-full bg-[var(--accent)] rounded-full" />
      </div>
    </div>
  );
};

export default Loader;
