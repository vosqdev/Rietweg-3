import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TrendingUp,
  Users,
  Lightbulb,
  CheckCircle2,
  Clock,
  ThumbsUp,
  Compass,
  ArrowUpRight,
  Filter,
  BarChart3,
  PieChart,
  ShieldCheck,
  Download,
  Share2,
  ChevronRight,
  MapPin,
  Heart,
  FileText,
  MessageSquare,
  Shield,
  Layers,
  FileSpreadsheet,
  FileCode,
} from 'lucide-react';
import { store } from '../services/store';
import { MapIdea, ParticipationResponse, ProjectSettings } from '../types';

const CATEGORY_BADGES: Record<string, { label: string; bg: string; text: string }> = {
  idee: { label: 'Idee', bg: 'bg-[#FEF3C7]', text: 'text-[#92400E]' },
  groen: { label: 'Groen', bg: 'bg-[#DCFCE7]', text: 'text-[#166534]' },
  wonen: { label: 'Wonen', bg: 'bg-[#DBEAFE]', text: 'text-[#1E40AF]' },
  verkeer: { label: 'Verkeer', bg: 'bg-[#F3E8FF]', text: 'text-[#6B21A8]' },
  water: { label: 'Water', bg: 'bg-[#E0F2FE]', text: 'text-[#0369A1]' },
  natuur: { label: 'Natuur', bg: 'bg-[#D1FAE5]', text: 'text-[#065F46]' },
  energie: { label: 'Energie', bg: 'bg-[#FFEDD5]', text: 'text-[#9A3412]' },
  behouden: { label: 'Behouden', bg: 'bg-[#FFE4E6]', text: 'text-[#9F1239]' },
  aandachtspunt: { label: 'Aandachtspunt', bg: 'bg-[#FEE2E2]', text: 'text-[#991B1B]' },
};

