import React, { useState } from 'react';
import { Mail, Send, CheckCircle2, Shield, ArrowUp, Compass, Lock, Cookie, Scale, Building2 } from 'lucide-react';
import { store } from '../services/store';
import { submitNetlifyForm } from '../services/netlifyForms';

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
  const [email, setEmail] = useState('');
  const [isResident, setIsResident] = useState(true);
  const [keepUpdated, setKeepUpdated] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  // Direct question state
  const [questionName, setQuestionName] = useState('');
  const [questionEmail, setQuestionEmail] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [questionSubmitted, setQuestionSubmitted] = useState(false);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    store.subscribeNewsletter(email, isResident, keepUpdated);
    void submitNetlifyForm('nieuwsbrief', {
      email,
      woontOfWerktInRegio: isResident,
      houdOpDeHoogteVanBijeenkomsten: keepUpdated,
      bron: 'footer',
    });
    setSubmitted(true);
  };

  const handleQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionEmail || !questionText) return;

    store.addResponse({
      participantId: store.getParticipant().id,
      type: 'contact_vraag',
      customText: `[Vraag van ${questionName || 'Inwoner'} (${questionEmail})]: ${questionText}`,
    });
    void submitNetlifyForm('contact-vraag', {
      naam: questionName || 'Inwoner',
      email: questionEmail,
      vraag: questionText,
    });

    setQuestionSubmitted(true);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="contact" className="bg-[#18231B] text-[#F5F2EA] border-t border-white/10 pt-20 pb-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Split: Newsletter & Direct Question */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 pb-16 border-b border-white/10">
          {/* Newsletter Box */}
          <div className="lg:col-span-6 space-y-5">
            <span className="text-[11px] sm:text-xs uppercase tracking-[0.18em] font-heading font-extrabold text-[#D8A866] block">
              Op de hoogte blijven
            </span>
            <h3 className="text-2xl sm:text-3xl md:text-4xl font-heading font-black tracking-[-0.03em] text-white leading-[1.06]">
              Wil je horen hoe het
              <br />
              verder gaat?
            </h3>
            <p className="text-sm text-[#DDD7C8] font-body leading-relaxed">
              Laat je e-mailadres achter. We sturen je alleen een berichtje als er een bijeenkomst in de buurt is of als het verslag met alle ideeën klaar is. Geen reclame, beloofd.
            </p>

            {!submitted ? (
              <form
                name="nieuwsbrief"
                method="POST"
                data-netlify="true"
                data-netlify-honeypot="bot-field"
                onSubmit={handleNewsletterSubmit}
                className="space-y-4 pt-2"
              >
                <input type="hidden" name="form-name" value="nieuwsbrief" />
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="email"
                    name="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Jouw e-mailadres..."
                    className="flex-1 px-4 py-3.5 rounded-[4px] bg-[#213026] border border-white/15 text-sm text-white focus:outline-hidden focus:border-[#D8A866]"
                  />
                  <button
                    type="submit"
                    className="px-6 py-3.5 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-sm font-heading font-bold transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-xs"
                  >
                    <span>Inschrijven</span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Checkboxes */}
                <div className="space-y-2 pt-1 text-xs text-[#DDD7C8]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="woontOfWerktInRegio"
                      checked={isResident}
                      onChange={(e) => setIsResident(e.target.checked)}
                      className="rounded-sm accent-[#B86B14]"
                    />
                    <span>Ik woon of werk in (de omgeving van) Dronten, Biddinghuizen of Swifterbant</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="houdOpDeHoogteVanBijeenkomsten"
                      checked={keepUpdated}
                      onChange={(e) => setKeepUpdated(e.target.checked)}
                      className="rounded-sm accent-[#B86B14]"
                    />
                    <span>Houd mij op de hoogte van fysieke bijeenkomsten</span>
                  </label>
                </div>
              </form>
            ) : (
              <div className="p-4 rounded-[4px] bg-[#213026] border border-[#D8A866]/50 flex items-center gap-3 text-xs sm:text-sm text-[#F5F2EA]">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-[#D8A866]" />
                <span>Bedankt! Je e-mailadres is aangemeld. Zodra er een update is ontvang je bericht.</span>
              </div>
            )}
          </div>

          {/* Direct Question Form */}
          <div className="lg:col-span-6 bg-[#213026] border border-white/12 rounded-[6px] p-6 sm:p-8 space-y-4">
            <span className="text-[11px] uppercase tracking-[0.18em] font-heading font-extrabold text-[#D8A866] block">
              Stuur ons een berichtje
            </span>
            <h4 className="text-xl font-heading font-black text-white tracking-[-0.02em]">
              Heb je nog een vraag of wil je iets kwijt?
            </h4>
            <p className="text-xs text-[#DDD7C8]">
              Stel je vraag gerust hieronder. Ons team leest elk bericht en geeft je snel een duidelijk antwoord.
            </p>

            {!questionSubmitted ? (
              <form
                name="contact-vraag"
                method="POST"
                data-netlify="true"
                data-netlify-honeypot="bot-field"
                onSubmit={handleQuestionSubmit}
                className="space-y-3 pt-2"
              >
                <input type="hidden" name="form-name" value="contact-vraag" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    name="naam"
                    value={questionName}
                    onChange={(e) => setQuestionName(e.target.value)}
                    placeholder="Naam"
                    className="px-3.5 py-2.5 rounded-[4px] bg-[#18231B] border border-white/15 text-xs text-white focus:outline-hidden focus:border-[#D8A866]"
                  />
                  <input
                    type="email"
                    name="email"
                    required
                    value={questionEmail}
                    onChange={(e) => setQuestionEmail(e.target.value)}
                    placeholder="E-mailadres *"
                    className="px-3.5 py-2.5 rounded-[4px] bg-[#18231B] border border-white/15 text-xs text-white focus:outline-hidden focus:border-[#D8A866]"
                  />
                </div>
                <textarea
                  name="vraag"
                  required
                  rows={3}
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Stel hier je vraag..."
                  className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#18231B] border border-white/15 text-xs text-white focus:outline-hidden focus:border-[#D8A866]"
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-xs font-heading font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Verstuur vraag</span>
                </button>
              </form>
            ) : (
              <div className="p-4 rounded-[4px] bg-[#18231B] text-xs text-[#F5F2EA] flex items-center gap-2.5 border border-[#D8A866]/50">
                <CheckCircle2 className="w-4 h-4 text-[#D8A866]" />
                <span>Vraag verzonden! We nemen zo spoedig mogelijk contact op.</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Editorial Branding & Links */}
        <div className="pt-14 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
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
