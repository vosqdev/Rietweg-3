import React, { useState } from 'react';
import { motion } from 'motion/react';
import { HelpCircle, RefreshCw } from 'lucide-react';

export const SectionCentraleVraag: React.FC = () => {
  return (
    <section id="centrale-vraag" className="relative min-h-[75vh] py-20 md:py-32 bg-[#F8F6F1] border-y border-[#D8D2C5] flex items-center justify-center overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 w-full text-center relative z-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EAE5DA] border border-[#D8D2C5] text-xs font-mono-subtle text-[#4A4F49] uppercase tracking-wider mb-10">
          <HelpCircle className="w-3.5 h-3.5 text-[#365743]" />
          <span>De Essentie van de Verkenning</span>
        </div>

        {/* The "NIET" clause - strike-through / de-emphasized */}
        <div className="mb-8 max-w-2xl mx-auto transition-all duration-700">
          <span className="text-xs uppercase tracking-[0.25em] font-mono-subtle text-[#5A6059] block mb-2 font-semibold">
            Niet de startvraag:
          </span>
          <p className="text-lg sm:text-xl md:text-2xl text-[#5A6059] font-light line-through decoration-[#5A6059]/60 decoration-1">
            "Hoeveel woningen kunnen hier komen?"
          </p>
        </div>

        {/* Transition divider */}
        <div className="flex items-center justify-center gap-4 my-6">
          <div className="w-16 h-[1px] bg-[#D8D2C5]" />
          <span className="text-xs uppercase tracking-[0.3em] font-mono-subtle text-[#365743] font-bold">
            MAAR JUIST:
          </span>
          <div className="w-16 h-[1px] bg-[#D8D2C5]" />
        </div>

        {/* The Central Question: Giant Typography */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-4xl mx-auto my-6"
        >
          <h2
            className="font-heading font-light tracking-tight text-[#252925] leading-[1.04]"
            style={{ fontSize: 'clamp(2.4rem, 6.2vw, 5.6rem)' }}
          >
            "WAT IS EEN GOEDE
            <br />
            <span className="font-editorial italic font-normal text-[#365743]">
              DORPSRAND VOOR
            </span>
            <br />
            ELBURG?"
          </h2>
        </motion.div>

        <p className="max-w-xl mx-auto text-base sm:text-lg text-[#4A4F49] font-body font-light mt-6 leading-relaxed">
          Eerst kijken we naar het landschap, de leefbaarheid, de dorpsgemeenschap en de bereikbaarheid. Pas daarna kijken we of en hoe daar een passende invulling bij hoort.
        </p>
      </div>
    </section>
  );
};