export const SectionParticipatieDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'alles' | 'denkrichtingen' | 'doelgroepen' | 'prioriteiten' | 'ideeen'>('alles');
  const [settings, setSettings] = useState<ProjectSettings>(store.getSettings());
  const [ideas, setIdeas] = useState<MapIdea[]>(store.getApprovedIdeas());
  const [responses, setResponses] = useState<ParticipationResponse[]>(store.getResponses());
  const [stats, setStats] = useState(store.getParticipationStats());
  const [isSystemAdmin, setIsSystemAdmin] = useState(store.isSystemAdmin());
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  useEffect(() => {
    const unsub = store.subscribe(() => {
      setSettings(store.getSettings());
      setIdeas(store.getApprovedIdeas());
      setResponses(store.getResponses());
      setStats(store.getParticipationStats());
      setIsSystemAdmin(store.isSystemAdmin());
    });
    return () => unsub();
  }, []);

  // Live counts starting at 0 (no fictional baseline data)
  const woonwensenList = useMemo(() => {
    return responses.filter((r) => r.type === 'woonwens');
  }, [responses]);

  const liveWoonwensenCount = woonwensenList.length;

  const optionResponses = useMemo(() => {
    return responses.filter((r) => r.type === 'variant_preference');
  }, [responses]);

  const totalOptionVotes = optionResponses.length;

  const totalVotesCount = useMemo(() => {
    const liveIdeaVotes = ideas.reduce((acc, cur) => acc + (cur.votesCount || 0), 0);
    return liveIdeaVotes + responses.length;
  }, [ideas, responses]);

  const totalIdeasCount = ideas.length;

  const totalParticipantsCount = stats.uniqueParticipants;

  // Live priority breakdown from SectionPrioriteiten responses (starts at 0%)
  const priorityBreakdown = useMemo(() => {
    const priorityResponses = responses.filter((r) => r.type === 'priorities');
    const total = priorityResponses.length;

    const countFor = (keys: string[]) =>
      priorityResponses.filter((r) =>
        (r.selectedKeys || []).some((k) => keys.includes(k))
      ).length;

    const items = [
      {
        key: 'smarthub',
        label: 'Solarparking, lokale energieopwek & energieopslag (SmartHub)',
        votes: countFor(['Solarparking & laadinfrastructuur', 'Lokale energieopwek & energieopslag']),
        icon: '⚡',
      },
      {
        key: 'supermarkt',
        label: 'Supermarkt met sport- en horecavoorziening erboven (Store-in-Store)',
        votes: countFor(['Supermarkt & dagelijkse voorzieningen', 'Sport- en horecavoorziening boven winkel']),
        icon: '🛒',
      },
      {
        key: 'mobiliteit',
        label: 'Mobiliteitshub voor openbaar vervoer & auto’s (Ontwikkelperspectief)',
        votes: countFor(['Mobiliteitshub voor OV & auto’s', 'Duurzame distributie & deelmobiliteit']),
        icon: '🚌',
      },
      {
        key: 'n309',
        label: 'Verkeersveiligheid en veilige fietsroutes rond de rotonde N309',
        votes: countFor(['Verkeersveiligheid rond rotonde N309', 'Veilige fiets- en wandelverbindingen']),
        icon: '🚲',
      },
      {
        key: 'warmte',
        label: 'Warmte-uitwisseling, lokaal voedsel & circulaire cross-overs',
        votes: countFor(['Warmte-uitwisseling voor de omgeving', 'Circulaire producten & lokaal voedsel']),
        icon: '♻️',
      },
      {
        key: 'groen',
        label: 'Groene inpassing, klimaatadaptatie en behoud van ruimtelijke kwaliteit',
        votes: countFor(['Klimaatadaptatie & groen rond de hub']),
        icon: '🌳',
      },
    ];

    return items.map((item) => ({
      ...item,
      pct: total > 0 ? Math.round((item.votes / total) * 100) : 0,
    }));
  }, [responses]);

  // Live gebruikersgroepen breakdown from SectionDoelgroepen responses (starts at 0%)
  const targetGroupBreakdown = useMemo(() => {
    const targetResponses = responses.filter((r) => r.type === 'target_groups');
    const counts: Record<string, number> = {
      BUURTBEWONERS: 0,
      'FORENSEN & OV': 0,
      'SPORTERS & HORECA': 0,
      'ONDERNEMERS & ENERGIE': 0,
    };

    targetResponses.forEach((r) => {
      (r.selectedKeys || []).forEach((key) => {
        if (key in counts) {
          counts[key] += 1;
        }
      });
    });

    const sum = Object.values(counts).reduce((acc, v) => acc + v, 0);

    return [
      {
        label: 'Buurtbewoners & gezinnen (dagelijkse voorziening & energie)',
        pct: sum > 0 ? Math.round((counts.BUURTBEWONERS / sum) * 100) : 0,
        count: counts.BUURTBEWONERS,
        color: '#3D5A45',
      },
      {
        label: 'Forensen & OV-reizigers (Mobiliteitshub rotonde N309)',
        pct: sum > 0 ? Math.round((counts['FORENSEN & OV'] / sum) * 100) : 0,
        count: counts['FORENSEN & OV'],
        color: '#52796F',
      },
      {
        label: 'Sporters & bezoekers (sport- & horecavoorziening boven winkel)',
        pct: sum > 0 ? Math.round((counts['SPORTERS & HORECA'] / sum) * 100) : 0,
        count: counts['SPORTERS & HORECA'],
        color: '#8C7B6B',
      },
      {
        label: 'Lokale ondernemers & energiegemeenschap (circulaire cross-overs)',
        pct: sum > 0 ? Math.round((counts['ONDERNEMERS & ENERGIE'] / sum) * 100) : 0,
        count: counts['ONDERNEMERS & ENERGIE'],
        color: '#A8A29E',
      },
    ];
  }, [responses]);

  // Live stemverhouding voor de 3 opties aan Rietweg 3 (starts at 0 / 0%)
  const denkrichtingenBreakdown = useMemo(() => {
    const counts = { 'optie-1': 0, 'optie-2': 0, 'optie-3': 0 };
    optionResponses.forEach((r) => {
      const key = r.selectedKeys?.[0];
      if (key === 'optie-1' || key === 'optie-2' || key === 'optie-3') {
        counts[key] += 1;
      }
    });

    const total = counts['optie-1'] + counts['optie-2'] + counts['optie-3'];

    return [
      {
        id: '3',
        title: 'Optie 3: SmartHub (Combinatie Optie 1 + 2)',
        subtitle: 'Store-in-Store én Mobiliteitshub gecombineerd met solarparking, energieopwekking, opslag en warmte-uitwisseling',
        pct: total > 0 ? Math.round((counts['optie-3'] / total) * 100) : 0,
        votes: counts['optie-3'],
        color: '#3D5A45',
        badgeBg: 'bg-[#E3ECE5]',
        badgeText: 'text-[#2C4030]',
        keyArgument: 'Brengt Optie 1 (supermarkt + sport/horeca) en Optie 2 (OV/auto-mobiliteitshub) samen met solarparking, lokale energieopwekking, opslag en circulaire cross-overs.',
      },
      {
        id: '1',
        title: 'Optie 1: Store-in-Store Concept',
        subtitle: 'Begane grond supermarkt met daarboven een sport- en horecavoorziening',
        pct: total > 0 ? Math.round((counts['optie-1'] / total) * 100) : 0,
        votes: counts['optie-1'],
        color: '#5C7262',
        badgeBg: 'bg-[#EAE4D7]',
        badgeText: 'text-[#3E382E]',
        keyArgument: 'Slim gestapeld vastgoed dat dagelijkse boodschappen, bewegen en ontmoeting op één goed bereikbare plek samenbrengt.',
      },
      {
        id: '2',
        title: 'Optie 2: Mobiliteitshub (OV & Auto’s)',
        subtitle: 'Overstappunt voor openbaar vervoer en auto’s (conform Ontwikkelperspectief Dronten)',
        pct: total > 0 ? Math.round((counts['optie-2'] / total) * 100) : 0,
        votes: counts['optie-2'],
        color: '#8C7B6B',
        badgeBg: 'bg-[#F2ECE4]',
        badgeText: 'text-[#5C4A3A]',
        keyArgument: 'Sterk knooppunt aan de rotonde N309 voor overstap tussen auto, OV, deelmobiliteit, snelladen en fiets.',
      },
    ];
  }, [optionResponses]);

  const handleVoteIdea = (id: string) => {
    store.toggleVote(id);
  };

  const showDownloadNotice = (label: string) => {
    setDownloadSuccess(label);
    setTimeout(() => setDownloadSuccess(null), 3500);
  };

  const handleDownloadPlangebied = () => {
    const data = store.exportPlangebiedGeoJSON();
    store.downloadBlob(
      data,
      `plangebied_dronten_rietweg3_${new Date().toISOString().slice(0, 10)}.geojson`,
      'application/geo+json;charset=utf-8;'
    );
    showDownloadNotice('Plangebied (.geojson) gedownload!');
  };

  const handleDownloadEnquetes = () => {
    const data = store.exportEnquetesCSV();
    store.downloadBlob(
      data,
      `participatie_enquetes_rietweg3_dronten_${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8;'
    );
    showDownloadNotice('Enquêtes (.csv) gedownload!');
  };

  const handleDownloadStatsJSON = () => {
    const data = store.exportDashboardStatsJSON();
    store.downloadBlob(
      data,
      `dashboard_statistieken_rietweg3_dronten_${new Date().toISOString().slice(0, 10)}.json`,
      'application/json;charset=utf-8;'
    );
    showDownloadNotice('Statistieken (.json) gedownload!');
  };

  const handleDownloadStatsCSV = () => {
    const data = store.exportDashboardStatsCSV();
    store.downloadBlob(
      data,
      `dashboard_statistieken_rietweg3_dronten_${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8;'
    );
    showDownloadNotice('Statistieken (.csv) gedownload!');
  };

  return (
    <section id="participatie-dashboard" className="py-20 md:py-28 bg-[#FFFFFF] border-b border-[#DDD7C8]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* MAIN DASHBOARD CONTAINER */}
        <div className="bg-[#F5F2EA] border border-[#DDD7C8] rounded-[6px] p-6 sm:p-10 shadow-xs relative overflow-hidden">
          
          {/* 1. HEADER SECTION */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pb-8 border-b border-[#DDD7C8]">
            <div>
              <span className="text-[11px] sm:text-xs uppercase tracking-[0.18em] font-heading font-extrabold text-[#7A5328] block mb-3">
                07 · Wat zeggen buren tot nu toe?
              </span>
              <h2
                className="font-heading font-extrabold tracking-[-0.025em] text-[#1E2B22] leading-[1.1]"
                style={{ fontSize: 'clamp(1.7rem, 3vw, 2.45rem)' }}
              >
                Wat zeggen inwoners en buren?
              </h2>
              <p className="text-sm sm:text-base text-[#4E5A51] font-body max-w-3xl leading-relaxed mt-3">
                Hier zie je direct wat inwoners uit Dronten en omgeving tot nu toe hebben gestemd op de drie opties (Store-in-Store, Mobiliteitshub en SmartHub) en welke ideeën er zijn gedeeld voor de Buurthub aan Rietweg 3.
              </p>
            </div>

            {/* Phase Badge & Conditional Admin Downloads */}
            <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
              <div className="px-3.5 py-1.5 rounded-[3px] bg-[#E6EFE8] border border-[#2D4A37]/25 text-xs font-heading font-bold text-[#1E2B22] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#B86B14]" />
                <span>Stap {settings.currentPhase}: We luisteren eerst</span>
              </div>

              {/* Systeembeheerder Export Layer */}
              {isSystemAdmin && (
                <div className="p-2.5 rounded-[6px] bg-[#FFFFFF] border border-[#DDD7C8] flex flex-col sm:flex-row items-start sm:items-center gap-2 animate-fadeIn">
                  <div className="flex items-center gap-1.5 text-[11px] font-heading text-[#1E2B22] font-bold px-2">
                    <Shield className="w-3.5 h-3.5 text-[#7A5328]" />
                    <span>Systeembeheer Downloads:</span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleDownloadPlangebied}
                      className="px-2.5 py-1 rounded-[3px] bg-[#F5F2EA] hover:bg-[#E6EFE8] text-[#1E2B22] border border-[#DDD7C8] text-xs font-heading font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      title="Download Plangebied GIS Dataset (GeoJSON)"
                    >
                      <Layers className="w-3 h-3 text-[#7A5328]" />
                      <span>Plangebied</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadEnquetes}
                      className="px-2.5 py-1 rounded-[3px] bg-[#F5F2EA] hover:bg-[#E6EFE8] text-[#1E2B22] border border-[#DDD7C8] text-xs font-heading font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      title="Download Enquête reacties (CSV)"
                    >
                      <FileSpreadsheet className="w-3 h-3 text-[#7A5328]" />
                      <span>Enquêtes</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadStatsJSON}
                      className="px-2.5 py-1 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-xs font-heading font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      title="Download Volledig Analytics Rapport (JSON)"
                    >
                      <BarChart3 className="w-3 h-3 text-white" />
                      <span>Statistieken</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadStatsCSV}
                      className="px-2.5 py-1 rounded-[3px] bg-[#F5F2EA] hover:bg-[#E6EFE8] text-[#1E2B22] border border-[#DDD7C8] text-[11px] font-heading font-bold transition-colors cursor-pointer"
                      title="Download Statistieken Tabel (CSV)"
                    >
                      CSV
                    </button>
                  </div>
                </div>
              )}

              {/* Toast for download feedback */}
              {downloadSuccess && (
                <div className="text-xs text-[#1E2B22] bg-[#E6EFE8] border border-[#2D4A37]/30 px-3 py-1 rounded-[3px] flex items-center gap-1.5 animate-fadeIn">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2D4A37]" />
                  <span>{downloadSuccess}</span>
                </div>
              )}
            </div>
          </div>

          {/* 2. TOP METRICS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-10">
            {/* Card 1: Totaal Stemmen */}
            <div className="bg-[#FFFFFF] border border-[#DDD7C8] hover:border-[#7A5328]/60 transition-all rounded-[6px] p-6 flex flex-col justify-between shadow-2xs">
              <div>
                <span className="text-[11px] font-heading uppercase tracking-[0.14em] text-[#7A5328] block mb-2 font-extrabold">
                  Aantal stemmen
                </span>
                <div className="text-3xl sm:text-4xl font-heading font-black text-[#1E2B22] tracking-tight">
                  {totalVotesCount}
                </div>
              </div>
              <div className="mt-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#1E2B22] font-heading font-bold bg-[#E6EFE8] px-2.5 py-1 rounded-[3px]">
                  <TrendingUp className="w-3.5 h-3.5 text-[#2D4A37]" />
                  <span>{totalVotesCount === 0 ? 'Nog geen stemmen' : 'Live bijgehouden'}</span>
                </span>
              </div>
            </div>

            {/* Card 2: Ingebrachte Ideeën */}
            <div className="bg-[#FFFFFF] border border-[#DDD7C8] hover:border-[#7A5328]/60 transition-all rounded-[6px] p-6 flex flex-col justify-between shadow-2xs">
              <div>
                <span className="text-[11px] font-heading uppercase tracking-[0.14em] text-[#7A5328] block mb-2 font-extrabold">
                  Gedeelde ideeën
                </span>
                <div className="text-3xl sm:text-4xl font-heading font-black text-[#1E2B22] tracking-tight">
                  {totalIdeasCount}
                </div>
              </div>
              <div className="mt-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#1E2B22] font-heading font-bold bg-[#E6EFE8] px-2.5 py-1 rounded-[3px]">
                  <Heart className="w-3.5 h-3.5 text-[#2D4A37]" />
                  <span>{totalIdeasCount === 0 ? 'Deel het eerste idee' : 'Goedgekeurde ideeën'}</span>
                </span>
              </div>
            </div>

            {/* Card 3: Enquête Deelnemers & Woonwensen */}
            <div className="bg-[#FFFFFF] border border-[#DDD7C8] hover:border-[#7A5328]/60 transition-all rounded-[6px] p-6 flex flex-col justify-between shadow-2xs">
              <div>
                <span className="text-[11px] font-heading uppercase tracking-[0.14em] text-[#7A5328] block mb-2 font-extrabold">
                  Mensen die meedachten
                </span>
                <div className="text-3xl sm:text-4xl font-heading font-black text-[#1E2B22] tracking-tight">
                  {totalParticipantsCount}
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#1E2B22] font-heading font-bold bg-[#F5F2EA] px-2.5 py-1 rounded-[3px] border border-[#DDD7C8] w-fit">
                  <Users className="w-3.5 h-3.5 text-[#7A5328]" />
                  <span>Buurthub · Rietweg 3</span>
                </span>
                {liveWoonwensenCount > 0 && (
                  <span className="text-[10px] text-[#6B675E] font-body">
                    +{liveWoonwensenCount} extra {liveWoonwensenCount === 1 ? 'reactie' : 'reacties'} via Woondata
                  </span>
                )}
              </div>
            </div>

            {/* Card 4: Huidige Fase */}
            <div className="bg-[#FFFFFF] border border-[#DDD7C8] hover:border-[#7A5328]/60 transition-all rounded-[6px] p-6 flex flex-col justify-between shadow-2xs">
              <div>
                <span className="text-[11px] font-heading uppercase tracking-[0.14em] text-[#7A5328] block mb-2 font-extrabold">
                  Waar staan we nu?
                </span>
                <div className="text-xl sm:text-2xl font-heading font-black text-[#1E2B22] tracking-tight leading-tight">
                  Stap 1: We luisteren
                </div>
              </div>
              <div className="mt-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#1E2B22] font-heading font-bold bg-[#E6EFE8] px-2.5 py-1 rounded-[3px]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#2D4A37]" />
                  <span>Meedenken staat open</span>
                </span>
              </div>
            </div>
          </div>

          {/* 3. INTERACTIVE TAB FILTER BAR */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-8 border-b border-[#DDD7C8]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('alles')}
                className={`px-4 py-2 rounded-[3px] text-xs font-heading font-bold transition-all cursor-pointer ${
                  activeTab === 'alles'
                    ? 'bg-[#B86B14] text-white shadow-xs'
                    : 'bg-[#FFFFFF] hover:bg-[#E6EFE8] text-[#1E2B22] border border-[#DDD7C8]'
                }`}
              >
                Alles bekijken
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('denkrichtingen')}
                className={`px-4 py-2 rounded-[3px] text-xs font-heading font-bold transition-all cursor-pointer ${
                  activeTab === 'denkrichtingen'
                    ? 'bg-[#B86B14] text-white shadow-xs'
                    : 'bg-[#FFFFFF] hover:bg-[#E6EFE8] text-[#1E2B22] border border-[#DDD7C8]'
                }`}
              >
                3 opties (1/2/3)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('prioriteiten')}
                className={`px-4 py-2 rounded-[3px] text-xs font-heading font-bold transition-all cursor-pointer ${
                  activeTab === 'prioriteiten'
                    ? 'bg-[#B86B14] text-white shadow-xs'
                    : 'bg-[#FFFFFF] hover:bg-[#E6EFE8] text-[#1E2B22] border border-[#DDD7C8]'
                }`}
              >
                Belangrijkste thema’s
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('doelgroepen')}
                className={`px-4 py-2 rounded-[3px] text-xs font-heading font-bold transition-all cursor-pointer ${
                  activeTab === 'doelgroepen'
                    ? 'bg-[#B86B14] text-white shadow-xs'
                    : 'bg-[#FFFFFF] hover:bg-[#E6EFE8] text-[#1E2B22] border border-[#DDD7C8]'
                }`}
              >
                Voor wie &amp; functies
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ideeen')}
                className={`px-4 py-2 rounded-[3px] text-xs font-heading font-bold transition-all cursor-pointer ${
                  activeTab === 'ideeen'
                    ? 'bg-[#B86B14] text-white shadow-xs'
                    : 'bg-[#FFFFFF] hover:bg-[#E6EFE8] text-[#1E2B22] border border-[#DDD7C8]'
                }`}
              >
                Ideeën van buren ({ideas.length + liveWoonwensenCount})
              </button>
            </div>

            <div className="text-xs text-[#6B675E] font-heading font-bold hidden sm:block">
              Direct bijgewerkt
            </div>
          </div>

          {/* 4. DETAILED OUTCOME MODULES */}
          <div className="space-y-6">
            
            {/* --- SECTION: DENKRICHTINGEN OUTCOMES --- */}
            {(activeTab === 'alles' || activeTab === 'denkrichtingen') && (
              <div className="bg-[#FFFFFF] border border-[#DDD7C8] rounded-[6px] p-6 sm:p-7">
                <div className="flex items-center justify-between pb-4 border-b border-[#DDD7C8] mb-5">
                  <div>
                    <span className="text-[10px] uppercase font-heading tracking-[0.16em] text-[#7A5328] font-extrabold block mb-1">
                      Voorkeuren
                    </span>
                    <h3 className="text-lg font-heading font-black text-[#1E2B22]">
                      Welke optie past het best aan Rietweg 3 (rotonde N309)?
                    </h3>
                  </div>
                  <span className="text-xs font-heading font-bold text-[#6B675E]">
                    {totalOptionVotes} keer gestemd
                  </span>
                </div>

                <div className="space-y-5">
                  {denkrichtingenBreakdown.map((item) => (
                    <div key={item.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-[3px] flex items-center justify-center font-heading font-extrabold text-xs bg-[#1E2B22] text-white">
                            {item.id}
                          </span>
                          <span className="font-heading font-bold text-[#1E2B22]">{item.title}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[#6B675E] text-xs">{item.votes} stemmen</span>
                          <span className="font-heading font-black text-sm text-[#1E2B22]">
                            {item.pct}%
                          </span>
                        </div>
                      </div>

                      <div className="w-full h-3 bg-[#F5F2EA] rounded-full overflow-hidden p-0.5 border border-[#DDD7C8]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${item.pct}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                      </div>

                      <p className="text-[11px] text-[#4E5A51] italic pl-7">
                        {item.keyArgument}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* --- SECTION: KERNWAARDEN & DOELGROEPEN --- */}
            {(activeTab === 'alles' || activeTab === 'prioriteiten' || activeTab === 'doelgroepen') && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Top Prioriteiten & Wat Moet Blijven (7 cols) */}
                {(activeTab === 'alles' || activeTab === 'prioriteiten') && (
                  <div className={`${activeTab === 'prioriteiten' ? 'lg:col-span-12' : 'lg:col-span-7'} bg-[#FFFFFF] border border-[#DDD7C8] rounded-[6px] p-6 sm:p-7`}>
                    <div className="flex items-center justify-between pb-4 border-b border-[#DDD7C8] mb-5">
                      <div>
                        <span className="text-[10px] uppercase font-heading tracking-[0.16em] text-[#7A5328] font-extrabold block mb-1">
                          Belangrijk voor de buurt
                        </span>
                        <h3 className="text-lg font-heading font-black text-[#1E2B22]">
                          Wat vinden inwoners het belangrijkst voor Rietweg 3?
                        </h3>
                      </div>
                      <span className="text-xs font-heading font-bold text-[#6B675E]">% vindt dit belangrijk</span>
                    </div>

                    <div className="space-y-4">
                      {priorityBreakdown.map((p) => (
                        <div key={p.key} className="space-y-1">
                          <div className="flex items-center justify-between text-xs sm:text-sm">
                            <span className="font-medium text-[#1E2B22] flex items-center gap-2">
                              <span>{p.icon}</span>
                              <span>{p.label}</span>
                            </span>
                            <span className="font-heading font-black text-xs sm:text-sm text-[#2D4A37]">
                              {p.pct}%
                            </span>
                          </div>
                          <div className="w-full h-2 bg-[#F5F2EA] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#2D4A37]"
                              style={{ width: `${p.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Doelgroepenbehoefte (5 cols) */}
                {(activeTab === 'alles' || activeTab === 'doelgroepen') && (
                  <div className={`${activeTab === 'doelgroepen' ? 'lg:col-span-12' : 'lg:col-span-5'} bg-[#FFFFFF] border border-[#DDD7C8] rounded-[6px] p-6 sm:p-7 flex flex-col justify-between`}>
                    <div>
                      <div className="flex items-center justify-between pb-4 border-b border-[#DDD7C8] mb-5">
                        <div>
                          <span className="text-[10px] uppercase font-heading tracking-[0.16em] text-[#7A5328] font-extrabold block mb-1">
                            Gebruikers van de Buurthub
                          </span>
                          <h3 className="text-lg font-heading font-black text-[#1E2B22]">
                            Voor wie is Rietweg 3 het meest waardevol?
                          </h3>
                        </div>
                        <Users className="w-4 h-4 text-[#7A5328]" />
                      </div>

                      <div className="space-y-3">
                        {targetGroupBreakdown.map((tg, idx) => (
                          <div key={idx} className="p-3.5 rounded-[4px] bg-[#F5F2EA] border border-[#DDD7C8]">
                            <div className="flex items-center justify-between text-xs mb-1.5">
                              <span className="font-medium text-[#1E2B22]">{tg.label}</span>
                              <span className="font-heading font-black text-sm" style={{ color: tg.color }}>
                                {tg.pct}%
                              </span>
                            </div>
                            <div className="w-full h-2 bg-[#E5E0D4] rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${tg.pct}%`, backgroundColor: tg.color }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 p-4 rounded-[4px] bg-[#E6EFE8] border border-[#2D4A37]/20 text-xs text-[#1E2B22] leading-relaxed space-y-2">
                      <div>
                        💡 <strong>Spil en schakel voor Dronten:</strong> Op Rietweg 3 verkennen we een multifunctionele Buurthub die voorzieningen, mobiliteit, energieopslag en warmte-uitwisseling verbindt voor de hele omgeving.
                      </div>
                      <div className="pt-2 border-t border-[#2D4A37]/15 text-[11px] text-[#1E2B22] flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#B86B14] shrink-0"></span>
                        <span><strong>Direct inzichtelijk:</strong> Alle voorkeuren en kaartideeën worden direct meegenomen in het openbare participatieverslag.</span>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* --- SECTION: INGEBRACHTE IDEEËN & STATUS --- */}
            {(activeTab === 'alles' || activeTab === 'ideeen') && (
              <div className="bg-[#FFFFFF] border border-[#DDD7C8] rounded-[6px] p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#DDD7C8] mb-6 gap-4">
                  <div>
                    <span className="text-[10px] uppercase font-heading tracking-[0.16em] text-[#7A5328] font-extrabold block mb-1">
                      Ideeën van buren
                    </span>
                    <h3 className="text-lg sm:text-xl font-heading font-black text-[#1E2B22]">
                      Gedeelde ideeën &amp; woonwensen
                    </h3>
                    <p className="text-xs text-[#4E5A51] mt-0.5">
                      Een overzicht van alle goedgekeurde ideeën van inwoners uit Dronten en omgeving. Je kunt een duimpje geven als je het ermee eens bent.
                    </p>
                  </div>

                  <a
                    href="#kaart"
                    className="px-4 py-2.5 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-xs font-heading font-bold flex items-center gap-1.5 transition-colors self-start sm:self-auto shadow-xs"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>Deel zelf een idee</span>
                  </a>
                </div>

                {/* Ideas & Woonwensen Grid */}
                {ideas.length === 0 && woonwensenList.length === 0 ? (
                  <div className="rounded-[6px] bg-[#F5F2EA] border border-dashed border-[#DDD7C8] p-8 text-center space-y-3">
                    <Lightbulb className="w-7 h-7 text-[#B86B14] mx-auto" />
                    <p className="text-sm font-heading font-bold text-[#1E2B22]">
                      Er zijn nog geen ideeën gedeeld.
                    </p>
                    <p className="text-xs text-[#4E5A51] max-w-md mx-auto leading-relaxed">
                      Wees de eerste om een idee of aandachtspunt voor de Rietweg 3 op de kaart te zetten. Zodra ideeën zijn ingediend verschijnen ze hier.
                    </p>
                  </div>
                ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Live Woonwensen from Woondata */}
                  {woonwensenList.map((w) => (
                    <div
                      key={w.id}
                      className="bg-[#F5F2EA] border border-[#B86B14]/45 hover:border-[#B86B14] rounded-[6px] p-5 flex flex-col justify-between transition-all shadow-2xs"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="px-2.5 py-0.5 rounded-[3px] text-[10px] font-heading font-extrabold uppercase tracking-wider bg-[#B86B14]/15 text-[#7A5328]">
                            Woonwens
                          </span>
                          <span className="px-2 py-0.5 rounded-[3px] text-[10px] font-heading font-bold bg-[#E6EFE8] text-[#1E2B22] flex items-center gap-1">
                            <CheckCircle2 className="w-2.5 h-2.5 text-[#2D4A37]" />
                            <span>Woningzoekend</span>
                          </span>
                        </div>

                        <h4 className="text-sm font-heading font-extrabold text-[#1E2B22] mb-1 leading-snug">
                          {w.woonwensData?.woningtype || 'Woonwens'}
                        </h4>
                        <div className="text-[11px] text-[#7A5328] font-medium mb-2">
                          Doelgroep: {w.woonwensData?.doelgroep || 'Woningzoekende'} • {w.woonwensData?.prijsklasse}
                        </div>
                        {w.woonwensData?.toelichting && (
                          <p className="text-xs text-[#4E5A51] leading-relaxed line-clamp-3 mb-3">
                            "{w.woonwensData.toelichting}"
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[#DDD7C8] flex items-center justify-between text-xs">
                        <span className="text-[#6B675E] text-[11px] truncate max-w-[130px]">
                          {w.woonwensData?.naam || 'Woningzoekende'}
                        </span>
                        <span className="text-[10px] text-[#6B675E]">
                          {new Date(w.createdAt).toLocaleDateString('nl-NL')}
                        </span>
                      </div>
                    </div>
                  ))}

                  {/* Standard Ideas */}
                  {ideas.slice(0, Math.max(3, 6 - woonwensenList.length)).map((idea) => {
                    const badge = CATEGORY_BADGES[idea.category] || {
                      label: idea.category,
                      bg: 'bg-[#E6EFE8]',
                      text: 'text-[#1E2B22]',
                    };

                    return (
                      <div
                        key={idea.id}
                        className="bg-[#F5F2EA] border border-[#DDD7C8] hover:border-[#7A5328]/60 rounded-[6px] p-5 flex flex-col justify-between transition-all shadow-2xs"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className={`px-2.5 py-0.5 rounded-[3px] text-[10px] font-heading font-extrabold uppercase tracking-wider ${badge.bg} ${badge.text}`}>
                              {badge.label}
                            </span>
                            <span className="px-2 py-0.5 rounded-[3px] text-[10px] font-heading font-bold bg-[#E6EFE8] text-[#1E2B22] flex items-center gap-1">
                              <CheckCircle2 className="w-2.5 h-2.5 text-[#2D4A37]" />
                              <span>In verkenning</span>
                            </span>
                          </div>

                          <h4 className="text-sm font-heading font-extrabold text-[#1E2B22] mb-1.5 line-clamp-2">
                            {idea.title}
                          </h4>
                          <p className="text-xs text-[#4E5A51] leading-relaxed line-clamp-3 mb-3">
                            {idea.description}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[#DDD7C8] flex items-center justify-between text-xs">
                          <span className="text-[#6B675E] text-[11px] truncate max-w-[130px]">
                            {idea.authorName || 'Inwoner'}
                          </span>

                          <button
                            type="button"
                            onClick={() => handleVoteIdea(idea.id)}
                            className="flex items-center gap-1.5 px-3 py-1 rounded-[3px] bg-[#FFFFFF] hover:bg-[#E6EFE8] border border-[#DDD7C8] text-[#1E2B22] transition-colors cursor-pointer"
                          >
                            <ThumbsUp className="w-3 h-3 text-[#B86B14]" />
                            <span className="font-heading text-xs font-bold">{idea.votesCount}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                )}

                <div className="mt-6 text-center">
                  <a
                    href="#kaart"
                    className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-[#7A5328] hover:text-[#B86B14] transition-colors"
                  >
                    <span>Bekijk alle ideeën op de kaart of zet er zelf eentje bij</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </section>
  );
};
