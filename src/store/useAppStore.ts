import { create } from 'zustand';
import { FacialAnalysis } from '../types/analysis';
import { MeasurementId } from '../types/measurement';
import { LandmarkKey } from '../types/landmark';

export interface ViewerSettings {
  showLandmarks: boolean;
  showLabels: boolean;
  showMeasurementLines: boolean;
  showContours: boolean;
  showGrid: boolean;
  showUncertainLandmarks: boolean;
  showOnlySelectedMarkers: boolean; // Only display markers relevant to the active measurement
  zoom: number;
  pan: { x: number; y: number };
  brightness: number;
  contrast: number;
}

interface AppState {
  currentAnalysis: FacialAnalysis | null;
  selectedMeasurementId: MeasurementId | null;
  hoveredLandmarkKey: LandmarkKey | null;
  selectedLandmarkKey: LandmarkKey | null;
  viewerSettings: ViewerSettings;
  
  // Actions
  setCurrentAnalysis: (analysis: FacialAnalysis | null) => void;
  setSelectedMeasurementId: (id: MeasurementId | null) => void;
  setHoveredLandmarkKey: (key: LandmarkKey | null) => void;
  setSelectedLandmarkKey: (key: LandmarkKey | null) => void;
  updateLandmarkPosition: (landmarkId: LandmarkKey, x: number, y: number) => void;
  
  // Viewer Actions
  toggleShowLandmarks: () => void;
  toggleShowLabels: () => void;
  toggleShowMeasurementLines: () => void;
  toggleShowContours: () => void;
  toggleShowGrid: () => void;
  toggleShowOnlySelectedMarkers: () => void;
  setShowOnlySelectedMarkers: (showOnly: boolean) => void;
  setZoom: (zoom: number | ((prev: number) => number)) => void;
  setPan: (pan: { x: number; y: number }) => void;
  resetViewer: () => void;
  setViewerBrightness: (brightness: number) => void;
  setViewerContrast: (contrast: number) => void;
}

const DEFAULT_VIEWER_SETTINGS: ViewerSettings = {
  showLandmarks: true,
  showLabels: true,
  showMeasurementLines: true,
  showContours: true,
  showGrid: false,
  showUncertainLandmarks: true,
  showOnlySelectedMarkers: true, // DEFAULT: true - Show only markers of the selected measure!
  zoom: 1,
  pan: { x: 0, y: 0 },
  brightness: 100,
  contrast: 100,
};

export const useAppStore = create<AppState>((set) => ({
  currentAnalysis: null,
  selectedMeasurementId: 'profile_angle', // Default to 1st measurement for immediate rich visualization
  hoveredLandmarkKey: null,
  selectedLandmarkKey: null,
  viewerSettings: { ...DEFAULT_VIEWER_SETTINGS },

  setCurrentAnalysis: (analysis) => set({ currentAnalysis: analysis }),
  
  setSelectedMeasurementId: (id) => set({ 
    selectedMeasurementId: id,
    selectedLandmarkKey: null // Clear landmark selection when measurement selected
  }),
  
  setHoveredLandmarkKey: (key) => set({ hoveredLandmarkKey: key }),
  setSelectedLandmarkKey: (key) => set({ selectedLandmarkKey: key }),

  updateLandmarkPosition: (landmarkId, x, y) =>
    set((state) => {
      if (!state.currentAnalysis) return {};
      const updatedLandmarks = {
        ...state.currentAnalysis.landmarks,
        [landmarkId]: {
          ...state.currentAnalysis.landmarks[landmarkId],
          x,
          y,
        },
      };
      return {
        currentAnalysis: {
          ...state.currentAnalysis,
          landmarks: updatedLandmarks,
        },
      };
    }),

  toggleShowLandmarks: () =>
    set((state) => ({
      viewerSettings: {
        ...state.viewerSettings,
        showLandmarks: !state.viewerSettings.showLandmarks,
      },
    })),

  toggleShowLabels: () =>
    set((state) => ({
      viewerSettings: {
        ...state.viewerSettings,
        showLabels: !state.viewerSettings.showLabels,
      },
    })),

  toggleShowMeasurementLines: () =>
    set((state) => ({
      viewerSettings: {
        ...state.viewerSettings,
        showMeasurementLines: !state.viewerSettings.showMeasurementLines,
      },
    })),

  toggleShowContours: () =>
    set((state) => ({
      viewerSettings: {
        ...state.viewerSettings,
        showContours: !state.viewerSettings.showContours,
      },
    })),

  toggleShowGrid: () =>
    set((state) => ({
      viewerSettings: {
        ...state.viewerSettings,
        showGrid: !state.viewerSettings.showGrid,
      },
    })),

  toggleShowOnlySelectedMarkers: () =>
    set((state) => ({
      viewerSettings: {
        ...state.viewerSettings,
        showOnlySelectedMarkers: !state.viewerSettings.showOnlySelectedMarkers,
      },
    })),

  setShowOnlySelectedMarkers: (showOnly) =>
    set((state) => ({
      viewerSettings: {
        ...state.viewerSettings,
        showOnlySelectedMarkers: showOnly,
      },
    })),

  setZoom: (zoomOrFn) =>
    set((state) => {
      const newZoom = typeof zoomOrFn === 'function' ? zoomOrFn(state.viewerSettings.zoom) : zoomOrFn;
      const clamped = Math.max(0.5, Math.min(4.0, Number(newZoom.toFixed(2))));
      return {
        viewerSettings: {
          ...state.viewerSettings,
          zoom: clamped,
        },
      };
    }),

  setPan: (pan) =>
    set((state) => ({
      viewerSettings: {
        ...state.viewerSettings,
        pan,
      },
    })),

  resetViewer: () =>
    set((state) => ({
      viewerSettings: {
        ...DEFAULT_VIEWER_SETTINGS,
      },
    })),

  setViewerBrightness: (brightness) =>
    set((state) => ({
      viewerSettings: {
        ...state.viewerSettings,
        brightness,
      },
    })),

  setViewerContrast: (contrast) =>
    set((state) => ({
      viewerSettings: {
        ...state.viewerSettings,
        contrast,
      },
    })),
}));
