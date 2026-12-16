import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { patientService } from '../services/patientService';
import { analysisService } from '../services/analysisService';
import { Patient, Gender } from '../types/patient';
import { FacialAnalysis } from '../types/analysis';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  Search,
  PlusCircle,
  Eye,
  ArrowUpDown
} from 'lucide-react';

export const PatientRecords: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, isAdmin, isSubAdmin, isDoctor, isHospitalSubAdmin, rolePrefix } = useAuth();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [analyses, setAnalyses] = useState<FacialAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'All' | Gender>('All');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [allPatients, allAnalyses] = await Promise.all([
          patientService.getPatients(),
          analysisService.getAnalyses(),
        ]);

        // Scoped Analyses
        const scopedAnalyses = allAnalyses.filter((a) => {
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

        const allowedPatientIds = new Set(scopedAnalyses.map((a) => a.patientId));

        // Scoped Patients
        const scopedPatients = allPatients.filter((p) => {
          if (isAdmin) return true;
          if (isSubAdmin && currentUser?.institution) {
            const pInst = (p.institution || '').toLowerCase().trim();
            const myInst = currentUser.institution.toLowerCase().trim();
            return (
              allowedPatientIds.has(p.id) ||
              pInst === myInst ||
              pInst.includes(myInst) ||
              myInst.includes(pInst)
            );
          }
          if (isDoctor && currentUser) {
            return allowedPatientIds.has(p.id) || p.doctorId === currentUser.id;
          }
          return false;
        });

        setPatients(scopedPatients);
        setAnalyses(scopedAnalyses);
      } catch (err) {
        console.error('Failed to load patient records:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [isAdmin, isSubAdmin, isDoctor, currentUser]);

  const filteredPatients = useMemo(() => {
    return patients
      .filter((p) => {
        const matchSearch =
          p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.name && p.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (p.institution && p.institution.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (p.clinicalNotes && p.clinicalNotes.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchGender = genderFilter === 'All' || p.gender === genderFilter;
        return matchSearch && matchGender;
      })
      .sort((a, b) => {
        const dateA = new Date(a.dateOfExamination || a.createdAt).getTime();
        const dateB = new Date(b.dateOfExamination || b.createdAt).getTime();
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      });
  }, [patients, searchQuery, genderFilter, sortOrder]);

  const getPatientAnalyses = (patientId: string) => {
    return analyses.filter((a) => a.patientId === patientId);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-6 rounded-card bg-paper-white shadow-lovi border border-fog/40">
        <div>
          <h2 className="font-display font-medium text-xl sm:text-2xl text-indigo-ink flex items-center gap-2.5">
            <Users className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-ink shrink-0" />
            <span>Pediatric Patient Records</span>
          </h2>
          <p className="text-xs text-lavender-mist mt-1">
            {isAdmin
              ? 'Platform registry of enrolled pediatric subjects across all institutes'
              : isHospitalSubAdmin
                ? `Hospital pediatric subject records for ${currentUser?.institution}`
                : isSubAdmin
                  ? `College pediatric subject records for ${currentUser?.institution}`
                  : 'Pediatric patients scanned and diagnosed by you'}
          </p>
        </div>

        {/* Enroll button for doctor and hospital sub-admin */}
        {(isDoctor || isHospitalSubAdmin) && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/new-analysis')}
            className="text-xs font-semibold"
          >
            <PlusCircle className="w-3.5 h-3.5 mr-1.5" />
            Enroll New Profile
          </Button>
        )}
      </div>

      {/* Filter and Search Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 w-full sm:max-w-sm">
          <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-lavender-mist" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID, name, institute..."
            className="w-full h-9 pl-9 pr-4 rounded-pill border border-fog/60 bg-paper-white text-xs text-indigo-ink shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-ink"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value as any)}
            className="flex-1 sm:flex-initial h-9 px-3.5 rounded-pill border border-fog/60 bg-paper-white text-xs text-indigo-ink shadow-sm focus:outline-none cursor-pointer"
          >
            <option value="All">All Genders</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
          </select>

          <button
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
            className="h-9 px-3.5 rounded-pill border border-fog/60 bg-paper-white text-xs text-indigo-ink shadow-sm hover:bg-porcelain flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-lavender-mist" />
            <span>{sortOrder === 'desc' ? 'Newest' : 'Oldest'}</span>
          </button>
        </div>
      </div>

      {/* Patients List (Mobile Cards + Desktop Table) */}
      <div className="bg-paper-white rounded-card border border-fog/40 overflow-hidden shadow-lovi">
        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-fog/40">
          {loading ? (
            <div className="py-12 text-center text-xs text-lavender-mist">
              <div className="w-6 h-6 border-2 border-indigo-ink border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading patient records...
            </div>
          ) : filteredPatients.length === 0 ? (
            <div className="py-12 text-center text-xs text-lavender-mist px-4">
              No pediatric patient records found.
            </div>
          ) : (
            filteredPatients.map((p) => {
              const ptAnalyses = getPatientAnalyses(p.id);
              return (
                <div
                  key={`mobile-${p.id}`}
                  onClick={() => setSelectedPatient(p)}
                  className="p-4 space-y-2 active:bg-porcelain/70 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-xs text-indigo-ink">{p.id}</span>
                    <span className="px-2 py-0.5 rounded-tag bg-bone text-indigo-ink font-mono text-[11px] border border-fog/50 font-medium">
                      {ptAnalyses.length} recorded
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-indigo-ink truncate">
                        {p.name || 'Anonymous Subject'}
                      </p>
                      <p className="text-[11px] text-lavender-mist">
                        {p.age} yrs ({p.ageMonths || Math.round(p.age * 12)} mo) • {p.gender} • {p.dentitionStage || 'Primary'}
                      </p>
                      <p className="text-[11px] text-graphite/70 truncate">
                        {p.doctorName || 'Treating Doctor'} • {p.institution || 'Institutional Unit'}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPatient(p);
                      }}
                      className="h-7 text-xs px-3 shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" />
                      View
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[780px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-fog/40 bg-porcelain text-lavender-mist font-medium uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Subject ID</th>
                <th className="py-3.5 px-4">Subject Name</th>
                <th className="py-3.5 px-4">Age / Months</th>
                <th className="py-3.5 px-4">Institute & Doctor</th>
                <th className="py-3.5 px-4">Dentition Stage</th>
                <th className="py-3.5 px-4">Parent / Guardian</th>
                <th className="py-3.5 px-4">Photograms</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-fog/40">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-lavender-mist">
                    <div className="w-6 h-6 border-2 border-indigo-ink border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading patient records...
                  </td>
                </tr>
              ) : filteredPatients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-lavender-mist">
                    No pediatric patient records found.
                  </td>
                </tr>
              ) : (
                filteredPatients.map((p) => {
                  const ptAnalyses = getPatientAnalyses(p.id);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedPatient(p)}
                      className="hover:bg-porcelain/60 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-mono font-medium text-indigo-ink">
                        {p.id}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-indigo-ink">
                        {p.name || 'Anonymous Subject'}
                      </td>
                      <td className="py-3.5 px-4 text-graphite">
                        {p.age} yrs <span className="text-lavender-mist text-[10px]">({p.ageMonths || Math.round(p.age * 12)} mo)</span> • {p.gender}
                      </td>
                      <td className="py-3.5 px-4 text-graphite">
                        <div className="font-medium text-indigo-ink truncate max-w-[170px]">
                          {p.doctorName || 'Treating Doctor'}
                        </div>
                        <div className="text-[10.5px] text-lavender-mist truncate max-w-[170px]">
                          {p.institution || 'Institutional Unit'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-graphite">
                        {p.dentitionStage || 'Primary'}
                      </td>
                      <td className="py-3.5 px-4 text-graphite">
                        {p.guardianName || 'Guardian Verified'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-tag bg-bone text-indigo-ink font-mono text-xs border border-fog/50 font-medium">
                          {ptAnalyses.length} recorded
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPatient(p);
                          }}
                          className="h-7 text-xs px-3"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          View File
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Patient Detail Modal */}
      {selectedPatient && (
        <Modal
          isOpen={!!selectedPatient}
          onClose={() => setSelectedPatient(null)}
          title={`Patient Record: ${selectedPatient.id}`}
          description="Detailed pediatric profile and associated cephalometric analyses"
          maxWidth="2xl"
        >
          <div className="space-y-4 text-xs text-graphite">
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-porcelain border border-fog/40">
              <div>
                <span className="text-lavender-mist block text-[10.5px]">Subject Name</span>
                <strong className="text-indigo-ink font-medium">{selectedPatient.name || 'Anonymous'}</strong>
              </div>
              <div>
                <span className="text-lavender-mist block text-[10.5px]">Age</span>
                <strong className="text-indigo-ink font-mono font-medium">{selectedPatient.age} yrs</strong>
              </div>
              <div>
                <span className="text-lavender-mist block text-[10.5px]">Gender</span>
                <strong className="text-indigo-ink font-medium">{selectedPatient.gender}</strong>
              </div>
              <div>
                <span className="text-lavender-mist block text-[10.5px]">Dentition Stage</span>
                <strong className="text-indigo-ink font-medium">{selectedPatient.dentitionStage || 'Primary Dentition'}</strong>
              </div>
              <div>
                <span className="text-lavender-mist block text-[10.5px]">Molar Relation</span>
                <strong className="text-indigo-ink font-medium">{selectedPatient.molarRelationship || 'Flush Terminal Plane'}</strong>
              </div>
              <div>
                <span className="text-lavender-mist block text-[10.5px]">Parent / Guardian</span>
                <strong className="text-indigo-ink font-medium">{selectedPatient.guardianName || 'Guardian Verified'}</strong>
              </div>
              <div className="col-span-2 sm:col-span-3">
                <span className="text-lavender-mist block text-[10.5px]">Affiliated Institution & Doctor</span>
                <strong className="text-indigo-ink font-medium">
                  {selectedPatient.institution || 'Institutional Unit'} • {selectedPatient.doctorName || 'Treating Doctor'}
                </strong>
              </div>
            </div>

            {selectedPatient.clinicalNotes && (
              <div className="p-3.5 rounded-xl bg-paper-white border border-fog/40">
                <span className="font-medium text-indigo-ink block mb-1">Clinical Examination Notes:</span>
                <p className="text-graphite/80 leading-relaxed">{selectedPatient.clinicalNotes}</p>
              </div>
            )}

            {/* Previous Analyses for this Patient */}
            <div className="space-y-2.5 pt-2 border-t border-fog/40">
              <h4 className="font-display font-medium text-sm text-indigo-ink">
                Recorded Soft-Tissue Profile Analyses ({getPatientAnalyses(selectedPatient.id).length})
              </h4>
              <div className="space-y-2">
                {getPatientAnalyses(selectedPatient.id).map((an) => (
                  <div
                    key={an.id}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-fog/40 bg-paper-white shadow-sm"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-medium text-indigo-ink">{an.id}</span>
                        <span className="text-lavender-mist">•</span>
                        <span className="text-graphite">{new Date(an.createdAt).toLocaleDateString()}</span>
                      </div>
                      <span className="text-[11px] text-lavender-mist font-mono">
                        {an.detectedLandmarksCount} landmarks • {an.measurements.length} measurements
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          setSelectedPatient(null);
                          navigate(`${rolePrefix}/analysis/${an.id}`);
                        }}
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        Open Analysis
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
