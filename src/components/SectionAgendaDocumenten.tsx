import React, { useState, useEffect } from 'react';
import {
  FileText,
  ExternalLink,
} from 'lucide-react';
import { store } from '../services/store';
import { ProjectDocument } from '../types';

export const SectionAgendaDocumenten: React.FC = () => {
  const [documents, setDocuments] = useState<ProjectDocument[]>(store.getDocuments());

  useEffect(() => {
    const unsub = store.subscribe(() => {
      setDocuments(store.getDocuments());
    });
    return unsub;
  }, []);

  return (
    <section className="py-20 md:py-28 bg-[#F5F2EA] border-b border-[#DDD7C8]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Gemeentelijk Beleid & Openbare Kaders */}
        <div id="documenten">
          <div className="max-w-3xl mb-10">
            <span className="text-[11px] sm:text-xs uppercase tracking-[0.18em] font-heading font-extrabold text-[#7A5328] block mb-4">
              07 · Handige regels &amp; info
            </span>
            <h2
              className="font-heading font-extrabold tracking-[-0.025em] text-[#1E2B22] leading-[1.1]"
              style={{ fontSize: 'clamp(1.7rem, 3vw, 2.45rem)' }}
            >
              Documenten &amp; beleidskaders Dronten.
            </h2>
            <p className="text-sm sm:text-base text-[#4E5A51] font-body mt-4 leading-relaxed">
              Wil je lezen hoe de opties voor de Buurthub aan de Rietweg 3 aansluiten op het Ontwikkelperspectief Dronten, de mobiliteitstransitie en de lokale energieopgave? Hieronder vind je alle documenten en directe bronnen.
            </p>
          </div>

          <div className={`grid grid-cols-1 ${documents.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-5`}>
            {documents.slice(0, 8).map((doc) => (
              <div
                key={doc.id}
                className="bg-[#FFFFFF] border border-[#DDD7C8] rounded-[6px] p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-[#7A5328]/70 hover:shadow-sm transition-all group"
              >
                <div>
                  <div className="flex items-start gap-3.5">
                    <div className="p-2.5 rounded-[4px] bg-[#F5F2EA] text-[#7A5328] border border-[#DDD7C8] shrink-0 group-hover:bg-[#1E2B22] group-hover:text-[#D8A866] group-hover:border-[#1E2B22] transition-colors">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[10px] uppercase font-heading tracking-[0.12em] font-extrabold px-2 py-0.5 rounded-[3px] bg-[#E6EFE8] text-[#1E2B22]">
                          {doc.category}
                        </span>
                        <span className="text-xs text-[#6B675E] font-body">
                          — {doc.date}
                        </span>
                      </div>
                      <h4 className="text-base font-heading font-extrabold text-[#1E2B22] leading-snug group-hover:text-[#B86B14] transition-colors">
                        {doc.title}
                      </h4>
                    </div>
                  </div>

                  <p className={`text-xs text-[#4E5A51] leading-relaxed mt-3.5 font-body ${documents.length === 3 ? '' : 'pl-0 sm:pl-[52px]'}`}>
                    {doc.description}
                  </p>

                  {doc.relevanceForParticipation && (
                    <div className={`mt-3.5 ${documents.length === 3 ? '' : 'pl-0 sm:pl-[52px]'}`}>
                      <div className="text-[11px] text-[#1E2B22] bg-[#F5F2EA] px-3.5 py-2.5 rounded-[4px] border border-[#DDD7C8] leading-relaxed">
                        <strong className="text-[#7A5328] font-heading font-bold">Waarom is dit handig om te weten: </strong>
                        {doc.relevanceForParticipation}
                      </div>
                    </div>
                  )}
                </div>

                <div className={`pt-3.5 border-t border-[#DDD7C8] flex flex-wrap items-center justify-between gap-2 text-xs ${documents.length === 3 ? '' : 'pl-0 sm:pl-[52px]'}`}>
                  {doc.sourceLabel && (
                    <span className="text-[#6B675E] font-medium truncate max-w-[200px]">
                      {doc.sourceLabel}
                    </span>
                  )}
                  {doc.externalUrl && /^https?:\/\//i.test(doc.externalUrl) && (
                    <a
                      href={doc.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] bg-[#1E2B22] hover:bg-[#B86B14] text-white font-heading font-bold transition-colors cursor-pointer text-xs ml-auto"
                      aria-label={`Bekijk ${doc.title}`}
                    >
                      <span>
                        {doc.externalUrl.toLowerCase().endsWith('.pdf')
                          ? 'Open PDF-document'
                          : doc.externalUrl.includes('dronten.nl')
                          ? 'Bekijk op dronten.nl'
                          : 'Bekijk document'}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
