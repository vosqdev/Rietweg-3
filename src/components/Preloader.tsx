import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface PreloaderProps {
  onComplete?: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({ onComplete }) => {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let hideTimeout: ReturnType<typeof setTimeout> | null = null;
    const failsafeTimeout = setTimeout(() => {
      setVisible(false);
      if (onComplete) onComplete();
    }, 1800);

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          hideTimeout = setTimeout(() => {
            setVisible(false);
            if (onComplete) onComplete();
          }, 300);
          return 100;
        }
        return prev + 20;
      });
    }, 110);

    return () => {
      clearInterval(timer);
      clearTimeout(failsafeTimeout);
      if (hideTimeout) clearTimeout(hideTimeout);
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#1E2B22] text-[#F5F2EA] p-8 md:p-16 pointer-events-auto"
        >
          <div className="flex justify-between items-center text-[11px] sm:text-xs tracking-[0.18em] uppercase text-[#D8A866] font-heading font-extrabold">
            <span>Dronten · Rietweg 3 (Rotonde N309)</span>
            <span>Buurthub · Proeftuin</span>
          </div>

          <div className="max-w-3xl my-auto">
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 0.9, y: 0 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="text-xs md:text-sm tracking-[0.2em] uppercase text-[#D8A866] mb-4 font-heading font-extrabold"
            >
              Welkom bij de participatie Rietweg 3
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="text-3xl md:text-5xl lg:text-6xl font-heading font-black tracking-[-0.03em] text-white leading-tight"
            >
              Denk je met ons mee over de Buurthub aan de Rietweg 3?
            </motion.h1>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center text-xs font-heading font-bold text-[#C2BDB2]">
              <span>Website wordt geladen...</span>
              <span className="text-[#D8A866]">{progress}%</span>
            </div>
            <div className="w-full bg-white/15 h-[3px] overflow-hidden rounded-full">
              <motion.div
                className="h-full bg-[#B86B14]"
                style={{ width: `${progress}%` }}
                transition={{ ease: 'easeInOut' }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
