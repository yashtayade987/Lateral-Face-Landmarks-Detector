import React, { useRef, useState, useMemo, useCallback, useEffect } from 'react';
import { FacialAnalysis } from '../../types/analysis';
import { LandmarkKey, FacialLandmark } from '../../types/landmark';
import { MeasurementResult } from '../../types/measurement';
import { useAppStore } from '../../store/useAppStore';
import { ViewerToolbar } from './ViewerToolbar';
import { LandmarkLegend } from './LandmarkLegend';
import { aiService } from '../../services/aiService';
import { analysisService } from '../../services/analysisService';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import {
  Edit3,
  Info,
  RotateCcw,
  X,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Move
} from 'lucide-react';
import { cn } from '../../utils/cn';

export interface ProfileCanvasViewerProps {
  analysis: FacialAnalysis;
  className?: string;
  onSelectLandmark?: (key: LandmarkKey) => void;
}

interface ContextMenuState {
  x: number;
  y: number;
  landmark: FacialLandmark;
}

interface HistorySnapshot {
  landmarks: Record<LandmarkKey, FacialLandmark>;
  measurements: MeasurementResult[];
}

// Canonical alias pairs for bidirectional landmark synchronization
const ALIAS_PAIRS: [string, string][] = [
  ['GLA', 'G'],
  ['N', 'N_prime'],
  ['SN', 'Sn'],
  ['POG', 'Pog_prime'],
  ['POG', 'Pog'],
  ['Pog', 'Pog_prime'],
  ['CM', 'Cm'],
  ['CM', 'C1'],
  ['C1', 'Cm'],
  ['ULA', 'Ls'],
  ['LLA', 'Li'],
  ['NT', 'Prn'],
  ['NT', 'Pn'],
  ['Pn', 'Prn'],
  ['ME', 'Me_prime'],
  ['ME', 'Me1'],
  ['Me1', 'Me_prime'],
  ['NTP', 'C'],
  ['NTP', 'Me2'],
  ['Me2', 'C'],
  ['sls', 'A_prime'],
  ['ils', 'B_prime'],
];

const ROBOFLOW_KEYS = new Set<string>([
  'G', 'N', 'Dor1', 'Dor2', 'Pn', 'C1', 'Sn', 'sls', 'Ls', 'Li', 'ils', 'Pog', 'Me1', 'Me2'
]);

const CANONICAL_KEYS = new Set<string>([
  'GLA', 'N', 'SN', 'POG', 'ME', 'CM', 'ULA', 'LLA', 'NT', 'NTP'
]);

// Mathematical vector angle calculation
function calculateAngleDegrees(
  p1: { x: number; y: number },
  vertex: { x: number; y: number },
  p2: { x: number; y: number }
): number {
  const v1x = p1.x - vertex.x;
  const v1y = p1.y - vertex.y;
  const v2x = p2.x - vertex.x;
  const v2y = p2.y - vertex.y;

  const dot = v1x * v2x + v1y * v2y;
  const mag1 = Math.sqrt(v1x * v1x + v1y * v1y);
  const mag2 = Math.sqrt(v2x * v2x + v2y * v2y);

  if (mag1 === 0 || mag2 === 0) return 0;
  const cosAngle = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
  return Number((Math.acos(cosAngle) * (180 / Math.PI)).toFixed(1));
}

