import React, { useEffect, useState } from 'react';
import { Store, Bus, Zap, Maximize2, X, CheckCircle2 } from 'lucide-react';
import optie1WinkelSportImg from '../assets/images/optie1_winkel_sport_1798623694276.jpg';
import optie2OvKnooppuntImg from '../assets/images/optie2_ov_knooppunt_1798623692346.jpg';
import { store } from '../services/store';
import { submitNetlifyForm } from '../services/netlifyForms';

interface Denkrichting {
  id: string;
  letter: string;
  title: string;
  subtitle: string;
  description: string;
  characteristics: string[];
  spatialFocus: string;
  landscapeRatio: string;
  icon: React.ElementType;
  accentBg: string;
  imageUrl: string;
  imageAlt: string;
}

const DENKRICHTINGEN: Denkrichting[] = [
  {
    id: 'optie-1',
    letter: '1',
    title: 'STORE-IN-STORE CONCEPT',
    subtitle: 'Begane grond supermarkt met daarboven een sport- en horecavoorziening',
    description:
      'Een krachtige dagelijkse voorziening op de begane grond (supermarkt met lokaal voedsel en circulaire producten), slim gestapeld met sport en horeca erboven. Meervoudig ruimtegebruik op een goed bereikbare zichtlocatie bij de rotonde aan de N309.',
    characteristics: [
      'Begane grond: moderne buurtsupermarkt met lokaal voedsel en korte ketens',
      'Bovenverdieping: sport- en horecavoorziening als ontmoetingsplek voor Dronten',
      'Slim gestapeld vastgoed bespaart ruimte en versterkt de leefbaarheid',
      'Volledige inzet op dagelijkse voorzieningen, beweging en ontmoeting dichtbij',
    ],
    spatialFocus: 'Begane grond: Supermarkt · Bovenverdieping: Sport & Horeca',
    landscapeRatio: 'Voorzieningen & ontmoeting',
    icon: Store,
    accentBg: 'from-[#2D4533] to-[#1C2C20]',
    imageUrl: optie1WinkelSportImg,
    imageAlt: 'Store-in-store gebouw met buurtsupermarkt op de begane grond en sport- en horecavoorziening erboven',
  },
  {
    id: 'optie-2',
    letter: '2',
    title: 'MOBILITEITSHUB (OV & AUTO’S)',
    subtitle: 'Overstappunt voor openbaar vervoer en auto’s bij rotonde N309',
    description:
      'Een strategische mobiliteitshub direct bij de rotonde aan de N309, conform het Ontwikkelperspectief Dronten. Deze schakel verbindt auto, openbaar vervoer, deelmobiliteit en fiets op één plek en houdt verkeer in Dronten slimmer en schoner.',
    characteristics: [
      'Directe aansluiting op de N309 voor overstap tussen auto, OV en fiets',
      'Uitwerking in lijn met de mobiliteitshub uit Ontwikkelperspectief Dronten',
      'Ruimte voor parkeren, snelladen, deelauto’s en veilige fietsenstalling',
      'Vermindert doorgaand autoverkeer in de woonstraten en het centrum van Dronten',
    ],
    spatialFocus: 'OV-knooppunt · P+R Auto’s · Laadinfrastructuur & Fiets',
    landscapeRatio: 'Bereikbaarheid & overstap',
    icon: Bus,
    accentBg: 'from-[#3A3832] to-[#24221E]',
    imageUrl: optie2OvKnooppuntImg,
    imageAlt: 'Groen OV-knooppunt en mobiliteitshub voor bussen, auto’s en fietsers bij de rotonde N309',
  },
  {
    id: 'optie-3',
    letter: '3',
    title: 'SMARTHUB (OPTIE 1 + 2)',
    subtitle: 'Combinatie van Optie 1 en 2 met solarparking en energieopslag',
    description:
      'Het integrale totaalplan waarin Optie 1 (supermarkt met sport en horeca) en Optie 2 (mobiliteitshub voor OV en auto’s) samenkomen in één buurthub — aangevuld met solarparking, lokale energieopwekking, batterijopslag en warmte-uitwisseling.',
    characteristics: [
      'Combineert Optie 1 (winkel, sport & horeca) en Optie 2 (mobiliteitshub)',
      'Overdekte solarparking met slimme laadinfrastructuur voor bezoekers en forensen',
      'Eigen hernieuwbare energieopwekking met batterijopslag en warmte-uitwisseling',
      'Versnelt circulaire cross-overs in energie, voedsel, elektrificatie en klimaat',
    ],
    spatialFocus: 'Optie 1 + Optie 2 · Solarparking · Energieopwek & Opslag',
    landscapeRatio: 'Integraal & circulair',
    icon: Zap,
    accentBg: 'from-[#3D2D38] to-[#251B22]',
    imageUrl: '/assets/aistudio/Scherm_afbeelding_2026-12-30_om_10.24.04_5371af6d.png',
    imageAlt: 'SmartHub totaalplan met supermarkt, zonnepanelen carport, energieopslag, fietsverbinding en olifantengras',
  },
];

