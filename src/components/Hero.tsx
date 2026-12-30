import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowDown } from 'lucide-react';

interface HeroProps {
  onWoondataClick?: () => void;
  onParticipateClick: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onParticipateClick }) => {
  return (
    <section className="relative min-h-screen w-full flex flex-col justify-between overflow-hidden bg-[#162019] text-white">
      {/* Background Landscape Photo with clean warm cinematic scrims and NO lines */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <motion.div
          initial={{ scale: 1.05, opacity: 0.7 }}
          animate={{ scale: 1.0, opacity: 0.92 }}
          transition={{ duration: 2.6, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url('/assets/aistudio/Scherm_afbeelding_2026-12-30_om_10.23.02_8f079ffd.png')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#131C16]/82 via-[#131C16]/48 to-[#131C16]/25" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#131C16]/60 via-transparent to-[#131C16]/70" />
      </div>

      {/* Top Spacer for floating transparent Navigation */}
      <div className="h-28 sm:h-32 shrink-0" aria-hidden="true" />

      {/* Main Left-Aligned Editorial Hero Block */}
      <div className="relative z-10 px-4 sm:px-6 lg:px-8 max-w-[1200px] mx-auto w-full my-auto py-8 md:py-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl space-y-4"
        >
          {/* Uppercase tracked kicker */}
          <p className="font-heading text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-[#F5F2EA]">
            RIETWEG 3 &middot; ROTONDE N309 &middot; DRONTEN
          </p>

          {/* Refined editorial display headline */}
          <h1
            className="font-heading font-extrabold text-white leading-[1.08] tracking-[-0.025em] text-balance"
            style={{ fontSize: 'clamp(1.9rem, 3.6vw, 3.1rem)' }}
          >
            Rietweg 3 Dronten:
            <br />
            de Buurthub van morgen.
          </h1>

          {/* Calm, clear lead copy aligned with doelomschrijving */}
          <p className="text-sm sm:text-[15px] md:text-base text-[#F5F2EA]/92 font-body font-normal leading-relaxed max-w-xl">
            Aan de Rietweg 3 (rotonde N309) een verlaten plek, met een kans voor een buurthub, met voorzieningen en schone energie — denk mee.
          </p>

          {/* Crisp rectangular warm amber primary CTA */}
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onParticipateClick}
              className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white font-heading font-bold text-xs sm:text-sm tracking-wide transition-all shadow-xl shadow-black/25 cursor-pointer active:scale-[0.99]"
              id="hero-cta-participate"
            >
              <span>Geef jouw mening</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>

            <span className="text-xs text-[#F5F2EA]/85 font-body">
              Gratis, anoniem en in 2 minuten gedaan
            </span>
          </div>
        </motion.div>
      </div>

      {/* Bottom Quiet Status Strip */}
      <div className="relative z-10 pb-6 pt-4 px-4 sm:px-6 lg:px-8 max-w-[1200px] mx-auto w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2.5 px-3.5 py-2 bg-[#141E17]/75 backdrop-blur-xs border border-white/15 rounded-[2px] text-xs text-[#F5F2EA]/95 font-body">
          <span className="w-2 h-2 rounded-full bg-[#D8A866] shrink-0" />
          <span>Rietweg 3 (rotonde N309) &middot; Optie 1: Store-in-Store &middot; Optie 2: Mobiliteitshub &middot; Optie 3: SmartHub (1 + 2 integraal)</span>
        </div>

        <button
          type="button"
          onClick={onParticipateClick}
          className="inline-flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-[0.14em] text-[#F5F2EA]/90 hover:text-white transition-colors cursor-pointer"
        >
          <span>Bekijk het gebied</span>
          <ArrowDown className="w-3.5 h-3.5 text-[#D8A866]" />
        </button>
      </div>
    </section>
  );
};
