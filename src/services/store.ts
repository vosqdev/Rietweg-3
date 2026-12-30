import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  MapIdea,
  ParticipationResponse,
  AgendaEvent,
  DocumentItem,
  LogbookEntry,
  ThemeStat,
  ProjectSettings,
  Participant,
  CategoryType,
} from '../types';
import {
  AdminUserInfo,
  auth,
  db,
  logFirestoreError,
  OperationType,
  signInAdminWithGoogle,
  signOutAdmin,
  subscribeAdminAuth,
} from './firebase';

const STORAGE_KEYS = {
  PARTICIPANT: 'drn_participant_v3',
  MAP_IDEAS: 'drn_map_ideas_v3',
  RESPONSES: 'drn_responses_v3',
  VOTES: 'drn_votes_v3',
  EVENTS: 'drn_events_v3',
  DOCUMENTS: 'drn_documents_v3',
  NEWS: 'drn_news_v3',
  SETTINGS: 'drn_settings_v3',
  SYSTEM_ADMIN: 'drn_system_admin_v3',
  PLANGEBIED_COORDS: 'drn_plangebied_coords_v3',
  MAP_VIEW: 'drn_map_view_v3',
  COOKIE_CONSENT: 'drn_cookie_consent_v3',
  PROJECTS_MODULE_ENABLED: 'drn_projects_module_enabled_v3',
  NEWSLETTER: 'drn_newsletter_v3',
  MAP_CLEANUP_VERSION: 'drn_map_clean_20261230_v1',
  OWN_IDEA_IDS: 'drn_own_idea_ids_v3',
};

const VALID_IDEA_CATEGORIES: ReadonlySet<CategoryType> = new Set([
  'idee',
  'groen',
  'wonen',
  'verkeer',
  'water',
  'natuur',
  'energie',
  'behouden',
  'aandachtspunt',
]);

const PUBLIC_RESPONSE_TYPES = [
  'priorities',
  'target_groups',
  'wat_moet_blijven',
  'variant_preference',
  'woonwens',
] as const;

export interface CookieConsentSettings {
  functional: boolean;
  analytics: boolean;
  timestamp: string;
}

export interface MapViewConfig {
  lat: number;
  lng: number;
  zoom: number;
}

export interface PersistResult {
  ok: boolean;
  error?: string;
}

export const DEFAULT_MAP_VIEW: MapViewConfig = {
  lat: 52.5082,
  lng: 5.6914,
  zoom: 15,
};

// Default indicative boundary of Rietweg 3 (ca. 3 ha ter hoogte van rotonde aan de N309 — Buurthub)
export const DEFAULT_PLANGEBIED_COORDS: [number, number][] = [
  [52.5094, 5.6896], // Noordwesthoek nabij rotonde N309 / Dronterweg
  [52.5092, 5.6934], // Noordoostzijde langs N309 / Rietweg
  [52.5074, 5.6931], // Zuidoostzijde nabij 150 kV-zone
  [52.5076, 5.6893], // Zuidwestzijde Rietweg 3
];

/**
 * Calculates the exact geodesic surface area in hectares (ha)
 * for a polygon on Earth defined by [latitude, longitude] pairs.
 */
export function calculatePolygonAreaHa(coords: [number, number][]): number {
  if (!coords || coords.length < 3) return 0;
  const R = 6378137; // WGS-84 Earth radius in meters
  let total = 0;
  const n = coords.length;
  for (let i = 0; i < n; i++) {
    const prev = coords[(i - 1 + n) % n];
    const next = coords[(i + 1) % n];
    const lat = (coords[i][0] * Math.PI) / 180;
    const lngPrev = (prev[1] * Math.PI) / 180;
    const lngNext = (next[1] * Math.PI) / 180;
    total += (lngNext - lngPrev) * Math.sin(lat);
  }
  const areaM2 = Math.abs((total * R * R) / 2);
  return Number((areaM2 / 10000).toFixed(2));
}

/**
 * Calculates perimeter in meters for a polygon of [lat, lng]
 */
