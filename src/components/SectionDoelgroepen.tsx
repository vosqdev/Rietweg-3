import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Home, Check, CheckCircle2, Send, ShieldCheck, ArrowRight } from 'lucide-react';
import { store } from '../services/store';
import { submitNetlifyForm } from '../services/netlifyForms';

// A. Gebruikersgroepen voor de Buurthub aan Rietweg 3
const DOELGROEPEN_A = [
  {
    id: 'BUURTBEWONERS',
    label: 'Buurtbewoners & gezinnen',
    desc: 'Inwoners van Dronten Zuid en omliggende wijken die profiteren van een nabije supermarkt, ontmoeting en lokale energie.',
    badge: 'Dagelijkse voorziening',
  },
  {
    id: 'FORENSEN & OV',
    label: 'Forensen & OV-reizigers',
    desc: 'Reizigers die via de rotonde aan de N309 snel willen overstappen tussen auto, openbaar vervoer, deelmobiliteit en fiets.',
    badge: 'Mobiliteitshub',
  },
  {
    id: 'SPORTERS & HORECA',
    label: 'Sporters & bezoekers',
    desc: 'Inwoners en verenigingen die behoefte hebben aan een toegankelijke sport- en horecavoorziening in een levendige buurt.',
    badge: 'Store-in-Store',
  },
  {
    id: 'ONDERNEMERS & ENERGIE',
    label: 'Ondernemers & energiegemeenschap',
    desc: 'Lokale ondernemers, voedselproducenten en energie-initiatieven die willen samenwerken rond energieopslag en circulaire ketens.',
    badge: 'Cross-overs & SmartHub',
  },
];

// B. Functies & cross-overs op Rietweg 3 (geen woningbouw)
const WOONVORMEN_B = [
  {
    id: 'STORE-IN-STORE',
    label: 'Supermarkt + sport & horeca',
    desc: 'Optie 1: een moderne supermarkt op de begane grond met daarboven een sport- en horecavoorziening onder één dak.',
    badge: 'Optie 1 · Store-in-Store',
  },
  {
    id: 'MOBILITEITSHUB',
    label: 'Mobiliteitshub (OV & auto’s)',
    desc: 'Optie 2: een compleet overstappunt voor openbaar vervoer, auto’s, deelvervoer en snelladen volgens het Ontwikkelperspectief Dronten.',
    badge: 'Optie 2 · Mobiliteitshub',
  },
  {
    id: 'SMARTHUB ENERGIE',
    label: 'SmartHub (combinatie Optie 1 + 2)',
    desc: 'Optie 3: combineert Store-in-Store en de Mobiliteitshub in één integraal plan met overdekte solarparking, lokale energieopwekking en batterijopslag.',
    badge: 'Optie 3 · SmartHub (1 + 2)',
  },
  {
    id: 'WARMTE & CIRCULAIR',
    label: 'Warmte-uitwisseling & voedsel',
    desc: 'Cross-overs op het gebied van warmte-uitwisseling, lokaal voedsel, circulaire producten en klimaatadaptatie voor de buurt.',
    badge: 'Circulaire cross-overs',
  },
];

