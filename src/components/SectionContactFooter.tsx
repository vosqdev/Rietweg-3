import React from 'react';
import { Shield, ArrowUp, Compass, Lock, Cookie, Scale, Building2 } from 'lucide-react';

interface FooterProps {
  onOpenAdmin: () => void;
  onOpenLegal?: (tab: 'privacy' | 'cookies' | 'disclaimer') => void;
  onOpenInitiatiefnemer?: () => void;
}

export const SectionContactFooter: React.FC<FooterProps> = ({
  onOpenAdmin,
  onOpenLegal,
  onOpenInitiatiefnemer,
}) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="contact" className="bg-[#18231B] text-[#F5F2EA] border-t border-white/10 py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Footer Editorial Branding & Links */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <Compass className="w-5 h-5 text-[#D8A866]" />
              <span className="text-base font-heading font-black tracking-tight text-white">
                Rietweg 3 Dronten · Buurthub
              </span>
            </div>
            <p className="text-xs text-[#C2BDB2] font-body leading-relaxed max-w-sm">
              Samen met inwoners en gemeente Dronten verkennen we de toekomst van de Rietweg 3 (rotonde N309) als multifunctionele Buurthub: Store-in-Store, Mobiliteitshub of SmartHub.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2 text-xs text-[#C2BDB2]">
            <span className="text-[11px] font-heading uppercase tracking-[0.14em] text-[#D8A866] block mb-2.5 font-extrabold">
              Op deze pagina
            </span>
            <div className="flex flex-col space-y-1.5 font-body">
              <a href="#de-plek" className="hover:text-white transition-colors">
                01 · De plek
              </a>
              <a href="#waarom-deze-verkenning" className="hover:text-white transition-colors">
                02 · 6 onderwerpen
              </a>
              <a href="#participatie" className="hover:text-white transition-colors">
                03 · Jouw mening
              </a>
              <a href="#denkrichtingen" className="hover:text-white transition-colors">
                04 · 3 opties
              </a>
              <a href="#doelgroepen" className="hover:text-white transition-colors">
                05 · Voor wie?
              </a>
              <a href="#tijdlijn" className="hover:text-white transition-colors">
                06 · Projecttijdlijn
              </a>
              <a href="#participatie-dashboard" className="hover:text-white transition-colors">
                07 · Wat zeggen buren?
              </a>
              <a href="#faq" className="hover:text-white transition-colors">
                08 · Veelgestelde vragen
              </a>
              <a href="#kaart" className="text-[#D8A866] hover:text-white transition-colors font-heading font-bold mt-1 flex items-center gap-1">
                <span>📍 Kaart met ideeën</span>
              </a>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2 text-xs text-[#C2BDB2]">
            <span className="text-[11px] font-heading uppercase tracking-[0.14em] text-[#D8A866] block mb-2.5 font-extrabold">
              Privacy &amp; Informatie
            </span>
            <div className="flex flex-col space-y-1.5 font-body">
              <button
                type="button"
                onClick={() => onOpenLegal && onOpenLegal('privacy')}
                className="hover:text-white transition-colors text-left flex items-center gap-1.5 cursor-pointer"
                id="footer-privacy-btn"
              >
                <Lock className="w-3 h-3 text-[#D8A866]" />
                <span>Privacyverklaring</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal && onOpenLegal('cookies')}
                className="hover:text-white transition-colors text-left flex items-center gap-1.5 cursor-pointer"
                id="footer-cookie-btn"
              >
                <Cookie className="w-3 h-3 text-[#D8A866]" />
                <span>Cookies &amp; Voorkeuren</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal && onOpenLegal('disclaimer')}
                className="hover:text-white transition-colors text-left flex items-center gap-1.5 cursor-pointer"
                id="footer-disclaimer-btn"
              >
                <Scale className="w-3 h-3 text-[#D8A866]" />
                <span>Disclaimer &amp; Spelregels</span>
              </button>
              {onOpenInitiatiefnemer && (
                <button
                  type="button"
                  onClick={onOpenInitiatiefnemer}
                  className="hover:text-white transition-colors text-left flex items-center gap-1.5 cursor-pointer"
                  id="footer-initiatiefnemer-btn"
                >
                  <Building2 className="w-3 h-3 text-[#D8A866]" />
                  <span>Initiatiefnemer</span>
                </button>
              )}
              <div className="pt-2 text-[11px] text-[#9E9B92] leading-snug">
                Onderdeel van platform denkmee.com.
              </div>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3 text-xs text-[#C2BDB2]">
            <span className="text-[11px] font-heading uppercase tracking-[0.14em] text-[#D8A866] block mb-2 font-extrabold">
              Beheer &amp; Systeem
            </span>
            <button
              onClick={onOpenAdmin}
              className="flex items-center gap-2 px-3 py-2.5 rounded-[3px] bg-[#213026] border border-white/15 text-xs font-heading font-bold text-[#D8A866] hover:text-white hover:border-[#D8A866] transition-colors w-full justify-center cursor-pointer"
              id="footer-admin-btn"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Beheeromgeving</span>
            </button>
            <button
              onClick={scrollToTop}
              className="flex items-center gap-2 px-3 py-2.5 rounded-[3px] bg-[#213026] border border-white/15 text-xs font-heading font-bold text-[#DDD7C8] hover:text-white transition-colors w-full justify-center cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>Terug naar boven</span>
            </button>
          </div>
        </div>

        {/* Bottom Footer Bar */}
        <div className="mt-14 pt-8 border-t border-white/10 text-[11px] text-[#9E9B92] leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-[#C2BDB2]">
            © 2026 platform denkmee | VOVON
          </div>
        </div>
      </div>
    </footer>
  );
};
