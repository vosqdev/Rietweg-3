import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Store, Bus, Zap, Leaf, Trees, Users, ArrowRight, CheckCircle2, MessageSquare, Send } from 'lucide-react';
import { store } from '../services/store';
import { submitNetlifyForm } from '../services/netlifyForms';

interface OpgaveItem {
  id: string;
  word: string;
  title: string;
  question: string;
  icon: React.ElementType;
  context: string;
  themePrompt: string;
}

const OPGAVEN: OpgaveItem[] = [
  {
    id: 'voorzieningen',
    word: 'VOORZIENINGEN',
    title: 'Store-in-Store: supermarkt, sport & horeca',
    question: 'Welke dagelijkse voorzieningen horen bij Rietweg 3?',
    icon: Store,
    context: 'Rietweg 3 biedt ruimte voor een krachtige dagelijkse voorziening voor de omgeving. In het Store-in-Store concept combineren we op de begane grond een supermarkt met daarboven een sport- en horecavoorziening. Zo wordt de locatie een levendige ontmoetingsplek waar boodschappen, bewegen en samenkomst slim op elkaar aansluiten.',
    themePrompt: 'Welke winkel-, sport- of horecafuncties zou jij graag op Rietweg 3 zien?',
  },
  {
    id: 'mobiliteit',
    word: 'MOBILITEIT',
    title: 'Mobiliteitshub voor OV, auto’s & laden',
    question: 'Hoe maken we van de rotonde N309 een slimme overstap?',
    icon: Bus,
    context: 'Zoals beschreven in het Ontwikkelperspectief Dronten biedt de ligging aan de N309 een unieke kans voor een mobiliteitshub voor openbaar vervoer en auto’s. Met goed bereikbare parkeerplekken, laadinfrastructuur, deelmobiliteit en veilige fietsverbindingen wordt Rietweg 3 de schakel tussen Dronten en de regio.',
    themePrompt: 'Wat vind jij belangrijk voor OV, parkeren, laadinfrastructuur of fietsroutes rond de N309?',
  },
  {
    id: 'energie',
    word: 'ENERGIE',
    title: 'SmartHub: solarparking, opwek & opslag',
    question: 'Hoe benutten we Rietweg 3 als slim energieknooppunt?',
    icon: Zap,
    context: 'In het integrale SmartHub-plan (Optie 3) combineren we Optie 1 (Store-in-Store: supermarkt met sport & horeca) en Optie 2 (Mobiliteitshub voor OV & auto’s) met overdekte solarparking, hernieuwbare energieopwekking en lokale energieopslag. Daarnaast fungeert de buurthub als innovatief knooppunt voor warmte-uitwisseling, zodat opslagmogelijkheden slimmer en efficiënter bijdragen aan de bebouwde omgeving en de energietransitie.',
    themePrompt: 'Welke kansen of vragen zie jij rond solarparking, energieopslag en warmte-uitwisseling?',
  },
  {
    id: 'circulair',
    word: 'CIRCULAIR',
    title: 'Cross-overs in voedsel, materialen & distributie',
    question: 'Hoe versterken we groene circulaire oplossingen in Dronten?',
    icon: Leaf,
    context: 'De kracht van het plan ligt in samenwerking door middel van cross-overs: elektrificatie, lokaal voedsel, hernieuwbare energie, duurzame materialen en circulaire producten, distributie, consumptie en gebruik. Zo ontwikkelen we op één plek praktische oplossingen voor de grote maatschappelijke transities.',
    themePrompt: 'Welke circulaire ideeën rond lokaal voedsel, distributie of materialen spreken jou aan?',
  },
  {
    id: 'klimaat',
    word: 'KLIMAAT & GROEN',
    title: 'Ruimtelijke kwaliteit & klimaatadaptatie',
    question: 'Hoe passen we de Buurthub groen en klimaatbestendig in?',
    icon: Trees,
    context: 'Ondanks de aanwezigheid van contouren rond de rotonde N309 staat ruimtelijke kwaliteit centraal. Door groen rond de hub, waterberging, schaduwrijke overdekte solarparking en een verzorgde overgang naar de omliggende wijken speelt de locatie direct in op klimaatadaptatie en regionale identiteit.',
    themePrompt: 'Hoe zie jij een groene, koele en fraaie inpassing van de Buurthub aan de Rietweg 3?',
  },
  {
    id: 'samenwerking',
    word: 'BUURTHUB',
    title: 'Proeftuin, spil & schakel voor de omgeving',
    question: 'Hoe groeit deze plek organisch mee met Dronten?',
    icon: Users,
    context: 'Het uitgangspunt is een organisch gegroeide locatieontwikkeling van vastgoed in combinatie met een multifunctionele energievoorziening — een “buurthub”. Als proeftuin verbindt Rietweg 3 wonen, werken, landschap en energie in de omgeving slim met elkaar, met oog voor wat inwoners en ondernemers echt nodig hebben.',
    themePrompt: 'Hoe kan de Buurthub het beste aansluiten op jouw wijk of dagelijkse routine?',
  },
];

