import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { motion, AnimatePresence } from 'motion/react';
import {
  MapPin,
  Plus,
  Send,
  CheckCircle2,
  Lock,
  ThumbsUp,
  X,
  Filter,
  Info,
  Map as MapIcon,
  Satellite,
  ZoomIn,
  ZoomOut,
  Compass,
  Shield,
  Crosshair,
  Save,
  RotateCcw,
  Check,
  AlertTriangle,
  Eye,
  Layers,
  Building2,
  Search,
  ToggleLeft,
  ToggleRight,
  ChevronRight,
  ExternalLink,
  ArrowLeft,
  Mail,
  BarChart3,
  Edit3,
  Download,
  Undo2,
  Trash2,
} from 'lucide-react';
import { submitNetlifyForm } from '../services/netlifyForms';
import {
  store,
  calculatePolygonAreaHa,
  MapViewConfig,
  DEFAULT_MAP_VIEW,
  DEFAULT_PLANGEBIED_COORDS,
} from '../services/store';
import { MapIdea, CategoryType } from '../types';
import { WONINGBOUW_PROJECTEN, WoningbouwProject } from '../data/woondataData';

type BaseMapType = 'osm' | 'satellite';

export const PROJECT_STATUS_BADGES: Record<
  string,
  { bg: string; text: string; border: string; dot: string; glow: string }
> = {
  'In aanbouw': {
    bg: '#E8F4EC',
    text: '#2C6E3D',
    border: '#00BA7C',
    dot: '#00BA7C',
    glow: 'rgba(0, 186, 124, 0.45)',
  },
  'Verkoop gestart': {
    bg: '#EBF3FB',
    text: '#1967B2',
    border: '#0084D1',
    dot: '#0084D1',
    glow: 'rgba(0, 132, 209, 0.45)',
  },
  'In voorbereiding': {
    bg: '#F3E8FF',
    text: '#7C3AED',
    border: '#8B5CF6',
    dot: '#8B5CF6',
    glow: 'rgba(139, 92, 246, 0.45)',
  },
  'In verkenning': {
    bg: '#FEF4E8',
    text: '#B85D00',
    border: '#D88935',
    dot: '#D88935',
    glow: 'rgba(216, 137, 53, 0.45)',
  },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeDomId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '');
}

const CATEGORIES: { id: CategoryType; label: string; icon: string; color: string; bg: string }[] = [
  { id: 'idee', label: 'Idee', icon: '💡', color: '#D97706', bg: '#FEF3C7' },
  { id: 'groen', label: 'Groen', icon: '🌳', color: '#16A34A', bg: '#DCFCE7' },
  { id: 'wonen', label: 'Wonen', icon: '🏠', color: '#2563EB', bg: '#DBEAFE' },
  { id: 'verkeer', label: 'Verkeer', icon: '🚲', color: '#9333EA', bg: '#F3E8FF' },
  { id: 'water', label: 'Water', icon: '💧', color: '#0284C7', bg: '#E0F2FE' },
  { id: 'natuur', label: 'Natuur', icon: '🌿', color: '#059669', bg: '#D1FAE5' },
  { id: 'energie', label: 'Energie', icon: '⚡', color: '#EA580C', bg: '#FFEDD5' },
  { id: 'behouden', label: 'Dit moeten we behouden', icon: '❤️', color: '#E11D48', bg: '#FFE4E6' },
  { id: 'aandachtspunt', label: 'Aandachtspunt', icon: '⚠', color: '#DC2626', bg: '#FEE2E2' },
];

interface IdeaCluster {
  id: string;
  isCluster: boolean;
  ideas: MapIdea[];
  centerLat: number;
  centerLng: number;
}

/**
 * Clusters ideas within a pixel radius on the current Leaflet map view
 */
function computeClusters(map: L.Map, currentIdeas: MapIdea[], radiusPx = 48): IdeaCluster[] {
  const clusters: IdeaCluster[] = [];
  const visited = new Set<string>();

  for (let i = 0; i < currentIdeas.length; i++) {
    const idea = currentIdeas[i];
    if (visited.has(idea.id)) continue;

    const pt = map.latLngToContainerPoint([idea.lat, idea.lng]);
    const members: MapIdea[] = [idea];
    visited.add(idea.id);

    for (let j = i + 1; j < currentIdeas.length; j++) {
      const other = currentIdeas[j];
      if (visited.has(other.id)) continue;

      const otherPt = map.latLngToContainerPoint([other.lat, other.lng]);
      const dx = pt.x - otherPt.x;
      const dy = pt.y - otherPt.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist <= radiusPx) {
        members.push(other);
        visited.add(other.id);
      }
    }

    const sumLat = members.reduce((acc, m) => acc + m.lat, 0);
    const sumLng = members.reduce((acc, m) => acc + m.lng, 0);

    clusters.push({
      id: members.length === 1 ? idea.id : `cluster-${members.map((m) => m.id).join('-')}`,
      isCluster: members.length > 1,
      ideas: members,
      centerLat: sumLat / members.length,
      centerLng: sumLng / members.length,
    });
  }

  return clusters;
}

export interface SectionInteractieveKaartProps {
  onBack?: () => void;
  onOpenWoondata?: () => void;
  onOpenNewsletter?: () => void;
  isStandalonePage?: boolean;
}

