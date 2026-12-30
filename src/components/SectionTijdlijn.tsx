import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MessageSquare,
  Users,
  FileText,
  Landmark,
  ArrowRight,
  Bell,
} from 'lucide-react';
import { store } from '../services/store';
import { ProjectSettings } from '../types';

interface SectionTijdlijnProps {
  onOpenKaart?: () => void;
  onOpenNewsletter?: () => void;
}

interface TimelineStep {
  step: number;
  timing: string;
  title: string;
  shortStatus: string;
  whatHappens: string;
  yourRole: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TIMELINE_STEPS: TimelineStep[] = [
  {
    step: 1,
    timing: 'Begin 2027',
    title: 'Verkenning Buurthub & Luisteren',
    shortStatus: 'Nu open',
    whatHappens:
      'Voor Rietweg 3 (rotonde N309) liggen drie opties op tafel: Store-in-Store, Mobiliteitshub of SmartHub. Via dit platform halen we voorkeuren, ideeën en aandachtspunten uit Dronten op.',
    yourRole:
      'Geef jouw mening over de drie opties en prioriteiten of zet een idee op de kaart. Gratis, anoniem en direct zichtbaar.',
    icon: MessageSquare,
  },
  {
    step: 2,
    timing: 'Voorjaar 2027',
    title: 'Omgevingstafel & Buurtgesprekken',
    shortStatus: 'Volgende stap',
    whatHappens:
      'In overleg met gemeente Dronten en tijdens bijeenkomsten in de buurt gaan inwoners, ondernemers, mobiliteits- en energiepartners in gesprek over de beste invulling van de Buurthub.',
    yourRole:
      'Kom langs bij de inloop- en gespreksavonden en denk mee over voorzieningen, verkeersveiligheid rond de N309 en lokale energie.',
    icon: Users,
  },
  {
    step: 3,
    timing: 'Zomer 2027',
    title: 'Voorkeursoptie & Technisch Ontwerp',
    shortStatus: 'In voorbereiding',
    whatHappens:
      'Op basis van de participatie werken we de voorkeursrichting (Store-in-Store, Mobiliteitshub of SmartHub) integraal uit: ruimtelijke kwaliteit, verkeer, solarparking, energieopslag en warmte-uitwisseling.',
    yourRole:
      'Bekijk het openbare participatieverslag en reageer op het uitgewerkte ontwerp voor de locatie aan de Rietweg 3.',
    icon: FileText,
  },
  {
    step: 4,
    timing: 'Eind 2027',
    title: 'Besluit Gemeenteraad & Realisatie',
    shortStatus: 'Vervolg',
    whatHappens:
      'Het college van B&W en de gemeenteraad van Dronten besluiten over het vervolg en de ruimtelijke procedure. Bij groen licht start de gefaseerde, organische ontwikkeling van de Buurthub.',
    yourRole:
      'Je blijft op de hoogte via het openbare dossier en automatische updates als je je aanmeldt voor de nieuwsbrief.',
    icon: Landmark,
  },
];

export const SectionTijdlijn: React.FC<SectionTijdlijnProps> = ({
  onOpenKaart,
  onOpenNewsletter,
}) => {
  const [settings, setSettings] = useState<ProjectSettings>(store.getSettings());
  const currentStep = Math.min(Math.max(settings.currentPhase || 1, 1), 4);
  const [selectedStep, setSelectedStep] = useState<number>(currentStep);

  useEffect(() => {
    const unsub = store.subscribe(() => {
      const next = store.getSettings();
      setSettings(next);
    });
    return unsub;
  }, []);

  const activeDetail =
    TIMELINE_STEPS.find((s) => s.step === selectedStep) || TIMELINE_STEPS[0];

  return (
    <section
      id="tijdlijn"
      className="py-20 md:py-28 bg-[#FFFFFF] border-b border-[#DDD7C8]"
      aria-labelledby="tijdlijn-heading"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <span className="text-[11px] sm:text-xs uppercase tracking-[0.18em] font-heading font-extrabold text-[#7A5328] block mb-4">
              06 · Routekaart · Waar staan we nu?
            </span>
            <h2
              id="tijdlijn-heading"
              className="font-heading font-extrabold tracking-[-0.025em] text-[#1E2B22] leading-[1.1]"
              style={{ fontSize: 'clamp(1.7rem, 3vw, 2.45rem)' }}
            >
              Zo pakken we het aan,
              <br />
              stap voor stap.
            </h2>
            <p className="text-sm sm:text-base text-[#4E5A51] font-body mt-4 leading-relaxed">
              We zitten in de verkenningsfase voor Rietweg 3 (rotonde N309). Er is nog niets definitief besloten tussen Store-in-Store, Mobiliteitshub of SmartHub. Hieronder zie je in welke stap we zitten en hoe alle inbreng wordt meegenomen.
            </p>
          </div>

          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-[3px] bg-[#E6EFE8] border border-[#2D4A37]/25 text-xs font-heading font-bold text-[#1E2B22] self-start lg:self-end shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B86B14] animate-pulse shrink-0" />
            <span>
              We zitten nu in Stap {currentStep} van {TIMELINE_STEPS.length}
            </span>
          </div>
        </div>

        {/* Visual Progress Line + 4 Phase Cards */}
        <div className="relative">
          {/* Desktop horizontal connector line */}
          <div
            className="hidden lg:block absolute top-[28px] left-[40px] right-[40px] h-0.5 bg-[#DDD7C8] z-0"
            aria-hidden="true"
          >
            <div
              className="h-full bg-[#B86B14] transition-all duration-500"
              style={{
                width: `${((currentStep - 1) / (TIMELINE_STEPS.length - 1)) * 100}%`,
              }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 relative z-10">
            {TIMELINE_STEPS.map((item) => {
              const Icon = item.icon;
              const isCompleted = item.step < currentStep;
              const isCurrent = item.step === currentStep;
              const isSelected = item.step === selectedStep;

              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setSelectedStep(item.step)}
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-pressed={isSelected}
                  className={`text-left rounded-[6px] p-5 sm:p-6 border transition-all flex flex-col justify-between gap-4 cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#B86B14] focus-visible:ring-offset-2 ${
                    isCurrent
                      ? 'bg-[#E6EFE8] border-2 border-[#1E2B22] shadow-sm'
                      : isSelected
                      ? 'bg-[#F5F2EA] border-2 border-[#7A5328] shadow-xs'
                      : 'bg-[#F5F2EA] border-[#DDD7C8] hover:border-[#7A5328]/70'
                  }`}
                >
                  <div>
                    {/* Top row: Step circle + Status label */}
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div
                        className={`w-9 h-9 rounded-[4px] flex items-center justify-center font-heading font-black text-sm shrink-0 border transition-colors ${
                          isCompleted
                            ? 'bg-[#2D4A37] border-[#2D4A37] text-white'
                            : isCurrent
                            ? 'bg-[#B86B14] border-[#B86B14] text-white shadow-xs'
                            : 'bg-[#FFFFFF] border-[#DDD7C8] text-[#1E2B22]'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          item.step
                        )}
                      </div>

                      <span
                        className={`text-[10px] font-heading uppercase tracking-[0.12em] font-extrabold px-2.5 py-1 rounded-[3px] ${
                          isCompleted
                            ? 'bg-[#2D4A37]/15 text-[#2D4A37]'
                            : isCurrent
                            ? 'bg-[#1E2B22] text-white'
                            : 'bg-[#FFFFFF] text-[#6B675E] border border-[#DDD7C8]'
                        }`}
                      >
                        {isCompleted
                          ? 'Afgerond'
                          : isCurrent
                          ? `Nu bezig · ${item.timing}`
                          : item.timing}
                      </span>
                    </div>

                    {/* Title & Icon */}
                    <div className="flex items-start gap-2.5 mb-2">
                      <Icon
                        className={`w-4 h-4 shrink-0 mt-1 ${
                          isCurrent ? 'text-[#B86B14]' : 'text-[#7A5328]'
                        }`}
                      />
                      <h3 className="text-base font-heading font-extrabold text-[#1E2B22] leading-snug">
                        {item.title}
                      </h3>
                    </div>

                    <p className="text-xs text-[#4E5A51] font-body leading-relaxed">
                      {item.whatHappens}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#DDD7C8] text-[11px] text-[#1E2B22] font-body">
                    <span className="font-heading font-extrabold uppercase tracking-[0.1em] text-[#7A5328] block mb-1">
                      Jouw rol
                    </span>
                    <span className="text-[#4E5A51] leading-snug block">
                      {item.yourRole}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Action Strip for Selected Step */}
        <div className="mt-6 p-5 sm:p-6 rounded-[6px] bg-[#F5F2EA] border border-[#DDD7C8] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-[4px] bg-[#1E2B22] text-[#D8A866] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-[0.14em] font-heading font-extrabold text-[#7A5328] block">
                Stap {activeDetail.step} · {activeDetail.timing} · {activeDetail.title}
              </span>
              <p className="text-xs sm:text-sm text-[#1E2B22] font-body mt-0.5 leading-relaxed">
                {activeDetail.step === 1
                  ? 'Je kunt vandaag al meedoen. Geef aan wat jij belangrijk vindt of zet een eigen idee op de kaart.'
                  : 'Wil je automatisch een berichtje krijgen zodra de volgende stap start of een bijeenkomst wordt gepland?'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {activeDetail.step === 1 ? (
              <>
                <a
                  href="#participatie"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-xs font-heading font-bold transition-colors shadow-xs"
                >
                  <span>Geef jouw mening</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                {onOpenKaart && (
                  <button
                    type="button"
                    onClick={onOpenKaart}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-[3px] bg-[#FFFFFF] hover:bg-[#E6EFE8] text-[#1E2B22] border border-[#DDD7C8] text-xs font-heading font-bold transition-colors cursor-pointer"
                  >
                    <span>Zet idee op de kaart</span>
                  </button>
                )}
              </>
            ) : (
              onOpenNewsletter && (
                <button
                  type="button"
                  onClick={onOpenNewsletter}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-xs font-heading font-bold transition-colors shadow-xs cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Houd mij op de hoogte</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
