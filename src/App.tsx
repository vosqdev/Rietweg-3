/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Mail } from 'lucide-react';
import { Preloader } from './components/Preloader';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { SectionPlek } from './components/SectionPlek';
import { SectionStorySequence } from './components/SectionStorySequence';
import { SectionPrioriteiten } from './components/SectionPrioriteiten';
import { SectionInteractieveKaart } from './components/SectionInteractieveKaart';
import { SectionDenkrichtingen } from './components/SectionDenkrichtingen';
import { SectionDoelgroepen } from './components/SectionDoelgroepen';
import { SectionWatMoetBlijven } from './components/SectionWatMoetBlijven';
import { SectionParticipatieDashboard } from './components/SectionParticipatieDashboard';
import { SectionTijdlijn } from './components/SectionTijdlijn';
import { SectionFAQ } from './components/SectionFAQ';
import { SectionContactFooter } from './components/SectionContactFooter';
import { AdminPanel } from './components/AdminPanel';
import { SysteembeheerModal } from './components/SysteembeheerModal';
import { SysteembeheerBar } from './components/SysteembeheerBar';
import { NewsletterModal } from './components/NewsletterModal';
import { WoningmarktDashboard } from './components/woondata/WoningmarktDashboard';
import { OmgevingswetPage } from './components/omgevingswet/OmgevingswetPage';
import { LegalModal, LegalTab } from './components/legal/LegalModal';
import { CookieBanner } from './components/legal/CookieBanner';
import { InitiatiefnemerModal } from './components/InitiatiefnemerModal';