export const SectionStorySequence: React.FC = () => {
  const [activeTab, setActiveTab] = useState<number>(0);
  const [opinionOpen, setOpinionOpen] = useState<boolean>(false);
  const [opinionText, setOpinionText] = useState<string>('');
  const [opinionSuccess, setOpinionSuccess] = useState<boolean>(false);

  const activeOpgave = OPGAVEN[activeTab];

  const handleOpinionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!opinionText.trim()) return;

    store.addResponse({
      participantId: store.getParticipant().id,
      type: 'wat_moet_blijven',
      customText: `[Thema: ${activeOpgave.word} / ${activeOpgave.title}] ${opinionText.trim()}`,
    });
    void submitNetlifyForm('thema-reactie', {
      thema: `${activeOpgave.word} — ${activeOpgave.title}`,
      reactie: opinionText.trim(),
    });

    setOpinionSuccess(true);
    setTimeout(() => {
      setOpinionSuccess(false);
      setOpinionOpen(false);
      setOpinionText('');
    }, 2800);
  };

  return (
    <section id="waarom-deze-verkenning" className="relative py-20 md:py-28 bg-[#1E2B22] text-[#F5F2EA] overflow-hidden">
      {/* Background Aerial Photo with optimized scrim overlay for contrast */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105 transition-opacity duration-1000"
          style={{
            backgroundImage: `url('https://www.image2url.com/r2/default/images/1789668518272-2e4e0ef6-ba39-4901-812b-2c070bc68258.jpg')`,
            opacity: 0.34,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1E2B22]/92 via-[#1E2B22]/78 to-[#1E2B22]/95" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(24,35,27,0.75)_80%)]" />
      </div>

      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Intro Header */}
        <div className="max-w-3xl mb-12 md:mb-14">
          <span className="text-[11px] sm:text-xs uppercase tracking-[0.18em] font-heading font-extrabold text-[#D8A866] block mb-4">
            02 · Wat speelt hier allemaal?
          </span>
          <h2
            className="font-heading font-extrabold tracking-[-0.025em] text-white leading-[1.1]"
            style={{ fontSize: 'clamp(1.75rem, 3.1vw, 2.55rem)' }}
          >
            Zes onderwerpen waar we samen
            <br />
            goed naar kijken.
          </h2>
          <p className="mt-4 text-[#DDD7C8] text-sm sm:text-base leading-relaxed font-body max-w-2xl">
            Op Rietweg 3 verkennen we een innovatieve buurthub met slimme cross-overs. Klik een onderwerp aan, lees wat er speelt en deel direct jouw mening.
          </p>
        </div>

        {/* 12-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Themes List */}
          <div className="lg:col-span-5 flex flex-col space-y-2.5" role="tablist" aria-label="De zes opgaventhema's">
            {OPGAVEN.map((item, index) => {
              const isActive = activeTab === index;
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  role="tab"
                  id={`tab-${item.id}`}
                  aria-selected={isActive}
                  aria-controls={`panel-${item.id}`}
                  onClick={() => {
                    setActiveTab(index);
                    setOpinionOpen(false);
                  }}
                  className={`group text-left px-5 py-4 rounded-[6px] transition-all duration-200 flex items-center justify-between border cursor-pointer ${
                    isActive
                      ? 'bg-[#26382C] border-[#D8A866]/70 shadow-lg text-white ring-1 ring-[#D8A866]/40'
                      : 'bg-[#18231B]/75 border-white/10 text-[#DDD7C8] hover:text-white hover:bg-[#233228] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-9 h-9 rounded-[4px] flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? 'bg-[#B86B14] text-white shadow-xs'
                          : 'bg-[#233228] text-[#D8A866]/80 group-hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-heading font-bold text-[#D8A866]">
                          0{index + 1}
                        </span>
                        <span
                          className={`text-lg sm:text-xl font-heading tracking-[-0.02em] transition-transform ${
                            isActive ? 'font-black text-white translate-x-0.5' : 'font-extrabold'
                          }`}
                        >
                          {item.word}
                        </span>
                      </div>
                      <span className="text-xs text-[#C2BDB2] block leading-tight font-body mt-0.5">
                        {item.title}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isActive && (
                      <span className="text-[10px] font-heading font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-[3px] bg-[#D8A866] text-[#1E2B22] hidden sm:inline">
                        Actief
                      </span>
                    )}
                    <ArrowRight
                      className={`w-4 h-4 transition-all duration-200 ${
                        isActive ? 'opacity-100 translate-x-0 text-[#D8A866]' : 'opacity-0 -translate-x-2'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Editorial Content Card with Primary Action */}
          <div className="lg:col-span-7">
            <motion.div
              key={activeTab}
              id={`panel-${activeOpgave.id}`}
              role="tabpanel"
              aria-labelledby={`tab-${activeOpgave.id}`}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="bg-[#233228]/95 border border-white/12 rounded-[6px] p-6 sm:p-10 shadow-xl relative overflow-hidden"
            >
              {/* Header badge */}
              <div className="flex items-center justify-between border-b border-white/12 pb-5 mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-[4px] bg-[#B86B14] text-white">
                    {React.createElement(activeOpgave.icon, {
                      className: 'w-5 h-5',
                    })}
                  </div>
                  <div>
                    <span className="text-[11px] uppercase tracking-[0.18em] font-heading text-[#D8A866] font-extrabold block">
                      Onderwerp 0{activeTab + 1} · {activeOpgave.word}
                    </span>
                    <span className="text-xs text-[#C2BDB2] font-body">
                      Buurthub · Rietweg 3 Dronten (Rotonde N309)
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-[#C2BDB2] hidden sm:inline">
                  Stap 1 · We luisteren
                </span>
              </div>

              {/* Main question */}
              <h3 className="text-2xl sm:text-3xl font-heading font-black tracking-[-0.025em] text-white leading-snug mb-4">
                {activeOpgave.question}
              </h3>

              {/* Editorial explanation */}
              <p className="text-[#DDD7C8] text-sm sm:text-base font-body leading-relaxed mb-6">
                {activeOpgave.context}
              </p>

              {/* Quick Opinion Interaction per theme */}
              <AnimatePresence>
                {opinionOpen && (
                  <motion.form
                    name="thema-reactie"
                    method="POST"
                    data-netlify="true"
                    data-netlify-honeypot="bot-field"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    onSubmit={handleOpinionSubmit}
                    className="mb-6 p-4 rounded-[6px] bg-[#18231B] border border-[#D8A866]/50 space-y-3"
                  >
                    <input type="hidden" name="form-name" value="thema-reactie" />
                    <input type="hidden" name="thema" value={`${activeOpgave.word} — ${activeOpgave.title}`} />
                    <label className="block text-xs font-heading font-bold text-[#D8A866]">
                      {activeOpgave.themePrompt}
                    </label>
                    <textarea
                      name="reactie"
                      required
                      rows={3}
                      value={opinionText}
                      onChange={(e) => setOpinionText(e.target.value)}
                      placeholder="Schrijf in je eigen woorden jouw mening, idee of zorg..."
                      maxLength={600}
                      className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#233228] border border-white/15 text-sm text-white focus:outline-hidden focus:border-[#D8A866] leading-relaxed"
                    />

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-[11px] text-[#C2BDB2] font-body">
                        Anoniem · Je naam is niet nodig
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setOpinionOpen(false)}
                          className="px-3 py-1.5 rounded-[3px] text-xs text-[#C2BDB2] hover:text-white transition-colors cursor-pointer"
                        >
                          Annuleren
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-xs font-heading font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                        >
                          <span>Verstuur mijn reactie</span>
                          <Send className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {opinionSuccess && (
                <div className="mb-6 p-3.5 rounded-[4px] bg-[#E6EFE8] text-[#1E2B22] flex items-center gap-2.5 text-xs font-medium animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-[#2D4A37] shrink-0" />
                  <span>Bedankt! Jouw reactie over {activeOpgave.word.toLowerCase()} is opgeslagen en wordt meegenomen.</span>
                </div>
              )}

              {/* Primary Action Button per theme */}
              <div className="pt-6 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setOpinionOpen(!opinionOpen)}
                  className="px-6 py-3.5 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-xs sm:text-sm font-heading font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md hover:shadow-lg active:scale-[0.99]"
                  id={`btn-opgave-mening-${activeOpgave.id}`}
                >
                  <MessageSquare className="w-4 h-4 text-white" />
                  <span>Deel jouw mening over {activeOpgave.word.toLowerCase()}</span>
                </button>

                <a
                  href="#participatie"
                  className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-[#D8A866] hover:text-white transition-colors py-1 group"
                >
                  <span>Door naar jouw top 5</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};
