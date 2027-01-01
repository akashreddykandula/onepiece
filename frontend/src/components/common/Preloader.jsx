import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useDispatch } from "react-redux";
import { setPreloaderDone } from "@store/index";

export default function Preloader() {
  const dispatch = useDispatch();
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    const startTime = performance.now();
    const duration = 2400; // 2.4 seconds loading cycle

    // Smooth High-FPS Progress Counter via requestAnimationFrame
    const updateProgress = (now) => {
      const elapsed = now - startTime;
      const calculated = Math.min(Math.floor((elapsed / duration) * 100), 100);

      setProgress(calculated);

      if (calculated < 100) {
        rafRef.current = requestAnimationFrame(updateProgress);
      }
    };

    rafRef.current = requestAnimationFrame(updateProgress);

    // Trigger exit transition
    const timeoutId = setTimeout(() => {
      setVisible(false);
      dispatch(setPreloaderDone());
    }, 2800);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      clearTimeout(timeoutId);
    };
  }, [dispatch]);

  const ease = [0.16, 1, 0.3, 1];

  // Letters rise out of a mask, one after another
  const word = (text, delay, className) => (
    <div aria-hidden="true" className="flex justify-center overflow-hidden">
      {text.split("").map((char, i) => (
        <motion.span
          key={i}
          initial={{ y: "110%", rotate: 8 }}
          animate={{ y: "0%", rotate: 0 }}
          transition={{ delay: delay + i * 0.07, duration: 1.1, ease }}
          className={`inline-block px-[0.02em] transform-gpu ${className}`}
        >
          {char}
        </motion.span>
      ))}
    </div>
  );

  const fadeIn = (delay, y = 0) => ({
    initial: { opacity: 0, y },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.9, ease },
  });

  // Boutique-doorway arch (outer + inner hairline)
  const arches = [
    { d: "M8 520 V200 A192 192 0 0 1 392 200 V520", opacity: 0.7, delay: 0.1 },
    {
      d: "M22 520 V200 A178 178 0 0 1 378 200 V520",
      opacity: 0.25,
      delay: 0.3,
    },
  ];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }}
          exit={{
            opacity: 0,
            clipPath: "inset(0% 0% 100% 0%)",
            transition: { duration: 0.9, ease: [0.76, 0, 0.24, 1] },
          }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-between gap-4 py-8 px-6 bg-[#0b0a0d] overflow-hidden select-none"
        >
          {/* Soft spotlight */}
          <div className="absolute inset-0 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 2.4, ease }}
              className="absolute inset-0 transform-gpu"
              style={{
                background:
                  "radial-gradient(ellipse 55% 50% at 50% 42%, rgba(255,236,214,0.11), transparent 70%)",
              }}
            />
            <div className="absolute -bottom-40 left-1/2 -translate-x-1/2 w-[700px] h-[320px] rounded-full bg-brand-500/20 blur-[120px]" />
          </div>

          {/* Top Bar */}
          <motion.div
            {...fadeIn(0.2, -10)}
            className="relative w-full max-w-7xl flex justify-between items-center text-white/45 text-[10px] tracking-[0.35em] uppercase"
          >
            <span>ONE PIECE FASHIONS</span>
            <span>Collection 2026</span>
          </motion.div>

          {/* Centerpiece */}
          <div
            className="relative flex items-center justify-center shrink-0"
            style={{
              width: "min(88vw, 48vh, 440px)",
              aspectRatio: "400 / 520",
              containerType: "inline-size",
            }}
          >
            <svg
              viewBox="0 0 400 520"
              fill="none"
              aria-hidden="true"
              className="absolute inset-0 w-full h-full text-brand-200"
              style={{
                maskImage: "linear-gradient(to bottom, black 65%, transparent)",
                WebkitMaskImage:
                  "linear-gradient(to bottom, black 65%, transparent)",
              }}
            >
              {arches.map((arch) => (
                <motion.path
                  key={arch.d}
                  d={arch.d}
                  stroke="currentColor"
                  strokeWidth="1"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: arch.opacity }}
                  transition={{ delay: arch.delay, duration: 2, ease }}
                />
              ))}
            </svg>

            <div
              className="relative w-[78%] pt-[12%] text-center"
              role="img"
              aria-label="One Piece"
            >
              <div
                className="font-display font-light leading-none tracking-[0.28em] pl-[0.28em] text-white"
                style={{ fontSize: "9cqi" }}
              >
                {word("ONE", 0.35, "pb-[0.08em]")}
              </div>

              <div
                className="font-display font-black leading-none tracking-tight mt-1"
                style={{ fontSize: "19cqi" }}
              >
                {word(
                  "PIECE",
                  0.6,
                  "pb-[0.08em] text-transparent bg-clip-text bg-gradient-to-b from-white via-brand-200 to-brand-400",
                )}
              </div>

              {/* Diamond divider */}
              <motion.div
                {...fadeIn(1.2)}
                className="flex items-center justify-center gap-3 mt-4"
              >
                <span className="h-px w-10 bg-gradient-to-r from-transparent to-brand-300" />
                <span className="h-1.5 w-1.5 rotate-45 bg-brand-300" />
                <span className="h-px w-10 bg-gradient-to-l from-transparent to-brand-300" />
              </motion.div>

              <motion.p
                {...fadeIn(1.35, 10)}
                className="mt-3 text-white/60 font-light uppercase tracking-[0.32em] pl-[0.32em] whitespace-nowrap"
                style={{ fontSize: "2.5cqi" }}
              >
                Your Statement. Your Style.
              </motion.p>
            </div>
          </div>

          {/* Progress: a thread being stitched */}
          <motion.div
            {...fadeIn(0.3, 10)}
            className="relative w-full max-w-xs flex flex-col items-center gap-3"
          >
            <div className="font-display font-light text-4xl text-white tabular-nums">
              {progress}
              <span className="text-sm text-brand-300 ml-1">%</span>
            </div>

            <div
              role="progressbar"
              aria-label="Loading"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="relative w-full h-px"
            >
              <div className="absolute inset-0 text-white/15 bg-[repeating-linear-gradient(90deg,currentColor_0_8px,transparent_8px_14px)]" />
              <div
                className="absolute inset-0 text-brand-200 bg-[repeating-linear-gradient(90deg,currentColor_0_8px,transparent_8px_14px)]"
                style={{ clipPath: `inset(0 ${100 - progress}% 0 0)` }}
              />
              <span
                className="absolute top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-white shadow-[0_0_12px_3px_rgba(255,255,255,0.5)]"
                style={{ left: `${progress}%` }}
              />
            </div>

            <span className="text-[9px] text-white/35 uppercase tracking-[0.5em] pl-[0.5em]">
              Loading
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