export const SectionDoelgroepen: React.FC = () => {
  const [selectedDoelgroepen, setSelectedDoelgroepen] = useState<string[]>([]);
  const [selectedWoonvormen, setSelectedWoonvormen] = useState<string[]>([]);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [targetAggregates, setTargetAggregates] = useState<{ [key: string]: number }>({});
  const [totalSubmissions, setTotalSubmissions] = useState(0);

  const loadData = () => {
    const agg = store.getTargetGroupAggregates();
    setTargetAggregates(agg);
    const count = store.getResponses().filter((r) => r.type === 'target_groups').length;
    setTotalSubmissions(count);
  };

  useEffect(() => {
    loadData();
    const unsub = store.subscribe(() => {
      loadData();
    });
    return () => unsub();
  }, []);

  const toggleDoelgroep = (id: string) => {
    if (submitted) return;
    if (selectedDoelgroepen.includes(id)) {
      setSelectedDoelgroepen(selectedDoelgroepen.filter((item) => item !== id));
    } else {
      if (selectedDoelgroepen.length >= 2) return;
      setSelectedDoelgroepen([...selectedDoelgroepen, id]);
    }
  };

  const toggleWoonvorm = (id: string) => {
    if (submitted) return;
    if (selectedWoonvormen.includes(id)) {
      setSelectedWoonvormen(selectedWoonvormen.filter((item) => item !== id));
    } else {
      if (selectedWoonvormen.length >= 2) return;
      setSelectedWoonvormen([...selectedWoonvormen, id]);
    }
  };

  const handleInitialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDoelgroepen.length === 0 && selectedWoonvormen.length === 0) return;
    setShowConfirmation(true);
  };

  const handleFinalConfirm = () => {
    const combinedKeys = [...selectedDoelgroepen, ...selectedWoonvormen];

    store.addResponse({
      participantId: store.getParticipant().id,
      type: 'target_groups',
      selectedKeys: combinedKeys,
      customText: `Gebruikers: ${selectedDoelgroepen.join(', ')} | Functies: ${selectedWoonvormen.join(', ')}`,
    });
    void submitNetlifyForm('doelgroepen-functies', {
      doelgroepen: selectedDoelgroepen.join(', '),
      functies: selectedWoonvormen.join(', '),
    });

    setShowConfirmation(false);
    setSubmitted(true);
  };

  const totalSelections = selectedDoelgroepen.length + selectedWoonvormen.length;
  const values = Object.values(targetAggregates) as number[];
  const maxVotes = Math.max(...(values.length > 0 ? values : [0]), 1);

  return (
    <section id="doelgroepen" className="py-20 md:py-28 bg-[#F5F2EA] border-b border-[#DDD7C8]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Section Header */}
        <div className="max-w-3xl mb-10">
          <span className="text-[11px] sm:text-xs uppercase tracking-[0.18em] font-heading font-extrabold text-[#7A5328] block mb-4">
            05 · Voor wie &amp; welke functies?
          </span>
          <h2
            className="font-heading font-extrabold tracking-[-0.025em] text-[#1E2B22] leading-[1.1] mb-3.5"
            style={{ fontSize: 'clamp(1.75rem, 3.1vw, 2.55rem)' }}
          >
            Voor wie is de Buurthub aan
            <br />
            Rietweg 3 het belangrijkst?
          </h2>
          <p className="text-sm sm:text-base text-[#4E5A51] font-body leading-relaxed">
            Rietweg 3 wordt verkend als een sterke spil en schakel voor de omgeving. Geef bij vraag A aan voor welke gebruikers de locatie het meest waardevol is en bij vraag B welke functies en cross-overs het best passen (maximaal 2 per vraag).
          </p>
        </div>

        {/* Progress indicator */}
        <div className="mb-8 p-4 rounded-[6px] bg-[#FFFFFF] border border-[#DDD7C8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B86B14]" />
            <span className="font-heading font-bold text-[#1E2B22]">
              {!submitted
                ? showConfirmation
                  ? 'Stap 2 van 2: Kijk even na en verstuur'
                  : 'Stap 1 van 2: Kies bij vraag A en vraag B wat jij belangrijk vindt'
                : 'Bedankt! Jouw keuzes tellen meteen mee'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-heading font-extrabold text-[#7A5328]">
              Vraag A: {selectedDoelgroepen.length}/2 · Vraag B: {selectedWoonvormen.length}/2
            </span>
            <div className="w-24 bg-[#EFECE3] h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#B86B14] h-full transition-all duration-300 rounded-full"
                style={{ width: `${Math.min(100, (totalSelections / 4) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {!submitted ? (
          <form
            name="doelgroepen-functies"
            method="POST"
            data-netlify="true"
            data-netlify-honeypot="bot-field"
            onSubmit={handleInitialSubmit}
            className="space-y-10"
          >
            <input type="hidden" name="form-name" value="doelgroepen-functies" />
            <input type="hidden" name="doelgroepen" value={selectedDoelgroepen.join(', ')} />
            <input type="hidden" name="functies" value={selectedWoonvormen.join(', ')} />
            {/* VRAAG A: Doelgroepen */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD7C8] pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-[3px] bg-[#1E2B22] text-white flex items-center justify-center text-xs font-heading font-extrabold">
                    A
                  </span>
                  <h3 className="font-heading font-extrabold text-base sm:text-lg text-[#1E2B22]">
                    Voor welke gebruikers is Rietweg 3 het meest waardevol?
                  </h3>
                </div>
                <span className="text-xs font-heading font-bold text-[#7A5328]">
                  {selectedDoelgroepen.length}/2 gekozen
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" role="group" aria-label="Doelgroepen">
                {DOELGROEPEN_A.map((group) => {
                  const isChecked = selectedDoelgroepen.includes(group.id);
                  const disabled = !isChecked && selectedDoelgroepen.length >= 2;

                  return (
                    <div
                      key={group.id}
                      role="checkbox"
                      aria-checked={isChecked}
                      aria-disabled={disabled}
                      tabIndex={disabled ? -1 : 0}
                      onClick={() => toggleDoelgroep(group.id)}
                      onKeyDown={(e) => {
                        if (e.key === ' ' || e.key === 'Enter') {
                          e.preventDefault();
                          toggleDoelgroep(group.id);
                        }
                      }}
                      className={`p-5 rounded-[6px] border text-left transition-all duration-200 flex flex-col justify-between min-h-[168px] cursor-pointer select-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#B86B14] focus-visible:ring-offset-2 ${
                        isChecked
                          ? 'bg-[#E6EFE8] text-[#1E2B22] border-[#1E2B22] shadow-xs ring-1 ring-[#1E2B22]'
                          : disabled
                          ? 'bg-[#EFECE3]/60 border-[#DDD7C8] text-[#6B675E]/60 opacity-60 cursor-not-allowed'
                          : 'bg-[#FFFFFF] border-[#DDD7C8] text-[#1E2B22] hover:border-[#7A5328]/70 hover:shadow-xs'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-heading font-extrabold tracking-tight">
                            {group.label}
                          </span>
                          <div
                            className={`w-5 h-5 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors ${
                              isChecked
                                ? 'bg-[#1E2B22] border-[#1E2B22] text-white shadow-xs'
                                : 'border-[#C2BDB2] bg-transparent'
                            }`}
                          >
                            {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>
                        <p className="text-xs text-[#4E5A51] leading-relaxed">
                          {group.desc}
                        </p>
                      </div>

                      <div className="pt-3 mt-4 border-t border-[#DDD7C8]/80 flex items-center justify-between text-[11px] font-heading font-bold text-[#6B675E]">
                        <span>{group.badge}</span>
                        <span className={isChecked ? 'text-[#2D4A37]' : ''}>
                          {isChecked ? 'Gekozen' : 'Kies'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* VRAAG B: Woonbehoeften en Woonvormen */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDD7C8] pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-[3px] bg-[#7A5328] text-white flex items-center justify-center text-xs font-heading font-extrabold">
                    B
                  </span>
                  <h3 className="font-heading font-extrabold text-base sm:text-lg text-[#1E2B22]">
                    Welke functies en cross-overs passen hier het best?
                  </h3>
                </div>
                <span className="text-xs font-heading font-bold text-[#7A5328]">
                  {selectedWoonvormen.length}/2 gekozen
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" role="group" aria-label="Woonvormen">
                {WOONVORMEN_B.map((group) => {
                  const isChecked = selectedWoonvormen.includes(group.id);
                  const disabled = !isChecked && selectedWoonvormen.length >= 2;

                  return (
                    <div
                      key={group.id}
                      role="checkbox"
                      aria-checked={isChecked}
                      aria-disabled={disabled}
                      tabIndex={disabled ? -1 : 0}
                      onClick={() => toggleWoonvorm(group.id)}
                      onKeyDown={(e) => {
                        if (e.key === ' ' || e.key === 'Enter') {
                          e.preventDefault();
                          toggleWoonvorm(group.id);
                        }
                      }}
                      className={`p-5 rounded-[6px] border text-left transition-all duration-200 flex flex-col justify-between min-h-[168px] cursor-pointer select-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#B86B14] focus-visible:ring-offset-2 ${
                        isChecked
                          ? 'bg-[#E6EFE8] text-[#1E2B22] border-[#1E2B22] shadow-xs ring-1 ring-[#1E2B22]'
                          : disabled
                          ? 'bg-[#EFECE3]/60 border-[#DDD7C8] text-[#6B675E]/60 opacity-60 cursor-not-allowed'
                          : 'bg-[#FFFFFF] border-[#DDD7C8] text-[#1E2B22] hover:border-[#7A5328]/70 hover:shadow-xs'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-heading font-extrabold tracking-tight">
                            {group.label}
                          </span>
                          <div
                            className={`w-5 h-5 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors ${
                              isChecked
                                ? 'bg-[#1E2B22] border-[#1E2B22] text-white shadow-xs'
                                : 'border-[#C2BDB2] bg-transparent'
                            }`}
                          >
                            {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>
                        <p className="text-xs text-[#4E5A51] leading-relaxed">
                          {group.desc}
                        </p>
                      </div>

                      <div className="pt-3 mt-4 border-t border-[#DDD7C8]/80 flex items-center justify-between text-[11px] font-heading font-bold text-[#6B675E]">
                        <span>{group.badge}</span>
                        <span className={isChecked ? 'text-[#2D4A37]' : ''}>
                          {isChecked ? 'Gekozen' : 'Kies'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Actions Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 border-t border-[#DDD7C8]">
              <div className="space-y-1">
                <div className="text-xs sm:text-sm text-[#1E2B22]">
                  <span className="font-heading font-black text-[#7A5328]">
                    {totalSelections}
                  </span>{' '}
                  van maximaal 4 antwoorden gekozen (2 per categorie)
                </div>
                <p className="text-xs text-[#6B675E]">
                  Helemaal anoniem. Geen naam of account nodig.
                </p>
              </div>

              {/* Single Primary Action Button */}
              <button
                type="submit"
                disabled={totalSelections === 0}
                className={`px-8 py-3.5 rounded-[3px] text-sm font-heading font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${
                  totalSelections > 0
                    ? 'bg-[#B86B14] hover:bg-[#9D580E] text-white cursor-pointer active:scale-[0.99]'
                    : 'bg-[#DDD7C8] text-[#6B675E] cursor-not-allowed opacity-70'
                }`}
              >
                <span>Verstuur mijn keuzes</span>
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#FFFFFF] text-[#1E2B22] rounded-[6px] p-6 sm:p-10 shadow-sm border border-[#DDD7C8]"
          >
            <div className="flex items-center gap-2.5 text-[#7A5328] mb-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-[#2D4A37]" />
              <span className="text-[11px] uppercase font-heading tracking-[0.16em] font-extrabold">
                Bedankt! Jouw keuzes zijn opgeslagen
              </span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-heading font-black tracking-[-0.02em] mb-2">
              Dit vinden bewoners het hardst nodig
            </h3>
            <p className="text-xs sm:text-sm text-[#4E5A51] mb-8">
              Op basis van <strong className="text-[#1E2B22]">{totalSubmissions} reacties</strong> van bewoners en buren uit Dronten en omgeving.
            </p>

            {/* Split Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Categorie A Results */}
              <div className="p-5 rounded-[6px] bg-[#F5F2EA] border border-[#DDD7C8] space-y-4">
                <span className="text-[11px] font-heading uppercase tracking-[0.16em] text-[#7A5328] font-extrabold block">
                  A. Voor wie?
                </span>
                <div className="space-y-3">
                  {DOELGROEPEN_A.map((group) => {
                    const count = targetAggregates[group.id] || 0;
                    const percentage = totalSubmissions > 0 ? Math.round((count / totalSubmissions) * 100) : 0;
                    const isUserPick = selectedDoelgroepen.includes(group.id);

                    return (
                      <div key={group.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className={`font-medium ${isUserPick ? 'text-[#1E2B22] font-bold' : 'text-[#1E2B22]'}`}>
                            {group.label} {isUserPick && '(jouw keuze)'}
                          </span>
                          <span className="font-heading font-bold text-[#6B675E]">
                            {count} stemmen ({percentage}%)
                          </span>
                        </div>
                        <div className="w-full bg-[#E5E0D4] h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${isUserPick ? 'bg-[#B86B14]' : 'bg-[#2D4A37]'}`}
                            style={{ width: `${(count / maxVotes) * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Categorie B Results */}
              <div className="p-5 rounded-[6px] bg-[#F5F2EA] border border-[#DDD7C8] space-y-4">
                <span className="text-[11px] font-heading uppercase tracking-[0.16em] text-[#7A5328] font-extrabold block">
                  B. Welke functies &amp; cross-overs?
                </span>
                <div className="space-y-3">
                  {WOONVORMEN_B.map((group) => {
                    const count = targetAggregates[group.id] || 0;
                    const percentage = totalSubmissions > 0 ? Math.round((count / totalSubmissions) * 100) : 0;
                    const isUserPick = selectedWoonvormen.includes(group.id);

                    return (
                      <div key={group.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className={`font-medium ${isUserPick ? 'text-[#1E2B22] font-bold' : 'text-[#1E2B22]'}`}>
                            {group.label} {isUserPick && '(jouw keuze)'}
                          </span>
                          <span className="font-heading font-bold text-[#6B675E]">
                            {count} stemmen ({percentage}%)
                          </span>
                        </div>
                        <div className="w-full bg-[#E5E0D4] h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${isUserPick ? 'bg-[#B86B14]' : 'bg-[#2D4A37]'}`}
                            style={{ width: `${(count / maxVotes) * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#DDD7C8] flex justify-between items-center text-xs">
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="font-heading font-bold text-[#6B675E] hover:text-[#1E2B22] underline underline-offset-4 cursor-pointer"
              >
                Mijn keuzes aanpassen
              </button>
            </div>
          </motion.div>
        )}

        {/* Confirmation Modal vóór definitieve verzending */}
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
                    Hieronder zie je nog een keer wat je hebt aangeklikt:
                  </p>
                </div>

                <div className="space-y-4">
                  {selectedDoelgroepen.length > 0 && (
                    <div>
                      <span className="text-xs font-heading font-bold text-[#1E2B22] block mb-1.5">
                        A. Voor wie:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {selectedDoelgroepen.map((id) => {
                          const item = DOELGROEPEN_A.find((g) => g.id === id);
                          return (
                            <span
                              key={id}
                              className="px-3 py-1.5 rounded-[3px] bg-[#E6EFE8] border border-[#1E2B22]/30 text-xs font-heading font-bold text-[#1E2B22] flex items-center gap-1.5"
                            >
                              <Check className="w-3 h-3 text-[#2D4A37]" />
                              <span>{item?.label || id}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {selectedWoonvormen.length > 0 && (
                    <div>
                      <span className="text-xs font-heading font-bold text-[#1E2B22] block mb-1.5">
                        B. Functies &amp; cross-overs:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {selectedWoonvormen.map((id) => {
                          const item = WOONVORMEN_B.find((g) => g.id === id);
                          return (
                            <span
                              key={id}
                              className="px-3 py-1.5 rounded-[3px] bg-[#E6EFE8] border border-[#1E2B22]/30 text-xs font-heading font-bold text-[#1E2B22] flex items-center gap-1.5"
                            >
                              <Check className="w-3 h-3 text-[#2D4A37]" />
                              <span>{item?.label || id}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-[4px] bg-[#F5F2EA] border border-[#DDD7C8] text-xs text-[#4E5A51] flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#2D4A37] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong className="text-[#1E2B22]">Helemaal anoniem:</strong> Je hoeft niets van jezelf in te vullen. Jouw stem telt direct mee voor het verslag aan de gemeente.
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
      </div>
    </section>
  );
};