export const ProfileCanvasViewer: React.FC<ProfileCanvasViewerProps> = ({
  analysis,
  className,
  onSelectLandmark
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Pan / Canvas Drag & 2-Finger Pinch State
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isPinching, setIsPinching] = useState(false);
  const isPinchingRef = useRef(false);
  const ignoreTouchPanRef = useRef(false);
  const pinchStateRef = useRef<{
    startDist: number;
    startZoom: number;
    startPanX: number;
    startPanY: number;
    focalU: number;
    focalV: number;
  } | null>(null);

  // Landmark Drag State
  const [draggingLandmarkKey, setDraggingLandmarkKey] = useState<LandmarkKey | null>(null);
  const [isTouchDragging, setIsTouchDragging] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState<FacialLandmark | null>(null);

  // Right-Click Context Menu & Info Modal State
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [infoModalLandmark, setInfoModalLandmark] = useState<FacialLandmark | null>(null);
  const [editingInstruction, setEditingInstruction] = useState<string | null>(null);

  // History Stacks for Undo / Redo
  const [undoStack, setUndoStack] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);

  const {
    currentAnalysis,
    setCurrentAnalysis,
    viewerSettings,
    selectedMeasurementId,
    setZoom,
    setPan,
    selectedLandmarkKey,
    setSelectedLandmarkKey,
    toggleShowOnlySelectedMarkers
  } = useAppStore();

  const zoomRef = useRef(viewerSettings.zoom);
  const panRef = useRef(viewerSettings.pan);
  const showLandmarksRef = useRef(viewerSettings.showLandmarks);
  zoomRef.current = viewerSettings.zoom;
  panRef.current = viewerSettings.pan;
  showLandmarksRef.current = viewerSettings.showLandmarks;

  const touchDraggingKeyRef = useRef<LandmarkKey | null>(null);
  const touchDragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const touchPanRef = useRef<{ startX: number; startY: number } | null>(null);

  const activeAnalysis = currentAnalysis && currentAnalysis.id === analysis.id ? currentAnalysis : analysis;
  const width = activeAnalysis.imageDimensions?.width || 800;
  const height = activeAnalysis.imageDimensions?.height || 1000;
  const isApproved = Boolean(
    activeAnalysis.isApproved ||
    (activeAnalysis.status === 'completed' &&
      activeAnalysis.measurements &&
      activeAnalysis.measurements.length > 0)
  );

  // Active measurement object (only active on Result view after approval)
  const activeMeasurement = useMemo(() => {
    if (!isApproved || !selectedMeasurementId) return null;
    return activeAnalysis.measurements.find((m) => m.id === selectedMeasurementId) || null;
  }, [isApproved, activeAnalysis.measurements, selectedMeasurementId]);

  // Set of active landmark keys for the currently selected measurement
  const activeLandmarkKeys = useMemo(() => {
    if (!activeMeasurement) return new Set<LandmarkKey>();
    const keys = new Set<LandmarkKey>(activeMeasurement.anatomicalLandmarks);
    // Expand aliases
    for (const [canon, alias] of ALIAS_PAIRS) {
      if (keys.has(canon as LandmarkKey)) keys.add(alias as LandmarkKey);
      if (keys.has(alias as LandmarkKey)) keys.add(canon as LandmarkKey);
    }
    return keys;
  }, [activeMeasurement]);

  // Filtered landmarks:
  // - Before approval (Step 1): show ALL detected landmark markers cleanly
  // - After approval (Result): support filtering to active measurement if Selected Measure Only is enabled
  const displayedLandmarks = useMemo(() => {
    const all = Object.values(activeAnalysis.landmarks || {});
    const hasRoboflow = all.some((lm) => ROBOFLOW_KEYS.has(lm.id) && lm.id !== 'N');
    const hasCanonical = all.some((lm) => CANONICAL_KEYS.has(lm.id));
    const targetSet = hasRoboflow
      ? all.filter((lm) => ROBOFLOW_KEYS.has(lm.id))
      : hasCanonical
        ? all.filter((lm) => CANONICAL_KEYS.has(lm.id))
        : all;

    if (isApproved && viewerSettings.showOnlySelectedMarkers && activeMeasurement) {
      return targetSet.filter((lm) => activeLandmarkKeys.has(lm.id));
    }
    return targetSet;
  }, [isApproved, activeAnalysis.landmarks, viewerSettings.showOnlySelectedMarkers, activeMeasurement, activeLandmarkKeys]);

  // Filtered contours
  const displayedContours = useMemo(() => {
    const allContours = Object.values(activeAnalysis.contourPaths || {});
    if (viewerSettings.showOnlySelectedMarkers && activeMeasurement) {
      return allContours.filter(
        (cp) => cp.id === activeMeasurement.id || cp.id === activeMeasurement.contourId
      );
    }
    return allContours;
  }, [activeAnalysis.contourPaths, viewerSettings.showOnlySelectedMarkers, activeMeasurement]);

  // Check if any landmark is manually corrected
  const isAnyManuallyCorrected = useMemo(() => {
    return Object.values(activeAnalysis.landmarks || {}).some((l) => l.isManuallyCorrected);
  }, [activeAnalysis.landmarks]);

  // Convert normalized coordinate to pixel coordinate in the SVG coordinate space with bidirectional alias resolution
  const getCoords = useCallback(
    (landmarkKey: LandmarkKey): { x: number; y: number } | null => {
      let lm = activeAnalysis.landmarks[landmarkKey];
      if (!lm) {
        for (const [canon, alias] of ALIAS_PAIRS) {
          if (landmarkKey === (canon as LandmarkKey)) {
            lm = activeAnalysis.landmarks[alias as LandmarkKey];
            if (lm) break;
          } else if (landmarkKey === (alias as LandmarkKey)) {
            lm = activeAnalysis.landmarks[canon as LandmarkKey];
            if (lm) break;
          }
        }
      }
      if (!lm) return null;
      return {
        x: lm.x * width,
        y: lm.y * height
      };
    },
    [activeAnalysis.landmarks, width, height]
  );

  // Convert Client viewport coordinates (e.g. mouse or touch) to SVG pixel coordinates [0, width] x [0, height]
  const clientToSvgCoords = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      if (!svgRef.current) return null;
      const svg = svgRef.current;
      const ctm = svg.getScreenCTM();
      if (!ctm) return null;
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const svgPt = pt.matrixTransform(ctm.inverse());
      return {
        x: Math.max(0, Math.min(width, svgPt.x)),
        y: Math.max(0, Math.min(height, svgPt.y))
      };
    },
    [width, height]
  );

  // Recalculate dependent measurements after landmark modification
  const recalculateDependentMeasurements = useCallback(
    (
      currentLandmarks: Record<LandmarkKey, FacialLandmark>,
      baseMeasurements: MeasurementResult[]
    ): MeasurementResult[] => {
      const getPt = (key: LandmarkKey): { x: number; y: number } | null => {
        const lm = currentLandmarks[key];
        if (!lm) return null;
        return { x: lm.x * width, y: lm.y * height };
      };

      // Points for Profile Angle (G - Sn - Pog')
      const g = getPt('G') || getPt('GLA');
      const sn = getPt('Sn') || getPt('SN');
      const pog = getPt('Pog_prime') || getPt('POG');

      // Points for Nasolabial Angle (Cm - Sn - Ls)
      const cm = getPt('Cm') || getPt('CM');
      const ls = getPt('Ls') || getPt('ULA');

      // Points for Nasofrontal Angle (Forehead - N - Dorsum)
      const n = getPt('N_prime') || getPt('N');

      return baseMeasurements.map((m) => {
        const mean = m.referenceData?.mean ?? (m.id === 'profile_angle' ? 168.4 : m.id === 'nasolabial_angle' ? 104.2 : 132.8);
        const stdDev = m.referenceData?.stdDev ?? (m.id === 'profile_angle' ? 5.2 : m.id === 'nasolabial_angle' ? 8.6 : 6.4);

        if (m.id === 'profile_angle' && g && sn && pog) {
          const angleVal = calculateAngleDegrees(g, sn, pog);
          const diff = Number((angleVal - mean).toFixed(1));
          const isDeviated = Math.abs(diff) > stdDev * 1.5;
          return {
            ...m,
            value: angleVal,
            differenceFromNorm: diff,
            status: isDeviated ? 'deviated' : 'within_norm',
            explanation: `Recalculated from corrected coordinates: G(${g.x.toFixed(0)}, ${g.y.toFixed(0)}), Sn(${sn.x.toFixed(0)}, ${sn.y.toFixed(0)}), Pog'(${pog.x.toFixed(0)}, ${pog.y.toFixed(0)}). Norm: 168.4° ± 5.2°.`
          };
        }

        if (m.id === 'nasolabial_angle' && cm && sn && ls) {
          const angleVal = calculateAngleDegrees(cm, sn, ls);
          const diff = Number((angleVal - mean).toFixed(1));
          const isDeviated = Math.abs(diff) > stdDev * 1.5;
          return {
            ...m,
            value: angleVal,
            differenceFromNorm: diff,
            status: isDeviated ? 'deviated' : 'within_norm',
            explanation: `Recalculated from corrected coordinates: Cm(${cm.x.toFixed(0)}, ${cm.y.toFixed(0)}), Sn(${sn.x.toFixed(0)}, ${sn.y.toFixed(0)}), Ls(${ls.x.toFixed(0)}, ${ls.y.toFixed(0)}). Norm: 104.2° ± 8.6°.`
          };
        }

        if (m.id === 'nasofrontal_angle' && g && n) {
          // Tangent calculation approximation using forehead glabella and nasal dorsum
          const dorsumPt = activeAnalysis.contourPaths?.['nasal_dorsum']?.points?.[3]
            ? {
              x: activeAnalysis.contourPaths['nasal_dorsum'].points[3].x * width,
              y: activeAnalysis.contourPaths['nasal_dorsum'].points[3].y * height
            }
            : cm || { x: n.x + 20, y: n.y + 40 };
          const angleVal = calculateAngleDegrees(g, n, dorsumPt);
          const diff = Number((angleVal - mean).toFixed(1));
          return {
            ...m,
            value: angleVal,
            differenceFromNorm: diff,
            status: Math.abs(diff) > stdDev * 1.5 ? 'deviated' : 'within_norm'
          };
        }

        return m;
      });
    },
    [width, height, activeAnalysis.contourPaths]
  );

  // Apply landmark coordinate update
  const applyLandmarkUpdate = useCallback(
    (
      landmarkKey: LandmarkKey,
      newSvgCoords: { x: number; y: number },
      recordHistory: boolean = true
    ) => {
      const normX = Number((newSvgCoords.x / width).toFixed(6));
      const normY = Number((newSvgCoords.y / height).toFixed(6));
      const pixelX = Number(newSvgCoords.x.toFixed(1));
      const pixelY = Number(newSvgCoords.y.toFixed(1));

      // Record snapshot for Undo
      if (recordHistory) {
        setUndoStack((prev) => [
          ...prev,
          {
            landmarks: { ...activeAnalysis.landmarks },
            measurements: [...activeAnalysis.measurements]
          }
        ]);
        setRedoStack([]); // Clear redo stack on new action
      }

      // Clone landmarks map
      const updatedLandmarks: Record<LandmarkKey, FacialLandmark> = {
        ...activeAnalysis.landmarks
      };

      const existing = updatedLandmarks[landmarkKey];
      if (!existing) return;

      const updatedTarget: FacialLandmark = {
        ...existing,
        x: normX,
        y: normY,
        pixelX,
        pixelY,
        isManuallyCorrected: true,
        status: 'corrected'
      };
      updatedLandmarks[landmarkKey] = updatedTarget;

      // Sync across canonical alias pair
      for (const [canon, alias] of ALIAS_PAIRS) {
        if (landmarkKey === canon && updatedLandmarks[alias as LandmarkKey]) {
          updatedLandmarks[alias as LandmarkKey] = {
            ...updatedLandmarks[alias as LandmarkKey],
            x: normX,
            y: normY,
            pixelX,
            pixelY,
            isManuallyCorrected: true,
            status: 'corrected'
          };
        } else if (landmarkKey === alias && updatedLandmarks[canon as LandmarkKey]) {
          updatedLandmarks[canon as LandmarkKey] = {
            ...updatedLandmarks[canon as LandmarkKey],
            x: normX,
            y: normY,
            pixelX,
            pixelY,
            isManuallyCorrected: true,
            status: 'corrected'
          };
        }
      }

      // Recalculate dependent measurements
      const recalculatedMeasurements = recalculateDependentMeasurements(
        updatedLandmarks,
        activeAnalysis.measurements
      );

      const updatedAnalysis: FacialAnalysis = {
        ...activeAnalysis,
        landmarks: updatedLandmarks,
        measurements: recalculatedMeasurements,
        manualCorrectionStatus: true,
        isApproved: false,
        status: 'awaiting_approval'
      };

      setCurrentAnalysis(updatedAnalysis);
      analysisService.saveAnalysis(updatedAnalysis);

      // Async sync with FastAPI backend SQLite audit store
      if (activeAnalysis.id) {
        aiService.patchLandmark(activeAnalysis.id, landmarkKey, {
          x: pixelX,
          y: pixelY,
          editor: 'Clinician (Interactive Drag)',
          notes: `Manually corrected to (${pixelX}, ${pixelY})`
        }).catch((err) => {
          console.warn('Backend patch sync failed (offline or test environment):', err);
        });
      }
    },
    [
      width,
      height,
      activeAnalysis,
      recalculateDependentMeasurements,
      setCurrentAnalysis
    ]
  );

  // Undo Handler
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const lastSnapshot = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, prev.length - 1));

    // Push current state to redo
    setRedoStack((prev) => [
      ...prev,
      {
        landmarks: { ...activeAnalysis.landmarks },
        measurements: [...activeAnalysis.measurements]
      }
    ]);

    const restored: FacialAnalysis = {
      ...activeAnalysis,
      landmarks: lastSnapshot.landmarks,
      measurements: lastSnapshot.measurements
    };
    setCurrentAnalysis(restored);
    analysisService.saveAnalysis(restored);
  }, [undoStack, activeAnalysis, setCurrentAnalysis]);

  // Redo Handler
  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, prev.length - 1));

    // Push current to undo
    setUndoStack((prev) => [
      ...prev,
      {
        landmarks: { ...activeAnalysis.landmarks },
        measurements: [...activeAnalysis.measurements]
      }
    ]);

    const restored: FacialAnalysis = {
      ...activeAnalysis,
      landmarks: nextSnapshot.landmarks,
      measurements: nextSnapshot.measurements
    };
    setCurrentAnalysis(restored);
    analysisService.saveAnalysis(restored);
  }, [redoStack, activeAnalysis, setCurrentAnalysis]);

  // Reset Single Landmark to Gemini
  const handleResetSingleLandmarkToGemini = useCallback(
    (lm: FacialLandmark) => {
      const orig = lm.originalGemini;
      if (!orig) return;

      const targetX = orig.pixelX !== undefined ? orig.pixelX : orig.x * width;
      const targetY = orig.pixelY !== undefined ? orig.pixelY : orig.y * height;

      applyLandmarkUpdate(lm.id, { x: targetX, y: targetY });

      // Unmark manually corrected
      const curr = activeAnalysis.landmarks[lm.id];
      if (curr) {
        curr.isManuallyCorrected = false;
        curr.status = 'detected';
      }
      setContextMenu(null);
    },
    [width, height, applyLandmarkUpdate, activeAnalysis.landmarks]
  );

  // Reset ALL Landmarks to Original Gemini Positions
  const handleResetAllToGemini = useCallback(async () => {
    if (!window.confirm('Reset all landmarks back to original Gemini AI positions?')) {
      return;
    }

    // Save for undo
    setUndoStack((prev) => [
      ...prev,
      {
        landmarks: { ...activeAnalysis.landmarks },
        measurements: [...activeAnalysis.measurements]
      }
    ]);

    const resetLandmarks: Record<LandmarkKey, FacialLandmark> = {
      ...activeAnalysis.landmarks
    };

    for (const [key, lm] of Object.entries(resetLandmarks)) {
      if (lm.originalGemini) {
        const origNormX = lm.originalGemini.x;
        const origNormY = lm.originalGemini.y;
        const origPxX = lm.originalGemini.pixelX ?? origNormX * width;
        const origPxY = lm.originalGemini.pixelY ?? origNormY * height;

        resetLandmarks[key as LandmarkKey] = {
          ...lm,
          x: origNormX,
          y: origNormY,
          pixelX: origPxX,
          pixelY: origPxY,
          isManuallyCorrected: false,
          status: 'detected'
        };
      }
    }

    // Recalculate measurements using original positions
    const origMeasurements = recalculateDependentMeasurements(
      resetLandmarks,
      activeAnalysis.measurements
    );

    const resetAnalysis: FacialAnalysis = {
      ...activeAnalysis,
      landmarks: resetLandmarks,
      measurements: origMeasurements,
      manualCorrectionStatus: false
    };

    setCurrentAnalysis(resetAnalysis);
    analysisService.saveAnalysis(resetAnalysis);

    if (activeAnalysis.id) {
      try {
        await aiService.resetLandmarksToGemini(activeAnalysis.id);
      } catch (err) {
        console.warn('Backend reset sync error:', err);
      }
    }
  }, [activeAnalysis, width, height, recalculateDependentMeasurements, setCurrentAnalysis]);

  // Keyboard shortcut listener (Ctrl+Z for Undo, Ctrl+Y for Redo, Escape to dismiss menu)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        handleRedo();
      } else if (e.key === 'Escape') {
        setContextMenu(null);
        setEditingInstruction(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo]);

  // Dismiss context menu on outside click
  useEffect(() => {
    const handleWindowClick = () => {
      if (contextMenu) setContextMenu(null);
    };
    window.addEventListener('click', handleWindowClick);
    return () => window.removeEventListener('click', handleWindowClick);
  }, [contextMenu]);

  // Handle Wheel Zoom
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 0.15 : -0.15;
      setZoom((prev) => prev + zoomFactor);
    },
    [setZoom]
  );

  // Refs synced each render for passive:false touch handlers (touch drag, pinch zoom, 1-finger pan)
  const displayedLandmarksRef = useRef(displayedLandmarks);
  const activeAnalysisRef = useRef(activeAnalysis);
  const getCoordsRef = useRef(getCoords);
  const clientToSvgCoordsRef = useRef(clientToSvgCoords);
  const applyLandmarkUpdateRef = useRef(applyLandmarkUpdate);
  const onSelectLandmarkRef = useRef(onSelectLandmark);
  displayedLandmarksRef.current = displayedLandmarks;
  activeAnalysisRef.current = activeAnalysis;
  getCoordsRef.current = getCoords;
  clientToSvgCoordsRef.current = clientToSvgCoords;
  applyLandmarkUpdateRef.current = applyLandmarkUpdate;
  onSelectLandmarkRef.current = onSelectLandmark;

  // Non-passive touch gesture engine: 1-finger landmark tap-and-drag, 2-finger pinch zoom, 1-finger pan when zoomed
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const getTouchMetrics = (t1: Touch, t2: Touch) => {
      const dx = t2.clientX - t1.clientX;
      const dy = t2.clientY - t1.clientY;
      return {
        dist: Math.hypot(dx, dy),
        midX: (t1.clientX + t2.clientX) / 2,
        midY: (t1.clientY + t2.clientY) / 2,
      };
    };

    const findClosestLandmarkAtTouch = (clientX: number, clientY: number) => {
      if (!showLandmarksRef.current || !svgRef.current) return null;
      const ctm = svgRef.current.getScreenCTM();
      if (!ctm) return null;

      let bestLm: FacialLandmark | null = null;
      let bestDist = 28; // generous ~56px diameter finger hit target in screen pixels
      let bestSvgCoords: { x: number; y: number } | null = null;

      for (const lm of displayedLandmarksRef.current) {
        const c = getCoordsRef.current(lm.id);
        if (!c) continue;
        const sp = new DOMPoint(c.x, c.y).matrixTransform(ctm);
        const dist = Math.hypot(sp.x - clientX, sp.y - clientY);
        if (dist < bestDist) {
          bestDist = dist;
          bestLm = lm;
          bestSvgCoords = c;
        }
      }
      return bestLm && bestSvgCoords ? { lm: bestLm, svgCoords: bestSvgCoords } : null;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const { dist, midX, midY } = getTouchMetrics(e.touches[0], e.touches[1]);
        const currentZoom = zoomRef.current || 1;
        const currentPan = panRef.current || { x: 0, y: 0 };

        isPinchingRef.current = true;
        ignoreTouchPanRef.current = true;
        touchDraggingKeyRef.current = null;
        touchPanRef.current = null;
        setIsPinching(true);
        setIsTouchDragging(false);
        setIsPanning(false);
        setDraggingLandmarkKey(null);
        setEditingInstruction(null);

        pinchStateRef.current = {
          startDist: Math.max(10, dist),
          startZoom: currentZoom,
          startPanX: currentPan.x,
          startPanY: currentPan.y,
          focalU: (midX - cx - currentPan.x) / currentZoom,
          focalV: (midY - cy - currentPan.y) / currentZoom,
        };
      } else if (e.touches.length === 1 && !isPinchingRef.current && !ignoreTouchPanRef.current) {
        const t0 = e.touches[0];
        const hit = findClosestLandmarkAtTouch(t0.clientX, t0.clientY);

        if (hit) {
          // Synchronously prevent browser scroll so dragging the landmark works immediately on tap-and-drag
          e.preventDefault();
          const fingerSvg = clientToSvgCoordsRef.current(t0.clientX, t0.clientY);
          touchDragOffsetRef.current = fingerSvg
            ? { dx: hit.svgCoords.x - fingerSvg.x, dy: hit.svgCoords.y - fingerSvg.y }
            : { dx: 0, dy: 0 };
          touchDraggingKeyRef.current = hit.lm.id;
          touchPanRef.current = null;
          setIsPanning(false);
          setIsTouchDragging(true);
          setDraggingLandmarkKey(hit.lm.id);
          setSelectedLandmarkKey(hit.lm.id);
          onSelectLandmarkRef.current?.(hit.lm.id);
          setEditingInstruction(`Dragging ${hit.lm.abbreviation} (${hit.lm.label})`);
        } else if (zoomRef.current > 1) {
          e.preventDefault();
          touchPanRef.current = {
            startX: t0.clientX - panRef.current.x,
            startY: t0.clientY - panRef.current.y,
          };
          setIsPanning(true);
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStateRef.current) {
        e.preventDefault();
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const { dist, midX, midY } = getTouchMetrics(e.touches[0], e.touches[1]);
        const p = pinchStateRef.current;

        const rawZoom = p.startZoom * (dist / p.startDist);
        const clampedZoom = Math.max(0.5, Math.min(5.0, Number(rawZoom.toFixed(2))));

        setZoom(clampedZoom);
        if (clampedZoom <= 1.0) {
          setPan({ x: 0, y: 0 });
        } else {
          setPan({
            x: midX - cx - clampedZoom * p.focalU,
            y: midY - cy - clampedZoom * p.focalV,
          });
        }
      } else if (e.touches.length === 1 && touchDraggingKeyRef.current) {
        e.preventDefault();
        const t0 = e.touches[0];
        const fingerSvg = clientToSvgCoordsRef.current(t0.clientX, t0.clientY);
        if (fingerSvg) {
          const targetCoords = {
            x: Math.max(0, Math.min(width, fingerSvg.x + touchDragOffsetRef.current.dx)),
            y: Math.max(0, Math.min(height, fingerSvg.y + touchDragOffsetRef.current.dy)),
          };
          applyLandmarkUpdateRef.current(touchDraggingKeyRef.current, targetCoords, false);
        }
      } else if (e.touches.length === 1 && touchPanRef.current) {
        e.preventDefault();
        const t0 = e.touches[0];
        setPan({
          x: t0.clientX - touchPanRef.current.startX,
          y: t0.clientY - touchPanRef.current.startY,
        });
      } else if (isPinchingRef.current && e.touches.length >= 1) {
        e.preventDefault();
      }
    };

    const onTouchEndOrCancel = (e: TouchEvent) => {
      if (e.touches.length < 2 && isPinchingRef.current) {
        isPinchingRef.current = false;
        pinchStateRef.current = null;
        setIsPinching(false);
      }
      if (e.touches.length === 0) {
        if (touchDraggingKeyRef.current) {
          const dragKey = touchDraggingKeyRef.current;
          const current = activeAnalysisRef.current.landmarks[dragKey];
          if (current) {
            applyLandmarkUpdateRef.current(
              dragKey,
              { x: current.x * width, y: current.y * height },
              true
            );
          }
          touchDraggingKeyRef.current = null;
          setIsTouchDragging(false);
          setDraggingLandmarkKey(null);
          setEditingInstruction(null);
        }
        touchPanRef.current = null;
        setIsTouchDragging(false);
        setIsPanning(false);
        ignoreTouchPanRef.current = false;
      }
    };

    const preventNativeGesture = (e: Event) => {
      e.preventDefault();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEndOrCancel);
    el.addEventListener('touchcancel', onTouchEndOrCancel);
    el.addEventListener('gesturestart', preventNativeGesture, { passive: false });
    el.addEventListener('gesturechange', preventNativeGesture, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEndOrCancel);
      el.removeEventListener('touchcancel', onTouchEndOrCancel);
      el.removeEventListener('gesturestart', preventNativeGesture);
      el.removeEventListener('gesturechange', preventNativeGesture);
    };
  }, [setZoom, setPan, setSelectedLandmarkKey, width, height]);

  // Mouse/Stylus Canvas Pan & Drag Pointer Handlers (touch uses passive:false listener above)
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (isPinchingRef.current || ignoreTouchPanRef.current) return;
    if (e.button !== 0 || draggingLandmarkKey) return;
    setIsPanning(true);
    setPanStart({
      x: e.clientX - viewerSettings.pan.x,
      y: e.clientY - viewerSettings.pan.y
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (isPinchingRef.current || ignoreTouchPanRef.current) return;
    if (draggingLandmarkKey) {
      const svgCoords = clientToSvgCoords(e.clientX, e.clientY);
      if (svgCoords) {
        applyLandmarkUpdate(draggingLandmarkKey, svgCoords, false);
      }
    } else if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
    }
  };

  const handlePointerUp = (e?: React.PointerEvent) => {
    if (e?.pointerType === 'touch') return;
    if (draggingLandmarkKey) {
      // Finalize drag: record history and snapshot
      const current = activeAnalysis.landmarks[draggingLandmarkKey];
      if (current) {
        applyLandmarkUpdate(
          draggingLandmarkKey,
          { x: current.x * width, y: current.y * height },
          true
        );
      }
      setDraggingLandmarkKey(null);
      setEditingInstruction(null);
    }
    setIsPanning(false);
  };

  // Landmark Node Mouse/Stylus Pointer Down
  const handleLandmarkPointerDown = (
    e: React.PointerEvent,
    lm: FacialLandmark
  ) => {
    if (e.pointerType === 'touch') return;
    if (isPinchingRef.current || ignoreTouchPanRef.current) return;
    if (e.button !== 0) return;
    e.stopPropagation();

    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);

    setDraggingLandmarkKey(lm.id);
    setSelectedLandmarkKey(lm.id);
    onSelectLandmark?.(lm.id);
    setEditingInstruction(`Dragging ${lm.abbreviation} (${lm.label})`);
  };

  // Right-Click Context Menu Trigger
  const handleLandmarkContextMenu = (
    e: React.MouseEvent,
    lm: FacialLandmark
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      landmark: lm
    });
  };

  return (
    <div className={cn('flex flex-col gap-3 w-full select-none', className)}>
      {/* Top Toolbar */}
      <ViewerToolbar
        activeMeasureName={activeMeasurement?.name}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onResetToGemini={handleResetAllToGemini}
        isEdited={isAnyManuallyCorrected}
        isApproved={isApproved}
      />

      {/* Active Measurement & Interaction Status Sub-header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/80 text-xs">
        <div className="flex items-center gap-2">
          {isApproved && activeMeasurement ? (
            <>
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Active Measure:{' '}
                <strong className="text-sky-700 dark:text-sky-300 font-bold">
                  {activeMeasurement.name}
                </strong>
              </span>
              <span className="text-slate-400">•</span>
              <span className="font-mono text-[11.5px] text-slate-600 dark:text-slate-300">
                Value: <strong>{activeMeasurement.value}{activeMeasurement.unit}</strong>
              </span>
            </>
          ) : (
            <span className="text-slate-500">
              Tap &amp; drag any marker to move • Pinch with 2 fingers to zoom
            </span>
          )}

          {editingInstruction && (
            <span className="px-2 py-0.5 rounded text-[10.5px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
              {editingInstruction}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {selectedLandmarkKey && activeAnalysis.landmarks[selectedLandmarkKey] && (
            <button
              type="button"
              onClick={() => setInfoModalLandmark(activeAnalysis.landmarks[selectedLandmarkKey])}
              className="px-2 py-0.5 rounded-md bg-sky-100/80 text-sky-700 hover:bg-sky-200/80 dark:bg-sky-900/50 dark:text-sky-300 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              Inspect {activeAnalysis.landmarks[selectedLandmarkKey].abbreviation}
            </button>
          )}

          {isAnyManuallyCorrected && (
            <span className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Manually Corrected</span>
            </span>
          )}

          {isApproved && activeMeasurement && (
            <button
              onClick={toggleShowOnlySelectedMarkers}
              className="text-[11px] font-semibold text-sky-600 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300 underline underline-offset-2"
            >
              {viewerSettings.showOnlySelectedMarkers ? 'Show all markers' : 'Isolate measure'}
            </button>
          )}
        </div>
      </div>

      {/* Main Interactive Canvas Area */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={cn(
          'relative w-full h-[380px] sm:h-[500px] lg:h-[620px] rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden select-none',
          draggingLandmarkKey || isPinching || viewerSettings.zoom > 1 ? 'touch-none' : 'touch-pan-y',
          draggingLandmarkKey
            ? 'cursor-grabbing'
            : isPanning
              ? 'cursor-grabbing'
              : 'cursor-grab'
        )}
      >
        {/* Transformable Canvas Container */}
        <div
          style={{
            transform: `translate(${viewerSettings.pan.x}px, ${viewerSettings.pan.y}px) scale(${viewerSettings.zoom})`,
            transformOrigin: 'center center',
            transition: isPanning || draggingLandmarkKey || isPinching ? 'none' : 'transform 0.1s ease-out'
          }}
          className="w-full h-full flex items-center justify-center relative pointer-events-auto"
        >
          {/* Base SVG with Profile Photo & Anatomical Vectors */}
          <svg
            ref={svgRef}
            viewBox={`0 0 ${width} ${height}`}
            className="w-auto h-full max-h-[380px] sm:max-h-[500px] lg:max-h-[620px] object-contain drop-shadow-2xl"
            style={{
              filter: `brightness(${viewerSettings.brightness}%) contrast(${viewerSettings.contrast}%)`
            }}
          >
            <defs>
              <pattern
                id="viewerGrid"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.08)"
                  strokeWidth="0.8"
                />
              </pattern>
            </defs>

            {/* Background Medical Profile Image */}
            {activeAnalysis.imageUrl && (
              <image
                href={activeAnalysis.imageUrl}
                x="0"
                y="0"
                width={width}
                height={height}
                preserveAspectRatio="xMidYMid meet"
              />
            )}

            {/* Optional Calibrated Millimeter Grid */}
            {viewerSettings.showGrid && (
              <rect
                width={width}
                height={height}
                fill="url(#viewerGrid)"
                pointerEvents="none"
              />
            )}

            {/* 1. Contour Paths Layer (Result view only) */}
            {isApproved && viewerSettings.showContours && (
              <g className="contours-layer" pointerEvents="none">
                {displayedContours.map((cp) => {
                  const isCurSelected = activeMeasurement?.id === cp.id;
                  const pts = cp.points
                    .map((p) => `${p.x * width},${p.y * height}`)
                    .join(' ');

                  return (
                    <polyline
                      key={cp.id}
                      points={pts}
                      fill="none"
                      stroke={cp.color}
                      strokeWidth={isCurSelected ? 3.5 : 2}
                      strokeDasharray={isCurSelected ? 'none' : '4 3'}
                      opacity={isCurSelected ? 1 : 0.6}
                      className={
                        isCurSelected
                          ? 'filter drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]'
                          : ''
                      }
                    />
                  );
                })}
              </g>
            )}

            {/* 2. Measurement Vectors & Reference Lines Layer (Result view only) */}
            {isApproved && viewerSettings.showMeasurementLines && (
              <g className="measurement-lines-layer" pointerEvents="none">
                {/* A. Reference Lines for Active Measurement */}
                {activeMeasurement?.referenceLines?.map((line, idx) => {
                  const p1 = getCoords(line.start);
                  const p2 = getCoords(line.end);
                  if (!p1 || !p2) return null;

                  return (
                    <line
                      key={`${line.start}-${line.end}-${idx}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={line.color || '#38bdf8'}
                      strokeWidth={2.5}
                      strokeDasharray={line.style === 'dashed' ? '6 4' : 'none'}
                      strokeLinecap="round"
                      opacity={0.95}
                      className="filter drop-shadow-[0_0_6px_rgba(56,189,248,0.7)]"
                    />
                  );
                })}

                {/* B. Profile Angle (G - Sn - Pog') Vector Overlay */}
                {selectedMeasurementId === 'profile_angle' && (() => {
                  const g = getCoords('G') || getCoords('GLA');
                  const sn = getCoords('Sn') || getCoords('SN');
                  const pog = getCoords('Pog_prime') || getCoords('POG');
                  if (!g || !sn || !pog) return null;

                  return (
                    <g>
                      <line x1={g.x} y1={g.y} x2={sn.x} y2={sn.y} stroke="#38bdf8" strokeWidth="2.5" />
                      <line x1={sn.x} y1={sn.y} x2={pog.x} y2={pog.y} stroke="#38bdf8" strokeWidth="2.5" />
                      <circle cx={sn.x} cy={sn.y} r={14} fill="none" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="3 3" opacity={0.8} />
                      <text
                        x={sn.x - 50}
                        y={sn.y + 5}
                        fill="#38bdf8"
                        fontSize="14"
                        fontWeight="bold"
                        fontFamily="monospace"
                        className="drop-shadow-md"
                      >
                        {activeMeasurement?.value}°
                      </text>
                    </g>
                  );
                })()}

                {/* C. Nasolabial Angle (Cm - Sn - Ls) Vector Overlay */}
                {selectedMeasurementId === 'nasolabial_angle' && (() => {
                  const cm = getCoords('Cm') || getCoords('CM');
                  const sn = getCoords('Sn') || getCoords('SN');
                  const ls = getCoords('Ls') || getCoords('ULA');
                  if (!cm || !sn || !ls) return null;

                  return (
                    <g>
                      <line x1={cm.x} y1={cm.y} x2={sn.x} y2={sn.y} stroke="#0d9488" strokeWidth="2.5" />
                      <line x1={sn.x} y1={sn.y} x2={ls.x} y2={ls.y} stroke="#0d9488" strokeWidth="2.5" />
                      <path
                        d={`M ${cm.x - 12} ${cm.y} Q ${sn.x} ${sn.y} ${ls.x - 10} ${ls.y}`}
                        fill="none"
                        stroke="#0d9488"
                        strokeWidth="2"
                        strokeDasharray="2 2"
                      />
                      <text
                        x={sn.x + 18}
                        y={sn.y + 4}
                        fill="#2dd4bf"
                        fontSize="14"
                        fontWeight="bold"
                        fontFamily="monospace"
                        className="drop-shadow-md"
                      >
                        {activeMeasurement?.value}°
                      </text>
                    </g>
                  );
                })()}
              </g>
            )}

            {/* 3. Anatomical Landmark Nodes Layer */}
            {viewerSettings.showLandmarks && (
              <g className="landmarks-nodes-layer">
                {displayedLandmarks.map((lm) => {
                  const coords = getCoords(lm.id);
                  if (!coords) return null;

                  const isActive = isApproved && activeLandmarkKeys.has(lm.id);
                  const isHovered = hoveredPoint?.id === lm.id;
                  const isDraggingThis = draggingLandmarkKey === lm.id;
                  const isCorrected = lm.isManuallyCorrected;

                  // Stage 1 (Before Verify Landmarks): ONLY small ~5px circular markers, uniform style
                  if (!isApproved) {
                    const uiScale = Math.max(0.55, Math.max(width, height) / 620);
                    const markerRadius = (isDraggingThis ? 3.4 : isHovered ? 3.1 : 2.3) * uiScale;
                    const strokeW = (isDraggingThis || isHovered ? 1.1 : 0.85) * uiScale;
                    const touchHitRadius = Math.max(markerRadius * 4.2, 14 * uiScale);

                    return (
                      <g
                        key={lm.id}
                        className="cursor-move group touch-none"
                        onMouseEnter={() => setHoveredPoint(lm)}
                        onMouseLeave={() => setHoveredPoint(null)}
                        onPointerDown={(e) => handleLandmarkPointerDown(e, lm)}
                        onContextMenu={(e) => handleLandmarkContextMenu(e, lm)}
                      >
                        <circle
                          cx={coords.x}
                          cy={coords.y}
                          r={touchHitRadius}
                          fill="transparent"
                        />
                        {/* Temporary crosshair guidance while dragging on touch/mouse */}
                        {isDraggingThis && (
                          <g opacity="0.6" pointerEvents="none">
                            <line
                              x1={0}
                              y1={coords.y}
                              x2={width}
                              y2={coords.y}
                              stroke="#38bdf8"
                              strokeWidth="1"
                              strokeDasharray="4 4"
                            />
                            <line
                              x1={coords.x}
                              y1={0}
                              x2={coords.x}
                              y2={height}
                              stroke="#38bdf8"
                              strokeWidth="1"
                              strokeDasharray="4 4"
                            />
                          </g>
                        )}
                        <circle
                          cx={coords.x}
                          cy={coords.y}
                          r={markerRadius}
                          fill="#06b6d4"
                          fillOpacity={0.95}
                          stroke="#ffffff"
                          strokeWidth={strokeW}
                          className="transition-all duration-75"
                        />
                        <circle
                          cx={coords.x}
                          cy={coords.y}
                          r={0.75 * uiScale}
                          fill="#ffffff"
                        />
                      </g>
                    );
                  }

                  // Stage 2 (Result view): Full markers & optional labels, WITHOUT animate-ping bubble effect
                  const uiScale = Math.max(0.55, Math.max(width, height) / 620);
                  const markerColor = isCorrected
                    ? '#f59e0b'
                    : isActive
                      ? '#38bdf8'
                      : '#06b6d4';

                  const outerStrokeColor = isCorrected ? '#d97706' : '#ffffff';
                  const diamondRadius = (isDraggingThis ? 3.8 : isActive ? 3.2 : isHovered ? 3.2 : 2.6) * uiScale;
                  const circleRadius = (isDraggingThis ? 3.4 : isActive ? 2.8 : isHovered ? 2.8 : 2.3) * uiScale;
                  const strokeW = (isActive || isHovered || isDraggingThis ? 1.15 : 0.85) * uiScale;
                  const touchHitRadius = Math.max(circleRadius * 4.2, 14 * uiScale);

                  return (
                    <g
                      key={lm.id}
                      className="cursor-move group touch-none"
                      onMouseEnter={() => setHoveredPoint(lm)}
                      onMouseLeave={() => setHoveredPoint(null)}
                      onPointerDown={(e) => handleLandmarkPointerDown(e, lm)}
                      onContextMenu={(e) => handleLandmarkContextMenu(e, lm)}
                    >
                      <circle
                        cx={coords.x}
                        cy={coords.y}
                        r={touchHitRadius}
                        fill="transparent"
                      />
                      {/* Dragging crosshair guidance lines */}
                      {isDraggingThis && (
                        <g opacity="0.6">
                          <line
                            x1={0}
                            y1={coords.y}
                            x2={width}
                            y2={coords.y}
                            stroke="#38bdf8"
                            strokeWidth="1"
                            strokeDasharray="4 4"
                          />
                          <line
                            x1={coords.x}
                            y1={0}
                            x2={coords.x}
                            y2={height}
                            stroke="#38bdf8"
                            strokeWidth="1"
                            strokeDasharray="4 4"
                          />
                        </g>
                      )}

                      {/* Trace line from original AI prediction to current doctor position */}
                      {isCorrected && lm.originalGemini && (
                        <g opacity="0.45" pointerEvents="none">
                          <line
                            x1={lm.originalGemini.pixelX ?? lm.originalGemini.x * width}
                            y1={lm.originalGemini.pixelY ?? lm.originalGemini.y * height}
                            x2={coords.x}
                            y2={coords.y}
                            stroke="#f59e0b"
                            strokeWidth="1"
                            strokeDasharray="2 2"
                          />
                          <circle
                            cx={lm.originalGemini.pixelX ?? lm.originalGemini.x * width}
                            cy={lm.originalGemini.pixelY ?? lm.originalGemini.y * height}
                            r={1.8 * uiScale}
                            fill="none"
                            stroke="#06b6d4"
                            strokeWidth="0.8"
                          />
                        </g>
                      )}

                      {/* Doctor-edited: Small amber diamond shape */}
                      {isCorrected ? (
                        <polygon
                          points={`${coords.x},${coords.y - diamondRadius} ${coords.x + diamondRadius},${coords.y} ${coords.x},${coords.y + diamondRadius} ${coords.x - diamondRadius},${coords.y}`}
                          fill="#f59e0b"
                          fillOpacity={0.95}
                          stroke={outerStrokeColor}
                          strokeWidth={strokeW}
                          className="transition-all duration-75"
                        />
                      ) : (
                        /* Untouched AI prediction: Small cyan circle */
                        <circle
                          cx={coords.x}
                          cy={coords.y}
                          r={circleRadius}
                          fill={markerColor}
                          fillOpacity={0.95}
                          stroke={outerStrokeColor}
                          strokeWidth={strokeW}
                          className="transition-all duration-75"
                        />
                      )}

                      {/* Tiny inner dot */}
                      <circle
                        cx={coords.x}
                        cy={coords.y}
                        r={0.75 * uiScale}
                        fill="#ffffff"
                      />

                      {/* Landmark Name Label */}
                      {viewerSettings.showLabels && (
                        <g transform={`translate(${coords.x + 8}, ${coords.y - 6})`}>
                          <rect
                            x="-2"
                            y="-11"
                            width={lm.abbreviation.length * 9 + 8}
                            height="15"
                            rx="3"
                            fill="rgba(15, 23, 42, 0.88)"
                            stroke={isCorrected ? '#10b981' : isActive ? '#38bdf8' : 'rgba(255,255,255,0.2)'}
                            strokeWidth="0.8"
                          />
                          <text
                            x="2"
                            y="0"
                            fill={isCorrected ? '#34d399' : isActive ? '#38bdf8' : '#e2e8f0'}
                            fontSize="11"
                            fontWeight="bold"
                            fontFamily="monospace"
                          >
                            {lm.abbreviation}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            )}
          </svg>
        </div>

        {/* Precision Callout Loupe Zoomer (shown when dragging landmarks on touchscreens) */}
        {isTouchDragging && draggingLandmarkKey && (() => {
          const dragLm = activeAnalysis.landmarks[draggingLandmarkKey];
          const dragCoords = dragLm ? getCoords(dragLm.id) : null;
          const el = containerRef.current;
          const svgEl = svgRef.current;
          if (!dragLm || !dragCoords || !el || !svgEl) return null;

          const containerRect = el.getBoundingClientRect();
          const ctm = svgEl.getScreenCTM();
          if (!ctm || containerRect.width === 0 || containerRect.height === 0) return null;

          const cw = containerRect.width;
          const ch = containerRect.height;
          const screenPt = new DOMPoint(dragCoords.x, dragCoords.y).matrixTransform(ctm);
          const lx = screenPt.x - containerRect.left;
          const ly = screenPt.y - containerRect.top;
          const screenScale = Math.hypot(ctm.a, ctm.b) || 1;

          // Small circle centered over the landmark under fingertip + large zoomed circle away from finger
          const r1 = 16;
          const r2 = Math.min(62, Math.max(48, Math.round(cw * 0.16)));
          const margin = 12;

          const preferLeft = lx > cw * 0.48;
          const horizontalOffset = Math.max(r1 + r2 + 28, cw * 0.34);
          const bx = preferLeft
            ? Math.max(r2 + margin, lx - horizontalOffset)
            : Math.min(cw - r2 - margin, lx + horizontalOffset);
          const by =
            ly > r2 + 64
              ? Math.max(r2 + margin + 10, ly - 56)
              : Math.min(ch - r2 - margin, ly + 62);

          const dx = bx - lx;
          const dy = by - ly;
          const dist = Math.hypot(dx, dy);

          let t1a = { x: lx, y: ly }, t2a = { x: bx, y: by };
          let t1b = { x: lx, y: ly }, t2b = { x: bx, y: by };
          const hasTangents = dist > Math.abs(r2 - r1) + 4;
          if (hasTangents) {
            const ux = dx / dist;
            const uy = dy / dist;
            const cosA = (r1 - r2) / dist;
            const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

            const nax = ux * cosA - uy * sinA;
            const nay = uy * cosA + ux * sinA;
            t1a = { x: lx + r1 * nax, y: ly + r1 * nay };
            t2a = { x: bx + r2 * nax, y: by + r2 * nay };

            const nbx = ux * cosA + uy * sinA;
            const nby = uy * cosA - ux * sinA;
            t1b = { x: lx + r1 * nbx, y: ly + r1 * nby };
            t2b = { x: bx + r2 * nbx, y: by + r2 * nby };
          }

          const loupeScale = screenScale * 2.24;

          return (
            <svg
              width={cw}
              height={ch}
              viewBox={`0 0 ${cw} ${ch}`}
              className="pointer-events-none absolute inset-0 w-full h-full z-40 overflow-visible"
            >
              <defs>
                <clipPath id="touchLoupeClip">
                  <circle cx={bx} cy={by} r={r2 - 1} />
                </clipPath>
              </defs>

              {hasTangents && (
                <>
                  <polygon
                    points={`${t1a.x},${t1a.y} ${t2a.x},${t2a.y} ${t2b.x},${t2b.y} ${t1b.x},${t1b.y}`}
                    fill="rgba(56, 189, 248, 0.09)"
                  />
                  <line x1={t1a.x} y1={t1a.y} x2={t2a.x} y2={t2a.y} stroke="#0f172a" strokeWidth="3" strokeOpacity="0.65" />
                  <line x1={t1a.x} y1={t1a.y} x2={t2a.x} y2={t2a.y} stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1={t1b.x} y1={t1b.y} x2={t2b.x} y2={t2b.y} stroke="#0f172a" strokeWidth="3" strokeOpacity="0.65" />
                  <line x1={t1b.x} y1={t1b.y} x2={t2b.x} y2={t2b.y} stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" />
                </>
              )}

              {/* Small circle at actual fingertip location */}
              <circle cx={lx} cy={ly} r={r1} fill="none" stroke="#0f172a" strokeWidth="3" strokeOpacity="0.7" />
              <circle cx={lx} cy={ly} r={r1} fill="rgba(56, 189, 248, 0.08)" stroke="#38bdf8" strokeWidth="1.75" />

              {/* Large magnified visual circle */}
              <circle cx={bx} cy={by} r={r2} fill="#0f172a" />
              <g clipPath="url(#touchLoupeClip)">
                <g transform={`translate(${bx}, ${by}) scale(${loupeScale}) translate(${-dragCoords.x}, ${-dragCoords.y})`}>
                  {activeAnalysis.imageUrl && (
                    <image
                      href={activeAnalysis.imageUrl}
                      x="0"
                      y="0"
                      width={width}
                      height={height}
                      preserveAspectRatio="xMidYMid meet"
                      style={{
                        filter: `brightness(${viewerSettings.brightness}%) contrast(${viewerSettings.contrast}%)`
                      }}
                    />
                  )}
                </g>

                {/* Crosshair & pinpoint center inside zoomed loupe */}
                <line x1={bx - r2} y1={by} x2={bx - 8} y2={by} stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" opacity="0.75" />
                <line x1={bx + 8} y1={by} x2={bx + r2} y2={by} stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" opacity="0.75" />
                <line x1={bx} y1={by - r2} x2={bx} y2={by - 8} stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" opacity="0.75" />
                <line x1={bx} y1={by + 8} x2={bx} y2={by + r2} stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" opacity="0.75" />
                <circle cx={bx} cy={by} r="3.5" fill="#06b6d4" stroke="#ffffff" strokeWidth="1.5" />
              </g>

              {/* Outer bezel */}
              <circle cx={bx} cy={by} r={r2} fill="none" stroke="#0f172a" strokeWidth="4.5" strokeOpacity="0.8" />
              <circle cx={bx} cy={by} r={r2} fill="none" stroke="#ffffff" strokeWidth="2" />

              {/* Landmark abbreviation pill */}
              <rect
                x={bx - 22}
                y={by - r2 - 9}
                width="44"
                height="17"
                rx="8.5"
                fill="#0f172a"
                stroke="#38bdf8"
                strokeWidth="1.2"
              />
              <text
                x={bx}
                y={by - r2 + 3}
                textAnchor="middle"
                fill="#e0f2fe"
                fontSize="10"
                fontWeight="bold"
                fontFamily="monospace"
              >
                {dragLm.abbreviation}
              </text>
            </svg>
          );
        })()}

        {/* Hover Tooltip Overlay with Anatomical Details */}
        {hoveredPoint && !contextMenu && !draggingLandmarkKey && (
          <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 z-30 max-w-[calc(100%-1.25rem)] sm:max-w-xs p-3 rounded-xl bg-slate-900/95 text-white border border-slate-700/80 shadow-2xl backdrop-blur-md pointer-events-none animate-in fade-in duration-100">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-1.5">
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    'w-2.5 h-2.5 rounded-full',
                    hoveredPoint.isManuallyCorrected ? 'bg-emerald-400' : 'bg-sky-400'
                  )}
                />
                <span className="font-bold text-xs text-sky-400 font-mono">
                  {hoveredPoint.abbreviation}
                </span>
                <span className="text-xs font-semibold text-slate-200">
                  {hoveredPoint.label}
                </span>
              </div>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                {hoveredPoint.category}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-tight mb-2">
              {hoveredPoint.description}
            </p>
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1 border-t border-slate-800/80">
              <span>
                Pos: ({(hoveredPoint.x * width).toFixed(0)}px, {(hoveredPoint.y * height).toFixed(0)}px)
              </span>
              <span
                className={
                  hoveredPoint.isManuallyCorrected
                    ? 'text-emerald-400 font-semibold'
                    : 'text-sky-400'
                }
              >
                {hoveredPoint.isManuallyCorrected
                  ? 'Manually Corrected'
                  : `Gemini: ${(hoveredPoint.confidence * 100).toFixed(0)}%`}
              </span>
            </div>
          </div>
        )}

        {/* Canvas Status & Coordinate Badge */}
        <div className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 px-2 sm:px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur-md border border-slate-800 text-[10px] sm:text-[10.5px] font-mono text-slate-400 pointer-events-none flex items-center gap-2 sm:gap-3">
          <span>
            <span className="hidden sm:inline">Dimensions: </span>
            {width} × {height}px
          </span>
          <span className="w-1 h-1 rounded-full bg-slate-600" />
          <span>Zoom: {Math.round(viewerSettings.zoom * 100)}%</span>
        </div>
      </div>

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <div
          style={{
            position: 'fixed',
            top: `${Math.min(contextMenu.y, typeof window !== 'undefined' ? Math.max(12, window.innerHeight - 230) : contextMenu.y)}px`,
            left: `${Math.min(contextMenu.x, typeof window !== 'undefined' ? Math.max(12, window.innerWidth - 236) : contextMenu.x)}px`
          }}
          className="z-50 w-56 rounded-xl bg-slate-900 border border-slate-700/90 shadow-2xl py-1.5 text-xs text-slate-200 animate-in fade-in duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-3 py-1.5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold font-mono text-sky-400">
              <span>{contextMenu.landmark.abbreviation}</span>
              <span className="text-slate-400 font-normal truncate max-w-[120px]">
                {contextMenu.landmark.label}
              </span>
            </div>
            <button
              onClick={() => setContextMenu(null)}
              className="text-slate-500 hover:text-slate-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Option 1: Edit Landmark Position */}
          <button
            onClick={() => {
              setDraggingLandmarkKey(contextMenu.landmark.id);
              setSelectedLandmarkKey(contextMenu.landmark.id);
              setEditingInstruction(`Drag ${contextMenu.landmark.abbreviation} to reposition`);
              setContextMenu(null);
            }}
            className="w-full px-3 py-2 text-left hover:bg-slate-800 flex items-center gap-2.5 transition-colors font-medium text-slate-200 hover:text-white"
          >
            <Move className="w-3.5 h-3.5 text-sky-400" />
            <span>Edit Landmark Position</span>
          </button>

          {/* Option 2: View Anatomical Information */}
          <button
            onClick={() => {
              setInfoModalLandmark(contextMenu.landmark);
              setContextMenu(null);
            }}
            className="w-full px-3 py-2 text-left hover:bg-slate-800 flex items-center gap-2.5 transition-colors text-slate-300 hover:text-white"
          >
            <Info className="w-3.5 h-3.5 text-sky-400" />
            <span>View Landmark Information</span>
          </button>

          {/* Option 3: Reset to Gemini Position */}
          {contextMenu.landmark.isManuallyCorrected && (
            <button
              onClick={() => handleResetSingleLandmarkToGemini(contextMenu.landmark)}
              className="w-full px-3 py-2 text-left hover:bg-slate-800 flex items-center gap-2.5 transition-colors text-amber-300 hover:text-amber-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Gemini Position</span>
            </button>
          )}

          {/* Option 4: Cancel */}
          <div className="pt-1 mt-1 border-t border-slate-800">
            <button
              onClick={() => setContextMenu(null)}
              className="w-full px-3 py-1.5 text-left hover:bg-slate-800 text-slate-500 hover:text-slate-400"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Landmark Information Modal */}
      {infoModalLandmark && (
        <Modal
          isOpen={true}
          onClose={() => setInfoModalLandmark(null)}
          title={`Landmark: ${infoModalLandmark.abbreviation} - ${infoModalLandmark.label}`}
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs text-slate-700 dark:text-slate-300">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Anatomical Definition
              </span>
              <p className="leading-relaxed font-sans text-slate-800 dark:text-slate-200">
                {infoModalLandmark.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono">
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                <span className="text-[10px] text-slate-400 block">Current Pixel Coords</span>
                <strong>
                  X: {(infoModalLandmark.x * width).toFixed(1)}px, Y: {(infoModalLandmark.y * height).toFixed(1)}px
                </strong>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                <span className="text-[10px] text-slate-400 block">Normalized Coordinates</span>
                <strong>
                  ({infoModalLandmark.x.toFixed(4)}, {infoModalLandmark.y.toFixed(4)})
                </strong>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                <span className="text-[10px] text-slate-400 block">AI Confidence</span>
                <strong className="text-sky-600 dark:text-sky-400">
                  {(infoModalLandmark.confidence * 100).toFixed(1)}%
                </strong>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                <span className="text-[10px] text-slate-400 block">Correction Status</span>
                <strong
                  className={
                    infoModalLandmark.isManuallyCorrected
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-400'
                  }
                >
                  {infoModalLandmark.isManuallyCorrected
                    ? 'Manually Corrected'
                    : 'Original Gemini Detection'}
                </strong>
              </div>
            </div>

            {infoModalLandmark.originalGemini && (
              <div className="p-3 rounded-xl bg-sky-50/60 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-[11px] font-mono">
                <span className="text-sky-900 dark:text-sky-200 font-semibold block mb-1">
                  Original Gemini AI Coordinates (Immutable):
                </span>
                <span>
                  Normalized: ({infoModalLandmark.originalGemini.x.toFixed(4)}, {infoModalLandmark.originalGemini.y.toFixed(4)})
                  {infoModalLandmark.originalGemini.pixelX !== undefined && (
                    <> • Pixel: ({infoModalLandmark.originalGemini.pixelX.toFixed(1)}px, {infoModalLandmark.originalGemini.pixelY?.toFixed(1)}px)</>
                  )}
                </span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              {infoModalLandmark.isManuallyCorrected && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleResetSingleLandmarkToGemini(infoModalLandmark);
                    setInfoModalLandmark(null);
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1" />
                  Reset to Gemini
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={() => setInfoModalLandmark(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Anatomical Overlay Legend */}
      <LandmarkLegend isApproved={isApproved} />
    </div>
  );
};
