import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Mail,
  Building2,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  ArrowRight,
  Compass,
} from 'lucide-react';
import { store } from '../services/store';

const INITIATIEFNEMER_NAME = 'Circul8 Development';
const INITIATIEFNEMER_EMAIL = 'info@c8.nl';
const INITIATIEFNEMER_LOCATION = 'Lelystad';

interface NewsletterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenInitiatiefnemer?: () => void;
}

export const NewsletterModal: React.FC<NewsletterModalProps> = ({
  isOpen,
  onClose,
  onOpenInitiatiefnemer,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isResident, setIsResident] = useState(true);
  const [keepUpdated, setKeepUpdated] = useState(true);
  const [draftReady, setDraftReady] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const draftSubject = 'Aanmelding nieuwsbrief & updates — Buurthub Rietweg 3 Dronten';

  const draftBody = useMemo(() => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const signOff = trimmedName || trimmedEmail || 'Inwoner / belangstellende';

    return [
      `Beste ${INITIATIEFNEMER_NAME},`,
      '',
      'Graag meld ik mij aan voor de nieuwsbrief en updates over de verkenning Buurthub Rietweg 3 in Dronten (rotonde N309).',
      '',
      'Gegevens aanmelding:',
      `- Naam: ${trimmedName || 'Niet ingevuld'}`,
      `- E-mailadres: ${trimmedEmail || '[vul je e-mailadres in]'}`,
      `- Woon of werk in Dronten of omgeving: ${isResident ? 'Ja' : 'Nee'}`,
      `- Uitnodiging voor fysieke bijeenkomsten ontvangen: ${keepUpdated ? 'Ja' : 'Nee'}`,
      '',
      'Met vriendelijke groet,',
      signOff,
    ].join('\n');
  }, [name, email, isResident, keepUpdated]);

  const mailtoHref = useMemo(() => {
    const params = new URLSearchParams({
      subject: draftSubject,
      body: draftBody,
    });
    return `mailto:${INITIATIEFNEMER_EMAIL}?${params.toString().replace(/\+/g, '%20')}`;
  }, [draftSubject, draftBody]);

  if (!isOpen) return null;

  const triggerMailtoDraft = (href: string) => {
    const link = document.createElement('a');
    link.href = href;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCreateDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    store.subscribeNewsletter(email.trim(), isResident, keepUpdated);
    setDraftReady(true);
    triggerMailtoDraft(mailtoHref);
  };

  const handleCopyDraft = async () => {
    const fullText = `Aan: ${INITIATIEFNEMER_NAME} <${INITIATIEFNEMER_EMAIL}>\nOnderwerp: ${draftSubject}\n\n${draftBody}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = fullText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // Ignore copy failure
      }
      document.body.removeChild(textarea);
    }
  };

  const handleCloseModal = () => {
    setDraftReady(false);
    setCopied(false);
    onClose();
  };

  const handleOpenInitiator = () => {
    setDraftReady(false);
    onClose();
    if (onOpenInitiatiefnemer) {
      onOpenInitiatiefnemer();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1712]/75 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
      onClick={handleCloseModal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="newsletter-modal-title"
    >
      <div
        className="w-full max-w-xl bg-[#F5F2EA] text-[#1E2B22] border border-[#DDD7C8] rounded-[6px] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Architectural Header — Always linked to Initiatiefnemer */}
        <div className="bg-[#18231B] text-[#F5F2EA] px-6 sm:px-8 pt-6 pb-6 border-b border-white/10 relative shrink-0">
          <button
            type="button"
            onClick={handleCloseModal}
            aria-label="Sluit nieuwsbriefvenster"
            className="absolute top-5 right-5 w-9 h-9 rounded-[3px] border border-white/15 bg-white/5 hover:bg-white/15 text-[#DDD7C8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="pr-10 space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-body text-[#D8A866]">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span className="font-heading font-bold tracking-wide">Nieuwsbrief &amp; updates</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span className="text-[#C2BDB2]">Rietweg 3, Dronten</span>
            </div>

            <h3
              id="newsletter-modal-title"
              className="text-xl sm:text-2xl font-heading font-black tracking-[-0.025em] text-white leading-tight"
            >
              Aanmelden via initiatiefnemer
            </h3>

            {/* Initiatiefnemer Koppeling Banner */}
            <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="inline-flex items-center gap-2 text-[#DDD7C8]">
                <Building2 className="w-3.5 h-3.5 text-[#D8A866] shrink-0" />
                <span>
                  <strong className="text-white font-heading">{INITIATIEFNEMER_NAME}</strong> ({INITIATIEFNEMER_LOCATION}) ·{' '}
                  <span className="text-[#D8A866]">{INITIATIEFNEMER_EMAIL}</span>
                </span>
              </div>
              {onOpenInitiatiefnemer && (
                <button
                  type="button"
                  onClick={handleOpenInitiator}
                  className="inline-flex items-center gap-1 text-[11px] font-heading font-bold text-[#D8A866] hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  <span>Over initiatiefnemer</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 bg-[#FFFFFF] overflow-y-auto">
          {!draftReady ? (
            <form onSubmit={handleCreateDraft} className="space-y-4">
              <p className="text-xs sm:text-sm text-[#4E5A51] font-body leading-relaxed">
                Je aanmelding gaat rechtstreeks naar initiatiefnemer <strong className="text-[#1E2B22]">{INITIATIEFNEMER_NAME}</strong> ({INITIATIEFNEMER_EMAIL}). We maken direct een kant-en-klare <strong className="text-[#1E2B22]">concept e-mail</strong> voor je aan in je eigen mailprogramma, zonder automatische formuliermail.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="newsletter-name"
                    className="block text-[11px] font-heading font-extrabold text-[#7A5328] uppercase tracking-[0.12em] mb-1.5"
                  >
                    Jouw naam (optioneel)
                  </label>
                  <input
                    id="newsletter-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Bijv. Jan de Vries"
                    className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#F5F2EA] border border-[#DDD7C8] text-sm text-[#1E2B22] focus:outline-hidden focus:border-[#B86B14]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="newsletter-email"
                    className="block text-[11px] font-heading font-extrabold text-[#7A5328] uppercase tracking-[0.12em] mb-1.5"
                  >
                    Jouw e-mailadres *
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jouw.naam@voorbeeld.nl"
                    className="w-full px-3.5 py-2.5 rounded-[4px] bg-[#F5F2EA] border border-[#DDD7C8] text-sm text-[#1E2B22] focus:outline-hidden focus:border-[#B86B14]"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-1 text-xs text-[#4E5A51]">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isResident}
                    onChange={(e) => setIsResident(e.target.checked)}
                    className="rounded-sm accent-[#B86B14]"
                  />
                  <span>Ik woon of werk in Dronten of omgeving</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepUpdated}
                    onChange={(e) => setKeepUpdated(e.target.checked)}
                    className="rounded-sm accent-[#B86B14]"
                  />
                  <span>Stuur mij een uitnodiging voor bijeenkomsten in de buurt</span>
                </label>
              </div>

              {/* Live Concept E-mail Preview */}
              <div className="rounded-[4px] border border-[#DDD7C8] bg-[#F5F2EA] p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[11px] font-heading font-extrabold uppercase tracking-[0.1em] text-[#7A5328]">
                  <span>Voorbeeld concept e-mail</span>
                  <span>Aan: {INITIATIEFNEMER_EMAIL}</span>
                </div>
                <div className="text-[#1E2B22] font-semibold">
                  Onderwerp: {draftSubject}
                </div>
                <pre className="whitespace-pre-wrap font-body text-[11px] text-[#4E5A51] leading-relaxed pt-1 border-t border-[#E6E0D3]">
                  {draftBody}
                </pre>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-[3px] bg-[#1E2B22] hover:bg-[#B86B14] text-white text-sm font-heading font-bold transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <Mail className="w-4 h-4 text-[#D8A866]" />
                <span>Maak concept e-mail voor {INITIATIEFNEMER_NAME}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-[4px] bg-[#E6EFE8] text-[#1E2B22] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-[#2D5A3D]" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-lg font-heading font-black text-[#1E2B22]">
                    Concept e-mail staat klaar
                  </h4>
                  <p className="text-xs sm:text-sm text-[#4E5A51] font-body leading-relaxed">
                    Je e-mailprogramma is geopend met een conceptbericht gericht aan initiatiefnemer <strong className="text-[#1E2B22]">{INITIATIEFNEMER_NAME}</strong> ({INITIATIEFNEMER_EMAIL}). Klik daar op verzenden om je aanmelding definitief te versturen.
                  </p>
                </div>
              </div>

              <div className="rounded-[4px] border border-[#DDD7C8] bg-[#F5F2EA] p-4 space-y-2 text-xs">
                <div className="text-[#4E5A51]">
                  <strong className="text-[#1E2B22]">Aan:</strong> {INITIATIEFNEMER_NAME} &lt;{INITIATIEFNEMER_EMAIL}&gt;
                </div>
                <div className="text-[#4E5A51]">
                  <strong className="text-[#1E2B22]">Onderwerp:</strong> {draftSubject}
                </div>
                <pre className="whitespace-pre-wrap font-body text-xs text-[#1E2B22] leading-relaxed pt-2 border-t border-[#DDD7C8]">
                  {draftBody}
                </pre>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href={mailtoHref}
                  className="flex-1 py-2.5 px-4 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-xs font-heading font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open concept e-mail opnieuw</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyDraft()}
                  className="py-2.5 px-4 rounded-[3px] bg-[#F5F2EA] hover:bg-[#EAE4D6] border border-[#DDD7C8] text-[#1E2B22] text-xs font-heading font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#2D5A3D]" />
                      <span>Gekopieerd!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#7A5328]" />
                      <span>Kopieer concepttekst</span>
                    </>
                  )}
                </button>
              </div>

              <div className="pt-2 border-t border-[#EAE5D9] flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setDraftReady(false)}
                  className="font-heading font-bold text-[#7A5328] hover:text-[#1E2B22] underline underline-offset-4 cursor-pointer"
                >
                  Gegevens aanpassen
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-[3px] bg-[#1E2B22] hover:bg-[#2C4234] text-white font-heading font-bold cursor-pointer"
                >
                  Sluiten
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
