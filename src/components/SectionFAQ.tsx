import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Mail } from 'lucide-react';

interface FAQItem {
  q: string;
  a: string;
}

const FAQ_LIST: FAQItem[] = [
  {
    q: 'Wat voor plek wordt Rietweg 3 precies?',
    a: 'De locatie aan de Rietweg 3 (ter hoogte van de rotonde aan de N309) is bedoeld als organisch gegroeide voorzieningen- en energielocatie — een “buurthub” — die als spil en schakel dient voor Dronten en de omliggende wijken.',
  },
  {
    q: 'Welke drie opties worden er voor Rietweg 3 verkend?',
    a: 'We leggen drie duidelijke richtingen voor: Optie 1 is een Store-in-Store concept met op de begane grond een supermarkt en daarboven een sport- en horecavoorziening. Optie 2 is een Mobiliteitshub voor openbaar vervoer en auto’s, zoals beschreven in het Ontwikkelperspectief Dronten. Optie 3 is de SmartHub: de integrale combinatie van Optie 1 en Optie 2, aangevuld met solarparking, hernieuwbare energieopwekking, lokale energieopslag en warmte-uitwisseling.',
  },
  {
    q: 'Wat is het doel van de “buurthub” en de cross-overs op deze plek?',
    a: 'De locatie bij de rotonde aan de N309 biedt een unieke kans om als proeftuin te dienen voor toekomstbestendige ontwikkelingen. Door samenwerking via cross-overs — zoals elektrificatie, voedsel, hernieuwbare energie, duurzame materialen, circulaire producten, distributie en laadinfrastructuur — versterken we groene circulaire oplossingen en dragen we concreet bij aan de energietransitie en klimaatadaptatie.',
  },
  {
    q: 'Hoe draagt de SmartHub (Optie 3) bij aan de energietransitie en netcongestie?',
    a: 'De SmartHub (Optie 3) combineert Optie 1 (supermarkt + sport en horeca) en Optie 2 (mobiliteitshub voor OV en auto’s) met een multifunctionele energievoorziening: overdekte solarparking, eigen energieopwekking, slimme batterijopslag en mogelijkheden voor warmte-uitwisseling. Doordat opslagmogelijkheden slimmer en meer geïntegreerd worden ingezet, ontlasten we het elektriciteitsnet en ondersteunen we de bebouwde omgeving in Dronten.',
  },
  {
    q: 'Hoe past de Mobiliteitshub (Optie 2) bij het Ontwikkelperspectief Dronten?',
    a: 'In het Ontwikkelperspectief Dronten is de omgeving van de rotonde aan de N309 een logisch knooppunt om verkeer slim op te vangen. Een mobiliteitshub voor openbaar vervoer en auto’s — aangevuld met laadinfrastructuur, deelmobiliteit en veilige fietsverbindingen — zorgt voor een vlotte overstap en houdt woonstraten rustiger en veiliger.',
  },
  {
    q: 'Is er al een definitief besluit genomen en wat gebeurt er met mijn inbreng?',
    a: 'Er ligt nog niets definitief vast. Alle stemmen op de prioriteiten, voorkeuren voor Optie 1, 2 of 3 en ideeën op de kaart worden anoniem gebundeld in een openbaar participatieverslag. Dat verslag gebruiken het ontwerpteam, het college van B&W en de gemeenteraad van Dronten voor de verdere keuzes en uitwerking.',
  },
];

export const SectionFAQ: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  return (
    <section id="faq" className="py-20 md:py-28 bg-[#F5F2EA] border-b border-[#DDD7C8]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-10">
          <span className="text-[11px] sm:text-xs uppercase tracking-[0.18em] font-heading font-extrabold text-[#7A5328] block mb-4">
            08 · Veelgestelde vragen
          </span>
          <h2
            className="font-heading font-extrabold tracking-[-0.025em] text-[#1E2B22] leading-[1.1]"
            style={{ fontSize: 'clamp(1.7rem, 3vw, 2.45rem)' }}
          >
            Eerlijke antwoorden op je vragen.
          </h2>
          <p className="text-sm sm:text-base text-[#4E5A51] font-body mt-4 leading-relaxed">
            Heb je twijfels of wil je gewoon weten hoe het werkt? Hieronder geven we kort en helder antwoord.
          </p>
        </div>

        <div className="max-w-4xl space-y-3">
          {FAQ_LIST.map((item, index) => {
            const isOpen = openFaq === index;

            return (
              <div
                key={index}
                className={`border rounded-[6px] bg-[#FFFFFF] overflow-hidden transition-all ${
                  isOpen ? 'border-[#7A5328]/70 shadow-xs' : 'border-[#DDD7C8]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(index)}
                  className="w-full px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-4 font-heading font-extrabold text-[#1E2B22] text-base hover:text-[#B86B14] transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-300 text-[#6B675E] ${
                      isOpen ? 'rotate-180 text-[#B86B14]' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 text-sm text-[#4E5A51] font-body leading-relaxed border-t border-[#DDD7C8]/70 pt-4">
                    <p>{item.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-10 p-6 rounded-[6px] bg-[#FFFFFF] border border-[#DDD7C8] max-w-4xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-[4px] bg-[#1E2B22] text-[#D8A866] flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-heading font-extrabold text-[#1E2B22]">Staat je vraag er niet tussen?</h4>
              <p className="text-xs text-[#4E5A51] font-body">Stel je vraag direct via het contactformulier onderaan of stuur een e-mail.</p>
            </div>
          </div>
          <a
            href="#contact"
            className="px-5 py-3 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white text-xs font-heading font-bold transition-colors shrink-0 shadow-xs cursor-pointer"
          >
            Stel een vraag
          </a>
        </div>
      </div>
    </section>
  );
};