export const SectionInteractieveKaart: React.FC<SectionInteractieveKaartProps> = ({
  onBack,
  onOpenWoondata,
  onOpenNewsletter,
  isStandalonePage = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const osmTileLayerRef = useRef<L.TileLayer | null>(null);
  const satTileLayerRef = useRef<L.TileLayer | null>(null);
  const plangebiedPolygonRef = useRef<L.Polygon | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const projectMarkersLayerRef = useRef<L.LayerGroup | null>(null);
  const projectMarkersMapRef = useRef<Map<string, L.Marker>>(new Map());
  const tempMarkerRef = useRef<L.Marker | null>(null);

  const [baseMap, setBaseMap] = useState<BaseMapType>('osm');
  const [ideas, setIdeas] = useState<MapIdea[]>(store.getApprovedIdeas());
  const [allIdeas, setAllIdeas] = useState<MapIdea[]>(store.getMapIdeas());
  const [ownIdeaIds, setOwnIdeaIds] = useState<string[]>(store.getOwnSubmittedIdeaIds());
  const [isSystemAdmin, setIsSystemAdmin] = useState<boolean>(store.isSystemAdmin());
  const [showPendingIdeas, setShowPendingIdeas] = useState<boolean>(true);
  const [notificationMsg, setNotificationMsg] = useState<string | null>(null);
  const [notificationType, setNotificationType] = useState<'success' | 'error'>('success');
  const [isSavingPlangebied, setIsSavingPlangebied] = useState<boolean>(false);
  const [isSavingMapView, setIsSavingMapView] = useState<boolean>(false);

  // Woningbouwprojecten Module (Afbeelding 2) State
  const [projectsModuleEnabled, setProjectsModuleEnabled] = useState<boolean>(
    store.isProjectsModuleEnabled()
  );
  const [showIdeasLayer, setShowIdeasLayer] = useState<boolean>(true);
  const [showProjectsLayer, setShowProjectsLayer] = useState<boolean>(false);
  const [confirmClearAllIdeas, setConfirmClearAllIdeas] = useState<boolean>(false);
  const [isClearingAllIdeas, setIsClearingAllIdeas] = useState<boolean>(false);
  const [selectedProjectKern, setSelectedProjectKern] = useState<string>('Alle kernen');
  const [selectedProjectStatus, setSelectedProjectStatus] = useState<string>('Alle statussen');
  const [projectSearchQuery, setProjectSearchQuery] = useState<string>('');
  const [selectedProject, setSelectedProject] = useState<WoningbouwProject | null>(null);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState<boolean>(false);
  const [adminPinError, setAdminPinError] = useState<string>('');

  const [plangebiedCoords, setPlangebiedCoords] = useState<[number, number][]>(store.getPlangebiedCoords());
  const [isPlangebiedEditMode, setIsPlangebiedEditMode] = useState<boolean>(false);
  const [activePlangebiedCoords, setActivePlangebiedCoords] = useState<[number, number][]>(store.getPlangebiedCoords());
  const vertexMarkersGroupRef = useRef<L.LayerGroup | null>(null);
  const isPlangebiedEditModeRef = useRef<boolean>(false);
  isPlangebiedEditModeRef.current = isPlangebiedEditMode;
  const activePlangebiedCoordsRef = useRef<[number, number][]>(activePlangebiedCoords);
  const noticeTimeoutRef = useRef<number | null>(null);

  const showMapNotice = (msg: string, type: 'success' | 'error' = 'success', durationMs?: number) => {
    setNotificationType(type);
    setNotificationMsg(msg);
    if (noticeTimeoutRef.current !== null) {
      window.clearTimeout(noticeTimeoutRef.current);
    }
    noticeTimeoutRef.current = window.setTimeout(() => {
      setNotificationMsg(null);
    }, durationMs ?? (type === 'error' ? 6500 : 4500));
  };

  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [isPlacingPin, setIsPlacingPin] = useState(false);
  const [placedCoord, setPlacedCoord] = useState<{ lat: number; lng: number } | null>(null);

  // Form states
  const [formCategory, setFormCategory] = useState<CategoryType>('idee');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const displayedPlangebiedCoords = isPlangebiedEditMode ? activePlangebiedCoords : plangebiedCoords;
  const currentAreaHa = calculatePolygonAreaHa(displayedPlangebiedCoords);
  const pendingIdeas = allIdeas.filter((i) => i.status === 'pending');

  // Helper to filter projects based on Kern, Status and Search
  const getFilteredProjects = () => {
    return WONINGBOUW_PROJECTEN.filter((prj) => {
      const matchKern =
        selectedProjectKern === 'Alle kernen' ||
        prj.kern.toLowerCase() === selectedProjectKern.toLowerCase();
      const matchStatus =
        selectedProjectStatus === 'Alle statussen' ||
        prj.status.toLowerCase() === selectedProjectStatus.toLowerCase();
      const matchSearch =
        !projectSearchQuery.trim() ||
        prj.naam.toLowerCase().includes(projectSearchQuery.toLowerCase()) ||
        prj.locatie.toLowerCase().includes(projectSearchQuery.toLowerCase()) ||
        prj.ontwikkelaar.toLowerCase().includes(projectSearchQuery.toLowerCase()) ||
        prj.omschrijving.toLowerCase().includes(projectSearchQuery.toLowerCase());
      return matchKern && matchStatus && matchSearch;
    });
  };

  // Helper to get currently visible ideas based on filter, admin moderation state & visitor's own pending ideas
  const getVisibleIdeas = () => {
    const source =
      isSystemAdmin && showPendingIdeas
        ? allIdeas
        : allIdeas.filter((i) => i.status === 'approved' || (i.status === 'pending' && ownIdeaIds.includes(i.id)));
    if (selectedCategoryFilter === 'all') return source;
    return source.filter((i) => i.category === selectedCategoryFilter);
  };

  // Fresh refs to prevent stale closure bugs in Leaflet map events & store subscriptions
  const projectsModuleEnabledRef = useRef(projectsModuleEnabled);
  projectsModuleEnabledRef.current = projectsModuleEnabled;

  const showProjectsLayerRef = useRef(showProjectsLayer);
  showProjectsLayerRef.current = showProjectsLayer;

  const isSystemAdminRef = useRef(isSystemAdmin);
  isSystemAdminRef.current = isSystemAdmin;

  const showIdeasLayerRef = useRef(showIdeasLayer);
  showIdeasLayerRef.current = showIdeasLayer;

  const getFilteredProjectsRef = useRef(getFilteredProjects);
  getFilteredProjectsRef.current = getFilteredProjects;

  const getVisibleIdeasRef = useRef(getVisibleIdeas);
  getVisibleIdeasRef.current = getVisibleIdeas;

  const renderMarkers = (targetMap?: L.Map) => {
    const map = targetMap || mapInstanceRef.current;
    if (!map) return;

    if (!markersLayerRef.current || !map.hasLayer(markersLayerRef.current)) {
      markersLayerRef.current = L.layerGroup().addTo(map);
    }
    markersLayerRef.current.clearLayers();

    if (!showIdeasLayerRef.current) {
      return;
    }

    const targetIdeas = getVisibleIdeasRef.current();
    const clusters = computeClusters(map, targetIdeas, 48);

    clusters.forEach((cluster) => {
      if (!cluster.isCluster) {
        // --- 1. SINGLE IDEA MARKER ---
        const idea = cluster.ideas[0];
        const isPending = idea.status === 'pending';
        const catConfig = CATEGORIES.find((c) => c.id === idea.category) || CATEGORIES[0];

        const customIcon = L.divIcon({
          className: 'custom-map-marker',
          html: `
            <div style="
              background-color: ${catConfig.color};
              color: #ffffff;
              width: 34px;
              height: 34px;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 15px;
              border: ${isPending ? '2.5px dashed #F59E0B' : '2.5px solid #FBF9F5'};
              box-shadow: ${isPending ? '0 0 12px rgba(245, 158, 11, 0.8)' : '0 4px 8px rgba(0,0,0,0.35)'};
              cursor: pointer;
              position: relative;
            ">
              ${catConfig.icon}
              ${
                isPending
                  ? `
                <span style="
                  position: absolute;
                  top: -4px;
                  right: -4px;
                  background: #F59E0B;
                  color: #1A1D1A;
                  font-size: 9px;
                  font-weight: 800;
                  width: 15px;
                  height: 15px;
                  border-radius: 50%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  border: 1.5px solid #1A1D1A;
                ">⏳</span>
              `
                  : ''
              }
            </div>
          `,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        });

        const marker = L.marker([idea.lat, idea.lng], { icon: customIcon });

        const safeTitle = escapeHtml(idea.title || '');
        const safeDescription = escapeHtml(idea.description || '');
        const safeAuthor = escapeHtml(idea.authorName || 'Inwoner');
        const safeIdeaId = sanitizeDomId(idea.id || '');
        const safeVotesCount = Number.isFinite(Number(idea.votesCount)) ? Number(idea.votesCount) : 0;

        marker.bindPopup(`
          <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 270px; padding: 4px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px;">
              <div style="display: flex; align-items: center; gap: 6px;">
                <span style="font-size: 15px;">${catConfig.icon}</span>
                <span style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #85A38C; letter-spacing: 0.05em;">
                  ${escapeHtml(catConfig.label)}
                </span>
              </div>
              ${
                isPending
                  ? `
                <span style="font-size: 9px; font-weight: 700; background: #854D0E; color: #FEF3C7; padding: 2px 6px; border-radius: 4px;">
                  In afwachting
                </span>
              `
                  : `
                <span style="font-size: 9px; font-weight: 700; background: #14532D; color: #DCFCE7; padding: 2px 6px; border-radius: 4px;">
                  Zichtbaar op kaart
                </span>
              `
              }
            </div>
            <h4 style="font-weight: 700; font-size: 14px; color: #FBF9F5; line-height: 1.3; margin-bottom: 6px;">
              ${safeTitle}
            </h4>
            <p style="font-size: 12px; color: #D5CDC0; line-height: 1.4; margin-bottom: 8px;">
              ${safeDescription}
            </p>
            <div style="font-size: 10px; color: #8C7B6B; border-top: 1px solid #333; padding-top: 6px; display: flex; justify-content: space-between; align-items: center;">
              <span>Door: ${safeAuthor}</span>
              <span>❤️ ${safeVotesCount} steunbetuigingen</span>
            </div>
            ${
              isSystemAdminRef.current && safeIdeaId
                ? `
              <div style="margin-top: 10px; border-top: 1px dashed #444; padding-top: 8px; display: flex; flex-direction: column; gap: 6px;">
                ${
                  isPending
                    ? `
                  <button
                    onclick="window.__approveMapIdea('${safeIdeaId}')"
                    style="width: 100%; background: #16A34A; color: #ffffff; border: none; border-radius: 8px; padding: 7px 12px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px;"
                  >
                    ✓ Direct zichtbaar maken
                  </button>
                `
                    : ''
                }
                <button
                  onclick="window.__deleteMapIdea('${safeIdeaId}')"
                  style="width: 100%; background: #991B1B; color: #ffffff; border: none; border-radius: 8px; padding: 7px 12px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px;"
                >
                  🗑️ Verwijder dit idee
                </button>
              </div>
            `
                : ''
            }
          </div>
        `);

        markersLayerRef.current?.addLayer(marker);
      } else {
        // --- 2. CLUSTERED BUNDLE MARKER ---
        const count = cluster.ideas.length;
        const hasPending = cluster.ideas.some((i) => i.status === 'pending');

        const clusterIcon = L.divIcon({
          className: 'custom-cluster-marker',
          html: `
            <div style="
              width: 44px;
              height: 44px;
              border-radius: 50%;
              background: #1A1D1A;
              border: 3px solid ${hasPending ? '#F59E0B' : '#4ADE80'};
              color: #FBF9F5;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 14px rgba(0,0,0,0.5), 0 0 0 4px ${hasPending ? 'rgba(245, 158, 11, 0.25)' : 'rgba(74, 222, 128, 0.25)'};
              user-select: none;
              cursor: pointer;
            ">
              <span style="font-size: 14px; font-weight: 800; line-height: 1; font-family: 'Space Grotesk', monospace;">${count}</span>
              <span style="font-size: 8px; text-transform: uppercase; font-weight: 700; letter-spacing: 0.05em; color: #85A38C; margin-top: 1px;">ideeën</span>
            </div>
          `,
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        });

        const marker = L.marker([cluster.centerLat, cluster.centerLng], { icon: clusterIcon });

        // On click: zoom in smoothly to fit cluster bounds!
        marker.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          const bounds = L.latLngBounds(cluster.ideas.map((i) => [i.lat, i.lng]));
          const curZoom = map.getZoom();
          if (curZoom < 18 && bounds.getNorthEast().distanceTo(bounds.getSouthWest()) > 1) {
            map.fitBounds(bounds, { padding: [60, 60], maxZoom: 18 });
          } else {
            map.setView([cluster.centerLat, cluster.centerLng], Math.min(18, curZoom + 2));
          }
        });

        marker.bindPopup(`
          <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 280px; padding: 4px;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; border-bottom: 1px solid #333; padding-bottom: 6px;">
              <span style="font-size: 12px; font-weight: 700; color: #4ADE80; text-transform: uppercase; letter-spacing: 0.05em;">
                📍 ${count} Ideeën gebundeld
              </span>
              <span style="font-size: 10px; color: #8C7B6B;">Klik om in te zoomen</span>
            </div>
            <div style="max-height: 170px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding-right: 2px;">
              ${cluster.ideas
                .map((m) => {
                  const c = CATEGORIES.find((cat) => cat.id === m.category) || CATEGORIES[0];
                  return `
                    <div style="background: #242824; border: 1px solid #3A403A; border-radius: 6px; padding: 6px 8px;">
                      <div style="font-size: 10px; color: #85A38C; font-weight: 700; text-transform: uppercase; display: flex; align-items: center; gap: 4px;">
                        <span>${c.icon}</span>
                        <span>${escapeHtml(c.label)}</span>
                        ${m.status === 'pending' ? '<span style="color: #F59E0B; margin-left: auto;">(⏳ ter keuring)</span>' : ''}
                      </div>
                      <div style="font-size: 12px; font-weight: 600; color: #FBF9F5; margin-top: 2px;">${escapeHtml(m.title || '')}</div>
                    </div>
                  `;
                })
                .join('')}
            </div>
            <button 
              onclick='window.__zoomIntoCluster(${cluster.centerLat}, ${cluster.centerLng})'
              style="width: 100%; margin-top: 8px; background: #3D5A45; color: white; border: none; border-radius: 8px; padding: 7px 12px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px;"
            >
              🔍 Inzoomen om ideeën los te tonen
            </button>
          </div>
        `);

        markersLayerRef.current?.addLayer(marker);
      }
    });
  };

  // --- RENDERING WONINGBOUWPROJECTEN OP DE KAART (AFBEELDING 2) ---
  const renderProjectMarkers = (targetMap?: L.Map) => {
    const map = targetMap || mapInstanceRef.current;
    if (!map) return;

    if (!projectMarkersLayerRef.current || !map.hasLayer(projectMarkersLayerRef.current)) {
      projectMarkersLayerRef.current = L.layerGroup().addTo(map);
    }
    projectMarkersLayerRef.current.clearLayers();
    projectMarkersMapRef.current.clear();

    // Als de module door de beheerder is uitgeschakeld of de kaartlaag staat uit: géén markers tonen!
    if (!projectsModuleEnabledRef.current || !showProjectsLayerRef.current) {
      return;
    }

    const filtered = getFilteredProjectsRef.current();

    filtered.forEach((prj) => {
      const statusInfo =
        PROJECT_STATUS_BADGES[prj.status] || PROJECT_STATUS_BADGES['In verkenning'];

      const projectIcon = L.divIcon({
        className: 'custom-project-marker',
        html: `
          <div class="project-marker-inner" style="
            background: #141F16;
            color: #ffffff;
            width: 44px;
            height: 44px;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 2.5px solid ${statusInfo.border};
            box-shadow: 0 4px 16px rgba(0,0,0,0.65), 0 0 14px ${statusInfo.glow};
            cursor: pointer;
            position: relative;
          ">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#FFFFFF" stroke="#141F16" stroke-width="0.75" style="filter: drop-shadow(0 2px 3px rgba(0,0,0,0.8)); display: block;">
              <path d="M12 2.5L2 11.5h3v9h6v-6h2v6h6v-9h3L12 2.5z"/>
            </svg>
            <span style="
              position: absolute;
              bottom: -3px;
              right: -3px;
              width: 12px;
              height: 12px;
              border-radius: 50%;
              background: ${statusInfo.dot};
              border: 2px solid #141F16;
              box-shadow: 0 1px 3px rgba(0,0,0,0.7);
            "></span>
          </div>
        `,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
        popupAnchor: [0, -22],
      });

      const marker = L.marker([prj.coords[0], prj.coords[1]], {
        icon: projectIcon,
        zIndexOffset: 650,
      });

      marker.bindTooltip(
        `<div style="font-family: 'Plus Jakarta Sans', sans-serif; font-size: 11px; padding: 2px 4px; color: #1A1D1A;">
          <strong>🏠 ${escapeHtml(prj.naam)}</strong><br/>
          <span style="color: #2D5A3D; font-weight: 600;">${Number(prj.aantalWoningen) || 0} woningen</span> · ${escapeHtml(prj.status)}
        </div>`,
        { direction: 'top', offset: [0, -22] }
      );

      marker.bindPopup(`
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; max-width: 290px; padding: 4px; color: #FBF9F5;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="font-size: 14px;">🏠</span>
              <span style="font-size: 10px; text-transform: uppercase; font-weight: 800; color: #85A38C; letter-spacing: 0.05em;">
                ${escapeHtml(prj.kern)}
              </span>
            </div>
            <span style="font-size: 10px; font-weight: 700; background: ${statusInfo.border}; color: #ffffff; padding: 2px 7px; border-radius: 9999px;">
              ${escapeHtml(prj.status)}
            </span>
          </div>
          <h4 style="font-weight: 700; font-size: 14px; color: #FBF9F5; line-height: 1.3; margin: 0 0 4px 0;">
            ${escapeHtml(prj.naam)}
          </h4>
          <div style="font-size: 11px; color: #A8A29E; margin-bottom: 6px; display: flex; align-items: center; gap: 4px;">
            <span>📍</span>
            <span>${escapeHtml(prj.locatie)}</span>
          </div>
          <p style="font-size: 12px; color: #D5CDC0; line-height: 1.4; margin-bottom: 8px;">
            ${escapeHtml(prj.omschrijving)}
          </p>
          <div style="background: #202420; border: 1px solid #333; border-radius: 8px; padding: 6px 8px; margin-bottom: 8px; display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 11px;">
            <div>
              <span style="color: #8C7B6B; display: block; font-size: 10px;">Capaciteit:</span>
              <strong style="color: #4ADE80;">${Number(prj.aantalWoningen) || 0} woningen</strong>
            </div>
            <div>
              <span style="color: #8C7B6B; display: block; font-size: 10px;">Type:</span>
              <span style="color: #E2DDD5; font-size: 11px;">${escapeHtml(prj.capaciteitType)}</span>
            </div>
          </div>
          <div style="font-size: 10px; color: #8C7B6B; margin-bottom: 6px;">
            Ontwikkelaar: <span style="color: #D5CDC0;">${escapeHtml(prj.ontwikkelaar)}</span>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px;">
            ${prj.doelgroepen
              .map(
                (d) =>
                  `<span style="font-size: 9px; background: #1A1D1A; border: 1px solid #3A403A; color: #85A38C; padding: 2px 6px; border-radius: 4px;">${escapeHtml(d)}</span>`
              )
              .join('')}
          </div>
          <button 
            onclick="window.__zoomToProject('${sanitizeDomId(prj.id)}')"
            style="width: 100%; background: #3D5A45; color: #ffffff; border: none; border-radius: 8px; padding: 6px 10px; font-size: 11px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px;"
          >
            🔍 Zoom in op dit project
          </button>
        </div>
      `);

      marker.on('click', () => {
        setSelectedProject(prj);
      });

      projectMarkersMapRef.current.set(prj.id, marker);
      projectMarkersLayerRef.current?.addLayer(marker);
    });
  };

  const handleSelectProjectCard = (prj: WoningbouwProject) => {
    setSelectedProject(prj);
    if (!showProjectsLayer) {
      setShowProjectsLayer(true);
      showProjectsLayerRef.current = true;
    }
    if (mapInstanceRef.current) {
      renderProjectMarkers(mapInstanceRef.current);
      mapContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      mapInstanceRef.current.flyTo(prj.coords, 16, { duration: 1.2 });
      setTimeout(() => {
        const marker = projectMarkersMapRef.current.get(prj.id);
        if (marker) {
          marker.openPopup();
        }
      }, 700);
    }
  };

  const handleCenterDronten = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([52.5068, 5.6925], 15, { duration: 1 });
    }
  };

  const handleCenterAllProjects = () => {
    if (!mapInstanceRef.current) return;
    const filtered = getFilteredProjects();
    if (filtered.length > 0) {
      const bounds = L.latLngBounds(filtered.map((p) => [p.coords[0], p.coords[1]]));
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    }
  };

  // Attach global window handlers for popup interactive buttons
  useEffect(() => {
    (window as any).__approveMapIdea = async (ideaId: string) => {
      const result = await store.moderateIdea(ideaId, 'approved');
      if (result.ok) {
        showMapNotice('Het idee is nu zichtbaar op de kaart!', 'success', 4500);
      } else {
        showMapNotice(result.error || 'Kon het idee niet bijwerken in Firebase.', 'error', 6000);
      }
    };

    (window as any).__deleteMapIdea = async (ideaId: string) => {
      const result = await store.deleteIdea(ideaId);
      if (result.ok) {
        mapInstanceRef.current?.closePopup();
        showMapNotice('✓ Kaartidee definitief verwijderd uit Firebase.', 'success', 4500);
      } else {
        showMapNotice(result.error || 'Verwijderen van het kaartidee in Firebase is mislukt.', 'error', 6500);
      }
    };

    (window as any).__zoomIntoCluster = (lat: number, lng: number) => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([lat, lng], Math.min(18, mapInstanceRef.current.getZoom() + 2));
      }
    };

    (window as any).__zoomToProject = (prjId: string) => {
      const prj = WONINGBOUW_PROJECTEN.find((p) => p.id === prjId);
      if (prj && mapInstanceRef.current) {
        setSelectedProject(prj);
        mapInstanceRef.current.flyTo(prj.coords, 17, { duration: 1.2 });
      }
    };

    return () => {
      delete (window as any).__approveMapIdea;
      delete (window as any).__deleteMapIdea;
      delete (window as any).__zoomIntoCluster;
      delete (window as any).__zoomToProject;
    };
  }, []);

  // Map initialization
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialView: MapViewConfig = store.getMapView();

    const map = L.map(mapContainerRef.current, {
      center: [initialView.lat, initialView.lng],
      zoom: initialView.zoom,
      scrollWheelZoom: false,
      zoomControl: false,
    });
    mapInstanceRef.current = map;

    // 1. OpenStreetMap Layer
    const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      maxZoom: 19,
    });
    osmTileLayerRef.current = osmLayer;

    // 2. Satellite Tile Layer
    const satLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
        maxZoom: 19,
      }
    );
    satTileLayerRef.current = satLayer;

    // Start with OSM
    osmLayer.addTo(map);

    // Project boundary overlay loaded dynamically from store
    const initialPolygonCoords = store.getPlangebiedCoords();
    const polygon = L.polygon(initialPolygonCoords, {
      color: '#2D5A3D',
      weight: 2.5,
      dashArray: '5, 5',
      fillColor: '#3D5A45',
      fillOpacity: 0.18,
    }).addTo(map);
    plangebiedPolygonRef.current = polygon;

    // Layer group for editable polygon vertices
    const vertexGroup = L.layerGroup().addTo(map);
    vertexMarkersGroupRef.current = vertexGroup;

    // Map click handler to place pin or add vertex when in plangebied editing mode
    map.on('click', (e: L.LeafletMouseEvent) => {
      if (isPlangebiedEditModeRef.current) {
        // In plangebied edit mode: click to add new vertex point to the boundary
        const newCoord: [number, number] = [
          Number(e.latlng.lat.toFixed(5)),
          Number(e.latlng.lng.toFixed(5)),
        ];
        const next = [...activePlangebiedCoordsRef.current, newCoord];
        setActivePlangebiedCoords(next);
        activePlangebiedCoordsRef.current = next;
        if (plangebiedPolygonRef.current) {
          plangebiedPolygonRef.current.setLatLngs(next);
        }
        return;
      }

      setPlacedCoord({ lat: e.latlng.lat, lng: e.latlng.lng });
      setIsPlacingPin(false);

      if (tempMarkerRef.current) {
        map.removeLayer(tempMarkerRef.current);
      }

      const tempIcon = L.divIcon({
        className: 'custom-map-marker',
        html: `
          <div style="
            background-color: #1A1D1A;
            color: #FBF9F5;
            width: 36px;
            height: 36px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            border: 3px solid #E11D48;
            box-shadow: 0 0 15px rgba(225, 29, 72, 0.6);
          ">
            📍
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      tempMarkerRef.current = L.marker([e.latlng.lat, e.latlng.lng], { icon: tempIcon }).addTo(map);
    });

    // Re-evaluate idea clusters on zoom or pan so bundles expand on zoom-in!
    map.on('zoomend moveend', () => {
      if (mapInstanceRef.current) {
        renderMarkers(mapInstanceRef.current);
      }
    });

    renderMarkers(map);
    renderProjectMarkers(map);

    const timer1 = setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 100);

    const timer2 = setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
        renderMarkers(mapInstanceRef.current);
        renderProjectMarkers(mapInstanceRef.current);
      }
    }, 350);

    const handleResize = () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    };
    window.addEventListener('resize', handleResize);

    const unsub = store.subscribe(() => {
      const approved = store.getApprovedIdeas();
      const all = store.getMapIdeas();
      const ownIds = store.getOwnSubmittedIdeaIds();
      const adminActive = store.isSystemAdmin();
      const projEnabled = store.isProjectsModuleEnabled();
      setIdeas(approved);
      setAllIdeas(all);
      setOwnIdeaIds(ownIds);
      setIsSystemAdmin(adminActive);
      setProjectsModuleEnabled(projEnabled);
      projectsModuleEnabledRef.current = projEnabled;

      const updatedCoords = store.getPlangebiedCoords();
      setPlangebiedCoords(updatedCoords);
      if (!isPlangebiedEditModeRef.current) {
        setActivePlangebiedCoords(updatedCoords);
        activePlangebiedCoordsRef.current = updatedCoords;
        if (plangebiedPolygonRef.current) {
          plangebiedPolygonRef.current.setLatLngs(updatedCoords);
        }
      }
      if (mapInstanceRef.current) {
        renderMarkers(mapInstanceRef.current);
        renderProjectMarkers(mapInstanceRef.current);
      }
    });

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      window.removeEventListener('resize', handleResize);
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      projectMarkersLayerRef.current = null;
      vertexMarkersGroupRef.current = null;
      unsub();
    };
  }, []);

  // Update idea markers when filters or visibility toggles change
  useEffect(() => {
    if (mapInstanceRef.current) {
      renderMarkers(mapInstanceRef.current);
    }
  }, [selectedCategoryFilter, ideas, allIdeas, ownIdeaIds, showPendingIdeas, isSystemAdmin, showIdeasLayer]);

  // Update project markers when project filters or module visibility change
  useEffect(() => {
    if (mapInstanceRef.current) {
      renderProjectMarkers(mapInstanceRef.current);
    }
  }, [
    projectsModuleEnabled,
    showProjectsLayer,
    selectedProjectKern,
    selectedProjectStatus,
    projectSearchQuery,
  ]);

  // Handle basemap switching (OpenStreetMap <-> Satelliet)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (baseMap === 'osm') {
      if (satTileLayerRef.current && map.hasLayer(satTileLayerRef.current)) {
        map.removeLayer(satTileLayerRef.current);
      }
      if (osmTileLayerRef.current && !map.hasLayer(osmTileLayerRef.current)) {
        osmTileLayerRef.current.addTo(map);
      }
      if (plangebiedPolygonRef.current) {
        plangebiedPolygonRef.current.setStyle({
          color: '#2D5A3D',
          weight: 2.5,
          dashArray: '5, 5',
          fillColor: '#3D5A45',
          fillOpacity: 0.2,
        });
      }
    } else {
      if (osmTileLayerRef.current && map.hasLayer(osmTileLayerRef.current)) {
        map.removeLayer(osmTileLayerRef.current);
      }
      if (satTileLayerRef.current && !map.hasLayer(satTileLayerRef.current)) {
        satTileLayerRef.current.addTo(map);
      }
      if (plangebiedPolygonRef.current) {
        plangebiedPolygonRef.current.setStyle({
          color: '#4ADE80',
          weight: 3,
          dashArray: '5, 5',
          fillColor: '#22C55E',
          fillOpacity: 0.25,
        });
      }
    }
  }, [baseMap]);

  const handleZoom = (delta: number) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setZoom(mapInstanceRef.current.getZoom() + delta);
    }
  };

  // Center on Plangebied
  const handleCenterPlangebied = () => {
    if (mapInstanceRef.current && plangebiedPolygonRef.current) {
      mapInstanceRef.current.fitBounds(plangebiedPolygonRef.current.getBounds(), {
        padding: [50, 50],
        maxZoom: 16,
      });
    } else if (mapInstanceRef.current) {
      const def = store.getMapView();
      mapInstanceRef.current.setView([def.lat, def.lng], def.zoom);
    }
  };

  // Administrator Action: Center map on all ideas
  const handleCenterAllIdeas = () => {
    if (!mapInstanceRef.current) return;
    const targetIdeas = getVisibleIdeas();
    if (targetIdeas.length > 0) {
      const bounds = L.latLngBounds(targetIdeas.map((i) => [i.lat, i.lng]));
      mapInstanceRef.current.fitBounds(bounds, {
        padding: [60, 60],
        maxZoom: 16,
      });
      setNotificationMsg(`Kaart gecentreerd op alle ${targetIdeas.length} zichtbare ideeën.`);
      setTimeout(() => setNotificationMsg(null), 3500);
    } else {
      handleCenterPlangebied();
    }
  };

  // Administrator Action: Save current map view as default centralization for all users
  const handleSaveDefaultCentralization = async () => {
    if (!mapInstanceRef.current || isSavingMapView) return;
    setIsSavingMapView(true);
    const center = mapInstanceRef.current.getCenter();
    const zoom = mapInstanceRef.current.getZoom();
    const result = await store.setMapView(center.lat, center.lng, zoom);
    setIsSavingMapView(false);
    if (result.ok) {
      showMapNotice(
        `Standaard kaartcentrering opgeslagen in Firebase! (Lat: ${center.lat.toFixed(4)}, Lng: ${center.lng.toFixed(4)}, Zoom: ${zoom})`,
        'success'
      );
    } else {
      showMapNotice(
        result.error || 'Kaartcentrering kon niet in Firebase worden opgeslagen.',
        'error'
      );
    }
  };

  // Administrator Action: Reset default centralization
  const handleResetCentralization = async () => {
    const result = await store.resetMapView();
    const def = store.getMapView();
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([def.lat, def.lng], def.zoom);
    }
    if (result.ok) {
      showMapNotice('Standaard kaartcentrering hersteld naar fabrieksinstelling.', 'success');
    } else {
      showMapNotice(result.error || 'Standaard kaartcentrering kon niet in Firebase worden hersteld.', 'error');
    }
  };

  const handleClearAllMapIdeas = async () => {
    if (isClearingAllIdeas) return;
    setIsClearingAllIdeas(true);
    const result = await store.deleteAllIdeas();
    setIsClearingAllIdeas(false);
    setConfirmClearAllIdeas(false);
    if (result.ok) {
      showMapNotice(
        result.deletedCount > 0
          ? `Alle ${result.deletedCount} ideeën zijn definitief van de kaart en uit Firebase verwijderd.`
          : 'Alle ideeën zijn van de kaart verwijderd.',
        'success'
      );
    } else {
      showMapNotice(result.error || 'Kon niet alle ideeën uit Firebase verwijderen.', 'error');
    }
  };

  const [vertexSyncVersion, setVertexSyncVersion] = useState(0);

  // Handle vertex markers rendering when in plangebied editing mode
  useEffect(() => {
    const vg = vertexMarkersGroupRef.current;
    if (!vg) return;

    vg.clearLayers();

    if (!isPlangebiedEditMode) return;

    activePlangebiedCoords.forEach((coord, idx) => {
      const customIcon = L.divIcon({
        className: 'custom-vertex-marker',
        html: `
          <div style="
            width: 26px;
            height: 26px;
            background-color: #FBF9F5;
            color: #1A1D1A;
            border: 2.5px solid #2D5A3D;
            border-radius: 50%;
            font-size: 11px;
            font-weight: 800;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 3px 8px rgba(0,0,0,0.6);
            cursor: grab;
            user-select: none;
          ">
            ${idx + 1}
          </div>
        `,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });

      const marker = L.marker(coord, {
        draggable: true,
        icon: customIcon,
        zIndexOffset: 2000,
      });

      marker.bindTooltip(`Hoekpunt #${idx + 1}<br><span style="color:#A3D9AE;">Versleep om aan te passen</span>`, {
        direction: 'top',
        className: 'custom-leaflet-tooltip',
      });

      // Draggable marker logic with live area updates
      marker.on('drag', (e: L.LeafletEvent) => {
        const ll = (e.target as L.Marker).getLatLng();
        const updated = [...activePlangebiedCoordsRef.current];
        updated[idx] = [Number(ll.lat.toFixed(5)), Number(ll.lng.toFixed(5))];
        activePlangebiedCoordsRef.current = updated;
        if (plangebiedPolygonRef.current) {
          plangebiedPolygonRef.current.setLatLngs(updated);
        }
      });

      marker.on('dragend', (e: L.LeafletEvent) => {
        const ll = (e.target as L.Marker).getLatLng();
        setActivePlangebiedCoords((prev) => {
          const next = [...prev];
          next[idx] = [Number(ll.lat.toFixed(5)), Number(ll.lng.toFixed(5))];
          activePlangebiedCoordsRef.current = next;
          return next;
        });
      });

      vg.addLayer(marker);
    });
  }, [isPlangebiedEditMode, activePlangebiedCoords.length, vertexSyncVersion]);

  // Plangebied Editing Actions for Administrator
  const handleStartPlangebiedEdit = () => {
    const current = store.getPlangebiedCoords();
    setActivePlangebiedCoords(current);
    activePlangebiedCoordsRef.current = current;
    setVertexSyncVersion((v) => v + 1);
    setIsPlangebiedEditMode(true);
    isPlangebiedEditModeRef.current = true;
    setIsPlacingPin(false);
    if (plangebiedPolygonRef.current) {
      plangebiedPolygonRef.current.setLatLngs(current);
      plangebiedPolygonRef.current.setStyle({
        color: '#4ADE80',
        weight: 3.5,
        dashArray: '4, 4',
        fillColor: '#22C55E',
        fillOpacity: 0.35,
      });
    }
    setNotificationMsg('Plangebied bewerkingsmodus actief: versleep de genummerde punten of klik op de kaart om nieuwe punten toe te voegen.');
    setTimeout(() => setNotificationMsg(null), 5000);
  };

  const handleSavePlangebiedEdit = async () => {
    if (isSavingPlangebied) return;
    const coordsToSave = activePlangebiedCoordsRef.current;
    if (coordsToSave.length < 3) {
      showMapNotice('Een plangebied heeft minimaal 3 hoekpunten nodig.', 'error', 4000);
      return;
    }

    setIsSavingPlangebied(true);
    const result = await store.setPlangebiedCoords(coordsToSave);
    setIsSavingPlangebied(false);

    if (!result.ok) {
      showMapNotice(
        result.error || 'Opslaan van het plangebied in Firebase is mislukt. Controleer je beheerderslogin.',
        'error'
      );
      return;
    }

    setPlangebiedCoords(coordsToSave);
    setActivePlangebiedCoords(coordsToSave);
    activePlangebiedCoordsRef.current = coordsToSave;
    setIsPlangebiedEditMode(false);
    isPlangebiedEditModeRef.current = false;
    const ha = calculatePolygonAreaHa(coordsToSave);
    if (plangebiedPolygonRef.current) {
      plangebiedPolygonRef.current.setLatLngs(coordsToSave);
      plangebiedPolygonRef.current.setStyle({
        color: '#2D5A3D',
        weight: 2.5,
        dashArray: '5, 5',
        fillColor: '#3D5A45',
        fillOpacity: 0.18,
      });
    }
    showMapNotice(`✓ Nieuwe plangebiedcontour blijvend opgeslagen in Firebase (${ha} hectare)!`, 'success');
  };

  const handleCancelPlangebiedEdit = () => {
    setActivePlangebiedCoords(plangebiedCoords);
    activePlangebiedCoordsRef.current = plangebiedCoords;
    setIsPlangebiedEditMode(false);
    isPlangebiedEditModeRef.current = false;
    if (plangebiedPolygonRef.current) {
      plangebiedPolygonRef.current.setLatLngs(plangebiedCoords);
      plangebiedPolygonRef.current.setStyle({
        color: '#2D5A3D',
        weight: 2.5,
        dashArray: '5, 5',
        fillColor: '#3D5A45',
        fillOpacity: 0.18,
      });
    }
    setNotificationMsg('Plangebied bewerken geannuleerd; oorspronkelijke contour hersteld.');
    setTimeout(() => setNotificationMsg(null), 3500);
  };

  const handleResetPlangebiedDefault = () => {
    const defaults = DEFAULT_PLANGEBIED_COORDS.map(([lat, lng]) => [lat, lng] as [number, number]);
    setActivePlangebiedCoords(defaults);
    activePlangebiedCoordsRef.current = defaults;
    setVertexSyncVersion((v) => v + 1);
    if (plangebiedPolygonRef.current) {
      plangebiedPolygonRef.current.setLatLngs(defaults);
    }
    setNotificationMsg('Contour teruggezet naar standaard locatie Rietweg 3 (rotonde N309). Klik op Opslaan om te bevestigen.');
    setTimeout(() => setNotificationMsg(null), 3500);
  };

  const handleUndoPlangebiedPoint = () => {
    if (activePlangebiedCoordsRef.current.length > 3) {
      const next = activePlangebiedCoordsRef.current.slice(0, -1);
      setActivePlangebiedCoords(next);
      activePlangebiedCoordsRef.current = next;
      if (plangebiedPolygonRef.current) {
        plangebiedPolygonRef.current.setLatLngs(next);
      }
    } else {
      setNotificationMsg('Minimaal 3 hoekpunten vereist voor een geldig plangebied.');
      setTimeout(() => setNotificationMsg(null), 3000);
    }
  };

  const handleDownloadPlangebiedGeoJSON = () => {
    const data = store.exportPlangebiedGeoJSON();
    store.downloadBlob(
      data,
      `plangebied_rietweg3_buurthub_dronten_${new Date().toISOString().slice(0, 10)}.geojson`,
      'application/geo+json;charset=utf-8;'
    );
    setNotificationMsg('✓ Plangebied GeoJSON GIS-dataset succesvol gedownload.');
    setTimeout(() => setNotificationMsg(null), 3500);
  };

  // Administrator Action: Approve all pending ideas in one click
  const handleApproveAllPending = async () => {
    const result = await store.approveAllPendingIdeas();
    if (!result.ok) {
      showMapNotice(result.error || 'Goedkeuren in Firebase is mislukt.', 'error');
      return;
    }
    if (result.count > 0) {
      showMapNotice(`${result.count} ideeën succesvol goedgekeurd en opgeslagen in Firebase!`, 'success');
    } else {
      showMapNotice('Er waren geen ideeën in afwachting van goedkeuring.', 'success');
    }
  };

  const handleStartPlacing = () => {
    setIsPlacingPin(true);
    setPlacedCoord(null);
    if (tempMarkerRef.current && mapInstanceRef.current) {
      mapInstanceRef.current.removeLayer(tempMarkerRef.current);
      tempMarkerRef.current = null;
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placedCoord || !formTitle || !formDescription || isSubmitting) return;

    setIsSubmitting(true);
    const result = await store.submitMapIdea({
      category: formCategory,
      title: formTitle,
      description: formDescription,
      lat: placedCoord.lat,
      lng: placedCoord.lng,
      authorName: formName || 'Inwoner Dronten',
      authorEmail: formEmail || undefined,
    });

    if (!result.saved) {
      setIsSubmitting(false);
      showMapNotice(
        result.error || 'Je idee kon niet worden opgeslagen in Firebase. Probeer het opnieuw.',
        'error',
        7000
      );
      return;
    }

    void submitNetlifyForm('kaart-idee', {
      categorie: formCategory,
      titel: formTitle,
      beschrijving: formDescription,
      naam: formName || 'Inwoner Dronten',
      email: formEmail || '',
      lat: placedCoord.lat.toFixed(5),
      lng: placedCoord.lng.toFixed(5),
    });

    setIsSubmitting(false);
    setSubmitSuccess(true);

    showMapNotice(
      '✓ Opgeslagen in Firebase! Jouw idee staat nu direct voor iedereen zichtbaar op de kaart.',
      'success',
      5000
    );

    // Reset after 3.5s
    setTimeout(() => {
      setSubmitSuccess(false);
      setPlacedCoord(null);
      setFormTitle('');
      setFormDescription('');
      setFormName('');
      setFormEmail('');
      if (tempMarkerRef.current && mapInstanceRef.current) {
        mapInstanceRef.current.removeLayer(tempMarkerRef.current);
        tempMarkerRef.current = null;
      }
    }, 3500);
  };

  const displayIdeasCount = getVisibleIdeas().length;
  const filteredProjects = getFilteredProjects();

  return (
    <div className={isStandalonePage || onBack ? 'min-h-screen bg-[#141814] text-[#FBF9F5]' : ''}>
      {/* Top sticky navigation bar for standalone page */}
      {(isStandalonePage || onBack) && (
        <header className="sticky top-0 z-40 bg-[#141814]/95 backdrop-blur-md border-b border-[#2C342C] py-3.5 px-4 sm:px-8">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#D5CDC0] hover:text-white transition-colors bg-[#1E251E] hover:bg-[#283228] px-3.5 py-2 rounded-lg border border-[#303D31] shadow-xs cursor-pointer"
              title="Terug naar de gebiedsverkenning"
            >
              <ArrowLeft className="w-4 h-4 text-[#4ADE80]" />
              <span>Terug naar gebiedsverkenning</span>
            </button>

            <div className="flex items-center gap-2 sm:gap-3">

              {onOpenWoondata && (
                <button
                  onClick={onOpenWoondata}
                  className="text-xs px-3 py-2 rounded-lg bg-[#202720] hover:bg-[#2A342B] text-[#D5CDC0] hover:text-white border border-[#303D31] font-medium transition-colors hidden sm:flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span>Data</span>
                </button>
              )}

              {onOpenNewsletter && (
                <button
                  onClick={onOpenNewsletter}
                  className="text-xs px-3 py-2 rounded-lg bg-[#3D5A45] hover:bg-[#2C4030] text-white font-medium transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <Mail className="w-3.5 h-3.5 text-[#A3B8A8]" />
                  <span>Nieuwsbrief</span>
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      <section id="interactieve-kaart" className={`${isStandalonePage || onBack ? 'py-8 sm:py-14' : 'py-24 md:py-36'} bg-[#1A1D1A] text-[#FBF9F5] border-b border-[#2C302C]`}>
        <div className="max-w-7xl mx-auto px-6 sm:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-8">
            <div className="max-w-2xl">
              <span className="text-xs uppercase tracking-[0.25em] font-mono-subtle text-[#4ADE80] block mb-3 font-semibold">
                Kaart met ideeën uit de buurt
              </span>
              <h1
                className="font-light tracking-tight text-[#FBF9F5] leading-tight"
                style={{ fontSize: 'clamp(1.8rem, 3.4vw, 2.85rem)' }}
              >
                ZET JE IDEE
                <br />
                <span className="font-editorial italic text-[#85A38C]">
                  OP DE KAART.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-[#D5CDC0] font-light mt-4">
                {projectsModuleEnabled
                  ? `Klik op de knop en wijs een plek op de kaart aan om jouw idee of aandachtspunt voor Buurthub Rietweg 3 te delen. Je ziet ook de ${WONINGBOUW_PROJECTEN.length} gebiedsprojecten in de gemeente Dronten.`
                  : "Klik op de knop en wijs een plek op de kaart aan om jouw idee, wens of aandachtspunt te delen. Zoom in om ideeën die dicht bij elkaar liggen los te zien."}
              </p>
            </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleStartPlacing}
              className={`px-6 py-3.5 rounded-full text-sm font-semibold transition-all flex items-center gap-2 shadow-lg ${
                isPlacingPin
                  ? 'bg-[#E11D48] text-white ring-4 ring-[#E11D48]/30 animate-pulse'
                  : 'bg-[#FBF9F5] text-[#1A1D1A] hover:bg-[#E8E2D5]'
              }`}
              id="start-place-pin-btn"
            >
              <MapPin className="w-4 h-4" />
              <span>{isPlacingPin ? 'Klik nu op een plek op de kaart...' : 'Zet een idee op de kaart'}</span>
            </button>
          </div>
        </div>

        {/* BEHEERDER TOOLBAR & CENTRALISATIE CONTROLS */}
        {isSystemAdmin && (
          <div className="mb-6 p-4 rounded-2xl bg-[#202720] border border-[#3A4D3B] text-xs text-[#D5CDC0] shadow-xl space-y-4 animate-fadeIn">
            {/* Row 1: Kaartcentrering & Reset */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="p-1.5 rounded-lg bg-[#2D5A3D] text-[#85A38C]">
                  <Shield className="w-4 h-4 text-[#4ADE80]" />
                </span>
                <div>
                  <span className="font-bold text-white block">Systeembeheer: Kaartweergave & Centrering</span>
                  <span className="text-[11px] text-[#8C7B6B]">
                    Stel de officiële kaartcentrering in voor alle bezoekers of keur ingediende ideeën direct goed.
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCenterAllIdeas}
                  className="px-3 py-1.5 rounded-lg bg-[#293329] hover:bg-[#344234] text-[#E8E2D5] border border-[#3A4D3B] transition-colors flex items-center gap-1.5 font-medium"
                  title="Centreer kaart op alle geregistreerde ideeën"
                >
                  <Crosshair className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span>Centreer op ideeën</span>
                </button>

                <button
                  type="button"
                  disabled={isSavingMapView}
                  onClick={handleSaveDefaultCentralization}
                  className="px-3 py-1.5 rounded-lg bg-[#2D5A3D] hover:bg-[#244730] text-white border border-[#4ADE80]/30 transition-colors flex items-center gap-1.5 font-semibold shadow-xs disabled:opacity-60 cursor-pointer"
                  title="Huidig centrum en zoomniveau opslaan als standaard voor bezoekers"
                >
                  <Save className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span>{isSavingMapView ? 'Opslaan...' : 'Centrering opslaan'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetCentralization}
                  className="px-2.5 py-1.5 rounded-lg bg-[#242824] hover:bg-[#2d332d] text-[#8C7B6B] hover:text-[#D5CDC0] border border-[#3A403A] transition-colors flex items-center gap-1"
                  title="Herstel naar fabrieksinstelling"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Herstel</span>
                </button>
              </div>
            </div>

            {/* Row 2: Moderation quick banner */}
            <div className="pt-2 border-t border-[#2F3B2F] flex flex-wrap items-center justify-between gap-3 text-[11px]">
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer select-none text-[#D5CDC0]">
                  <input
                    type="checkbox"
                    checked={showPendingIdeas}
                    onChange={(e) => setShowPendingIdeas(e.target.checked)}
                    className="rounded bg-[#1A1D1A] border-[#3A403A] text-[#3D5A45] focus:ring-0"
                  />
                  <span>Toon ook wachtend op moderatie ({pendingIdeas.length})</span>
                </label>
                <span className="text-[#8C7B6B]">•</span>
                <span className="text-[#85A38C]">
                  {ideas.length} openbaar goedgekeurd
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {pendingIdeas.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[#F59E0B] font-medium flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{pendingIdeas.length} idee(ën) wachten op goedkeuring</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleApproveAllPending}
                      className="px-2.5 py-1 rounded-md bg-[#F59E0B] hover:bg-[#D97706] text-[#1A1D1A] font-bold text-[10px] transition-colors cursor-pointer"
                    >
                      ✓ Alles nu goedkeuren
                    </button>
                  </div>
                )}

                {allIdeas.length > 0 &&
                  (!confirmClearAllIdeas ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAllIdeas(true)}
                      className="px-2.5 py-1 rounded-md bg-[#3A1E1E] hover:bg-[#522626] border border-[#7F1D1D] text-[#FCA5A5] font-semibold text-[10px] flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Alle ideeën van kaart verwijderen ({allIdeas.length})</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 bg-[#3A1E1E] border border-[#7F1D1D] px-2 py-1 rounded-md">
                      <span className="text-[10px] text-[#FCA5A5] font-semibold">
                        Alle {allIdeas.length} verwijderen?
                      </span>
                      <button
                        type="button"
                        disabled={isClearingAllIdeas}
                        onClick={handleClearAllMapIdeas}
                        className="px-2 py-0.5 rounded bg-[#E11D48] hover:bg-[#BE123C] text-white font-bold text-[10px] disabled:opacity-60 cursor-pointer"
                      >
                        {isClearingAllIdeas ? 'Bezig...' : 'Ja, wis alles'}
                      </button>
                      <button
                        type="button"
                        disabled={isClearingAllIdeas}
                        onClick={() => setConfirmClearAllIdeas(false)}
                        className="px-2 py-0.5 rounded bg-[#242824] hover:bg-[#333] text-[#D5CDC0] text-[10px] cursor-pointer"
                      >
                        Annuleer
                      </button>
                    </div>
                  ))}
              </div>
            </div>

            {/* Row 3: BEHEERDER TOGGLE VOOR WONINGBOUWPROJECTEN MODULE (AFBEELDING 2) */}
            <div className="pt-3 border-t border-[#2F3B2F] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#171E17] -mx-4 -mb-4 p-4 rounded-b-2xl">
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-[#2D5A3D]/40 text-[#4ADE80] border border-[#4ADE80]/30 shrink-0">
                  <Building2 className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white text-sm">
                      Module Woningbouwprojecten
                    </span>
                    {projectsModuleEnabled ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#166534] text-[#DCFCE7] border border-[#22C55E]/30 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                        INGESCHAKELD VOOR PUBLIEK
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#333] text-[#A8A29E] border border-[#444]">
                        UITGESCHAKELD (VERBORGEN)
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#8C7B6B] mt-0.5 max-w-xl">
                    Als beheerder bepaal je of de officiële woningbouwprojecten (kaartlaag 2, plancapaciteit Gemeente Dronten) zichtbaar zijn op de interactieve kaart.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const result = await store.toggleProjectsModule();
                    if (result.ok) {
                      showMapNotice(
                        result.enabled
                          ? '✓ Module Woningbouwprojecten is nu INGESCHAKELD en opgeslagen in Firebase!'
                          : 'Module Woningbouwprojecten is nu UITGESCHAKELD en opgeslagen in Firebase.',
                        'success'
                      );
                    } else {
                      showMapNotice(
                        result.error || 'Opslaan van module-instelling in Firebase is mislukt.',
                        'error'
                      );
                    }
                  }}
                  className={`px-4 py-2 rounded-xl font-semibold text-xs transition-all flex items-center gap-2 shadow-md cursor-pointer ${
                    projectsModuleEnabled
                      ? 'bg-[#E11D48] hover:bg-[#BE123C] text-white'
                      : 'bg-[#22C55E] hover:bg-[#16A34A] text-[#111411]'
                  }`}
                >
                  {projectsModuleEnabled ? (
                    <>
                      <ToggleRight className="w-4 h-4" />
                      <span>Module Uitschakelen</span>
                    </>
                  ) : (
                    <>
                      <ToggleLeft className="w-4 h-4" />
                      <span>Module Nu Aanzetten</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Row 4: BEHEERDER OPTIE VOOR PLANGEBIED AANPASSEN & GIS BEWERKING */}
            <div className="pt-3 border-t border-[#2F3B2F] flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#1A251B] -mx-4 -mb-4 p-4 rounded-b-2xl">
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-xl bg-[#2D5A3D] text-[#4ADE80] border border-[#4ADE80]/40 shrink-0">
                  <Edit3 className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white text-sm">
                      Plangebied Aanpassen &amp; Begrenzing Bewerken
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#14331C] text-[#85E39C] border border-[#4ADE80]/30">
                      {currentAreaHa} hectare • {activePlangebiedCoords.length} hoekpunten
                    </span>
                    {isPlangebiedEditMode && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E11D48] text-white animate-pulse">
                        BEWERKINGSMODUS ACTIEF
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#A69B8D] mt-0.5 max-w-2xl">
                    {isPlangebiedEditMode
                      ? 'Klik op de kaart om nieuwe hoekpunten toe te voegen of versleep de genummerde punten (1 t/m ' + activePlangebiedCoords.length + ') direct op de kaart om de plangebiedcontour te verleggen.'
                      : 'Pas de officiële contour van de locatie aan (Rietweg 3, rotonde N309 in Dronten). Alle oppervlakteberekeningen en GIS-exports worden direct real-time bijgewerkt.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!isPlangebiedEditMode ? (
                  <>
                    <button
                      type="button"
                      onClick={handleStartPlangebiedEdit}
                      className="px-3.5 py-2 rounded-xl font-bold text-xs bg-[#4ADE80] hover:bg-[#22C55E] text-[#111411] transition-all flex items-center gap-1.5 shadow-md"
                      title="Start interactief bewerken van de plangebiedcontour op de kaart"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Plangebied bewerken ({currentAreaHa} ha)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadPlangebiedGeoJSON}
                      className="px-3 py-2 rounded-xl text-xs bg-[#243325] hover:bg-[#2F4230] text-[#D5CDC0] hover:text-white border border-[#3A4D3B] transition-colors flex items-center gap-1.5"
                      title="Download actueel plangebied als GeoJSON GIS-bestand"
                    >
                      <Download className="w-3.5 h-3.5 text-[#4ADE80]" />
                      <span>Download GeoJSON</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleUndoPlangebiedPoint}
                      className="px-2.5 py-1.5 rounded-lg text-xs bg-[#242A24] text-[#D5CDC0] hover:text-white hover:bg-[#303830] border border-[#3A4D3B] transition-colors flex items-center gap-1"
                      title="Verwijder laatst toegevoegde hoekpunt"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>Punt ongedaan maken</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetPlangebiedDefault}
                      className="px-2.5 py-1.5 rounded-lg text-xs bg-[#242A24] text-[#D5CDC0] hover:text-white hover:bg-[#303830] border border-[#3A4D3B] transition-colors flex items-center gap-1"
                      title="Herstel naar standaard contouren Rietweg 3 (rotonde N309)"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Standaard</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCancelPlangebiedEdit}
                      className="px-3 py-1.5 rounded-lg text-xs bg-[#2E1D21] text-[#FCA5A5] hover:bg-[#471E27] border border-[#7F1D1D] transition-colors flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Annuleren</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSavingPlangebied}
                      onClick={handleSavePlangebiedEdit}
                      className="px-4 py-2 rounded-xl font-bold text-xs bg-[#22C55E] hover:bg-[#16A34A] text-[#111411] transition-all flex items-center gap-1.5 shadow-lg disabled:opacity-60 cursor-pointer"
                    >
                      <Check className="w-4 h-4 text-[#111411]" />
                      <span>{isSavingPlangebied ? 'Opslaan...' : `Opslaan (${currentAreaHa} ha)`}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* KAARTLAGEN KEUZEBALK */}
        <div className="mb-4 p-3 rounded-2xl bg-[#202720] border border-[#303D31] flex flex-wrap items-center justify-between gap-3 text-xs shadow-lg animate-fadeIn">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[#8C7B6B] font-mono-subtle flex items-center gap-1.5 mr-1 text-xs">
              <Layers className="w-4 h-4 text-[#4ADE80]" /> Kaartlagen:
            </span>

            <button
              type="button"
              onClick={() => {
                const next = !showIdeasLayer;
                setShowIdeasLayer(next);
                showIdeasLayerRef.current = next;
                if (mapInstanceRef.current) {
                  renderMarkers(mapInstanceRef.current);
                }
              }}
              className={`px-3.5 py-2 rounded-xl font-medium transition-all flex items-center gap-2 ${
                showIdeasLayer
                  ? 'bg-[#2E4733] text-[#DCFCE7] shadow-xs border border-[#4ADE80]/40'
                  : 'bg-[#1A1D1A] text-[#8C7B6B] border border-[#333] hover:text-[#D5CDC0]'
              }`}
            >
              <span>💡</span>
              <span>Ideeën van buren ({displayIdeasCount})</span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  showIdeasLayer ? 'bg-[#1A2E20] text-[#4ADE80]' : 'bg-[#2A2E2A] text-[#8C7B6B]'
                }`}
              >
                {showIdeasLayer ? 'Aan' : 'Uit'}
              </span>
            </button>

            {projectsModuleEnabled && (
              <button
                type="button"
                onClick={() => {
                  const next = !showProjectsLayer;
                  setShowProjectsLayer(next);
                  showProjectsLayerRef.current = next;
                  if (mapInstanceRef.current) {
                    renderProjectMarkers(mapInstanceRef.current);
                  }
                  if (next) {
                    setNotificationMsg(`✓ De ${WONINGBOUW_PROJECTEN.length} bouwprojecten in gemeente Dronten staan nu op de kaart!`);
                    setTimeout(() => setNotificationMsg(null), 4000);
                    handleCenterAllProjects();
                  }
                }}
                className={`px-3.5 py-2 rounded-xl font-semibold transition-all flex items-center gap-2 ${
                  showProjectsLayer
                    ? 'bg-[#1E3A5F] text-[#BAE6FD] shadow-xs border border-[#38BDF8]/40'
                    : 'bg-[#1A1D1A] text-[#8C7B6B] border border-[#333] hover:text-[#D5CDC0]'
                }`}
              >
                <span>🏠</span>
                <span>Bouwprojecten in de gemeente ({filteredProjects.length})</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    showProjectsLayer ? 'bg-[#132842] text-[#38BDF8]' : 'bg-[#2A2E2A] text-[#8C7B6B]'
                  }`}
                >
                  {showProjectsLayer ? 'Aan' : 'Uit'}
                </span>
              </button>
            )}
          </div>

          {projectsModuleEnabled && showProjectsLayer && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCenterDronten}
                className="px-3 py-1.5 rounded-lg bg-[#242824] hover:bg-[#2C332C] text-xs text-[#A3D9AE] border border-[#3A403A] transition-colors flex items-center gap-1.5 font-medium"
              >
                <span>📍</span>
                <span>Naar Rietweg 3</span>
              </button>
              <button
                type="button"
                onClick={handleCenterAllProjects}
                className="px-3 py-1.5 rounded-lg bg-[#192E47] hover:bg-[#233C5B] text-xs text-[#7DD3FC] border border-[#38BDF8]/40 transition-colors flex items-center gap-1.5 font-semibold shadow-xs"
              >
                <span>🏠</span>
                <span>Bekijk alle {WONINGBOUW_PROJECTEN.length} bouwprojecten</span>
              </button>
            </div>
          )}
        </div>

        {/* Filter bar voor ideeën */}
        {showIdeasLayer && (
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-4 text-xs font-medium no-scrollbar">
            <span className="text-[#8C7B6B] flex items-center gap-1 shrink-0 font-mono-subtle">
              <Filter className="w-3.5 h-3.5" /> Kies onderwerp:
          </span>
          <button
            onClick={() => setSelectedCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-full shrink-0 transition-colors ${
              selectedCategoryFilter === 'all'
                ? 'bg-[#FBF9F5] text-[#1A1D1A]'
                : 'bg-[#2A2E2A] text-[#D5CDC0] hover:bg-[#333]'
            }`}
          >
            Alle ({displayIdeasCount})
          </button>
          {CATEGORIES.map((cat) => {
            const activePool =
              isSystemAdmin && showPendingIdeas
                ? allIdeas
                : allIdeas.filter(
                    (i) => i.status === 'approved' || (i.status === 'pending' && ownIdeaIds.includes(i.id))
                  );
            const count = activePool.filter((i) => i.category === cat.id).length;
            const active = selectedCategoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategoryFilter(cat.id)}
                className={`px-3 py-1.5 rounded-full shrink-0 transition-colors flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#3D5A45] text-white font-semibold'
                    : 'bg-[#242824] text-[#D5CDC0] hover:bg-[#2F352F]'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
                <span className="text-[10px] text-[#8C7B6B]">({count})</span>
              </button>
            );
          })}
        </div>
      )}

        {/* Notice bar when pin placement active */}
        {isPlacingPin && (
          <div className="mb-4 p-3 bg-[#E11D48]/20 border border-[#E11D48]/40 rounded-xl text-xs sm:text-sm text-[#FBF9F5] flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#E11D48] animate-bounce" />
              <span>
                <strong>Stap 1:</strong> Klik ergens op de kaart waar jouw idee of aandachtspunt over gaat.
              </span>
            </div>
            <button
              onClick={() => setIsPlacingPin(false)}
              className="p-1 hover:bg-[#E11D48]/30 rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Map Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Map canvas */}
          <div className={`transition-all duration-300 ${placedCoord ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
            <div className="relative rounded-2xl overflow-hidden border border-[#3A403A] bg-[#242824] shadow-2xl">
              <div
                ref={mapContainerRef}
                className="w-full h-[520px] md:h-[600px] z-0"
                id="leaflet-participation-map"
              />

              {/* Toast Notification Banner on Map */}
              {notificationMsg && (
                <div
                  className={`absolute top-4 left-1/2 -translate-x-1/2 z-30 backdrop-blur-md px-4 py-2 rounded-xl text-xs flex items-center gap-2 shadow-2xl animate-fadeIn max-w-[90%] border ${
                    notificationType === 'error'
                      ? 'bg-[#3A1E1E]/95 border-[#7F1D1D] text-[#FCA5A5]'
                      : 'bg-[#1F2C21]/95 border-[#3D5A45] text-[#D5F5DC]'
                  }`}
                >
                  {notificationType === 'error' ? (
                    <AlertTriangle className="w-4 h-4 text-[#F87171] shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
                  )}
                  <span className="font-medium">{notificationMsg}</span>
                </div>
              )}

              {/* Top Left: Basemap Switcher */}
              <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
                <div className="bg-[#1A1D1A]/90 backdrop-blur-md p-1.5 rounded-xl text-xs text-[#FBF9F5] shadow-lg flex items-center gap-1 border border-[#2D332E]">
                  <button
                    type="button"
                    onClick={() => setBaseMap('osm')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                      baseMap === 'osm'
                        ? 'bg-[#3D5A45] text-white shadow-xs'
                        : 'text-[#D5CDC0] hover:text-white hover:bg-[#2A2E2A]'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5" />
                    <span>Stratenkaart</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBaseMap('satellite')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                      baseMap === 'satellite'
                        ? 'bg-[#3D5A45] text-white shadow-xs'
                        : 'text-[#D5CDC0] hover:text-white hover:bg-[#2A2E2A]'
                    }`}
                  >
                    <Satellite className="w-3.5 h-3.5" />
                    <span>Luchtfoto</span>
                  </button>
                </div>
              </div>

              {/* Top Right: Zoom, Centralize & Fit Controls */}
              <div className="absolute top-4 right-4 z-10 flex flex-col gap-1.5 bg-[#1A1D1A]/90 backdrop-blur-md p-1.5 rounded-xl border border-[#2D332E] shadow-md">
                <button
                  type="button"
                  onClick={() => handleZoom(1)}
                  className="p-2 text-[#D5CDC0] hover:text-white hover:bg-[#2A2E2A] rounded-lg transition-colors"
                  title="Inzoomen (vouwt gebundelde ideeën uit)"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleZoom(-1)}
                  className="p-2 text-[#D5CDC0] hover:text-white hover:bg-[#2A2E2A] rounded-lg transition-colors"
                  title="Uitzoomen (bundelt nabijgelegen ideeën)"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCenterAllIdeas}
                  className="p-2 text-[#D5CDC0] hover:text-white hover:bg-[#2A2E2A] rounded-lg transition-colors border-t border-[#333]"
                  title="Centreren op alle ideeën"
                >
                  <Crosshair className="w-4 h-4 text-[#85A38C]" />
                </button>
                <button
                  type="button"
                  onClick={handleCenterPlangebied}
                  className="p-2 text-[#D5CDC0] hover:text-white hover:bg-[#2A2E2A] rounded-lg transition-colors"
                  title="Standaard centrering / Plangebied"
                >
                  <Compass className="w-4 h-4" />
                </button>
              </div>

              {/* Map Status Legenda Overlay (Afbeelding 2) */}
              {projectsModuleEnabled && showProjectsLayer && (
                <div className="absolute bottom-12 left-3 z-10 bg-[#161916]/95 backdrop-blur-md p-3 rounded-xl border border-[#333] shadow-xl text-xs space-y-1.5 animate-fadeIn max-w-[210px]">
                  <div className="font-bold text-[#FBF9F5] text-[10px] uppercase tracking-wider font-mono-subtle mb-1.5 flex items-center justify-between border-b border-[#333] pb-1">
                    <span className="flex items-center gap-1.5 text-[#38BDF8]">
                      <span>🏠</span>
                      <span>Projecten (Huisje)</span>
                    </span>
                    <span className="text-[#85A38C] text-[9px]">({filteredProjects.length})</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#00BA7C] shrink-0" />
                    <span className="text-[#D5CDC0]">In aanbouw</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0084D1] shrink-0" />
                    <span className="text-[#D5CDC0]">Verkoop gestart</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6] shrink-0" />
                    <span className="text-[#D5CDC0]">In voorbereiding</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D88935] shrink-0" />
                    <span className="text-[#D5CDC0]">In verkenning</span>
                  </div>
                </div>
              )}

              {/* Bottom Info Bar */}
              <div className="absolute bottom-3 left-3 right-3 sm:right-auto z-10 bg-[#1A1D1A]/90 backdrop-blur-md px-3.5 py-2 rounded-xl text-[11px] text-[#D5CDC0] border border-[#333] flex items-center gap-2.5 shadow-md flex-wrap">
                <span className="w-2.5 h-2.5 rounded-full bg-[#4ADE80] shrink-0" />
                <span>
                  Locatie Rietweg 3 (rotonde N309): <strong>{currentAreaHa} hectare</strong> • {displayIdeasCount} ideeën
                  {projectsModuleEnabled && showProjectsLayer && (
                    <span className="text-[#85A38C]"> • {filteredProjects.length} woningbouwprojecten</span>
                  )}
                </span>
                {isSystemAdmin && !isPlangebiedEditMode && (
                  <button
                    type="button"
                    onClick={handleStartPlangebiedEdit}
                    className="ml-auto px-2.5 py-1 rounded-lg bg-[#2D5A3D] hover:bg-[#386E4A] text-white text-[10px] font-bold transition-all flex items-center gap-1 border border-[#4ADE80]/30 shadow-xs cursor-pointer"
                    title="Pas de contour van het plangebied aan op de kaart"
                  >
                    <Edit3 className="w-3 h-3 text-[#4ADE80]" />
                    <span>Plangebied aanpassen</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Submission Modal Form (Opens when point placed) */}
          {placedCoord && (
            <div className="lg:col-span-5 bg-[#242824] border border-[#3A403A] rounded-2xl p-6 sm:p-8 shadow-2xl animate-fadeIn relative">
              <button
                onClick={() => setPlacedCoord(null)}
                className="absolute top-4 right-4 p-1 text-[#8C7B6B] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              {!submitSuccess ? (
                <form
                  name="kaart-idee"
                  method="POST"
                  data-netlify="true"
                  data-netlify-honeypot="bot-field"
                  onSubmit={handleFormSubmit}
                  className="space-y-4"
                >
                  <input type="hidden" name="form-name" value="kaart-idee" />
                  <input type="hidden" name="categorie" value={formCategory} />
                  <input type="hidden" name="lat" value={placedCoord ? placedCoord.lat.toFixed(5) : ''} />
                  <input type="hidden" name="lng" value={placedCoord ? placedCoord.lng.toFixed(5) : ''} />
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-mono-subtle text-[#85A38C]">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Plek op de kaart gekozen</span>
                  </div>

                  <h3 className="text-xl font-light text-[#FBF9F5]">
                    Vertel ons jouw idee voor deze plek
                  </h3>

                  {/* Category Picker */}
                  <div>
                    <label className="block text-xs font-mono-subtle text-[#D5CDC0] uppercase mb-1.5">
                      Waar gaat het over? *
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {CATEGORIES.map((cat) => (
                        <button
                          type="button"
                          key={cat.id}
                          onClick={() => setFormCategory(cat.id)}
                          className={`p-2 rounded-lg text-left text-xs transition-all flex flex-col items-start gap-1 border ${
                            formCategory === cat.id
                              ? 'bg-[#3D5A45] border-[#85A38C] text-white shadow-xs'
                              : 'bg-[#1A1D1A] border-[#333] text-[#D5CDC0] hover:border-[#555]'
                          }`}
                        >
                          <span className="text-base">{cat.icon}</span>
                          <span className="font-medium truncate w-full">{cat.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Title */}
                  <div>
                    <label className="block text-xs font-mono-subtle text-[#D5CDC0] uppercase mb-1">
                      Korte titel *
                    </label>
                    <input
                      type="text"
                      name="titel"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="Bijv. Veilige oversteek voor fietsers"
                      maxLength={120}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#1A1D1A] border border-[#3A403A] text-sm text-[#FBF9F5] focus:outline-none focus:border-[#85A38C]"
                    />
                  </div>

                  {/* Text / Description */}
                  <div>
                    <label className="block text-xs font-mono-subtle text-[#D5CDC0] uppercase mb-1">
                      Leg kort uit *
                    </label>
                    <textarea
                      name="beschrijving"
                      required
                      rows={3}
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      placeholder="Schrijf hier in je eigen woorden wat je wenst of waar we op moeten letten..."
                      maxLength={1000}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#1A1D1A] border border-[#3A403A] text-sm text-[#FBF9F5] focus:outline-none focus:border-[#85A38C]"
                    />
                  </div>

                  {/* Optional Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-mono-subtle text-[#8C7B6B] uppercase mb-1">
                        Naam (hoeft niet)
                      </label>
                      <input
                        type="text"
                        name="naam"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="Bijv. Buurtbewoner"
                        className="w-full px-3 py-2 rounded-lg bg-[#1A1D1A] border border-[#3A403A] text-xs text-[#FBF9F5]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-mono-subtle text-[#8C7B6B] uppercase mb-1">
                        E-mailadres (hoeft niet)
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="Alleen als je bericht wilt"
                        className="w-full px-3 py-2 rounded-lg bg-[#1A1D1A] border border-[#3A403A] text-xs text-[#FBF9F5]"
                      />
                    </div>
                  </div>

                  {/* Privacy & Moderation Notice */}
                  <div className="flex items-start gap-2 p-2.5 rounded-lg bg-[#1A1D1A] text-[11px] text-[#8C7B6B] border border-[#333]">
                    <Lock className="w-3.5 h-3.5 text-[#85A38C] shrink-0 mt-0.5" />
                    <span>
                      <strong>Anoniem &amp; direct op de kaart:</strong> Je e-mailadres blijft altijd geheim. Jouw idee wordt direct opgeslagen en staat meteen zichtbaar op de kaart.
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || !formTitle || !formDescription}
                    className="w-full py-3 rounded-xl bg-[#3D5A45] hover:bg-[#2F4535] text-white text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSubmitting ? 'Opslaan...' : 'Zet mijn idee op de kaart'}</span>
                  </button>
                </form>
              ) : (
                <div className="text-center py-8 space-y-4">
                  <CheckCircle2 className="w-12 h-12 text-[#85A38C] mx-auto" />
                  <h4 className="text-xl font-light text-[#FBF9F5]">
                    Bedankt voor je idee!
                  </h4>
                  <p className="text-xs text-[#D5CDC0] leading-relaxed max-w-sm mx-auto">
                    Jouw idee is direct opgeslagen en staat nu voor iedereen zichtbaar op de kaart.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* =========================================================================
            WONINGBOUWPROJECTEN MODULE MET FILTERS & CARDS
        ========================================================================= */}
        {projectsModuleEnabled && showProjectsLayer && (
          <div className="mt-14 pt-10 border-t border-[#2C332C] space-y-6 animate-fadeIn">
            {/* Section Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-mono-subtle text-[#4ADE80] mb-1">
                  <Building2 className="w-4 h-4" />
                  <span>Overzicht • Bouwprojecten in de gemeente</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-light text-[#FBF9F5] tracking-tight">
                  Waar wordt al gebouwd in gemeente Dronten?
                </h3>
                <p className="text-xs sm:text-sm text-[#D5CDC0] font-light mt-1 max-w-3xl">
                  Hier zie je alle lopende woningbouwprojecten in Dronten, Biddinghuizen, Swifterbant en Ketelhaven. Klik op een project om er direct naartoe te zoomen op de kaart hierboven.
                </p>
              </div>

              <div className="text-xs text-[#8C7B6B] font-mono-subtle bg-[#242824] px-3.5 py-2 rounded-xl border border-[#3A403A] shrink-0 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#4ADE80]" />
                <span>{filteredProjects.length} van {WONINGBOUW_PROJECTEN.length} projecten getoond</span>
              </div>
            </div>

            {/* Filters Bar */}
            <div className="bg-[#242824] rounded-2xl p-4 border border-[#3A403A] shadow-md flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                {/* Kern Filter */}
                <div className="flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span className="text-xs font-semibold text-[#D5CDC0]">Kern:</span>
                  <select
                    value={selectedProjectKern}
                    onChange={(e) => setSelectedProjectKern(e.target.value)}
                    className="text-xs bg-[#1A1D1A] border border-[#3A403A] rounded-lg px-2.5 py-1.5 font-medium text-[#FBF9F5] focus:outline-none focus:border-[#4ADE80]"
                  >
                    <option value="Alle kernen">Alle kernen ({WONINGBOUW_PROJECTEN.length})</option>
                    <option value="Dronten">Dronten (5)</option>
                    <option value="Biddinghuizen">Biddinghuizen (1)</option>
                    <option value="Swifterbant">Swifterbant (1)</option>
                    <option value="Ketelhaven">Ketelhaven (1)</option>
                  </select>
                </div>

                {/* Status Filter */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#D5CDC0]">Status:</span>
                  <select
                    value={selectedProjectStatus}
                    onChange={(e) => setSelectedProjectStatus(e.target.value)}
                    className="text-xs bg-[#1A1D1A] border border-[#3A403A] rounded-lg px-2.5 py-1.5 font-medium text-[#FBF9F5] focus:outline-none focus:border-[#4ADE80]"
                  >
                    <option value="Alle statussen">Alle statussen</option>
                    <option value="In aanbouw">In aanbouw</option>
                    <option value="Verkoop gestart">Verkoop gestart</option>
                    <option value="In voorbereiding">In voorbereiding</option>
                    <option value="In verkenning">In verkenning</option>
                  </select>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-[#8C7B6B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Zoek project of ontwikkelaar..."
                  value={projectSearchQuery}
                  onChange={(e) => setProjectSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#1A1D1A] border border-[#3A403A] rounded-lg text-[#FBF9F5] placeholder-[#8C7B6B] focus:outline-none focus:border-[#4ADE80]"
                />
              </div>
            </div>

            {/* Project Cards Grid (Afbeelding 2) */}
            {filteredProjects.length === 0 ? (
              <div className="bg-[#242824] rounded-2xl p-8 text-center text-xs text-[#8C7B6B] border border-[#3A403A]">
                Geen woningbouwprojecten gevonden die aan de filters voldoen.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredProjects.map((prj) => {
                  const isSelected = selectedProject?.id === prj.id;
                  const statusInfo =
                    PROJECT_STATUS_BADGES[prj.status] || PROJECT_STATUS_BADGES['In verkenning'];

                  return (
                    <div
                      key={prj.id}
                      onClick={() => handleSelectProjectCard(prj)}
                      className={`bg-[#242824] rounded-2xl p-5 border transition-all cursor-pointer shadow-md flex flex-col justify-between ${
                        isSelected
                          ? 'border-[#4ADE80] ring-2 ring-[#4ADE80]/30 bg-[#2A332B]'
                          : 'border-[#3A403A] hover:border-[#4E7555] hover:bg-[#282E28]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-mono-subtle text-[#85A38C] uppercase font-bold tracking-wide flex items-center gap-1.5">
                            <span>🏠</span>
                            <span>{prj.kern}</span>
                          </span>
                          <span
                            className="text-[10px] font-bold px-2.5 py-0.5 rounded-full"
                            style={{
                              backgroundColor: statusInfo.bg,
                              color: statusInfo.text,
                            }}
                          >
                            {prj.status}
                          </span>
                        </div>

                        <h4 className="text-base font-semibold text-[#FBF9F5] mb-1 leading-snug">
                          {prj.naam}
                        </h4>

                        <div className="flex items-center gap-1.5 text-xs text-[#8C7B6B] mb-2.5">
                          <MapPin className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                          <span>{prj.locatie}</span>
                        </div>

                        <p className="text-xs text-[#D5CDC0] line-clamp-3 mb-4 leading-relaxed font-light">
                          {prj.omschrijving}
                        </p>
                      </div>

                      <div className="space-y-3 pt-3 border-t border-[#333]">
                        <div className="flex items-center justify-between text-xs">
                          <div>
                            <span className="text-[#8C7B6B]">Aantal: </span>
                            <strong className="text-[#4ADE80]">{prj.aantalWoningen} woningen</strong>
                          </div>
                          <span className="text-[11px] text-[#A3D9AE] font-mono-subtle">
                            {prj.capaciteitType}
                          </span>
                        </div>

                        <div className="text-[11px] text-[#8C7B6B] truncate">
                          Ontwikkelaar: <span className="text-[#D5CDC0]">{prj.ontwikkelaar}</span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {prj.doelgroepen.map((d, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] bg-[#1A1D1A] text-[#85A38C] px-2 py-0.5 rounded-md border border-[#3A403A]"
                            >
                              {d}
                            </span>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectProjectCard(prj);
                          }}
                          className="w-full mt-2 py-2 rounded-xl bg-[#2D4532] hover:bg-[#38593E] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 border border-[#4ADE80]/30 shadow-xs"
                        >
                          <MapPin className="w-3.5 h-3.5 text-[#4ADE80]" />
                          <span>Toon op interactieve kaart</span>
                          <ExternalLink className="w-3 h-3 text-[#A3D9AE] ml-1" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* MODAL VOOR BEHEERDER INLOGGEN (WANNEER NOG NIET INGELOGD) */}
        {showAdminLoginModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
            <div className="bg-[#1C201C] border border-[#3A4D3B] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#2C382C] pb-3">
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <Shield className="w-5 h-5 text-[#4ADE80]" />
                  <span>Systeembeheer: Module Toegang</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdminLoginModal(false)}
                  className="p-1 text-[#8C7B6B] hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-[#D5CDC0]">
                Inloggen als beheerder is uitsluitend mogelijk met een geautoriseerd Google-account.
              </p>

              <div className="space-y-3">
                {adminPinError && (
                  <p className="text-[11px] text-[#FCA5A5] bg-[#3A1E1E] border border-[#7F1D1D] rounded-xl p-2.5">
                    {adminPinError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    setAdminPinError('');
                    const result = await store.loginAdminWithGoogle();
                    if (result.ok) {
                      setShowAdminLoginModal(false);
                      setNotificationMsg(`Ingelogd als beheerder (${result.user?.email || 'Google-account'}).`);
                      setTimeout(() => setNotificationMsg(null), 4000);
                    } else {
                      setAdminPinError(result.error || 'Inloggen met Google is mislukt.');
                    }
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-[#F5F2EA] text-[#1A1D1A] text-xs font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
                    <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"/>
                    <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"/>
                    <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
                  </svg>
                  <span>Inloggen met Google-account</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  </div>
  );
};
