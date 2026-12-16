import React from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Eye,
  EyeOff,
  Tag,
  Share2,
  Grid,
  Filter,
  Maximize2,
  Undo2,
  Redo2,
  Sparkles
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { cn } from '../../utils/cn';

export interface ViewerToolbarProps {
  onToggleFullscreen?: () => void;
  activeMeasureName?: string;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onResetToGemini?: () => void;
  isEdited?: boolean;
  isApproved?: boolean;
}

export const ViewerToolbar: React.FC<ViewerToolbarProps> = ({
  onToggleFullscreen,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onResetToGemini,
  isEdited = false,
  isApproved = false,
}) => {
  const {
    viewerSettings,
    setZoom,
    resetViewer,
    toggleShowLandmarks,
    toggleShowLabels,
    toggleShowMeasurementLines,
    toggleShowContours,
    toggleShowGrid,
    toggleShowOnlySelectedMarkers
  } = useAppStore();

  return (
    <div
      className={cn(
        'min-h-[48px] flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800/90 shadow-sm text-xs',
        isApproved ? 'lg:min-h-[86px]' : 'lg:min-h-[50px]'
      )}
    >
      {/* Zoom and Transform Controls */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setZoom((z) => z + 0.2)}
          disabled={viewerSettings.zoom >= 5}
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          title="Zoom In (+)"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <span className="px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300 min-w-[42px] text-center">
          {Math.round(viewerSettings.zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => z - 0.2)}
          disabled={viewerSettings.zoom <= 1}
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          title="Zoom Out (-)"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={resetViewer}
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 transition-colors ml-1"
          title="Reset Zoom & Pan (100%)"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

      {/* Manual Editing & History Controls */}
      <div className="flex items-center gap-1">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className={cn(
            'p-1.5 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-medium',
            canUndo
              ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              : 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
          )}
          title="Undo Landmark Move (Ctrl+Z)"
        >
          <Undo2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Undo</span>
        </button>

        <button
          onClick={onRedo}
          disabled={!canRedo}
          className={cn(
            'p-1.5 rounded-lg transition-colors flex items-center gap-1 text-[11px] font-medium',
            canRedo
              ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              : 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
          )}
          title="Redo Landmark Move (Ctrl+Y)"
        >
          <Redo2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Redo</span>
        </button>

        {isEdited && onResetToGemini && (
          <button
            onClick={onResetToGemini}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 transition-colors ml-1"
            title="Reset all edited landmarks back to original AI positions"
          >
            <Sparkles className="w-3 h-3 text-sky-600 dark:text-sky-400" />
            <span>Reset to AI</span>
          </button>
        )}
      </div>

      {/* Primary Highlight Filter: shown only on Result view (after verification) */}
      {isApproved && (
        <>
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleShowOnlySelectedMarkers}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all shadow-xs',
                viewerSettings.showOnlySelectedMarkers
                  ? 'bg-sky-600 text-white ring-2 ring-sky-500/20'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              )}
              title={
                viewerSettings.showOnlySelectedMarkers
                  ? 'Currently showing ONLY markers and lines for the selected measure. Click to show all markers.'
                  : 'Showing all landmarks. Click to isolate only the selected measure.'
              }
            >
              <Filter className="w-3.5 h-3.5" />
              <span>
                {viewerSettings.showOnlySelectedMarkers
                  ? 'Selected Measure Only'
                  : 'Show All Markers'}
              </span>
            </button>
          </div>
        </>
      )}

      <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

      {/* Layer Visibility Toggles */}
      <div className="flex items-center gap-1">
        <button
          onClick={toggleShowLandmarks}
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-colors',
            viewerSettings.showLandmarks
              ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
          )}
          title="Toggle Landmark Markers"
        >
          {viewerSettings.showLandmarks ? <Eye className="w-3.5 h-3.5 text-sky-600" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>Points</span>
        </button>

        {/* Labels, Lines & Contours toggles shown only on Result view (after verification) */}
        {isApproved && (
          <>
            <button
              onClick={toggleShowLabels}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-colors',
                viewerSettings.showLabels
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              )}
              title="Toggle Landmark Names/Abbreviations"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Labels</span>
            </button>

            <button
              onClick={toggleShowMeasurementLines}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-colors',
                viewerSettings.showMeasurementLines
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              )}
              title="Toggle Angle & Projection Lines"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Lines</span>
            </button>

            <button
              onClick={toggleShowContours}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-colors',
                viewerSettings.showContours
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              )}
              title="Toggle Sulcus Contours"
            >
              <span>Contours</span>
            </button>
          </>
        )}

        <button
          onClick={toggleShowGrid}
          className={cn(
            'p-1.5 rounded-lg font-medium transition-colors',
            viewerSettings.showGrid
              ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
          )}
          title="Toggle Millimeter Reference Grid"
        >
          <Grid className="w-3.5 h-3.5" />
        </button>
      </div>

      {onToggleFullscreen && (
        <div className="flex items-center">
          <button
            onClick={onToggleFullscreen}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 transition-colors"
            title="Expand Viewer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