export default function App() {
  const [currentPage, setCurrentPage] = useState<'verkenning' | 'woondata' | 'omgevingswet' | 'kaart'>('verkenning');
  const [isSysteembeheerOpen, setIsSysteembeheerOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isNewsletterOpen, setIsNewsletterOpen] = useState(false);
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab>('privacy');
  const [isInitiatiefnemerOpen, setIsInitiatiefnemerOpen] = useState(false);

  // Support direct `/admin`, `#admin`, `#woondata`, `#omgevingswet`, `#kaart`, or legal hash routing
  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === '#admin' || window.location.pathname === '/admin') {
        setIsAdminOpen(true);
      }
      if (window.location.hash === '#woondata' || window.location.pathname === '/woondata') {
        setCurrentPage('woondata');
      } else if (window.location.hash === '#omgevingswet' || window.location.pathname === '/omgevingswet') {
        setCurrentPage('omgevingswet');
      } else if (
        window.location.hash === '#kaart' ||
        window.location.hash === '#interactieve-kaart' ||
        window.location.hash === '#gebiedskaart' ||
        window.location.pathname === '/kaart'
      ) {
        setCurrentPage('kaart');
      } else if (window.location.hash === '#privacy') {
        setLegalTab('privacy');
        setIsLegalOpen(true);
      } else if (window.location.hash === '#cookies' || window.location.hash === '#cookiebeleid') {
        setLegalTab('cookies');
        setIsLegalOpen(true);
      } else if (window.location.hash === '#disclaimer') {
        setLegalTab('disclaimer');
        setIsLegalOpen(true);
      } else if (window.location.hash === '#initiatiefnemer') {
        setIsInitiatiefnemerOpen(true);
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  const handleOpenWoondata = () => {
    setCurrentPage('woondata');
    window.location.hash = '#woondata';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenOmgevingswet = () => {
    setCurrentPage('omgevingswet');
    window.location.hash = '#omgevingswet';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenKaart = () => {
    setCurrentPage('kaart');
    window.location.hash = '#kaart';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenLegal = (tab: LegalTab) => {
    setLegalTab(tab);
    setIsLegalOpen(true);
  };

  const handleBackToVerkenning = () => {
    setCurrentPage('verkenning');
    if (
      window.location.hash === '#woondata' ||
      window.location.hash === '#omgevingswet' ||
      window.location.hash === '#kaart' ||
      window.location.hash === '#interactieve-kaart' ||
      window.location.hash === '#gebiedskaart'
    ) {
      history.pushState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleParticipateClick = () => {
    if (currentPage !== 'verkenning') {
      setCurrentPage('verkenning');
    }
    setTimeout(() => {
      const el = document.getElementById('participatie');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 50);
  };

  return (
    <div className="min-h-screen bg-[#F5F2EA] text-[#1E2B22] selection:bg-[#E6EFE8] selection:text-[#1E2B22] font-body">
      {/* Cinematic Entrance Preloader */}
      <Preloader />

      {currentPage === 'omgevingswet' ? (
        <OmgevingswetPage
          onBack={handleBackToVerkenning}
          onNavigateToParticipatie={() => {
            handleBackToVerkenning();
            setTimeout(handleParticipateClick, 100);
          }}
        />
      ) : currentPage === 'woondata' ? (
        <WoningmarktDashboard
          onBack={handleBackToVerkenning}
          onNavigateToParticipatie={() => {
            handleBackToVerkenning();
            setTimeout(handleParticipateClick, 100);
          }}
        />
      ) : currentPage === 'kaart' ? (
        <SectionInteractieveKaart
          isStandalonePage={true}
          onBack={handleBackToVerkenning}
          onOpenWoondata={handleOpenWoondata}
          onOpenNewsletter={() => setIsNewsletterOpen(true)}
        />
      ) : (
        <>
          {/* Global Navigation */}
          <Navigation
            onOpenAdmin={() => setIsSysteembeheerOpen(true)}
            onOpenNewsletter={() => setIsNewsletterOpen(true)}
            onOpenKaart={handleOpenKaart}
            onOpenWoondata={handleOpenWoondata}
            onOpenOmgevingswet={handleOpenOmgevingswet}
            onOpenInitiatiefnemer={() => setIsInitiatiefnemerOpen(true)}
            currentPage={currentPage}
          />

          <main>
            {/* Section: Cinematic Hero */}
            <Hero
              onWoondataClick={handleOpenWoondata}
              onParticipateClick={handleParticipateClick}
            />

            {/* Section 01: De Plek (Leaflet map with layers) */}
            <SectionPlek onOpenInitiatiefnemer={() => setIsInitiatiefnemerOpen(true)} />

            {/* Section 02: Waarom deze verkenning? (Storytelling sequence: Wonen, Landschap, Verkeer, Water, Natuur, Energie) */}
            <SectionStorySequence />

            {/* Section 03: Participatie Prioriteiten (Max 5, real aggregates) */}
            <SectionPrioriteiten onOpenOmgevingswet={handleOpenOmgevingswet} />

            {/* Section 04: Drie Denkrichtingen (Richting A, B, C) */}
            <SectionDenkrichtingen />

            {/* Section 05: Doelgroepen (Dragers & Vragers in Dronten Zuid) */}
            <SectionDoelgroepen />

            {/* Section: Wat Moet Blijven? (Emotional values & identity) */}
            <SectionWatMoetBlijven />

            {/* Projecttijdlijn: Waar staan we nu en wat komt hierna? */}
            <SectionTijdlijn
              onOpenKaart={handleOpenKaart}
              onOpenNewsletter={() => setIsNewsletterOpen(true)}
            />

            {/* Section 07: Participatiemonitor & Voortgang (Dashboard) */}
            <SectionParticipatieDashboard />

            {/* Section 08: Veelgestelde Vragen (FAQ) */}
            <SectionFAQ />
          </main>

          {/* Section: Newsletter, Direct Question & Footer */}
          <SectionContactFooter
            onOpenAdmin={() => setIsSysteembeheerOpen(true)}
            onOpenLegal={handleOpenLegal}
            onOpenInitiatiefnemer={() => setIsInitiatiefnemerOpen(true)}
          />
        </>
      )}

      {/* Floating Nieuwsbrief Button (Links onderin, beweegt continu mee over de website) */}
      <button
        type="button"
        onClick={() => setIsNewsletterOpen(true)}
        className="fixed bottom-6 left-6 z-40 bg-[#1E2B22]/95 hover:bg-[#B86B14] text-white border border-white/15 shadow-xl rounded-[3px] pl-3.5 pr-4 py-2.5 flex items-center gap-2.5 text-xs font-heading font-bold transition-all duration-200 group active:scale-95 cursor-pointer backdrop-blur-md"
        aria-label="Aanmelden nieuwsbrief Buurthub Rietweg 3 Dronten"
        title="Blijf op de hoogte van Buurthub Rietweg 3 — Dronten"
        id="floating-newsletter-btn"
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D8A866] opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#D8A866]"></span>
        </span>
        <Mail className="w-4 h-4 text-[#D8A866] group-hover:text-white transition-colors shrink-0" />
        <span className="tracking-wide uppercase text-[11px] text-white">Nieuwsbrief</span>
      </button>

      {/* Systeembeheer Toegang & Downloads Modal */}
      {isSysteembeheerOpen && (
        <SysteembeheerModal
          isOpen={isSysteembeheerOpen}
          onClose={() => setIsSysteembeheerOpen(false)}
          onOpenFullAdmin={() => {
            setIsSysteembeheerOpen(false);
            setIsAdminOpen(true);
          }}
        />
      )}

      {/* Full Admin Panel Dialog (/admin) */}
      {isAdminOpen && (
        <AdminPanel
          isOpen={isAdminOpen}
          onClose={() => setIsAdminOpen(false)}
        />
      )}

      {/* Floating Systeembeheerder Quick Action Bar (Visible only when system admin mode is active) */}
      <SysteembeheerBar onOpenSysteembeheer={() => setIsSysteembeheerOpen(true)} />

      {/* Quick Newsletter Modal (gekoppeld aan initiatiefnemer Circul8 Development) */}
      <NewsletterModal
        isOpen={isNewsletterOpen}
        onClose={() => setIsNewsletterOpen(false)}
        onOpenInitiatiefnemer={() => setIsInitiatiefnemerOpen(true)}
      />

      {/* Legal & AVG Gegevensbescherming Modal (Privacy, Cookies & Disclaimer) */}
      {isLegalOpen && (
        <LegalModal
          isOpen={isLegalOpen}
          initialTab={legalTab}
          onClose={() => {
            setIsLegalOpen(false);
            if (
              window.location.hash === '#privacy' ||
              window.location.hash === '#cookies' ||
              window.location.hash === '#cookiebeleid' ||
              window.location.hash === '#disclaimer'
            ) {
              history.pushState(null, '', window.location.pathname);
            }
          }}
        />
      )}

      {/* Initiatiefnemer Modal (Circul8 Development) */}
      {isInitiatiefnemerOpen && (
        <InitiatiefnemerModal
          isOpen={isInitiatiefnemerOpen}
          onClose={() => {
            setIsInitiatiefnemerOpen(false);
            if (window.location.hash === '#initiatiefnemer') {
              history.pushState(null, '', window.location.pathname);
            }
          }}
        />
      )}

      {/* Privacy-first Cookie Banner (Conform AVG & Telecommunicatiewet) */}
      <CookieBanner
        onOpenCookiePolicy={() => handleOpenLegal('cookies')}
        onOpenPrivacyPolicy={() => handleOpenLegal('privacy')}
      />
    </div>
  );
}