export function calculatePolygonPerimeterM(coords: [number, number][]): number {
  if (!coords || coords.length < 2) return 0;
  const R = 6378137;
  let total = 0;
  const n = coords.length;
  for (let i = 0; i < n; i++) {
    const next = coords[(i + 1) % n];
    const lat1 = (coords[i][0] * Math.PI) / 180;
    const lat2 = (next[0] * Math.PI) / 180;
    const dLat = lat2 - lat1;
    const dLng = ((next[1] - coords[i][1]) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    total += R * c;
  }
  return Math.round(total);
}

function sanitizeId(raw: string | undefined, prefix: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleaned.length >= 1 && cleaned.length <= 128) {
    return cleaned;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
}

function clampString(value: string, maxLen: number): string {
  const trimmed = value.trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

function safeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function normalizePolygonCoords(coords: [number, number][]): [number, number][] {
  if (!Array.isArray(coords)) return [];
  const valid: [number, number][] = [];
  for (const pt of coords) {
    if (
      Array.isArray(pt) &&
      pt.length >= 2 &&
      typeof pt[0] === 'number' &&
      typeof pt[1] === 'number' &&
      Number.isFinite(pt[0]) &&
      Number.isFinite(pt[1]) &&
      pt[0] >= -90 &&
      pt[0] <= 90 &&
      pt[1] >= -180 &&
      pt[1] <= 180
    ) {
      valid.push([Number(pt[0].toFixed(5)), Number(pt[1].toFixed(5))]);
    }
    if (valid.length >= 200) break;
  }
  return valid;
}

function formatFirestoreSaveError(error: unknown, fallback: string): string {
  const code = (error as { code?: string })?.code || '';
  if (code === 'permission-denied') {
    return 'Geen schrijfrechten in Firebase (permission-denied). Log opnieuw in met het geautoriseerde beheerdersaccount (vosqdevelopment@gmail.com).';
  }
  if (code === 'unauthenticated') {
    return 'Je beheerderssessie is verlopen. Log opnieuw in met Google.';
  }
  if (code === 'unavailable' || code === 'failed-precondition') {
    return 'Kan nu geen verbinding maken met Firebase Firestore. Controleer je internetverbinding en probeer opnieuw.';
  }
  return code ? `${fallback} (${code})` : fallback;
}

// Initial verified context data for Rietweg 3 Dronten (Rotonde N309 — Buurthub)
const INITIAL_SETTINGS: ProjectSettings = {
  currentPhase: 1,
  phaseName: 'Luisteren',
  title: 'Participatie Rietweg 3 Dronten — Buurthub (Rotonde N309)',
  participationOpen: true,
  participationActive: true,
  projectsModuleEnabled: false,
  activeAnnouncement:
    'De digitale participatieronde voor Buurthub Rietweg 3 (rotonde N309) is geopend. Vergelijk Store-in-Store, Mobiliteitshub en SmartHub en deel jouw mening.',
};

const INITIAL_MAP_IDEAS: MapIdea[] = [];

const INITIAL_EVENTS: AgendaEvent[] = [
  {
    id: 'evt-1',
    title: 'Nu open: online meedenken over de 3 opties voor Rietweg 3',
    type: 'digitaal_platform',
    date: 'Nu open',
    time: 'Dag en nacht open',
    location: 'Online op dit participatieplatform',
    description:
      'Op Rietweg 3 verkennen we een multifunctionele Buurthub. Vergelijk Optie 1 (Store-in-Store), Optie 2 (Mobiliteitshub) en Optie 3 (SmartHub) en zet eigen ideeën direct op de kaart.',
    spotsTotal: 999,
    spotsBooked: 0,
    badgeLabel: 'Nu open',
    statusLabel: 'Direct meedoen',
  },
  {
    id: 'evt-2',
    title: 'Buurtgesprek & gebiedsatelier Buurthub Rietweg 3',
    type: 'gebiedsatelier',
    date: 'Voorjaar 2027',
    time: 'Datum maken we tijdig bekend',
    location: 'De Meerpaal, De Rede 80, Dronten',
    description:
      'Samen met inwoners, omwonenden, ondernemers, gemeente Dronten en energie- en mobiliteitspartners aan tafel over de invulling van Rietweg 3 bij de rotonde N309.',
    spotsTotal: 80,
    spotsBooked: 0,
    badgeLabel: 'Voorjaar 2027',
    statusLabel: 'Vrije inloop',
  },
  {
    id: 'evt-3',
    title: 'Terugkoppelingsavond: voorkeursoptie & energiesysteem',
    type: 'inloopavond',
    date: 'Zomer 2027',
    time: 'Na de participatiefase',
    location: 'Huis van de Gemeente Dronten, De Rede 1',
    description:
      'Bekijk hoe alle opgehaalde ideeën over de Buurthub, verkeersafwikkeling bij de N309 en het circulaire energiesysteem zijn verwerkt richting het college en de gemeenteraad.',
    spotsTotal: 120,
    spotsBooked: 0,
    badgeLabel: 'Zomer 2027',
    statusLabel: 'Vrije inloop',
  },
];

const INITIAL_DOCUMENTS: DocumentItem[] = [
  {
    id: 'doc-principeverzoek',
    title: 'Gebiedsdocument & Achtergrond Rietweg 3 Dronten (PDF)',
    category: 'Gebiedsvisie',
    date: 'Januari 2026',
    description:
      'Achtergronddocument met de integrale visie op de locatie aan de Rietweg 3 (rotonde N309) als proeftuin en buurthub voor circulaire cross-overs, voorzieningen, mobiliteit en energietransitie.',
    relevanceForParticipation:
      'Biedt context over de regionale opgaven, netcongestie en de rol van Rietweg 3 als spil en schakel voor Dronten.',
    externalUrl: '/assets/aistudio/20260128_LS_principeverzoek_tuinkamers_a685d6a3.pdf',
    sourceLabel: 'Circul8 development BV (PDF)',
  },
  {
    id: 'doc-ontwikkelperspectief',
    title: 'Ontwikkelperspectief Dronten & Mobiliteitshub N309',
    category: 'Gemeentelijk kader',
    date: '2025 – 2026',
    description:
      'Gemeentelijke uitgangspunten voor de bereikbaarheid van Dronten, waaronder de verkenning van een mobiliteitshub voor openbaar vervoer en auto’s op een strategische entreelocatie nabij de N309.',
    relevanceForParticipation:
      'De inhoudelijke basis voor Optie 2 (Mobiliteitshub voor OV en auto’s) aan de Rietweg 3.',
    externalUrl: 'https://www.dronten.nl/uitleggebied-dronten-zuid',
    sourceLabel: 'Gemeente Dronten',
  },
  {
    id: 'doc-omgevingsvisie',
    title: 'Omgevingsvisie Gemeente Dronten 2040',
    category: 'Toekomstplan',
    date: 'Plannen tot 2040',
    description:
      'De langetermijnvisie voor een duurzaam, vitaal en circulair Dronten met oog voor energietransitie, klimaatadaptatie, bereikbare voorzieningen en regionale identiteit.',
    relevanceForParticipation:
      'Geeft het bredere kader voor ruimtelijke kwaliteit, duurzaamheid en circulaire economie waar de Buurthub aan bijdraagt.',
    externalUrl: 'https://www.dronten.nl/omgevingsvisie',
    sourceLabel: 'Gemeente Dronten',
  },
  {
    id: 'doc-energietransitie',
    title: 'Energie, Laadinfrastructuur & Klimaatadaptatie Dronten',
    category: 'Energietransitie',
    date: 'Actueel beleid',
    description:
      'Beleid rondom hernieuwbare energie, slimme energieopslag, warmte-uitwisseling en netbewust ontwikkelen in de FGU-regio (Flevoland, Gelderland, Utrecht).',
    relevanceForParticipation:
      'Laat zien waarom een SmartHub (Optie 3) met solarparking, energieopwekking en lokale opslag van grote waarde is voor Dronten.',
    externalUrl: 'https://www.dronten.nl/duurzaam-dronten',
    sourceLabel: 'Gemeente Dronten',
  },
];

const INITIAL_LOGBOOK: LogbookEntry[] = [
  {
    id: 'log-1',
    date: '28 januari 2026',
    title: 'Open participatie gestart voor Buurthub Rietweg 3 (3 opties)',
    summary: 'Kies voor Rietweg 3 tussen Store-in-Store, Mobiliteitshub of SmartHub.',
    content:
      'Inwoners, forensen en ondernemers in Dronten kunnen vanaf nu reageren op de drie concrete opties voor Rietweg 3 bij de rotonde aan de N309 en eigen ideeën op de kaart zetten.',
    tag: 'Start',
  },
  {
    id: 'log-2',
    date: '15 januari 2026',
    title: 'Uitwerking cross-overs in energieopslag, voedsel en mobiliteit',
    summary: 'Samenwerking rond een multifunctionele energievoorziening — een “buurthub”.',
    content:
      'Met partners op het gebied van hernieuwbare energie, laadinfrastructuur, retail, mobiliteit en circulaire producten is onderzocht hoe Rietweg 3 als spil en schakel kan functioneren.',
    tag: 'Overleg',
  },
  {
    id: 'log-3',
    date: 'November 2025',
    title: 'Afstemming met Ontwikkelperspectief Dronten (rotonde N309)',
    summary: 'Verkenning van de rol van Rietweg 3 als voorzieningen-, mobiliteits- en energieknooppunt.',
    content:
      'De locatie aan de Rietweg ter hoogte van de rotonde aan de N309 is verkend op bereikbaarheid, ruimtelijke kwaliteit, klimaatadaptatie en bijdrage aan de energietransitie.',
    tag: 'Onderzoek',
  },
];

const INITIAL_RESPONSES: ParticipationResponse[] = [];

type Listener = () => void;

class ParticipationStore {
  private listeners: Set<Listener> = new Set();
  private memoryStorage: Map<string, string> = new Map();
  private participant: Participant;
  private adminUser: AdminUserInfo | null = null;
  private authInitialized = false;

  constructor() {
    this.participant = this.initParticipant();
    this.ensureInitialized();
    // Clear any legacy localStorage admin flags; admin state comes strictly from Firebase Google Auth
    this.safeRemoveItem(STORAGE_KEYS.SYSTEM_ADMIN);
    subscribeAdminAuth((user) => {
      const wasAdmin = this.adminUser !== null;
      this.adminUser = user;
      this.authInitialized = true;
      this.notify();
      if (user && !wasAdmin) {
        void this.hydrateAdminFromFirestore();
      }
    });
    // Non-blocking hydration of public Firestore data on startup
    void this.hydratePublicFromFirestore();
  }

  private safeGetItem(key: string): string | null {
    try {
      const value = localStorage.getItem(key);
      if (value !== null) {
        return value;
      }
    } catch {
      // Fallback to in-memory storage when third-party iframe/browser blocks localStorage
    }
    return this.memoryStorage.get(key) ?? null;
  }

  private safeSetItem(key: string, value: string): void {
    this.memoryStorage.set(key, value);
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota or blocked localStorage errors; memoryStorage retains state
    }
  }

  private safeRemoveItem(key: string): void {
    this.memoryStorage.delete(key);
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore blocked localStorage errors
    }
  }

  private safeReadJSON<T>(key: string, fallback: T): T {
    const raw = this.safeGetItem(key);
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? (parsed as T) : fallback;
    } catch {
      return fallback;
    }
  }

  private safeReadArray<T>(key: string, fallback: T[] = []): T[] {
    const raw = this.safeGetItem(key);
    if (!raw) return [...fallback];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [...fallback];
    } catch {
      return [...fallback];
    }
  }

  private initParticipant(): Participant {
    try {
      const raw = this.safeGetItem(STORAGE_KEYS.PARTICIPANT);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && typeof parsed.id === 'string') {
          return {
            id: sanitizeId(parsed.id, 'p'),
            sessionToken:
              typeof parsed.sessionToken === 'string'
                ? parsed.sessionToken
                : 'tok-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
            createdAt:
              typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
            email: typeof parsed.email === 'string' ? parsed.email : undefined,
            votedIdeaIds: Array.isArray(parsed.votedIdeaIds) ? parsed.votedIdeaIds : [],
          };
        }
      }
    } catch (e) {
      console.warn('Could not parse participant', e);
    }
    const newParticipant: Participant = {
      id: 'p-' + Math.random().toString(36).substring(2, 9),
      sessionToken: 'tok-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
      createdAt: new Date().toISOString(),
      votedIdeaIds: [],
    };
    this.safeSetItem(STORAGE_KEYS.PARTICIPANT, JSON.stringify(newParticipant));
    return newParticipant;
  }

  private ensureInitialized() {
    if (!this.safeGetItem(STORAGE_KEYS.MAP_CLEANUP_VERSION)) {
      this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify([]));
      this.safeSetItem(STORAGE_KEYS.PROJECTS_MODULE_ENABLED, 'false');
      this.safeSetItem(STORAGE_KEYS.MAP_CLEANUP_VERSION, '1');
    }
    if (!this.safeGetItem(STORAGE_KEYS.SETTINGS)) {
      this.safeSetItem(STORAGE_KEYS.SETTINGS, JSON.stringify(INITIAL_SETTINGS));
    }
    if (!this.safeGetItem(STORAGE_KEYS.MAP_IDEAS)) {
      this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify(INITIAL_MAP_IDEAS));
    }
    if (!this.safeGetItem(STORAGE_KEYS.RESPONSES)) {
      this.safeSetItem(STORAGE_KEYS.RESPONSES, JSON.stringify(INITIAL_RESPONSES));
    }
    if (!this.safeGetItem(STORAGE_KEYS.EVENTS)) {
      this.safeSetItem(STORAGE_KEYS.EVENTS, JSON.stringify(INITIAL_EVENTS));
    }
    const existingDocs = this.safeGetItem(STORAGE_KEYS.DOCUMENTS);
    let docsInvalid = !existingDocs;
    if (existingDocs) {
      try {
        const parsedDocs = JSON.parse(existingDocs);
        docsInvalid = !Array.isArray(parsedDocs) || parsedDocs.length < INITIAL_DOCUMENTS.length;
      } catch {
        docsInvalid = true;
      }
    }
    if (docsInvalid) {
      this.safeSetItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(INITIAL_DOCUMENTS));
    }
    if (!this.safeGetItem(STORAGE_KEYS.NEWS)) {
      this.safeSetItem(STORAGE_KEYS.NEWS, JSON.stringify(INITIAL_LOGBOOK));
    }
  }

  // --- Firestore Hydration (Public & Admin) ---

  public async hydratePublicFromFirestore(): Promise<void> {
    if (!db) return;
    let changed = false;

    const tasks = [
      // 1. Plangebied polygon
      (async () => {
        try {
          const snap = await getDoc(doc(db, 'plangebied', 'main'));
          if (snap.exists()) {
            const data = snap.data() as { points?: Array<{ lat: number; lng: number }> };
            if (Array.isArray(data.points) && data.points.length >= 3) {
              const coords = normalizePolygonCoords(
                data.points.map((p) => [p.lat, p.lng] as [number, number])
              );
              if (coords.length >= 3) {
                this.safeSetItem(STORAGE_KEYS.PLANGEBIED_COORDS, JSON.stringify(coords));
                changed = true;
              }
            }
          }
        } catch (error) {
          logFirestoreError(error, OperationType.GET, 'plangebied/main');
        }
      })(),

      // 2. Default Map View
      (async () => {
        try {
          const snap = await getDoc(doc(db, 'mapConfig', 'main'));
          if (snap.exists()) {
            const data = snap.data() as { lat?: number; lng?: number; zoom?: number };
            if (
              typeof data.lat === 'number' &&
              typeof data.lng === 'number' &&
              typeof data.zoom === 'number'
            ) {
              this.safeSetItem(
                STORAGE_KEYS.MAP_VIEW,
                JSON.stringify({ lat: data.lat, lng: data.lng, zoom: data.zoom })
              );
              changed = true;
            }
          }
        } catch (error) {
          logFirestoreError(error, OperationType.GET, 'mapConfig/main');
        }
      })(),

      // 3. Project Settings
      (async () => {
        try {
          const snap = await getDoc(doc(db, 'projectSettings', 'main'));
          if (snap.exists()) {
            const data = snap.data() as Partial<ProjectSettings>;
            const openVal = data.participationOpen ?? INITIAL_SETTINGS.participationOpen;
            const projVal =
              typeof data.projectsModuleEnabled === 'boolean'
                ? data.projectsModuleEnabled
                : this.isProjectsModuleEnabled();
            const merged: ProjectSettings = {
              ...INITIAL_SETTINGS,
              ...data,
              participationOpen: openVal,
              participationActive: openVal,
              projectsModuleEnabled: projVal,
            };
            this.safeSetItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged));
            if (typeof data.projectsModuleEnabled === 'boolean') {
              this.safeSetItem(STORAGE_KEYS.PROJECTS_MODULE_ENABLED, String(data.projectsModuleEnabled));
            }
            changed = true;
          }
        } catch (error) {
          logFirestoreError(error, OperationType.GET, 'projectSettings/main');
        }
      })(),

      // 4. Approved Map Ideas (query matches public security rules)
      (async () => {
        try {
          const q = query(
            collection(db, 'mapIdeas'),
            where('status', '==', 'approved'),
            limit(200)
          );
          const snap = await getDocs(q);
          const remoteIdeas: MapIdea[] = snap.docs.map((d) => {
            const raw = d.data() as MapIdea;
            return { ...raw, id: raw.id || d.id };
          });

          // Preserve local pending ideas submitted by this browser session
          const existingLocal = this.getMapIdeas();
          const ownIds = new Set(this.getOwnSubmittedIdeaIds());
          const byId = new Map<string, MapIdea>();
          remoteIdeas.forEach((idea) => {
            byId.set(idea.id, idea);
            ownIds.delete(idea.id);
          });
          this.safeSetItem(STORAGE_KEYS.OWN_IDEA_IDS, JSON.stringify(Array.from(ownIds)));
          existingLocal.forEach((localIdea) => {
            if (!byId.has(localIdea.id) && localIdea.status === 'pending' && ownIds.has(localIdea.id)) {
              byId.set(localIdea.id, localIdea);
            }
          });

          const merged = Array.from(byId.values()).sort((a, b) =>
            (b.createdAt || '').localeCompare(a.createdAt || '')
          );
          this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify(merged));
          changed = true;
        } catch (error) {
          logFirestoreError(error, OperationType.LIST, 'mapIdeas');
        }
      })(),

      // 5. Anonymous Public Participation Responses (query matches public security rules)
      (async () => {
        try {
          const q = query(
            collection(db, 'responses'),
            where('type', 'in', [...PUBLIC_RESPONSE_TYPES]),
            limit(500)
          );
          const snap = await getDocs(q);
          const remoteResponses: ParticipationResponse[] = snap.docs.map((d) => {
            const raw = d.data() as ParticipationResponse;
            return { ...raw, id: raw.id || d.id };
          });

          const existingLocal = this.getResponses();
          const byId = new Map<string, ParticipationResponse>();
          remoteResponses.forEach((r) => byId.set(r.id, r));
          existingLocal.forEach((localResp) => {
            if (!byId.has(localResp.id)) {
              byId.set(localResp.id, localResp);
            }
          });

          const merged = Array.from(byId.values()).sort((a, b) =>
            (b.createdAt || '').localeCompare(a.createdAt || '')
          );
          this.safeSetItem(STORAGE_KEYS.RESPONSES, JSON.stringify(merged));
          changed = true;
        } catch (error) {
          logFirestoreError(error, OperationType.LIST, 'responses');
        }
      })(),

      // 6. News / Logbook
      (async () => {
        try {
          const snap = await getDocs(query(collection(db, 'news'), limit(50)));
          if (!snap.empty) {
            const remoteNews: LogbookEntry[] = snap.docs.map((d) => {
              const raw = d.data() as LogbookEntry;
              return { ...raw, id: raw.id || d.id };
            });
            const byId = new Map<string, LogbookEntry>();
            INITIAL_LOGBOOK.forEach((entry) => byId.set(entry.id, entry));
            remoteNews.forEach((entry) => byId.set(entry.id, entry));
            this.safeSetItem(STORAGE_KEYS.NEWS, JSON.stringify(Array.from(byId.values())));
            changed = true;
          }
        } catch (error) {
          logFirestoreError(error, OperationType.LIST, 'news');
        }
      })(),

      // 7. Agenda Events
      (async () => {
        try {
          const snap = await getDocs(query(collection(db, 'events'), limit(50)));
          if (!snap.empty) {
            const byId = new Map<string, AgendaEvent>(INITIAL_EVENTS.map((e) => [e.id, e]));
            snap.docs.forEach((d) => {
              const raw = d.data() as AgendaEvent;
              const existing = byId.get(d.id);
              byId.set(d.id, existing ? { ...existing, ...raw, id: d.id } : { ...raw, id: d.id });
            });
            this.safeSetItem(STORAGE_KEYS.EVENTS, JSON.stringify(Array.from(byId.values())));
            changed = true;
          }
        } catch (error) {
          logFirestoreError(error, OperationType.LIST, 'events');
        }
      })(),
    ];

    await Promise.allSettled(tasks);
    if (changed) {
      this.notify();
    }
  }

  public async hydrateAdminFromFirestore(): Promise<void> {
    if (!db || !this.isSystemAdmin()) return;
    let changed = false;

    const tasks = [
      // 1. All Map Ideas (pending + approved + rejected)
      (async () => {
        try {
          const snap = await getDocs(query(collection(db, 'mapIdeas'), limit(300)));
          const allRemoteIdeas: MapIdea[] = snap.docs
            .map((d) => {
              const raw = d.data() as MapIdea;
              return { ...raw, id: raw.id || d.id };
            })
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

          this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify(allRemoteIdeas));
          changed = true;
        } catch (error) {
          logFirestoreError(error, OperationType.LIST, 'mapIdeas');
        }
      })(),

      // 2. Contact Messages (PII isolated collection -> merged into admin responses view)
      (async () => {
        try {
          const snap = await getDocs(query(collection(db, 'contactMessages'), limit(200)));
          const contactResponses: ParticipationResponse[] = snap.docs.map((d) => {
            const raw = d.data() as {
              id?: string;
              participantId?: string;
              name?: string;
              email?: string;
              message?: string;
              createdAt?: string;
            };
            const sender = raw.name || 'Inwoner';
            const emailPart = raw.email ? ` (${raw.email})` : '';
            return {
              id: raw.id || d.id,
              participantId: raw.participantId || 'onbekend',
              type: 'contact_vraag',
              customText: `[Vraag van ${sender}${emailPart}]: ${raw.message || ''}`,
              createdAt: raw.createdAt || new Date().toISOString(),
            };
          });

          const existing = this.getResponses();
          const byId = new Map<string, ParticipationResponse>();
          existing.forEach((r) => byId.set(r.id, r));
          contactResponses.forEach((c) => byId.set(c.id, c));

          const merged = Array.from(byId.values()).sort((a, b) =>
            (b.createdAt || '').localeCompare(a.createdAt || '')
          );
          this.safeSetItem(STORAGE_KEYS.RESPONSES, JSON.stringify(merged));
          changed = true;
        } catch (error) {
          logFirestoreError(error, OperationType.LIST, 'contactMessages');
        }
      })(),

      // 3. Newsletter Subscriptions (PII isolated collection)
      (async () => {
        try {
          const snap = await getDocs(query(collection(db, 'newsletters'), limit(500)));
          const subs = snap.docs
            .map((d) => {
              const raw = d.data() as {
                id?: string;
                email: string;
                isResident: boolean;
                keepUpdatedOnEvents: boolean;
                createdAt: string;
              };
              return {
                id: raw.id || d.id,
                email: raw.email,
                isResident: Boolean(raw.isResident),
                keepUpdatedOnEvents: Boolean(raw.keepUpdatedOnEvents),
                createdAt: raw.createdAt || new Date().toISOString(),
              };
            })
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

          this.safeSetItem(STORAGE_KEYS.NEWSLETTER, JSON.stringify(subs));
          changed = true;
        } catch (error) {
          logFirestoreError(error, OperationType.LIST, 'newsletters');
        }
      })(),
    ];

    await Promise.allSettled(tasks);
    if (changed) {
      this.notify();
    }
  }

  private async persistProjectSettings(settings: ProjectSettings): Promise<PersistResult> {
    if (!db) return { ok: false, error: 'Firebase-verbinding niet beschikbaar.' };
    if (!this.isSystemAdmin() || !auth?.currentUser) {
      return {
        ok: false,
        error: 'Log eerst in met het geautoriseerde Google-beheerdersaccount om instellingen in Firebase op te slaan.',
      };
    }
    const openVal = Boolean(settings.participationOpen ?? settings.participationActive ?? true);
    const projVal = Boolean(
      typeof settings.projectsModuleEnabled === 'boolean'
        ? settings.projectsModuleEnabled
        : this.isProjectsModuleEnabled()
    );
    const payload: Record<string, unknown> = {
      currentPhase: Math.min(10, Math.max(1, Number(settings.currentPhase) || 1)),
      phaseName: clampString(settings.phaseName || 'Luisteren', 100),
      title: clampString(settings.title || INITIAL_SETTINGS.title, 200),
      participationOpen: openVal,
      projectsModuleEnabled: projVal,
    };
    if (settings.activeAnnouncement && settings.activeAnnouncement.trim()) {
      payload.activeAnnouncement = clampString(settings.activeAnnouncement, 500);
    }
    try {
      await setDoc(doc(db, 'projectSettings', 'main'), payload);
      return { ok: true };
    } catch (error) {
      logFirestoreError(error, OperationType.WRITE, 'projectSettings/main');
      return {
        ok: false,
        error: formatFirestoreSaveError(error, 'Instellingen konden niet worden opgeslagen in Firebase.'),
      };
    }
  }

  private async persistMapIdea(idea: MapIdea): Promise<PersistResult> {
    if (!db) return { ok: false, error: 'Firebase-verbinding niet beschikbaar.' };
    const safeCategory: CategoryType = VALID_IDEA_CATEGORIES.has(idea.category)
      ? idea.category
      : 'idee';
    const payload: Record<string, unknown> = {
      id: idea.id,
      category: safeCategory,
      title: clampString(idea.title || 'Idee voor Rietweg 3', 200),
      description: clampString(idea.description || '-', 2000),
      lat: Number(Number(idea.lat).toFixed(6)),
      lng: Number(Number(idea.lng).toFixed(6)),
      status: idea.status,
      votesCount: Math.max(0, Math.min(100000, Math.round(idea.votesCount || 1))),
      createdAt: idea.createdAt,
    };
    if (idea.authorName && idea.authorName.trim()) {
      payload.authorName = clampString(idea.authorName, 120);
    }
    // Intentionally omit authorEmail to keep PII out of the public mapIdeas collection
    try {
      await setDoc(doc(db, 'mapIdeas', idea.id), payload);
      return { ok: true };
    } catch (error) {
      logFirestoreError(error, OperationType.CREATE, `mapIdeas/${idea.id}`);
      return {
        ok: false,
        error: formatFirestoreSaveError(error, 'Kaartidee kon niet worden opgeslagen in Firebase.'),
      };
    }
  }

  private async persistResponse(resp: ParticipationResponse): Promise<PersistResult> {
    if (!db) return { ok: false, error: 'Firebase-verbinding niet beschikbaar.' };

    // Isolate contact questions (which contain user email/name) into admin-only /contactMessages
    if (resp.type === 'contact_vraag') {
      const rawText = resp.customText || '';
      const match = rawText.match(/^\[Vraag van (.*?)(?: \(([^)]+)\))?\]:\s*([\s\S]*)$/);
      const parsedName = match?.[1]?.trim();
      const parsedEmail = match?.[2]?.trim();
      const parsedMessage = (match?.[3] ?? rawText).trim();

      const contactPayload: Record<string, unknown> = {
        id: resp.id,
        participantId: sanitizeId(resp.participantId, 'p'),
        message: clampString(parsedMessage || 'Bericht zonder tekst', 3000),
        createdAt: resp.createdAt,
      };
      if (parsedName) {
        contactPayload.name = clampString(parsedName, 120);
      }
      if (parsedEmail) {
        contactPayload.email = clampString(parsedEmail, 256);
      }

      try {
        await setDoc(doc(db, 'contactMessages', resp.id), contactPayload);
        return { ok: true };
      } catch (error) {
        logFirestoreError(error, OperationType.CREATE, `contactMessages/${resp.id}`);
        return { ok: false, error: 'Contactvraag kon niet worden opgeslagen in Firebase.' };
      }
    }

    const allowedTypes = new Set<string>(PUBLIC_RESPONSE_TYPES);
    const safeType = allowedTypes.has(resp.type) ? resp.type : 'wat_moet_blijven';

    const payload: Record<string, unknown> = {
      id: resp.id,
      participantId: sanitizeId(resp.participantId, 'p'),
      type: safeType,
      createdAt: resp.createdAt,
    };

    if (Array.isArray(resp.selectedKeys) && resp.selectedKeys.length > 0) {
      payload.selectedKeys = resp.selectedKeys
        .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
        .slice(0, 20)
        .map((k) => clampString(k, 200));
    }

    if (typeof resp.customText === 'string' && resp.customText.trim().length > 0) {
      payload.customText = clampString(resp.customText, 3000);
    }

    try {
      await setDoc(doc(db, 'responses', resp.id), payload);
      return { ok: true };
    } catch (error) {
      logFirestoreError(error, OperationType.CREATE, `responses/${resp.id}`);
      return { ok: false, error: 'Mening kon niet worden opgeslagen in Firebase.' };
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  // --- Participant ---
  public getParticipant(): Participant {
    return this.participant;
  }

  public updateParticipantEmail(email: string) {
    this.participant.email = email;
    this.safeSetItem(STORAGE_KEYS.PARTICIPANT, JSON.stringify(this.participant));
    this.notify();
  }

  // --- Settings ---
  public getSettings(): ProjectSettings {
    const parsed = this.safeReadJSON<Partial<ProjectSettings>>(
      STORAGE_KEYS.SETTINGS,
      INITIAL_SETTINGS
    );
    const merged = {
      ...INITIAL_SETTINGS,
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    };
    const isOpen = Boolean(merged.participationOpen ?? merged.participationActive ?? true);
    const projectsEnabled =
      typeof merged.projectsModuleEnabled === 'boolean'
        ? merged.projectsModuleEnabled
        : this.isProjectsModuleEnabled();
    return {
      ...merged,
      participationOpen: isOpen,
      participationActive: isOpen,
      projectsModuleEnabled: projectsEnabled,
    };
  }

  public async saveProjectSettings(updates: Partial<ProjectSettings>): Promise<PersistResult> {
    const current = this.getSettings();
    const nextOpen =
      typeof updates.participationOpen === 'boolean'
        ? updates.participationOpen
        : typeof updates.participationActive === 'boolean'
        ? updates.participationActive
        : current.participationOpen;
    const nextProjectsEnabled =
      typeof updates.projectsModuleEnabled === 'boolean'
        ? updates.projectsModuleEnabled
        : this.isProjectsModuleEnabled();

    const nextSettings: ProjectSettings = {
      ...current,
      ...updates,
      currentPhase: Math.min(10, Math.max(1, Number(updates.currentPhase ?? current.currentPhase) || 1)),
      phaseName: clampString(updates.phaseName ?? current.phaseName ?? 'Luisteren', 100),
      title: clampString(updates.title ?? current.title ?? INITIAL_SETTINGS.title, 200),
      participationOpen: nextOpen,
      participationActive: nextOpen,
      projectsModuleEnabled: nextProjectsEnabled,
      activeAnnouncement:
        updates.activeAnnouncement !== undefined
          ? clampString(updates.activeAnnouncement, 500)
          : current.activeAnnouncement,
    };

    this.safeSetItem(STORAGE_KEYS.SETTINGS, JSON.stringify(nextSettings));
    this.safeSetItem(STORAGE_KEYS.PROJECTS_MODULE_ENABLED, String(nextProjectsEnabled));
    this.notify();

    return this.persistProjectSettings(nextSettings);
  }

  public async updatePhase(phaseNumber: number, phaseName?: string): Promise<PersistResult> {
    const phaseNames = [
      'Luisteren & Verkenning',
      'Synthese van de inbreng',
      'Ruimtelijke kaders & randvoorwaarden',
      'Uitwerken van mogelijke scenario’s',
      'Tweede participatieronde',
      'Bestuurlijke besluitvorming',
      'Vervolgstappen',
    ];
    return this.saveProjectSettings({
      currentPhase: phaseNumber,
      phaseName: phaseName || phaseNames[phaseNumber - 1] || `Fase ${phaseNumber}`,
    });
  }

  // --- Map Ideas ---
  public getMapIdeas(): MapIdea[] {
    return this.safeReadArray<MapIdea>(STORAGE_KEYS.MAP_IDEAS, INITIAL_MAP_IDEAS);
  }

  public getApprovedIdeas(): MapIdea[] {
    return this.getMapIdeas().filter((i) => i.status === 'approved');
  }

  public getPendingIdeas(): MapIdea[] {
    return this.getMapIdeas().filter((i) => i.status === 'pending');
  }

  public getOwnSubmittedIdeaIds(): string[] {
    return this.safeReadArray<string>(STORAGE_KEYS.OWN_IDEA_IDS, []);
  }

  private buildAndStoreLocalMapIdea(
    idea: Omit<MapIdea, 'id' | 'createdAt' | 'status' | 'votesCount'>
  ): MapIdea {
    const ideas = this.getMapIdeas();
    const newIdea: MapIdea = {
      category: VALID_IDEA_CATEGORIES.has(idea.category) ? idea.category : 'idee',
      title: clampString(idea.title || 'Idee voor Rietweg 3', 200),
      description: clampString(idea.description || '-', 2000),
      lat: Number(Number(idea.lat).toFixed(6)),
      lng: Number(Number(idea.lng).toFixed(6)),
      authorName: idea.authorName ? clampString(idea.authorName, 120) : undefined,
      id: sanitizeId('idea-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5), 'idea'),
      status: 'approved', // Direct zichtbaar op de kaart; beheerder kan ideeën altijd verwijderen
      votesCount: 1,
      createdAt: new Date().toISOString(),
    };
    ideas.unshift(newIdea);
    this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify(ideas));

    return newIdea;
  }

  public addMapIdea(idea: Omit<MapIdea, 'id' | 'createdAt' | 'status' | 'votesCount'>): MapIdea {
    const newIdea = this.buildAndStoreLocalMapIdea(idea);
    void this.persistMapIdea(newIdea);

    // Also auto-record a response
    this.addResponse({
      participantId: this.participant.id,
      type: 'wat_moet_blijven',
      customText: `[Kaart ${newIdea.category.toUpperCase()}] ${newIdea.title}: ${newIdea.description}`,
      location: { lat: newIdea.lat, lng: newIdea.lng },
    });

    this.notify();
    return newIdea;
  }

  public async submitMapIdea(
    idea: Omit<MapIdea, 'id' | 'createdAt' | 'status' | 'votesCount'>
  ): Promise<{ idea: MapIdea; saved: boolean; error?: string }> {
    const newIdea = this.buildAndStoreLocalMapIdea(idea);
    const persistResult = await this.persistMapIdea(newIdea);

    if (!persistResult.ok) {
      // Roll back local optimistic entry when Firestore write fails so UI stays truthful
      const remaining = this.getMapIdeas().filter((i) => i.id !== newIdea.id);
      this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify(remaining));
      const remainingOwn = this.getOwnSubmittedIdeaIds().filter((id) => id !== newIdea.id);
      this.safeSetItem(STORAGE_KEYS.OWN_IDEA_IDS, JSON.stringify(remainingOwn));
      this.notify();
      return {
        idea: newIdea,
        saved: false,
        error: persistResult.error || 'Kaartidee kon niet worden opgeslagen in Firebase.',
      };
    }

    // Also auto-record a response once map idea is persisted
    this.addResponse({
      participantId: this.participant.id,
      type: 'wat_moet_blijven',
      customText: `[Kaart ${newIdea.category.toUpperCase()}] ${newIdea.title}: ${newIdea.description}`,
      location: { lat: newIdea.lat, lng: newIdea.lng },
    });

    this.notify();
    return { idea: newIdea, saved: true };
  }

  public async moderateIdea(id: string, newStatus: 'approved' | 'rejected'): Promise<PersistResult> {
    const existingList = this.getMapIdeas();
    let updatedIdea: MapIdea | null = null;
    const ideas = existingList.map((i) => {
      if (i.id === id) {
        updatedIdea = { ...i, status: newStatus };
        return updatedIdea;
      }
      return i;
    });
    this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify(ideas));
    this.notify();

    if (!db) return { ok: false, error: 'Firebase-verbinding niet beschikbaar.' };
    if (!this.isSystemAdmin() || !auth?.currentUser) {
      return { ok: false, error: 'Beheerderstoegang vereist om moderatie in Firebase op te slaan.' };
    }
    if (!updatedIdea) {
      return { ok: false, error: 'Kaartidee niet gevonden.' };
    }

    return this.persistMapIdea(updatedIdea);
  }

  public async approveAllPendingIdeas(): Promise<{ ok: boolean; count: number; error?: string }> {
    const ideas = this.getMapIdeas();
    const pendingIdeas: MapIdea[] = [];
    const updated = ideas.map((i) => {
      if (i.status === 'pending') {
        const nextIdea: MapIdea = { ...i, status: 'approved' };
        pendingIdeas.push(nextIdea);
        return nextIdea;
      }
      return i;
    });
    if (pendingIdeas.length === 0) {
      return { ok: true, count: 0 };
    }

    this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify(updated));
    this.notify();

    if (!db) return { ok: false, count: pendingIdeas.length, error: 'Firebase-verbinding niet beschikbaar.' };
    if (!this.isSystemAdmin() || !auth?.currentUser) {
      return {
        ok: false,
        count: pendingIdeas.length,
        error: 'Log eerst in als beheerder om goedkeuring in Firebase op te slaan.',
      };
    }

    const results = await Promise.all(pendingIdeas.map((idea) => this.persistMapIdea(idea)));
    const firstFailed = results.find((r) => !r.ok);
    if (firstFailed) {
      return {
        ok: false,
        count: pendingIdeas.length,
        error: firstFailed.error || 'Niet alle kaartideeën konden in Firebase worden goedgekeurd.',
      };
    }
    return { ok: true, count: pendingIdeas.length };
  }

  // --- Map View Centralization (Admin) ---
  public getMapView(): MapViewConfig {
    const parsed = this.safeReadJSON<Partial<MapViewConfig> | null>(STORAGE_KEYS.MAP_VIEW, null);
    if (
      parsed &&
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      typeof parsed.zoom === 'number'
    ) {
      return { lat: parsed.lat, lng: parsed.lng, zoom: parsed.zoom };
    }
    return DEFAULT_MAP_VIEW;
  }

  public async setMapView(lat: number, lng: number, zoom: number): Promise<PersistResult> {
    const normalized = {
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      zoom: Math.min(22, Math.max(1, Math.round(zoom))),
    };
    this.safeSetItem(STORAGE_KEYS.MAP_VIEW, JSON.stringify(normalized));
    this.notify();

    if (!db) {
      return { ok: false, error: 'Firebase-verbinding niet beschikbaar.' };
    }
    if (!this.isSystemAdmin() || !auth?.currentUser) {
      return { ok: false, error: 'Log in als beheerder om de standaard kaartweergave in Firebase op te slaan.' };
    }

    try {
      await setDoc(doc(db, 'mapConfig', 'main'), {
        id: 'main',
        ...normalized,
        updatedAt: new Date().toISOString(),
      });
      return { ok: true };
    } catch (error) {
      logFirestoreError(error, OperationType.WRITE, 'mapConfig/main');
      return {
        ok: false,
        error: formatFirestoreSaveError(error, 'Kaartcentrering kon niet worden opgeslagen in Firebase.'),
      };
    }
  }

  public async resetMapView(): Promise<PersistResult> {
    this.safeRemoveItem(STORAGE_KEYS.MAP_VIEW);
    this.notify();

    if (!db) return { ok: false, error: 'Firebase-verbinding niet beschikbaar.' };
    if (!this.isSystemAdmin() || !auth?.currentUser) return { ok: false, error: 'Beheerderstoegang vereist.' };

    try {
      await deleteDoc(doc(db, 'mapConfig', 'main'));
      return { ok: true };
    } catch (error) {
      logFirestoreError(error, OperationType.DELETE, 'mapConfig/main');
      return {
        ok: false,
        error: formatFirestoreSaveError(error, 'Herstellen van kaartcentrering in Firebase is mislukt.'),
      };
    }
  }

  public updateIdeaCategory(id: string, newCategory: CategoryType) {
    const safeCategory: CategoryType = VALID_IDEA_CATEGORIES.has(newCategory)
      ? newCategory
      : 'idee';
    const ideas = this.getMapIdeas().map((i) =>
      i.id === id ? { ...i, category: safeCategory } : i
    );
    this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify(ideas));
    this.notify();

    if (db && this.isSystemAdmin()) {
      void updateDoc(doc(db, 'mapIdeas', id), { category: safeCategory }).catch((error) => {
        logFirestoreError(error, OperationType.UPDATE, `mapIdeas/${id}`);
      });
    }
  }

  public anonymizeIdea(id: string) {
    const ideas = this.getMapIdeas().map((i) =>
      i.id === id ? { ...i, authorName: 'Anonieme inwoner', authorEmail: undefined } : i
    );
    this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify(ideas));
    this.notify();

    if (db && this.isSystemAdmin()) {
      void updateDoc(doc(db, 'mapIdeas', id), { authorName: 'Anonieme inwoner' }).catch((error) => {
        logFirestoreError(error, OperationType.UPDATE, `mapIdeas/${id}`);
      });
    }
  }

  public async deleteIdea(id: string): Promise<PersistResult> {
    const ideas = this.getMapIdeas().filter((i) => i.id !== id);
    this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify(ideas));
    this.notify();

    if (!db) return { ok: false, error: 'Firebase-verbinding niet beschikbaar.' };
    if (!this.isSystemAdmin() || !auth?.currentUser) {
      return { ok: false, error: 'Log eerst in als beheerder om het kaartidee uit Firebase te verwijderen.' };
    }

    try {
      await deleteDoc(doc(db, 'mapIdeas', id));
      return { ok: true };
    } catch (error) {
      logFirestoreError(error, OperationType.DELETE, `mapIdeas/${id}`);
      return {
        ok: false,
        error: formatFirestoreSaveError(error, 'Verwijderen van het kaartidee in Firebase is mislukt.'),
      };
    }
  }

  public async deleteAllIdeas(): Promise<{
    ok: boolean;
    deletedCount: number;
    error?: string;
  }> {
    const localCount = this.getMapIdeas().length;
    this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify([]));
    this.notify();

    if (!db) {
      return {
        ok: false,
        deletedCount: localCount,
        error: 'Kaart lokaal geleegd, maar Firebase-verbinding is niet beschikbaar.',
      };
    }

    if (!this.isSystemAdmin() || !auth?.currentUser) {
      return {
        ok: false,
        deletedCount: localCount,
        error: 'Log eerst in als beheerder om alle kaartideeën ook uit Firebase te verwijderen.',
      };
    }

    try {
      const snap = await getDocs(query(collection(db, 'mapIdeas'), limit(300)));
      await Promise.all(snap.docs.map((d) => deleteDoc(doc(db, 'mapIdeas', d.id))));
      this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify([]));
      this.notify();
      return { ok: true, deletedCount: Math.max(snap.size, localCount) };
    } catch (error) {
      logFirestoreError(error, OperationType.DELETE, 'mapIdeas');
      return {
        ok: false,
        deletedCount: localCount,
        error: formatFirestoreSaveError(error, 'Verwijderen van alle kaartideeën in Firebase is mislukt.'),
      };
    }
  }

  public toggleVote(ideaId: string): boolean {
    const hasVoted = this.participant.votedIdeaIds.includes(ideaId);
    const ideas = this.getMapIdeas();
    const target = ideas.find((i) => i.id === ideaId);
    if (!target) return false;

    if (hasVoted) {
      this.participant.votedIdeaIds = this.participant.votedIdeaIds.filter((id) => id !== ideaId);
      target.votesCount = Math.max(0, target.votesCount - 1);
    } else {
      this.participant.votedIdeaIds.push(ideaId);
      target.votesCount += 1;
    }

    this.safeSetItem(STORAGE_KEYS.PARTICIPANT, JSON.stringify(this.participant));
    this.safeSetItem(STORAGE_KEYS.MAP_IDEAS, JSON.stringify(ideas));
    this.notify();

    if (db && (target.status === 'approved' || this.isSystemAdmin())) {
      void updateDoc(doc(db, 'mapIdeas', ideaId), { votesCount: target.votesCount }).catch(
        (error) => {
          logFirestoreError(error, OperationType.UPDATE, `mapIdeas/${ideaId}`);
        }
      );
    }

    return !hasVoted;
  }

  // --- Responses ---
  public getResponses(): ParticipationResponse[] {
    return this.safeReadArray<ParticipationResponse>(STORAGE_KEYS.RESPONSES, INITIAL_RESPONSES);
  }

  public addResponse(resp: Omit<ParticipationResponse, 'id' | 'createdAt'>): ParticipationResponse {
    const list = this.getResponses();
    const newResp: ParticipationResponse = {
      ...resp,
      participantId: sanitizeId(resp.participantId || this.participant.id, 'p'),
      id: sanitizeId(
        'resp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
        'resp'
      ),
      createdAt: new Date().toISOString(),
    };
    list.unshift(newResp);
    this.safeSetItem(STORAGE_KEYS.RESPONSES, JSON.stringify(list));
    this.notify();

    void this.persistResponse(newResp);

    return newResp;
  }

  public getPriorityAggregates(): { [key: string]: number } {
    const responses = this.getResponses().filter((r) => r.type === 'priorities');
    const counts: { [key: string]: number } = {};
    responses.forEach((r) => {
      r.selectedKeys?.forEach((k) => {
        counts[k] = (counts[k] || 0) + 1;
      });
    });
    return counts;
  }

  public getTargetGroupAggregates(): { [key: string]: number } {
    const responses = this.getResponses().filter((r) => r.type === 'target_groups');
    const woonwensen = this.getResponses().filter((r) => r.type === 'woonwens');
    const counts: { [key: string]: number } = {};
    responses.forEach((r) => {
      r.selectedKeys?.forEach((k) => {
        counts[k] = (counts[k] || 0) + 1;
      });
    });
    woonwensen.forEach((w) => {
      const dg = w.woonwensData?.doelgroep || w.selectedKeys?.[0];
      if (dg) {
        counts[dg] = (counts[dg] || 0) + 1;
      }
    });
    return counts;
  }

  public addWoonwens(data: {
    naam?: string;
    email?: string;
    doelgroep: string;
    woningtype: string;
    prijsklasse: string;
    toelichting?: string;
  }): ParticipationResponse {
    return this.addResponse({
      participantId: this.getParticipant().id,
      type: 'woonwens',
      selectedKeys: [data.doelgroep, data.woningtype, data.prijsklasse],
      customText: `Voorkeur: ${data.woningtype} voor ${data.doelgroep} (${data.prijsklasse}). ${data.toelichting || ''}`,
      woonwensData: {
        ...data,
        isWoningzoekend: true,
      },
    });
  }

  public getWoonwensen(): ParticipationResponse[] {
    return this.getResponses().filter((r) => r.type === 'woonwens');
  }

  // --- Events ---
  public getEvents(): AgendaEvent[] {
    const raw = this.safeGetItem(STORAGE_KEYS.EVENTS);
    if (!raw) {
      this.safeSetItem(STORAGE_KEYS.EVENTS, JSON.stringify(INITIAL_EVENTS));
      return INITIAL_EVENTS;
    }
    try {
      const parsed: AgendaEvent[] = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        this.safeSetItem(STORAGE_KEYS.EVENTS, JSON.stringify(INITIAL_EVENTS));
        return INITIAL_EVENTS;
      }
      const initialMap = new Map(INITIAL_EVENTS.map((e) => [e.id, e]));
      const merged = parsed.map((ev) => {
        const fresh = initialMap.get(ev.id);
        return fresh ? { ...fresh, spotsBooked: ev.spotsBooked ?? fresh.spotsBooked } : ev;
      });
      this.safeSetItem(STORAGE_KEYS.EVENTS, JSON.stringify(merged));
      return merged;
    } catch {
      return INITIAL_EVENTS;
    }
  }

  public registerForEvent(eventId: string, email: string, name: string): boolean {
    const events = this.getEvents();
    const target = events.find((e) => e.id === eventId);
    if (!target) return false;
    if (target.spotsBooked >= target.spotsTotal) return false;
    target.spotsBooked += 1;
    this.safeSetItem(STORAGE_KEYS.EVENTS, JSON.stringify(events));

    // Store event registration as contact_vraag so name/email stays in admin-only contactMessages
    this.addResponse({
      participantId: this.participant.id,
      type: 'contact_vraag',
      customText: `[Vraag van ${name || 'Inwoner'} (${email || 'geen e-mail'})]: Aanmelding bijeenkomst "${target.title}"`,
    });

    this.notify();
    return true;
  }

  // --- Documents ---
  public getDocuments(): DocumentItem[] {
    const removedIds = new Set([
      'doc-participatiebeleid',
      'doc-duurzaamheid',
      'doc-toekomst',
      'doc-beeldkwaliteit',
      'doc-mobiliteit',
    ]);
    const raw = this.safeGetItem(STORAGE_KEYS.DOCUMENTS);
    if (!raw) {
      this.safeSetItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(INITIAL_DOCUMENTS));
      return INITIAL_DOCUMENTS;
    }
    try {
      const parsed: DocumentItem[] = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        this.safeSetItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(INITIAL_DOCUMENTS));
        return INITIAL_DOCUMENTS;
      }
      const initialMap = new Map(INITIAL_DOCUMENTS.map((d) => [d.id, d]));
      const merged = parsed
        .filter((d) => !removedIds.has(d.id))
        .map((d) => initialMap.get(d.id) || d);
      const result = merged.length > 0 ? merged : INITIAL_DOCUMENTS;
      this.safeSetItem(STORAGE_KEYS.DOCUMENTS, JSON.stringify(result));
      return result;
    } catch {
      return INITIAL_DOCUMENTS;
    }
  }

  // --- Logbook / News ---
  public getNews(): LogbookEntry[] {
    return this.safeReadArray<LogbookEntry>(STORAGE_KEYS.NEWS, INITIAL_LOGBOOK);
  }

  public addNews(entry: Omit<LogbookEntry, 'id'>) {
    const news = this.getNews();
    const newEntry: LogbookEntry = {
      id: sanitizeId('log-' + Date.now(), 'log'),
      date: clampString(entry.date || new Date().toLocaleDateString('nl-NL'), 64),
      title: clampString(entry.title || 'Update', 200),
      summary: clampString(entry.summary || entry.title || 'Update', 500),
      content: clampString(entry.content || entry.summary || '-', 3000),
      tag: clampString(entry.tag || 'Update', 50),
    };
    news.unshift(newEntry);
    this.safeSetItem(STORAGE_KEYS.NEWS, JSON.stringify(news));
    this.notify();

    if (db && this.isSystemAdmin()) {
      void setDoc(doc(db, 'news', newEntry.id), newEntry).catch((error) => {
        logFirestoreError(error, OperationType.CREATE, `news/${newEntry.id}`);
      });
    }
  }

  // --- Stats / Participatiemeter (100% live, begint op 0) ---
  public getParticipationStats() {
    const responses = this.getResponses();
    const ideas = this.getMapIdeas();
    const woonwensen = responses.filter((r) => r.type === 'woonwens');
    const totalWoonwensen = woonwensen.length;

    const uniqueParticipants = new Set([
      ...responses.map((r) => r.participantId),
      ...ideas.map((i) => i.id),
    ]).size;

    const totalIdeas = ideas.length;
    const totalApproved = ideas.filter((i) => i.status === 'approved').length;
    const ideaVotes = ideas.reduce((acc, i) => acc + (i.votesCount || 0), 0);
    const totalVotes = ideaVotes + responses.length;

    const priorityCounts = this.getPriorityAggregates();
    const sortedThemes = Object.entries(priorityCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([theme, count]) => ({ theme, count }));

    const totalParticipants = uniqueParticipants;
    const totalWoningzoekenden = totalWoonwensen;
    const woningzoekendenPercentage =
      totalParticipants > 0
        ? Math.min(100, Math.round((totalWoningzoekenden / totalParticipants) * 100))
        : 0;

    return {
      uniqueParticipants,
      totalIdeas,
      totalApproved,
      totalVotes,
      totalResponses: responses.length,
      topThemes: sortedThemes.slice(0, 5),
      totalWoonwensen,
      totalWoningzoekenden,
      totalParticipantsCalculated: totalParticipants,
      woningzoekendenPercentage,
    };
  }

  // --- Theme Analysis (Section 23) ---
  public getThemeAnalysis(): ThemeStat[] {
    const ideas = this.getMapIdeas();
    const responses = this.getResponses();

    const themes: { [name: string]: { count: number; phrases: Set<string> } } = {
      Voorzieningen: {
        count: 0,
        phrases: new Set(['Store-in-Store', 'supermarkt', 'sport & horeca boven winkel', 'lokaal voedsel']),
      },
      Mobiliteit: {
        count: 0,
        phrases: new Set(['Mobiliteitshub OV & auto’s', 'Ontwikkelperspectief Dronten', 'rotonde N309', 'laadinfrastructuur']),
      },
      Energie: {
        count: 0,
        phrases: new Set(['SmartHub', 'solarparking', 'energieopwekking & opslag', 'warmte-uitwisseling']),
      },
      Circulair: {
        count: 0,
        phrases: new Set(['cross-overs', 'circulaire producten', 'duurzame materialen', 'distributie']),
      },
      Klimaat: {
        count: 0,
        phrases: new Set(['klimaatadaptatie', 'groene inpassing', 'waterberging', 'ruimtelijke kwaliteit']),
      },
      Buurthub: {
        count: 0,
        phrases: new Set(['spil en schakel', 'proeftuin', 'organische ontwikkeling', 'buurthub Rietweg 3']),
      },
    };

    ideas.forEach((i) => {
      const cat = i.category;
      if (cat === 'verkeer') themes.Mobiliteit.count += 1;
      else if (cat === 'energie') themes.Energie.count += 1;
      else if (cat === 'groen' || cat === 'natuur' || cat === 'water') themes.Klimaat.count += 1;
      else if (cat === 'idee') themes.Voorzieningen.count += 1;
      else if (cat === 'behouden') themes.Buurthub.count += 1;
      else themes.Circulair.count += 1;
    });

    responses.forEach((r) => {
      r.selectedKeys?.forEach((k) => {
        const lower = k.toLowerCase();
        if (lower.includes('supermarkt') || lower.includes('sport') || lower.includes('horeca') || lower.includes('store')) {
          themes.Voorzieningen.count += 1;
        } else if (lower.includes('mobiliteit') || lower.includes('n309') || lower.includes('fiets') || lower.includes('ov')) {
          themes.Mobiliteit.count += 1;
        } else if (lower.includes('solar') || lower.includes('energie') || lower.includes('warmte') || lower.includes('smart')) {
          themes.Energie.count += 1;
        } else if (lower.includes('circulair') || lower.includes('voedsel') || lower.includes('distributie')) {
          themes.Circulair.count += 1;
        } else if (lower.includes('klimaat') || lower.includes('groen')) {
          themes.Klimaat.count += 1;
        } else {
          themes.Buurthub.count += 1;
        }
      });
    });

    return Object.entries(themes).map(([theme, data]) => ({
      theme,
      mentions: data.count,
      sentiment:
        theme === 'Mobiliteit'
          ? 'aandacht'
          : theme === 'Klimaat' || theme === 'Energie'
          ? 'positief'
          : 'constructief',
      keyPhrases: Array.from(data.phrases),
    }));
  }

  // --- Export CSV for Admin ---
  public exportCSV(type: 'ideas' | 'responses' | 'participants'): string {
    if (type === 'ideas') {
      const ideas = this.getMapIdeas();
      const headers = ['ID', 'Categorie', 'Titel', 'Beschrijving', 'Breedtegraad', 'Lengtegraad', 'Status', 'Stemmen', 'Datum'];
      const rows = ideas.map((i) => [
        safeCsvCell(i.id),
        safeCsvCell(i.category),
        safeCsvCell(i.title),
        safeCsvCell(i.description),
        i.lat,
        i.lng,
        safeCsvCell(i.status),
        i.votesCount,
        safeCsvCell(i.createdAt),
      ]);
      return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    }

    if (type === 'responses') {
      const responses = this.getResponses();
      const headers = ['ID', 'DeelnemerID', 'Type', 'Geselecteerd', 'VrijeTekst', 'Datum'];
      const rows = responses.map((r) => [
        safeCsvCell(r.id),
        safeCsvCell(r.participantId),
        safeCsvCell(r.type),
        safeCsvCell((r.selectedKeys || []).join('; ')),
        safeCsvCell(r.customText || ''),
        safeCsvCell(r.createdAt),
      ]);
      return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    }

    const headers = ['DeelnemerID', 'Aangemaakt', 'GestemdOpIdeeen'];
    const rows = [
      [
        safeCsvCell(this.participant.id),
        safeCsvCell(this.participant.createdAt),
        safeCsvCell(this.participant.votedIdeaIds.join('; ')),
      ],
    ];
    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  // --- Convenience aliases & methods for UI components ---
  public getAllIdeas(): MapIdea[] {
    return this.getMapIdeas();
  }

  public approveIdea(id: string): Promise<PersistResult> {
    return this.moderateIdea(id, 'approved');
  }

  public rejectIdea(id: string): Promise<PersistResult> {
    return this.moderateIdea(id, 'rejected');
  }

  public voteMapIdea(id: string): boolean {
    return this.toggleVote(id);
  }

  public getAgendaEvents(): AgendaEvent[] {
    return this.getEvents();
  }

  public exportIdeasCSV(): string {
    return this.exportCSV('ideas');
  }

  public exportAllDataJSON(): string {
    const data = {
      project: 'Rietweg 3 Dronten — Buurthub (Rotonde N309)',
      exportedAt: new Date().toISOString(),
      settings: this.getSettings(),
      stats: this.getParticipationStats(),
      ideas: this.getMapIdeas(),
      responses: this.getResponses(),
      newsletters: this.getNewsletters(),
      events: this.getEvents(),
    };
    return JSON.stringify(data, null, 2);
  }

  public getNewsletters(): Array<{
    id: string;
    email: string;
    isResident: boolean;
    keepUpdatedOnEvents: boolean;
    createdAt: string;
  }> {
    return this.safeReadArray(STORAGE_KEYS.NEWSLETTER, []);
  }

  public subscribeNewsletter(email: string, isResident: boolean, keepUpdatedOnEvents: boolean) {
    const trimmedEmail = clampString(email, 256);
    if (trimmedEmail.length < 3) return;

    const list = this.getNewsletters();
    const existing = list.find((n) => n.email.toLowerCase() === trimmedEmail.toLowerCase());
    if (!existing) {
      const sub = {
        id: sanitizeId('nl-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5), 'nl'),
        email: trimmedEmail,
        isResident: Boolean(isResident),
        keepUpdatedOnEvents: Boolean(keepUpdatedOnEvents),
        createdAt: new Date().toISOString(),
      };
      list.push(sub);
      this.safeSetItem(STORAGE_KEYS.NEWSLETTER, JSON.stringify(list));
      this.notify();

      if (db) {
        void setDoc(doc(db, 'newsletters', sub.id), sub).catch((error) => {
          logFirestoreError(error, OperationType.CREATE, `newsletters/${sub.id}`);
        });
      }
    }
  }

  public async toggleParticipationActive(): Promise<{
    ok: boolean;
    active: boolean;
    error?: string;
  }> {
    const settings = this.getSettings();
    const nextActive = !(settings.participationActive ?? settings.participationOpen ?? true);
    const result = await this.saveProjectSettings({
      participationOpen: nextActive,
      participationActive: nextActive,
    });
    return { ok: result.ok, active: nextActive, error: result.error };
  }

  // --- Projecten Module ---
  public isProjectsModuleEnabled(): boolean {
    const val = this.safeGetItem(STORAGE_KEYS.PROJECTS_MODULE_ENABLED);
    if (val === null) return false;
    return val === 'true';
  }

  public async setProjectsModuleEnabled(enabled: boolean): Promise<PersistResult> {
    return this.saveProjectSettings({ projectsModuleEnabled: enabled });
  }

  public async toggleProjectsModule(): Promise<{
    ok: boolean;
    enabled: boolean;
    error?: string;
  }> {
    const next = !this.isProjectsModuleEnabled();
    const result = await this.setProjectsModuleEnabled(next);
    return { ok: result.ok, enabled: next, error: result.error };
  }

  // --- Systeembeheerder Layer & Google Account Authentication ---
  public isSystemAdmin(): boolean {
    return this.adminUser !== null;
  }

  public getAdminUser(): AdminUserInfo | null {
    return this.adminUser;
  }

  public isAuthReady(): boolean {
    return this.authInitialized;
  }

  public async loginAdminWithGoogle(): Promise<{
    ok: boolean;
    user?: AdminUserInfo;
    error?: string;
  }> {
    const result = await signInAdminWithGoogle();
    if (result.ok && result.user) {
      this.adminUser = result.user;
      this.notify();
      void this.hydrateAdminFromFirestore();
    }
    return result;
  }

  public async logoutSystemAdmin(): Promise<void> {
    await signOutAdmin();
    this.adminUser = null;
    this.safeRemoveItem(STORAGE_KEYS.SYSTEM_ADMIN);
    this.notify();
  }

  // --- Plangebied Polygon & Dynamische Oppervlakteberekening ---

  public getPlangebiedCoords(): [number, number][] {
    const parsed = this.safeReadArray<[number, number]>(STORAGE_KEYS.PLANGEBIED_COORDS, []);
    const normalized = normalizePolygonCoords(parsed);
    if (normalized.length >= 3) {
      return normalized;
    }
    return DEFAULT_PLANGEBIED_COORDS;
  }

  public getPlangebiedAreaHa(): number {
    return calculatePolygonAreaHa(this.getPlangebiedCoords());
  }

  public getPlangebiedPerimeterM(): number {
    return calculatePolygonPerimeterM(this.getPlangebiedCoords());
  }

  public async setPlangebiedCoords(coords: [number, number][]): Promise<PersistResult> {
    const normalized = normalizePolygonCoords(coords);
    if (normalized.length < 3) {
      return { ok: false, error: 'Een plangebied heeft minimaal 3 geldige hoekpunten nodig.' };
    }

    this.safeSetItem(STORAGE_KEYS.PLANGEBIED_COORDS, JSON.stringify(normalized));
    this.notify();

    if (!db) {
      return {
        ok: false,
        error: 'Lokaal bewaard, maar Firebase-verbinding is niet beschikbaar.',
      };
    }

    if (!this.isSystemAdmin() || !auth?.currentUser) {
      return {
        ok: false,
        error: 'Log eerst in als beheerder om het plangebied blijvend in Firebase op te slaan.',
      };
    }

    const points = normalized.map(([lat, lng]) => ({ lat, lng }));
    const areaHa = calculatePolygonAreaHa(normalized);
    const payload = {
      id: 'main',
      points,
      areaHa,
      updatedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'plangebied', 'main'), payload);
      return { ok: true };
    } catch (error) {
      logFirestoreError(error, OperationType.WRITE, 'plangebied/main');
      return {
        ok: false,
        error: formatFirestoreSaveError(
          error,
          'Het plangebied kon niet worden opgeslagen in Firebase.'
        ),
      };
    }
  }

  public async resetPlangebiedCoords(): Promise<PersistResult> {
    return this.setPlangebiedCoords(DEFAULT_PLANGEBIED_COORDS);
  }

  // --- Dedicated Downloads for Systeembeheerder ---

  // 1. Plangebied GeoJSON (GIS-ready FeatureCollection)
  public exportPlangebiedGeoJSON(): string {
    const coords = this.getPlangebiedCoords();
    const areaHa = this.getPlangebiedAreaHa();
    const perimeterM = this.getPlangebiedPerimeterM();

    const ring: [number, number][] = coords.map((c) => [c[1], c[0]]);
    if (ring.length > 0) {
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        ring.push([first[0], first[1]]);
      }
    }

    const geojson = {
      type: 'FeatureCollection',
      name: 'Plangebied_Rietweg3_Buurthub_Dronten',
      crs: {
        type: 'name',
        properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' },
      },
      metadata: {
        project: 'Participatie Rietweg 3 Dronten — Buurthub',
        gemeente: 'Dronten',
        locatie: 'Rietweg 3, ter hoogte van rotonde aan de N309',
        status: 'Fase 1: Verkenning 3 opties (Store-in-Store, Mobiliteitshub, SmartHub)',
        oppervlakte_berekend_ha: areaHa,
        omtrek_berekend_m: perimeterM,
        aantal_hoekpunten: coords.length,
        geometrie_type: 'Polygon EPSG:4326',
        export_datum: new Date().toISOString(),
        bron: 'Platform denkmee.com · Participatieplatform Rietweg 3 Dronten',
        contact: 'www.denkmee.com',
      },
      features: [
        {
          type: 'Feature',
          id: 'plangebied-contour',
          properties: {
            naam: 'Locatie Rietweg 3 — Buurthub (Rotonde N309)',
            functie: 'Multifunctionele Buurthub: Store-in-Store, Mobiliteitshub of SmartHub',
            oppervlakte_ha: areaHa,
            omtrek_m: perimeterM,
            begrenzing: 'Rotonde Dronterweg (N309) / Rietweg 3, Dronten',
            kleur: '#1B365D',
            fillOpacity: 0.25,
          },
          geometry: {
            type: 'Polygon',
            coordinates: [ring],
          },
        },
        {
          type: 'Feature',
          id: 'knooppunt-buurthub',
          properties: {
            naam: 'Buurthub Rietweg 3 (Spil & Schakel)',
            functie:
              'Voorzieningen, mobiliteitshub, solarparking, energieopwekking, energieopslag en warmte-uitwisseling',
          },
          geometry: {
            type: 'Point',
            coordinates: [5.6914, 52.5084],
          },
        },
        {
          type: 'Feature',
          id: 'aansluiting-n309',
          properties: {
            naam: 'Fiets- en OV-aansluiting rotonde N309 richting Dronten',
            functie: 'Verbinding tussen Mobiliteitshub / Buurthub, woonwijken en centrum',
          },
          geometry: {
            type: 'LineString',
            coordinates: [
              [5.6916, 52.5078],
              [5.6918, 52.5096],
            ],
          },
        },
      ],
    };
    return JSON.stringify(geojson, null, 2);
  }

  // 2. Enquêtes & Inzendingen Export (CSV & JSON)
  public exportEnquetesCSV(): string {
    const responses = this.getResponses();
    const headers = ['ID', 'Deelnemer_ID', 'Type_Enquete', 'Geselecteerde_Opties', 'Vrije_Toelichting', 'Datum_Tijd'];
    const rows = responses.map((r) => [
      safeCsvCell(r.id),
      safeCsvCell(r.participantId),
      safeCsvCell(r.type),
      safeCsvCell((r.selectedKeys || []).join('; ')),
      safeCsvCell(r.customText || ''),
      safeCsvCell(r.createdAt),
    ]);
    return [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
  }

  public exportEnquetesJSON(): string {
    const responses = this.getResponses();
    const stats = this.getParticipationStats();
    return JSON.stringify(
      {
        titel: 'Participatie Enquêtes & Inzendingen - Rietweg 3 Dronten (Buurthub)',
        project: 'Participatie Rietweg 3 Dronten — Buurthub (Store-in-Store, Mobiliteitshub, SmartHub)',
        geexporteerdOp: new Date().toISOString(),
        totaalAantalInzendingen: responses.length,
        statistiekenSamenvatting: stats,
        inzendingen: responses,
      },
      null,
      2
    );
  }

  // 3. Dashboard Statistieken Export (JSON & CSV — 100% live data, begint op 0)
  public exportDashboardStatsJSON(): string {
    const ideas = this.getApprovedIdeas();
    const responses = this.getResponses();
    const stats = this.getParticipationStats();
    const settings = this.getSettings();

    const optionResponses = responses.filter((r) => r.type === 'variant_preference');
    const opt1Votes = optionResponses.filter((r) => r.selectedKeys?.includes('optie-1')).length;
    const opt2Votes = optionResponses.filter((r) => r.selectedKeys?.includes('optie-2')).length;
    const opt3Votes = optionResponses.filter((r) => r.selectedKeys?.includes('optie-3')).length;
    const optTotal = opt1Votes + opt2Votes + opt3Votes;

    const data = {
      project: 'Rietweg 3 Dronten — Buurthub (Rotonde N309)',
      type: 'Participatiemonitor & Analytics Dashboard Rapport',
      geexporteerdOp: new Date().toISOString(),
      projectSettings: settings,
      kernstatistieken: {
        totaalStemmen: stats.totalVotes,
        totaalIdeeen: ideas.length,
        totaalEnqueteDeelnemers: stats.totalParticipantsCalculated,
        huidigeFase: `Fase ${settings.currentPhase}: ${settings.phaseName}`,
        participatieNiveau: 'Lvl 1 Participatie (Open verkenning Buurthub — 3 opties)',
      },
      stemverhoudingOpties: [
        {
          id: '1',
          titel: 'Optie 1: Store-in-Store Concept',
          ondertitel: 'Begane grond supermarkt en daarboven een sport- en horecavoorziening',
          percentage: optTotal > 0 ? Math.round((opt1Votes / optTotal) * 100) : 0,
          stemmen: opt1Votes,
        },
        {
          id: '2',
          titel: 'Optie 2: Mobiliteitshub (OV & Auto’s)',
          ondertitel: 'Overstappunt voor openbaar vervoer en auto’s (conform Ontwikkelperspectief Dronten)',
          percentage: optTotal > 0 ? Math.round((opt2Votes / optTotal) * 100) : 0,
          stemmen: opt2Votes,
        },
        {
          id: '3',
          titel: 'Optie 3: SmartHub (Combinatie Optie 1 + 2)',
          ondertitel:
            'Store-in-Store én Mobiliteitshub gecombineerd met solarparking, energieopwekking, energieopslag en warmte-uitwisseling',
          percentage: optTotal > 0 ? Math.round((opt3Votes / optTotal) * 100) : 0,
          stemmen: opt3Votes,
        },
      ],
      prioriteitenEnKernwaarden: this.getPriorityAggregates(),
      gebruikersBehoefte: this.getTargetGroupAggregates(),
      openbaarIdeeenRegister: ideas.map((i) => ({
        id: i.id,
        titel: i.title,
        categorie: i.category,
        stemmen: i.votesCount,
        auteur: i.authorName || 'Inwoner Dronten',
        datum: i.createdAt,
        status: i.status,
      })),
    };
    return JSON.stringify(data, null, 2);
  }

  public exportDashboardStatsCSV(): string {
    const ideas = this.getApprovedIdeas();
    const responses = this.getResponses();
    const stats = this.getParticipationStats();
    const optionResponses = responses.filter((r) => r.type === 'variant_preference');
    const opt1Votes = optionResponses.filter((r) => r.selectedKeys?.includes('optie-1')).length;
    const opt2Votes = optionResponses.filter((r) => r.selectedKeys?.includes('optie-2')).length;
    const opt3Votes = optionResponses.filter((r) => r.selectedKeys?.includes('optie-3')).length;
    const optTotal = opt1Votes + opt2Votes + opt3Votes;

    const lines = [
      'Categorie;Onderdeel;Percentage_Of_Waarde;Stemmen_Aantal;Toelichting',
      `KPI;Totaal Stemmen;${stats.totalVotes};${stats.totalVotes};Live telling`,
      `KPI;Ingebrachte Ideeen;${ideas.length};${ideas.length};Goedgekeurde kaartideeen`,
      `KPI;Enquete Deelnemers;${stats.totalParticipantsCalculated};${stats.totalParticipantsCalculated};Buurthub Rietweg 3`,
      'KPI;Huidige Fase;Fase 1;Fase 1;Open Verkenning 3 Opties',
      `Optie;Optie 1: Store-in-Store Concept;${optTotal > 0 ? Math.round((opt1Votes / optTotal) * 100) : 0}%;${opt1Votes};Begane grond supermarkt + daarboven sport- en horecavoorziening`,
      `Optie;Optie 2: Mobiliteitshub (OV & Autos);${optTotal > 0 ? Math.round((opt2Votes / optTotal) * 100) : 0}%;${opt2Votes};Conform Ontwikkelperspectief Dronten bij rotonde N309`,
      `Optie;Optie 3: SmartHub (Combinatie Optie 1 + 2);${optTotal > 0 ? Math.round((opt3Votes / optTotal) * 100) : 0}%;${opt3Votes};Store-in-Store + Mobiliteitshub met solarparking, energieopwekking en opslag`,
    ];
    return lines.join('\n');
  }

  public downloadBlob(content: string, filename: string, mimeType: string) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // Cookie Consent & AVG Privacy Settings
  public getCookieConsent(): CookieConsentSettings | null {
    return this.safeReadJSON<CookieConsentSettings | null>(STORAGE_KEYS.COOKIE_CONSENT, null);
  }

  public setCookieConsent(analytics: boolean): CookieConsentSettings {
    const consent: CookieConsentSettings = {
      functional: true,
      analytics,
      timestamp: new Date().toISOString(),
    };
    this.safeSetItem(STORAGE_KEYS.COOKIE_CONSENT, JSON.stringify(consent));
    this.notify();
    return consent;
  }

  public hasAnsweredCookieConsent(): boolean {
    return this.getCookieConsent() !== null;
  }

  public resetCookieConsent(): void {
    this.safeRemoveItem(STORAGE_KEYS.COOKIE_CONSENT);
    this.notify();
  }
}

export const store = new ParticipationStore();
