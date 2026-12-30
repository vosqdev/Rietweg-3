import React, { useState, useEffect } from 'react';
import {
  Shield,
  X,
  Download,
  Lock,
  Unlock,
  CheckCircle2,
  FileSpreadsheet,
  FileCode,
  MapPin,
  BarChart3,
  Layers,
  Settings,
  AlertCircle,
  LogOut,
  Sparkles,
  Building2,
} from 'lucide-react';
import { store } from '../services/store';

interface SysteembeheerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenFullAdmin?: () => void;
}

export const SysteembeheerModal: React.FC<SysteembeheerModalProps> = ({
  isOpen,
  onClose,
  onOpenFullAdmin,
}) => {
  const [isSystemAdmin, setIsSystemAdmin] = useState(store.isSystemAdmin());
  const [adminUser, setAdminUser] = useState(store.getAdminUser());
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [downloadNotice, setDownloadNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isTogglingProjects, setIsTogglingProjects] = useState(false);

  useEffect(() => {
    const unsub = store.subscribe(() => {
      setIsSystemAdmin(store.isSystemAdmin());
      setAdminUser(store.getAdminUser());
    });
    return () => unsub();
  }, []);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    if (isLoggingIn) return;
    setIsLoggingIn(true);
    setErrorMessage('');
    const result = await store.loginAdminWithGoogle();
    setIsLoggingIn(false);
    if (result.ok) {
      showNotice(`Ingelogd als beheerder (${result.user?.email || 'Google-account'}).`);
    } else {
      setErrorMessage(result.error || 'Inloggen met Google is mislukt.');
    }
  };

  const handleLogout = async () => {
    await store.logoutSystemAdmin();
    showNotice('Uitgelogd uit de beheeromgeving. Terug naar bezoekersweergave.');
  };

  const showNotice = (msg: string, type: 'success' | 'error' = 'success') => {
    setDownloadNotice({ type, text: msg });
    setTimeout(() => {
      setDownloadNotice(null);
    }, type === 'error' ? 6000 : 4000);
  };

  // Download actions
  const handleDownloadPlangebied = () => {
    const data = store.exportPlangebiedGeoJSON();
    store.downloadBlob(
      data,
      `plangebied_rietweg3_buurthub_dronten_${new Date().toISOString().slice(0, 10)}.geojson`,
      'application/geo+json;charset=utf-8;'
    );
    showNotice('Plangebied GIS-bestand (.geojson) gedownload!');
  };

  const handleDownloadEnquetesCSV = () => {
    const data = store.exportEnquetesCSV();
    store.downloadBlob(
      data,
      `participatie_enquetes_dronten_${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8;'
    );
    showNotice('Enquêtes (.csv) gedownload!');
  };

  const handleDownloadEnquetesJSON = () => {
    const data = store.exportEnquetesJSON();
    store.downloadBlob(
      data,
      `participatie_enquetes_dronten_${new Date().toISOString().slice(0, 10)}.json`,
      'application/json;charset=utf-8;'
    );
    showNotice('Enquêtes (.json) gedownload!');
  };

  const handleDownloadDashboardStatsJSON = () => {
    const data = store.exportDashboardStatsJSON();
    store.downloadBlob(
      data,
      `dashboard_statistieken_dronten_${new Date().toISOString().slice(0, 10)}.json`,
      'application/json;charset=utf-8;'
    );
    showNotice('Dashboard statistieken (.json) gedownload!');
  };

  const handleDownloadDashboardStatsCSV = () => {
    const data = store.exportDashboardStatsCSV();
    store.downloadBlob(
      data,
      `dashboard_statistieken_dronten_${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8;'
    );
    showNotice('Dashboard statistieken overzicht (.csv) gedownload!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fadeIn">
      <div className="bg-[#1A1D1A] text-[#FBF9F5] border border-[#3A403A] rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-6 border-b border-[#333] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${
              isSystemAdmin 
                ? 'bg-[#2D4532] border-[#4E7555] text-[#A3D9AE]' 
                : 'bg-[#242824] border-[#3A403A] text-[#85A38C]'
            }`}>
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#FBF9F5]">
                  Systeembeheer Toegang
                </h2>
                {isSystemAdmin ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#166534] text-[#DCFCE7] border border-[#22C55E]/30 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                    ACTIEF
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#2A2E2A] text-[#8C7B6B] border border-[#3A403A]">
                    Vergrendeld
                  </span>
                )}
              </div>
              <p className="text-xs text-[#8C7B6B] font-mono-subtle mt-0.5">
                Buurthub Rietweg 3 (rotonde N309) • Dronten
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#8C7B6B] hover:text-white hover:bg-[#242824] transition-colors"
            title="Sluiten"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notice feedback */}
        {downloadNotice && (
          <div
            className={`px-6 py-2.5 border-b text-xs flex items-center gap-2 font-medium animate-fadeIn ${
              downloadNotice.type === 'error'
                ? 'bg-[#3A1E1E] border-[#7F1D1D] text-[#FCA5A5]'
                : 'bg-[#2D4532] border-[#4E7555] text-[#DCFCE7]'
            }`}
          >
            {downloadNotice.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
            )}
            <span>{downloadNotice.text}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          
          {/* CASE 1: NIET INGELOGD (GOOGLE-ACCOUNT VEREIST) */}
          {!isSystemAdmin ? (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-[#242824] border border-[#3A403A] text-xs text-[#D5CDC0] leading-relaxed space-y-2">
                <div className="flex items-center gap-2 text-[#85A38C] font-semibold text-sm">
                  <Lock className="w-4 h-4" />
                  <span>Beveiligde Beheertoegang via Google</span>
                </div>
                <p>
                  U bevindt zich momenteel in de <strong>openbare bezoekersmodus</strong>. Downloadknoppen voor het GIS-plangebied, de ingevulde enquêtes, kaartmoderatie en de dashboardstatistieken zijn uitsluitend toegankelijk voor geautoriseerde beheerders.
                </p>
                <p className="text-[#8C7B6B]">
                  Inloggen als beheerder is alleen mogelijk met een geautoriseerd Google-account.
                </p>
              </div>

              <div className="space-y-3">
                {errorMessage && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-[#3A1E1E] border border-[#7F1D1D] text-xs text-[#FCA5A5] leading-relaxed break-words">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoggingIn}
                  className="w-full py-3 px-4 rounded-xl bg-white hover:bg-[#F5F2EA] text-[#1A1D1A] text-sm font-semibold flex items-center justify-center gap-3 transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
                    <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"/>
                    <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"/>
                    <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
                  </svg>
                  <span>{isLoggingIn ? 'Bezig met inloggen via Google...' : 'Inloggen met Google-account'}</span>
                </button>
              </div>
            </div>
          ) : (
            
            /* CASE 2: WEL INGELOGD (SYSTEEMBEHEERDER MODUS ACTIEF MET DOWNLOADS) */
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-[#242824] border border-[#3A403A] text-xs text-[#D5CDC0] flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#85A38C] font-semibold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" />
                    <span>Ingelogd via Google-account</span>
                  </div>
                  {adminUser && (
                    <p className="text-[#FBF9F5] text-xs font-medium">
                      {adminUser.displayName} ({adminUser.email})
                    </p>
                  )}
                  <p className="text-[#8C7B6B] text-xs">
                    De downloadknoppen voor het plangebied, de enquêtes en de dashboardstatistieken zijn nu zichtbaar op het platform en in het onderstaande overzicht.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg bg-[#2A2E2A] hover:bg-[#333] border border-[#3A403A] text-xs text-[#E11D48] flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                  title="Uitloggen als beheerder"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Uitloggen</span>
                </button>
              </div>

              {/* MODULES BEHEER: WONINGBOUWPROJECTEN OP INTERACTIEVE KAART */}
              <div className="p-4 rounded-xl bg-[#242824] border border-[#3A403A] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-[#1A1D1A] text-[#4ADE80] border border-[#333]">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-[#FBF9F5]">
                        Woningbouwprojecten Module (Afbeelding 2)
                      </h4>
                      <p className="text-xs text-[#8C7B6B]">
                        Toon of verberg officiële plancapaciteit en woningbouwprojecten op de kaart voor bezoekers.
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      store.isProjectsModuleEnabled()
                        ? 'bg-[#166534] text-[#DCFCE7]'
                        : 'bg-[#333] text-[#8C7B6B]'
                    }`}
                  >
                    {store.isProjectsModuleEnabled() ? 'Actief' : 'Uitgeschakeld'}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#2E332E]">
                  <span className="text-[11px] text-[#8C7B6B]">
                    Status: <strong>{store.isProjectsModuleEnabled() ? 'Zichtbaar op interactieve kaart' : 'Verborgen voor bezoekers'}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={isTogglingProjects}
                    onClick={async () => {
                      if (isTogglingProjects) return;
                      setIsTogglingProjects(true);
                      const result = await store.toggleProjectsModule();
                      setIsTogglingProjects(false);
                      if (result.ok) {
                        showNotice(
                          result.enabled
                            ? 'Module Woningbouwprojecten ingeschakeld en opgeslagen in Firebase!'
                            : 'Module Woningbouwprojecten uitgeschakeld en opgeslagen in Firebase.'
                        );
                      } else {
                        showNotice(
                          result.error || 'Opslaan van module-instelling in Firebase is mislukt.',
                          'error'
                        );
                      }
                    }}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer ${
                      store.isProjectsModuleEnabled()
                        ? 'bg-[#E11D48] hover:bg-[#BE123C] text-white'
                        : 'bg-[#22C55E] hover:bg-[#16A34A] text-[#111411]'
                    }`}
                  >
                    {isTogglingProjects
                      ? 'Opslaan...'
                      : store.isProjectsModuleEnabled()
                      ? 'Module Uitzetten'
                      : 'Module Aanzetten'}
                  </button>
                </div>
              </div>

              {/* THREE DEDICATED DOWNLOAD TILES SPECIFIED BY USER */}
              <div className="space-y-3">
                <h3 className="text-xs uppercase font-mono-subtle tracking-wider text-[#8C7B6B] font-semibold">
                  Systeembeheer Downloads
                </h3>

                {/* 1. Plangebied Download Card */}
                <div className="p-4 rounded-xl bg-[#242824] border border-[#3A403A] hover:border-[#4E7555] transition-all space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-[#1A1D1A] text-[#85A38C] border border-[#333]">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-[#FBF9F5]">
                          1. Plangebied Dataset (GIS / GeoJSON)
                        </h4>
                        <p className="text-xs text-[#8C7B6B]">
                          Contour locatie Rietweg 3 (~3 ha) ter hoogte van de rotonde N309, inclusief ontsluiting en energie-/mobiliteitsknooppunt (EPSG:4326).
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-[#2E332E]">
                    <button
                      type="button"
                      onClick={handleDownloadPlangebied}
                      className="px-3.5 py-1.5 rounded-lg bg-[#3D5A45] hover:bg-[#2F4535] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Plangebied (.geojson)</span>
                    </button>
                    <span className="text-[11px] text-[#8C7B6B] font-mono-subtle hidden sm:inline">
                      Geschikt voor QGIS, ArcGIS & Mapbox
                    </span>
                  </div>
                </div>

                {/* 2. Enquêtes Download Card */}
                <div className="p-4 rounded-xl bg-[#242824] border border-[#3A403A] hover:border-[#4E7555] transition-all space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-[#1A1D1A] text-[#85A38C] border border-[#333]">
                        <FileSpreadsheet className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-[#FBF9F5]">
                          2. Participatie Enquêtes & Inzendingen
                        </h4>
                        <p className="text-xs text-[#8C7B6B]">
                          Ruwe responsdata: geselecteerde kernwaarden, doelgroepbehoeften, open toelichtingen en tijdstempels.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-[#2E332E]">
                    <button
                      type="button"
                      onClick={handleDownloadEnquetesCSV}
                      className="px-3.5 py-1.5 rounded-lg bg-[#3D5A45] hover:bg-[#2F4535] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Enquêtes (.csv)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadEnquetesJSON}
                      className="px-3 py-1.5 rounded-lg bg-[#2A2E2A] hover:bg-[#333] border border-[#3A403A] text-[#D5CDC0] text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <FileCode className="w-3.5 h-3.5" />
                      <span>JSON Formaat</span>
                    </button>
                  </div>
                </div>

                {/* 3. Dashboard Statistieken Download Card */}
                <div className="p-4 rounded-xl bg-[#242824] border border-[#3A403A] hover:border-[#4E7555] transition-all space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-[#1A1D1A] text-[#85A38C] border border-[#333]">
                        <BarChart3 className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-[#FBF9F5]">
                          3. Dashboard Statistieken & Analytics
                        </h4>
                        <p className="text-xs text-[#8C7B6B]">
                          Volledig analytics-rapport: alle stemmen, verdeling Optie 1/2/3, prioriteiten en sentiment.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-[#2E332E]">
                    <button
                      type="button"
                      onClick={handleDownloadDashboardStatsJSON}
                      className="px-3.5 py-1.5 rounded-lg bg-[#3D5A45] hover:bg-[#2F4535] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Statistieken (.json)</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadDashboardStatsCSV}
                      className="px-3 py-1.5 rounded-lg bg-[#2A2E2A] hover:bg-[#333] border border-[#3A403A] text-[#D5CDC0] text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>CSV Formaat</span>
                    </button>
                  </div>
                </div>

              </div>

              {/* Extra Beheerpanel link */}
              {onOpenFullAdmin && (
                <div className="p-4 rounded-xl bg-[#1F231F] border border-[#2D332E] flex items-center justify-between">
                  <div className="text-xs text-[#D5CDC0]">
                    <span className="font-semibold text-white block">Kaartideeën modereren & fasering</span>
                    <span className="text-[#8C7B6B]">Open het volledige beheerpaneel voor inhoudelijke moderatie.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFullAdmin();
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#2A2E2A] hover:bg-[#333] border border-[#3A403A] text-xs font-medium text-[#85A38C] hover:text-white transition-colors"
                  >
                    Open Beheermodule
                  </button>
                </div>
              )}

            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#141714] border-t border-[#2D332E] flex items-center justify-between text-xs text-[#8C7B6B]">
          <span>Buurthub Rietweg 3 • Dronten 2026</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg hover:bg-[#242824] text-[#D5CDC0] hover:text-white transition-colors"
          >
            Sluiten
          </button>
        </div>

      </div>
    </div>
  );
};