export const SectionDenkrichtingen: React.FC = () => {
  const [activeCard, setActiveCard] = useState<number>(2);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; alt: string; title: string } | null>(null);
  const [votedOption, setVotedOption] = useState<string | null>(() => {
    const existing = store.getResponses().find(
      (r) => r.type === 'variant_preference' && r.participantId === store.getParticipant().id
    );
    return existing?.selectedKeys?.[0] || null;
  });

  useEffect(() => {
    const unsub = store.subscribe(() => {
      const existing = store.getResponses().find(
        (r) => r.type === 'variant_preference' && r.participantId === store.getParticipant().id
      );
      if (existing?.selectedKeys?.[0]) {
        setVotedOption(existing.selectedKeys[0]);
      }
    });
    return () => unsub();
  }, []);

  const handleVoteOption = (e: React.MouseEvent, optionId: string) => {
    e.stopPropagation();
    if (votedOption) return;
    store.addResponse({
      participantId: store.getParticipant().id,
      type: 'variant_preference',
      selectedKeys: [optionId],
    });
    const matched = DENKRICHTINGEN.find((d) => d.id === optionId);
    void submitNetlifyForm('optie-voorkeur', {
      gekozenOptie: matched ? `Optie ${matched.letter}: ${matched.title}` : optionId,
    });
    setVotedOption(optionId);
  };

  return (
    <section id="denkrichtingen" className="py-20 md:py-28 bg-[#FFFFFF] border-b border-[#DDD7C8] overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered Polderzicht Editorial Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 md:mb-14">
          <span className="text-[11px] sm:text-xs uppercase tracking-[0.18em] font-heading font-extrabold text-[#7A5328] block mb-4">
            04 · Drie opties voor Rietweg 3
          </span>
          <h2
            className="font-heading font-extrabold tracking-[-0.025em] text-[#1E2B22] leading-[1.1]"
            style={{ fontSize: 'clamp(1.75rem, 3.1vw, 2.6rem)' }}
          >
            Drie opties voor de Buurthub aan Rietweg 3.
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#4E5A51] font-body leading-relaxed">
            Voor de locatie aan de Rietweg 3 (rotonde N309) verkennen we drie concrete ontwikkelopties: Store-in-Store, Mobiliteitshub en de SmartHub als integrale combinatie met energieopwek en opslag.
          </p>
        </div>

        {/* 12-Column Responsive Cards Container */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-7">
          {DENKRICHTINGEN.map((richting, index) => {
            const Icon = richting.icon;
            const isSelected = activeCard === index;

            return (
              <div
                key={richting.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveCard(index)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setActiveCard(index);
                  }
                }}
                className={`group cursor-pointer rounded-[6px] p-6 sm:p-7 transition-all duration-200 flex flex-col justify-between border focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#B86B14] ${
                  isSelected
                    ? 'bg-[#1E2B22] text-[#F5F2EA] border-[#1E2B22] shadow-xl'
                    : 'bg-[#F5F2EA] text-[#1E2B22] border-[#DDD7C8] hover:border-[#7A5328]/60 hover:shadow-sm'
                }`}
              >
                <div>
                  {/* Top Header */}
                  <div className={`flex items-center justify-between pb-4 mb-5 border-b ${isSelected ? 'border-white/12' : 'border-[#DDD7C8]'}`}>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`text-[11px] font-heading px-2.5 py-1 rounded-[3px] uppercase font-extrabold tracking-[0.12em] ${
                          isSelected
                            ? 'bg-[#B86B14] text-white'
                            : 'bg-[#FFFFFF] text-[#7A5328] border border-[#DDD7C8]'
                        }`}
                      >
                        Optie {richting.letter}
                      </span>
                      <Icon className={`w-4 h-4 ${isSelected ? 'text-[#D8A866]' : 'text-[#7A5328]'}`} />
                    </div>
                  </div>

                  {/* Title & Subtitle — fixed desktop heights so all 3 cards align horizontally */}
                  <h3
                    className={`text-xl sm:text-[22px] font-heading font-black tracking-[-0.02em] leading-[1.18] mb-2.5 lg:min-h-[3.25rem] ${
                      isSelected ? 'text-white' : 'text-[#1E2B22]'
                    }`}
                  >
                    {richting.title}
                  </h3>
                  <p
                    className={`text-xs sm:text-sm font-medium mb-5 leading-snug lg:min-h-[2.6rem] ${
                      isSelected ? 'text-[#DDD7C8]' : 'text-[#4E5A51]'
                    }`}
                  >
                    {richting.subtitle}
                  </p>

                  {/* Visual Image with zoom trigger */}
                  <div
                    className={`relative h-48 rounded-[4px] mb-5 overflow-hidden border ${
                      isSelected ? 'border-white/15' : 'border-[#DDD7C8]'
                    }`}
                  >
                    <img
                      src={richting.imageUrl}
                      alt={richting.imageAlt}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLightboxImage({
                          url: richting.imageUrl,
                          alt: richting.imageAlt,
                          title: `Optie ${richting.letter}: ${richting.title}`,
                        });
                      }}
                      className="absolute top-2.5 right-2.5 z-10 p-1.5 rounded-[3px] bg-black/55 hover:bg-black/80 text-white border border-white/20 transition-colors cursor-pointer"
                      title="Bekijk afbeelding op groot formaat"
                      aria-label={`Vergroot afbeelding voor Optie ${richting.letter}`}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>

                    <div className="absolute bottom-0 inset-x-0 p-3 z-10">
                      <span className="text-[11px] sm:text-xs font-heading font-bold text-white tracking-wide block drop-shadow-xs leading-snug">
                        {richting.spatialFocus}
                      </span>
                    </div>
                  </div>

                  {/* Body text — equalized length & desktop min-height so bullet headers align */}
                  <p
                    className={`text-xs sm:text-sm font-body leading-relaxed mb-6 lg:min-h-[8.25rem] ${
                      isSelected ? 'text-[#DDD7C8]' : 'text-[#4E5A51]'
                    }`}
                  >
                    {richting.description}
                  </p>

                  {/* Key Characteristics */}
                  <div className="space-y-2.5">
                    <span className={`text-[11px] uppercase tracking-[0.14em] font-heading block font-extrabold ${isSelected ? 'text-[#D8A866]' : 'text-[#7A5328]'}`}>
                      Wat betekent dit?
                    </span>
                    {richting.characteristics.map((c, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs leading-snug">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1.5 ${isSelected ? 'bg-[#D8A866]' : 'bg-[#B86B14]'}`} />
                        <span className={isSelected ? 'text-[#F5F2EA]' : 'text-[#1E2B22]'}>{c}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Stemknop voor deze optie */}
                <div className={`mt-6 pt-4 border-t ${isSelected ? 'border-white/12' : 'border-[#DDD7C8]'}`}>
                  {votedOption === richting.id ? (
                    <div className={`w-full py-2.5 px-3 rounded-[3px] text-xs font-heading font-bold flex items-center justify-center gap-1.5 ${
                      isSelected ? 'bg-[#2D4A37] text-white' : 'bg-[#E6EFE8] text-[#1E2B22]'
                    }`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Jouw voorkeur is opgeslagen</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(votedOption)}
                      onClick={(e) => handleVoteOption(e, richting.id)}
                      className={`w-full py-2.5 px-3 rounded-[3px] text-xs font-heading font-bold transition-colors ${
                        votedOption
                          ? isSelected
                            ? 'bg-white/10 text-white/40 cursor-not-allowed'
                            : 'bg-[#E5E0D4] text-[#8C877E] cursor-not-allowed'
                          : isSelected
                          ? 'bg-[#B86B14] hover:bg-[#9D580E] text-white cursor-pointer'
                          : 'bg-[#1E2B22] hover:bg-[#B86B14] text-white cursor-pointer'
                      }`}
                    >
                      {votedOption ? 'Je hebt al gestemd' : `Kies Optie ${richting.letter} als voorkeur`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
        >
          <div
            className="relative max-w-5xl w-full bg-[#18231B] border border-white/15 rounded-[6px] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 text-white">
              <span className="text-xs sm:text-sm font-heading font-bold tracking-wide">
                {lightboxImage.title}
              </span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1.5 rounded-[3px] text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Sluit vergroting"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#0F1611] max-h-[82vh] overflow-auto flex items-center justify-center p-2">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.alt}
                className="max-w-full max-h-[78vh] object-contain rounded-[3px]"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
