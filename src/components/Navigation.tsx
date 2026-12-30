import React, { useState, useEffect, useRef } from 'react';
import {
  Menu,
  X,
  Shield,
  BarChart3,
  ChevronDown,
  ArrowUpRight,
  FileText,
  HelpCircle,
  Users,
  MapPin,
  Clock,
  Building2,
} from 'lucide-react';
import { store } from '../services/store';
import { ProjectSettings } from '../types';

interface NavigationProps {
  onOpenAdmin: () => void;
  onOpenNewsletter: () => void;
  onOpenKaart: () => void;
  onOpenWoondata?: () => void;
  onOpenOmgevingswet?: () => void;
  onOpenInitiatiefnemer?: () => void;
  currentPage?: string;
}

export const Navigation: React.FC<NavigationProps> = ({
  onOpenAdmin,
  onOpenNewsletter,
  onOpenKaart,
  onOpenWoondata,
  onOpenInitiatiefnemer,
  currentPage,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('de-plek');
  const [settings, setSettings] = useState<ProjectSettings>(store.getSettings());
  const [isSystemAdmin, setIsSystemAdmin] = useState<boolean>(store.isSystemAdmin());
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Track active section and scroll state
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);

      // Detect current section on viewport (chapters 01 - 10)
      const sections = [
        'de-plek',
        'waarom-deze-verkenning',
        'participatie',
        'denkrichtingen',
        'doelgroepen',
        'tijdlijn',
        'participatie-dashboard',
        'faq',
      ];

      const scrollPos = window.scrollY + 140;
      for (const sectionId of sections) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(sectionId);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    const unsub = store.subscribe(() => {
      setSettings(store.getSettings());
      setIsSystemAdmin(store.isSystemAdmin());
    });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      unsub();
    };
  }, []);

  // Primary navigation items (4 concise single-line links for a clean, uncluttered header)
  const primaryLinks = [
    { id: 'de-plek', number: '01', label: 'De plek', href: '#de-plek' },
    { id: 'waarom-deze-verkenning', number: '02', label: 'Thema’s', href: '#waarom-deze-verkenning' },
    { id: 'participatie', number: '03', label: 'Meedenken', href: '#participatie' },
    { id: 'denkrichtingen', number: '04', label: '3 opties', href: '#denkrichtingen' },
  ];

  // Secondary items under 'Meer' dropdown (chapters 05 - 08 in sequential order)
  const moreLinks = [
    { id: 'doelgroepen', number: '05', label: 'Voor wie?', href: '#doelgroepen', icon: Users },
    { id: 'tijdlijn', number: '06', label: 'Projecttijdlijn', href: '#tijdlijn', icon: Clock },
    { id: 'participatie-dashboard', number: '07', label: 'Wat zeggen buren?', href: '#participatie-dashboard', icon: BarChart3 },
    { id: 'faq', number: '08', label: 'Veelgestelde vragen', href: '#faq', icon: HelpCircle },
  ];

  const isMoreActive = moreLinks.some((l) => l.id === activeSection);
  const isOverHero = !scrolled && !mobileMenuOpen && currentPage === 'verkenning';

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          isOverHero
            ? 'bg-gradient-to-b from-[#141E17]/80 via-[#141E17]/45 to-transparent border-b border-transparent'
            : 'bg-[#F5F2EA]/95 backdrop-blur-md border-b border-[#DDD7C8] shadow-xs'
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-[76px] flex items-center justify-between gap-4">
          {/* ZONE 1: Links - Crest & Wordmark */}
          <a
            href="#"
            className="group flex items-center gap-2.5 shrink-0 focus:outline-hidden select-none whitespace-nowrap"
            id="nav-logo-link"
          >
            {/* Geometric gable crest */}
            <div className="w-8 h-9 flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 36 42"
                fill="none"
                className="w-7 h-8"
                aria-hidden="true"
              >
                <path
                  d="M18 2L33 12V30L18 40L3 30V12L18 2Z"
                  stroke={isOverHero ? '#D8A866' : '#B86B14'}
                  strokeWidth="1.6"
                />
                <path
                  d="M11 27V18L18 12.5L25 18V27H11Z"
                  stroke={isOverHero ? '#D8A866' : '#B86B14'}
                  strokeWidth="1.5"
                />
                <path
                  d="M16 27V21.5C16 20.4 16.9 19.5 18 19.5C19.1 19.5 20 20.4 20 21.5V27"
                  stroke={isOverHero ? '#D8A866' : '#B86B14'}
                  strokeWidth="1.5"
                />
              </svg>
            </div>

            <div className="flex flex-col justify-center">
              <span
                className={`text-[15px] sm:text-base font-heading font-black uppercase tracking-[0.14em] leading-none transition-colors ${
                  isOverHero ? 'text-white' : 'text-[#1E2B22]'
                }`}
              >
                DRONTEN
              </span>
              <span
                className={`text-[9px] font-heading font-bold uppercase tracking-[0.16em] mt-1 transition-colors ${
                  isOverHero ? 'text-[#D8A866]' : 'text-[#7A5328]'
                }`}
              >
                RIETWEG 3 &middot; BUURTHUB
              </span>
            </div>
          </a>

          {/* ZONE 2: Midden - Rustige, strakke eenregelige navigatie */}
          <nav
            aria-label="Hoofdnavigatie"
            className="hidden lg:flex items-center gap-1 xl:gap-2 font-heading"
          >
            {primaryLinks.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  className={`px-3 py-2 text-[13px] font-bold tracking-[0.01em] whitespace-nowrap transition-colors relative rounded-[3px] ${
                    isOverHero
                      ? isActive
                        ? 'text-white'
                        : 'text-white/85 hover:text-white hover:bg-white/10'
                      : isActive
                      ? 'text-[#1E2B22]'
                      : 'text-[#4A524C] hover:text-[#1E2B22] hover:bg-[#EAE5D9]/60'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      className={`absolute bottom-0.5 left-3 right-3 h-[2px] rounded-full ${
                        isOverHero ? 'bg-[#D8A866]' : 'bg-[#B86B14]'
                      }`}
                    />
                  )}
                </a>
              );
            })}

            {/* 'Meer' dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className={`px-3 py-2 text-[13px] font-bold tracking-[0.01em] whitespace-nowrap transition-colors flex items-center gap-1 cursor-pointer rounded-[3px] relative ${
                  isOverHero
                    ? isMoreActive || dropdownOpen
                      ? 'text-white bg-white/10'
                      : 'text-white/85 hover:text-white hover:bg-white/10'
                    : isMoreActive || dropdownOpen
                    ? 'text-[#1E2B22] bg-[#EAE5D9]/70'
                    : 'text-[#4A524C] hover:text-[#1E2B22] hover:bg-[#EAE5D9]/60'
                }`}
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
              >
                <span>Meer</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
                {isMoreActive && !dropdownOpen && (
                  <span
                    className={`absolute bottom-0.5 left-3 right-3 h-[2px] rounded-full ${
                      isOverHero ? 'bg-[#D8A866]' : 'bg-[#B86B14]'
                    }`}
                  />
                )}
              </button>

              {/* Dropdown Menu */}
              {dropdownOpen && (
                <div className="absolute top-full right-0 mt-2.5 w-72 bg-[#FFFFFF] border border-[#DDD7C8] shadow-xl rounded-[4px] py-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="px-4 py-2 text-[10px] font-heading uppercase tracking-[0.16em] text-[#7A5328] border-b border-[#EFECE3] mb-1 font-extrabold flex items-center justify-between">
                    <span>Meer op deze pagina</span>
                    <span>05 – 08</span>
                  </div>

                  {moreLinks.map((subItem) => {
                    const SubIcon = subItem.icon;
                    const isSubActive = activeSection === subItem.id;
                    return (
                      <a
                        key={subItem.id}
                        href={subItem.href}
                        onClick={() => setDropdownOpen(false)}
                        className={`flex items-center gap-2.5 px-4 py-2.5 text-sm font-body transition-colors ${
                          isSubActive
                            ? 'bg-[#F5F2EA] text-[#1E2B22] font-semibold'
                            : 'text-[#4A524C] hover:bg-[#F5F2EA] hover:text-[#1E2B22]'
                        }`}
                      >
                        <SubIcon className="w-4 h-4 text-[#7A5328] shrink-0" />
                        <span className="text-[11px] font-heading text-[#7A5328] font-bold w-5 shrink-0">
                          {subItem.number}
                        </span>
                        <span className="truncate">{subItem.label}</span>
                      </a>
                    );
                  })}

                  {onOpenInitiatiefnemer && (
                    <div className="mt-1.5 pt-1.5 border-t border-[#EFECE3]">
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          onOpenInitiatiefnemer();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-body text-[#1E2B22] hover:bg-[#F5F2EA] transition-colors cursor-pointer text-left"
                        id="nav-initiatiefnemer-btn"
                      >
                        <Building2 className="w-4 h-4 text-[#B86B14] shrink-0" />
                        <span className="font-semibold">Initiatiefnemer</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </nav>

          {/* ZONE 3: Rechts - Data, Warm Amber CTA, Cirkelvormige Beheerknop */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            {onOpenWoondata && (
              <button
                type="button"
                onClick={onOpenWoondata}
                className={`px-3.5 py-2 rounded-[3px] border text-xs font-heading font-bold tracking-[0.04em] uppercase whitespace-nowrap flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isOverHero
                    ? 'border-white/35 bg-black/25 hover:bg-white/15 text-white'
                    : 'border-[#DDD7C8] hover:border-[#1E2B22] bg-white hover:bg-[#EFECE3] text-[#1E2B22]'
                }`}
                id="nav-woondata-btn"
                title="Bekijk cijfers en data voor Dronten"
              >
                <BarChart3 className={`w-3.5 h-3.5 shrink-0 ${isOverHero ? 'text-[#D8A866]' : 'text-[#7A5328]'}`} />
                <span>Data</span>
              </button>
            )}

            {/* Primaire Warm-Amber CTA */}
            <button
              type="button"
              onClick={onOpenKaart}
              className="px-4 py-2 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white font-heading font-bold text-xs tracking-wide whitespace-nowrap flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              id="nav-kaart-btn"
              title="Zet jouw idee op de kaart of bekijk ideeën van buren"
            >
              <span>Kaart met ideeën</span>
              <span aria-hidden="true">→</span>
            </button>

            {/* Circular Admin Button */}
            <button
              type="button"
              onClick={onOpenAdmin}
              className={`w-9 h-9 rounded-full border transition-colors flex items-center justify-center shrink-0 cursor-pointer ${
                isSystemAdmin
                  ? 'border-[#B86B14] bg-[#B86B14]/15 text-[#B86B14]'
                  : isOverHero
                  ? 'border-white/40 bg-black/25 text-white hover:bg-white/15'
                  : 'border-[#DDD7C8] bg-white text-[#4A524C] hover:border-[#1E2B22] hover:text-[#1E2B22]'
              }`}
              title={isSystemAdmin ? 'Systeembeheerder Actief' : 'Systeembeheer Toegang'}
              id="nav-admin-btn"
              aria-label="Systeembeheer"
            >
              <Shield className="w-4 h-4" />
            </button>
          </div>

          {/* Tablet & Mobile Right Trigger: Hamburger + Admin */}
          <div className="flex items-center space-x-2 lg:hidden">
            <button
              type="button"
              onClick={onOpenAdmin}
              className={`w-9 h-9 rounded-full border transition-colors flex items-center justify-center ${
                isOverHero
                  ? 'border-white/40 text-white bg-black/25'
                  : 'border-[#DDD7C8] text-[#4A524C] bg-white'
              }`}
              title="Systeembeheer Toegang"
              aria-label="Systeembeheer"
            >
              <Shield className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`p-2 rounded-[3px] border transition-colors ${
                isOverHero
                  ? 'border-white/40 text-white bg-black/25'
                  : 'border-[#DDD7C8] text-[#1E2B22] bg-white'
              }`}
              aria-label={mobileMenuOpen ? 'Menu sluiten' : 'Menu openen'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Fullscreen/Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 top-[76px] z-30 bg-[#F5F2EA] border-b border-[#DDD7C8] p-6 flex flex-col justify-between overflow-y-auto lg:hidden animate-in fade-in duration-200">
          <div className="space-y-6">
            <div>
              <span className="text-[10px] font-heading uppercase tracking-[0.18em] text-[#7A5328] block mb-2 font-extrabold flex items-center justify-between">
                <span>Onderdelen</span>
                <span>01 – 04</span>
              </span>
              <div className="space-y-1">
                {primaryLinks.map((item) => (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 py-2.5 px-3 rounded-[4px] text-base font-heading font-bold text-[#1E2B22] hover:bg-[#EFECE3] transition-colors"
                  >
                    <span className="text-xs font-heading text-[#7A5328] font-extrabold w-6 shrink-0">
                      {item.number}
                    </span>
                    <span>{item.label}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#DDD7C8]">
              <span className="text-[10px] font-heading uppercase tracking-[0.18em] text-[#7A5328] block mb-2 font-extrabold flex items-center justify-between">
                <span>Meer informatie</span>
                <span>05 – 08</span>
              </span>
              <div className="space-y-1">
                {moreLinks.map((subItem) => (
                  <a
                    key={subItem.id}
                    href={subItem.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 py-2 px-3 rounded-[4px] text-sm font-medium text-[#4A524C] hover:bg-[#EFECE3] hover:text-[#1E2B22] transition-colors"
                  >
                    <span className="text-xs font-heading text-[#7A5328] font-extrabold w-6 shrink-0">
                      {subItem.number}
                    </span>
                    <span>{subItem.label}</span>
                  </a>
                ))}
                {onOpenInitiatiefnemer && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenInitiatiefnemer();
                    }}
                    className="w-full flex items-center gap-2.5 py-2 px-3 rounded-[4px] text-sm font-semibold text-[#1E2B22] hover:bg-[#EFECE3] transition-colors cursor-pointer text-left"
                  >
                    <Building2 className="w-4 h-4 text-[#B86B14] shrink-0" />
                    <span>Initiatiefnemer</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[#DDD7C8] flex flex-col gap-3">
            {onOpenWoondata && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenWoondata();
                }}
                className="w-full py-3 px-4 rounded-[3px] border border-[#DDD7C8] text-[#1E2B22] font-heading font-bold text-xs uppercase tracking-[0.1em] flex items-center justify-center gap-2 bg-white hover:bg-[#EFECE3] transition-colors cursor-pointer"
              >
                <BarChart3 className="w-4 h-4 text-[#7A5328]" />
                <span>Data</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenKaart();
              }}
              className="w-full py-3.5 px-4 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white font-heading font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
              id="mobile-nav-kaart-btn"
            >
              <MapPin className="w-4 h-4 text-white" />
              <span>Zet jouw idee op de kaart →</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="w-full py-2.5 rounded-[3px] text-[#525B54] hover:text-[#1E2B22] text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Systeembeheer (/admin)</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
