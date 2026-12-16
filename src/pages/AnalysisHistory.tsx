import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { analysisService } from '../services/analysisService';
import { FacialAnalysis, AnalysisStatus } from '../types/analysis';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import {
  History,
  Search,
  Eye,
  Trash2,
  ArrowUpDown
} from 'lucide-react';

export const AnalysisHistory: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, isAdmin, isSubAdmin, isDoctor, isHospitalSubAdmin, rolePrefix } = useAuth();

  const [analyses, setAnalyses] = useState<FacialAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AnalysisStatus>('All');
  const [ageFilter, setAgeFilter] = useState<'All' | '3-4' | '4-5' | '5+'>('All');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  useEffect(() => {
    async function loadData() {
      try {
        const data = await analysisService.getAnalyses();

        // RBAC filtering:
        // - Admin: can access every report on the platform
        // - Sub-Admin: can access all reports belonging to their institute
        // - Doctor: can see ONLY the reports of patients they have performed scans on
        const filtered = data.filter((a) => {
          if (isAdmin) return true;
          if (isSubAdmin && currentUser?.institution) {
            const aInst = (a.institution || a.patient?.institution || '').toLowerCase().trim();
            const myInst = currentUser.institution.toLowerCase().trim();
            return aInst === myInst || aInst.includes(myInst) || myInst.includes(aInst);
          }
          if (isDoctor && currentUser) {
            return (
              a.doctorId === currentUser.id ||
              a.doctorName === currentUser.name ||
              a.patient?.doctorId === currentUser.id
            );
          }
          return false;
        });

        setAnalyses(filtered);
      } catch (err) {
        console.error('Failed to load analyses history:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [isAdmin, isSubAdmin, isDoctor, currentUser]);

  const filteredAnalyses = useMemo(() => {
    return analyses
      .filter((a) => {
        const matchSearch =
          a.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
          a.patientId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (a.patient.name && a.patient.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (a.doctorName && a.doctorName.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (a.institution && a.institution.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchStatus = statusFilter === 'All' || a.status === statusFilter;

        let matchAge = true;
        if (ageFilter === '3-4') matchAge = a.patient.age >= 3 && a.patient.age < 4;
        else if (ageFilter === '4-5') matchAge = a.patient.age >= 4 && a.patient.age < 5;
        else if (ageFilter === '5+') matchAge = a.patient.age >= 5;

        return matchSearch && matchStatus && matchAge;
      })
      .sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      });
  }, [analyses, searchQuery, statusFilter, ageFilter, sortOrder]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to delete analysis record ${id}?`)) {
      await analysisService.deleteAnalysis(id);
      setAnalyses((prev) => prev.filter((a) => a.id !== id));
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-6 rounded-card bg-paper-white shadow-lovi border border-fog/40">
        <div>
          <h2 className="font-display font-medium text-xl sm:text-2xl text-indigo-ink flex items-center gap-2.5">
            <History className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-ink shrink-0" />
            <span>Facial Profile Analysis History</span>
          </h2>
          <p className="text-xs text-lavender-mist mt-1">
            {isAdmin
              ? 'Platform-wide audit log of all photogrammetric assessments across institutes'
              : isHospitalSubAdmin
                ? `Hospital audit log of photogrammetric assessments (${currentUser?.institution})`
                : isSubAdmin
                  ? `College audit log of photogrammetric assessments (${currentUser?.institution})`
                  : 'Audit log of photogrammetric assessments performed by you'}
          </p>
        </div>

        {/* New scan button for doctors and hospital sub-admins */}
        {(isDoctor || isHospitalSubAdmin) && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/new-analysis')}
            className="text-xs font-semibold"
          >
            New Analysis
          </Button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 w-full sm:max-w-sm">
          <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-lavender-mist" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID, patient, doctor, institute..."
            className="w-full h-9 pl-9 pr-4 rounded-pill border border-fog/60 bg-paper-white text-xs text-indigo-ink shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-ink"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="flex-1 sm:flex-initial h-9 px-3.5 rounded-pill border border-fog/60 bg-paper-white text-xs text-indigo-ink shadow-sm focus:outline-none cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="completed">Analyzed & Approved</option>
            <option value="awaiting_approval">Awaiting Review</option>
            <option value="rejected">Quality Rejected</option>
          </select>

          {/* Age Cohort */}
          <select
            value={ageFilter}
            onChange={(e) => setAgeFilter(e.target.value as any)}
            className="flex-1 sm:flex-initial h-9 px-3.5 rounded-pill border border-fog/60 bg-paper-white text-xs text-indigo-ink shadow-sm focus:outline-none cursor-pointer"
          >
            <option value="All">All Ages</option>
            <option value="3-4">3 - 4 yrs</option>
            <option value="4-5">4 - 5 yrs</option>
            <option value="5+">5+ yrs</option>
          </select>

          {/* Sort Order */}
          <button
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
            className="h-9 px-3.5 rounded-pill border border-fog/60 bg-paper-white text-xs text-indigo-ink shadow-sm hover:bg-porcelain flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-lavender-mist" />
            <span>{sortOrder === 'desc' ? 'Newest' : 'Oldest'}</span>
          </button>
        </div>
      </div>

      {/* Analyses List (Mobile Cards + Desktop Table) */}
      <div className="bg-paper-white rounded-card border border-fog/40 overflow-hidden shadow-lovi">
        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-fog/40">
          {loading ? (
            <div className="py-12 text-center text-xs text-lavender-mist">
              <div className="w-6 h-6 border-2 border-indigo-ink border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading analyses...
            </div>
          ) : filteredAnalyses.length === 0 ? (
            <div className="py-12 text-center text-xs text-lavender-mist px-4">
              No matching facial profile analyses found.
            </div>
          ) : (
            filteredAnalyses.map((a) => (
              <div
                key={`mobile-${a.id}`}
                onClick={() => navigate(`${rolePrefix}/analysis/${a.id}`)}
                className="p-4 space-y-2.5 active:bg-porcelain/70 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-xs text-indigo-ink">{a.id}</span>
                  <Badge variant={a.status === 'completed' ? 'success' : 'warning'} size="sm">
                    {a.status === 'completed'
                      ? 'Approved'
                      : a.status === 'awaiting_approval'
                        ? 'Verify Landmarks'
                        : a.status}
                  </Badge>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-indigo-ink truncate">
                      {a.patient.name || a.patient.id}{' '}
                      <span className="text-xs font-normal text-lavender-mist">
                        • {a.patient.age} yrs, {a.patient.gender}
                      </span>
                    </p>
                    <p className="text-[11px] text-graphite/75 truncate">
                      {a.doctorName || 'Dr. Specialist'} • {a.institution || a.patient.institution || 'Clinic'}
                    </p>
                    <p className="text-[10.5px] font-mono text-lavender-mist mt-0.5 truncate">
                      {new Date(a.createdAt).toLocaleDateString()} •{' '}
                      {a.status === 'completed' ? `${a.measurements?.length || 10}/10 calculated` : 'Pending review'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[10.5px] font-mono text-lavender-mist truncate">
                    {a.modelVersion}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`${rolePrefix}/analysis/${a.id}`);
                      }}
                      className="h-7 text-xs px-3"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" />
                      Workspace
                    </Button>
                    {isDoctor && (
                      <button
                        type="button"
                        onClick={(e) => handleDelete(a.id, e)}
                        className="p-1.5 rounded-full text-lavender-mist hover:text-alert-rose hover:bg-alert-rose/10 transition-colors cursor-pointer"
                        title="Delete record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[820px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-fog/40 bg-porcelain text-lavender-mist font-medium uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Case ID</th>
                <th className="py-3.5 px-4">Patient</th>
                <th className="py-3.5 px-4">Age / Gender</th>
                <th className="py-3.5 px-4">Treating Doctor & Institute</th>
                <th className="py-3.5 px-4">Exam Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Measurements</th>
                <th className="py-3.5 px-4">AI Model</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-fog/40">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-lavender-mist">
                    <div className="w-6 h-6 border-2 border-indigo-ink border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading analyses...
                  </td>
                </tr>
              ) : filteredAnalyses.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-lavender-mist">
                    No matching facial profile analyses found.
                  </td>
                </tr>
              ) : (
                filteredAnalyses.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => navigate(`${rolePrefix}/analysis/${a.id}`)}
                    className="hover:bg-porcelain/60 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-mono font-medium text-indigo-ink">
                      {a.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-indigo-ink">
                        {a.patient.id}
                      </div>
                      <div className="text-[10.5px] text-lavender-mist">
                        {a.patient.name || 'Anonymous'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-graphite">
                      {a.patient.age} yrs • {a.patient.gender}
                    </td>
                    <td className="py-3.5 px-4 text-graphite">
                      <div className="font-medium text-indigo-ink truncate max-w-[170px]">
                        {a.doctorName || 'Dr. Specialist'}
                      </div>
                      <div className="text-[10.5px] text-lavender-mist truncate max-w-[170px]">
                        {a.institution || a.patient.institution || 'Clinic'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-lavender-mist">
                      {new Date(a.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant={a.status === 'completed' ? 'success' : 'warning'} size="sm">
                        {a.status === 'completed'
                          ? 'Approved'
                          : a.status === 'awaiting_approval'
                            ? 'Verify Landmarks'
                            : a.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <span className="font-medium text-indigo-ink">
                        {a.status === 'completed' ? `${a.measurements?.length || 10} / 10` : 'Pending'}
                      </span>
                      <span className="text-lavender-mist text-[10px] block">
                        {a.status === 'completed' ? 'Calculated' : 'Withheld until verified'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-lavender-mist text-[11px] truncate max-w-[140px]">
                      {a.modelVersion}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`${rolePrefix}/analysis/${a.id}`);
                          }}
                          className="h-7 text-xs px-3"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          Workspace
                        </Button>
                        {isDoctor && (
                          <button
                            type="button"
                            onClick={(e) => handleDelete(a.id, e)}
                            className="p-1.5 rounded-full text-lavender-mist hover:text-alert-rose hover:bg-alert-rose/10 transition-colors cursor-pointer"
                            title="Delete record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
