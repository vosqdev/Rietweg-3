import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, CheckCircle2, Send, Scale, ArrowRight, ShieldCheck, HelpCircle, Eye, FileText, ChevronRight } from 'lucide-react';
import { store } from '../services/store';
import { submitNetlifyForm } from '../services/netlifyForms';

const PRIORITY_OPTIONS = [
  'Supermarkt & dagelijkse voorzieningen',
  'Sport- en horecavoorziening boven winkel',
  'Mobiliteitshub voor OV & auto’s',
  'Solarparking & laadinfrastructuur',
  'Lokale energieopwek & energieopslag',
  'Warmte-uitwisseling voor de omgeving',
  'Circulaire producten & lokaal voedsel',
  'Verkeersveiligheid rond rotonde N309',
  'Veilige fiets- en wandelverbindingen',
  'Klimaatadaptatie & groen rond de hub',
  'Duurzame distributie & deelmobiliteit',
  'Anders, namelijk...',
];

interface SectionPrioriteitenProps {
  onOpenOmgevingswet?: () => void;
}

export const SectionPrioriteiten: React.FC<SectionPrioriteitenProps> = ({ onOpenOmgevingswet }) => {
  const [selected, setSelected] = useState<string[]>([]);
  const [customText, setCustomText] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [priorityAggregates, setPriorityAggregates] = useState<{ [key: string]: number }>({});
  const [totalRespondents, setTotalRespondents] = useState(0);

  const loadAggregates = () => {
    const agg = store.getPriorityAggregates();
    setPriorityAggregates(agg);
    const respCount = store.getResponses().filter((r) => r.type === 'priorities').length;
    setTotalRespondents(respCount);
  };

  useEffect(() => {
    loadAggregates();
    const unsub = store.subscribe(() => {
      loadAggregates();
    });
    return () => unsub();
  }, []);

  const toggleOption = (option: string) => {
    if (submitted) return;
    if (selected.includes(option)) {
      setSelected(selected.filter((item) => item !== option));
    } else {
      if (selected.length >= 5) return;
      setSelected([...selected, option]);
    }
  };

  const handleInitialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selected.length === 0) return;
    setShowConfirmation(true);
  };

  const handleFinalConfirm = () => {
    const customAnswer = selected.includes('Anders, namelijk...') ? customText : undefined;
    store.addResponse({
      participantId: store.getParticipant().id,
      type: 'priorities',
      selectedKeys: selected,
      customText: customAnswer,
    });
    void submitNetlifyForm('prioriteiten', {
      gekozenPrioriteiten: selected.join(', '),
      andersToelichting: customAnswer || '',
    });

    setShowConfirmation(false);
    setSubmitted(true);
  };

  // Find max count to scale visual comparison bars
  const values = Object.values(priorityAggregates) as number[];
  const maxCount = Math.max(...(values.length > 0 ? values : [0]), 1);

  return (
    <section id="participatie" className="py-20 md:py-28 bg-[#F5F2EA] border-b border-[#DDD7C8]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Section Header */}
        <div className="max-w-3xl mb-10">
          <span className="text-[11px] sm:text-xs uppercase tracking-[0.18em] font-heading font-extrabold text-[#7A5328] block mb-4">
            03 · Jouw mening telt
          </span>
          <h2
            className="font-heading font-extrabold tracking-[-0.025em] text-[#1E2B22] leading-[1.1] mb-3.5"
            style={{ fontSize: 'clamp(1.75rem, 3.1vw, 2.55rem)' }}
          >
            Als we nadenken over deze plek:
            <br />
            wat vind jij het allerbelangrijkst?
          </h2>
          <p className="text-sm sm:text-base text-[#4E5A51] font-body leading-relaxed">
            Kies maximaal <strong className="text-[#1E2B22]">5 punten</strong> die jij het belangrijkst vindt voor de Buurthub aan de Rietweg 3 (rotonde N309). Daarna zie je meteen wat andere inwoners van Dronten hebben gekozen.
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8 p-4 rounded-[6px] bg-[#FFFFFF] border border-[#DDD7C8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B86B14]" />
            <span className="font-heading font-bold text-[#1E2B22]">
              {!submitted
                ? showConfirmation
                  ? 'Stap 2 van 2: Kijk even na en verstuur'
                  : 'Stap 1 van 2: Klik tot 5 dingen aan die jij belangrijk vindt'
                : 'Gelukt! Hieronder zie je wat buren belangrijk vinden'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-heading font-extrabold text-[#7A5328]">
              {selected.length}/5 gekozen
            </span>
            <div className="w-28 bg-[#EFECE3] h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#B86B14] h-full transition-all duration-300 rounded-full"
                style={{ width: `${Math.min(100, (selected.length / 5) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {!submitted ? (
          <form
            name="prioriteiten"
            method="POST"
            data-netlify="true"
            data-netlify-honeypot="bot-field"
            onSubmit={handleInitialSubmit}
            className="space-y-8"
          >
            <input type="hidden" name="form-name" value="prioriteiten" />
            <input type="hidden" name="gekozenPrioriteiten" value={selected.join(', ')} />
            {/* Options Grid (WCAG 2.2 AA compliant, keyboard accessible) */}
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
              role="group"
              aria-label="Prioriteiten keuzelijst"
            >
              {PRIORITY_OPTIONS.map((option) => {
                const isChecked = selected.includes(option);
                const disabled = !isChecked && selected.length >= 5;

                return (
                  <div
                    key={option}
                    role="checkbox"
                    aria-checked={isChecked}
                    aria-disabled={disabled}
                    tabIndex={disabled ? -1 : 0}
                    onClick={() => toggleOption(option)}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        toggleOption(option);
                      }
                    }}
                    className={`relative p-4 sm:p-5 rounded-[6px] border text-left transition-all duration-200 flex items-center justify-between cursor-pointer select-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#B86B14] focus-visible:ring-offset-2 ${
                      isChecked
                        ? 'bg-[#E6EFE8] text-[#1E2B22] border-[#1E2B22] shadow-xs ring-1 ring-[#1E2B22]'
                        : disabled
                        ? 'bg-[#EFECE3]/60 border-[#DDD7C8] text-[#6B675E]/60 opacity-60 cursor-not-allowed'
                        : 'bg-[#FFFFFF] border-[#DDD7C8] text-[#1E2B22] hover:border-[#7A5328]/70 hover:shadow-xs'
                    }`}
                  >
                    <span className="text-sm sm:text-[15px] font-heading font-bold pr-3">{option}</span>
                    <div
                      className={`w-6 h-6 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-[#1E2B22] border-[#1E2B22] text-white shadow-xs'
                          : 'border-[#C2BDB2] bg-transparent'
                      }`}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* If 'Anders, namelijk...' selected */}
            <AnimatePresence>
              {selected.includes('Anders, namelijk...') && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-2 p-5 rounded-[6px] bg-[#FFFFFF] border border-[#DDD7C8]"
                >
                  <label htmlFor="custom-priority-input" className="block text-[11px] font-heading font-extrabold text-[#7A5328] uppercase tracking-[0.14em]">
                    Vertel het ons: wat vind jij nog meer belangrijk? *
                  </label>
                  <input
                    id="custom-priority-input"
                    name="andersToelichting"
                    type="text"
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    placeholder="Bijvoorbeeld: snelladers bij de mobiliteitshub, sport en horeca boven de supermarkt, of groene afscherming richting de wijk..."
                    className="w-full px-4 py-3 rounded-[4px] border border-[#DDD7C8] bg-[#F5F2EA] text-sm text-[#1E2B22] focus:outline-hidden focus:border-[#B86B14] focus:ring-1 focus:ring-[#B86B14]"
                    maxLength={300}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Selection counter & submit */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 border-t border-[#DDD7C8]">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[#1E2B22]">
                  <span className="font-heading font-black text-[#7A5328]">
                    {selected.length}/5
                  </span>
                  <span className="font-medium">punten gekozen</span>
                  {selected.length === 5 && (
                    <span className="text-xs text-[#6B675E]">
                      (je hebt er 5 gekozen)
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6B675E]">
                  100% anoniem. Je hoeft geen naam of e-mailadres in te vullen.
                </p>
              </div>

              {/* Primary Action Button */}
              <button
                type="submit"
                disabled={selected.length === 0}
                className={`px-8 py-3.5 rounded-[3px] text-sm font-heading font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${
                  selected.length > 0
                    ? 'bg-[#B86B14] hover:bg-[#9D580E] text-white cursor-pointer active:scale-[0.99]'
                    : 'bg-[#DDD7C8] text-[#6B675E] cursor-not-allowed opacity-70'
                }`}
                id="submit-priorities-btn"
              >
                <span>Sla mijn keuzes op</span>
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#FFFFFF] text-[#1E2B22] rounded-[6px] p-6 sm:p-10 shadow-sm border border-[#DDD7C8]"
          >
            <div className="flex items-center gap-2.5 text-[#7A5328] mb-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-[#2D4A37]" />
              <span className="text-[11px] uppercase tracking-[0.18em] font-heading font-extrabold">
                Bedankt voor het meedoen!
              </span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-heading font-black tracking-[-0.02em] mb-2">
              Dit vinden bewoners het belangrijkst
            </h3>
            <p className="text-xs sm:text-sm text-[#4E5A51] mb-8">
              Tot nu toe deden <strong className="text-[#1E2B22]">{totalRespondents} bewoners en buren</strong> uit Dronten en omgeving mee.
            </p>

            {/* Aggregates Bar Chart */}
            <div className="space-y-3 max-w-4xl">
              {(Object.entries(priorityAggregates) as [string, number][])
                .sort((a, b) => b[1] - a[1])
                .map(([label, count]) => {
                  const percentage = totalRespondents > 0 ? Math.round((count / totalRespondents) * 100) : 0;
                  const isUserPick = selected.includes(label);

                  return (
                    <div key={label} className="space-y-1.5 p-3.5 rounded-[6px] bg-[#F5F2EA] border border-[#DDD7C8]">
                      <div className="flex justify-between text-xs sm:text-sm">
                        <span className={`font-medium ${isUserPick ? 'text-[#1E2B22] font-bold flex items-center gap-1.5' : 'text-[#1E2B22]'}`}>
                          {isUserPick && <Check className="w-3.5 h-3.5 text-[#B86B14]" />}
                          {label} {isUserPick && '(jouw keuze)'}
                        </span>
                        <span className="font-heading font-bold text-[#6B675E]">
                          {count} keer ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-[#E5E0D4] h-2.5 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(count / maxCount) * 100}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                          className={`h-full rounded-full ${
                            isUserPick ? 'bg-[#B86B14]' : 'bg-[#2D4A37]'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>

            <div className="mt-8 pt-6 border-t border-[#DDD7C8] flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs font-heading font-bold text-[#6B675E] hover:text-[#1E2B22] underline underline-offset-4 cursor-pointer"
              >
                Mijn selectie aanpassen
              </button>
              <a
                href="#interactieve-kaart"
                className="inline-flex items-center gap-2 text-xs font-heading font-bold px-5 py-2.5 rounded-[3px] bg-[#B86B14] text-white hover:bg-[#9D580E] transition-colors shadow-xs"
              >
                <span>Plaats nu ook een idee op de kaart</span>
                <span>→</span>
              </a>
            </div>
          </motion.div>
        )}

        {/* Confirmation Modal / Review Step vóór definitieve verzending */}
        <AnimatePresence>
          {showConfirmation && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2B22]/65 backdrop-blur-xs animate-in fade-in">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-[#FFFFFF] border border-[#DDD7C8] rounded-[6px] max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6"
              >
                <div>
                  <span className="text-[11px] font-heading uppercase tracking-[0.16em] text-[#7A5328] font-extrabold block mb-1.5">
                    Nog even checken
                  </span>
                  <h3 className="text-xl font-heading font-black text-[#1E2B22]">
                    Kloppen jouw keuzes?
                  </h3>
                  <p className="text-xs text-[#4E5A51] mt-1 font-body">
                    Hieronder zie je wat je hebt aangeklikt. Als het klopt, klik dan op versturen.
                  </p>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-heading font-bold text-[#1E2B22]">
                    Jouw gekozen punten ({selected.length}):
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {selected.map((item) => (
                      <span
                        key={item}
                        className="px-3 py-1.5 rounded-[3px] bg-[#E6EFE8] border border-[#1E2B22]/30 text-xs font-heading font-bold text-[#1E2B22] flex items-center gap-1.5"
                      >
                        <Check className="w-3 h-3 text-[#2D4A37]" />
                        <span>{item}</span>
                      </span>
                    ))}
                  </div>

                  {selected.includes('Anders, namelijk...') && customText && (
                    <div className="p-3 rounded-[4px] bg-[#F5F2EA] border border-[#DDD7C8] text-xs text-[#1E2B22] mt-2">
                      <span className="font-heading font-bold block text-[11px] text-[#7A5328]">Jouw toelichting:</span>
                      <span>"{customText}"</span>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-[4px] bg-[#F5F2EA] border border-[#DDD7C8] text-xs text-[#4E5A51] flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#2D4A37] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong className="text-[#1E2B22]">Helemaal anoniem:</strong> We slaan geen persoonlijke gegevens op. Jouw stem telt direct mee voor het verslag aan B&amp;W en de gemeenteraad.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowConfirmation(false)}
                    className="px-4 py-2.5 rounded-[3px] border border-[#DDD7C8] text-xs font-heading font-bold text-[#1E2B22] hover:bg-[#F5F2EA] transition-colors cursor-pointer"
                  >
                    Nog iets wijzigen
                  </button>

                  <button
                    type="button"
                    onClick={handleFinalConfirm}
                    className="px-6 py-2.5 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-xs font-heading font-bold transition-colors shadow-sm cursor-pointer flex items-center gap-2"
                  >
                    <span>Ja, versturen</span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Uitleg over de Omgevingswet - Direct onder de knop geplaatst */}
        <div className="mt-10 p-6 sm:p-8 rounded-[6px] bg-[#FFFFFF] border border-[#DDD7C8] flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-[11px] font-heading text-[#7A5328] uppercase tracking-[0.16em] font-extrabold">
              <Scale className="w-4 h-4 text-[#7A5328]" />
              <span>Zo werkt meedenken volgens de wet</span>
            </div>
            <h4 className="text-xl sm:text-2xl font-heading font-black text-[#1E2B22] tracking-[-0.02em]">
              Wat zegt de Omgevingswet over jouw stem?
            </h4>
            <p className="text-xs sm:text-sm text-[#4E5A51] leading-relaxed">
              In een kort filmpje van 2 minuten zie je heel simpel hoe meedenken werkt volgens de nieuwe Omgevingswet en welke 6 stappen er zijn bij een principeverzoek in Dronten.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenOmgevingswet || (() => { window.location.hash = '#omgevingswet'; })}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-[3px] bg-[#1E2B22] hover:bg-[#B86B14] text-white text-xs sm:text-sm font-heading font-bold transition-all shrink-0 shadow-sm group cursor-pointer"
            id="btn-omgevingswet-participatie-card"
          >
            <span>Bekijk filmpje &amp; simpele uitleg</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>

        {/* Vertrouwen en transparantie: Wat gebeurt er met jouw inbreng? */}
        <div className="mt-10 p-6 sm:p-8 rounded-[6px] bg-[#FFFFFF] border border-[#DDD7C8] shadow-xs">
          <div className="max-w-3xl mb-6">
            <span className="text-[11px] uppercase tracking-[0.18em] font-heading text-[#7A5328] font-extrabold block mb-1.5">
              Helder &amp; eerlijk
            </span>
            <h4 className="text-xl sm:text-2xl font-heading font-black text-[#1E2B22] tracking-[-0.02em]">
              Wat gebeurt er met jouw reactie?
            </h4>
            <p className="text-xs sm:text-sm text-[#4E5A51] mt-2 leading-relaxed">
              Elke stem op prioriteiten, geplaatst idee op de interactieve kaart en reactie wordt (anoniem) geregistreerd in het participatiedossier voor Rietweg 3. Het ontwikkel- en ontwerpteam gebruikt deze inbreng om de beste optie — Store-in-Store, Mobiliteitshub of SmartHub — verder uit te werken en overhandigt het participatieverslag aan het college van B&amp;W en de gemeenteraad van Dronten.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-[6px] bg-[#F5F2EA] border border-[#DDD7C8]">
              <span className="text-[11px] font-heading font-extrabold uppercase tracking-[0.12em] text-[#7A5328] block mb-1.5">1. Anoniem opslaan</span>
              <h5 className="font-heading font-bold text-sm text-[#1E2B22] mb-1">Jouw naam blijft privé</h5>
              <p className="text-xs text-[#4E5A51] leading-relaxed">
                Elke stem, kaartprikker en reactie wordt veilig en anoniem opgeslagen.
              </p>
            </div>

            <div className="p-4 rounded-[6px] bg-[#F5F2EA] border border-[#DDD7C8]">
              <span className="text-[11px] font-heading font-extrabold uppercase tracking-[0.12em] text-[#7A5328] block mb-1.5">2. Meteen zichtbaar</span>
              <h5 className="font-heading font-bold text-sm text-[#1E2B22] mb-1">Niets verdwijnt in een la</h5>
              <p className="text-xs text-[#4E5A51] leading-relaxed">
                Verderop op deze website kan iedereen zien wat buren belangrijk vinden.
              </p>
            </div>

            <div className="p-4 rounded-[6px] bg-[#F5F2EA] border border-[#DDD7C8]">
              <span className="text-[11px] font-heading font-extrabold uppercase tracking-[0.12em] text-[#7A5328] block mb-1.5">3. Samen bekijken</span>
              <h5 className="font-heading font-bold text-sm text-[#1E2B22] mb-1">Het ontwerpteam leest mee</h5>
              <p className="text-xs text-[#4E5A51] leading-relaxed">
                Ontwerpers, energie- en mobiliteitsdeskundigen kijken goed wat wel en niet kan voor voorzieningen, verkeer en energietransitie.
              </p>
            </div>

            <div className="p-4 rounded-[6px] bg-[#F5F2EA] border border-[#DDD7C8]">
              <span className="text-[11px] font-heading font-extrabold uppercase tracking-[0.12em] text-[#7A5328] block mb-1.5">4. Naar de gemeente</span>
              <h5 className="font-heading font-bold text-sm text-[#1E2B22] mb-1">Verslag voor B&amp;W en raad</h5>
              <p className="text-xs text-[#4E5A51] leading-relaxed">
                Alle reacties komen samen in één duidelijk participatieverslag voor de omgevingstafel, het college van B&amp;W en de gemeenteraad van Dronten.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
