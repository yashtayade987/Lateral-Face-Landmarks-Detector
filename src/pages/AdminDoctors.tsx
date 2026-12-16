import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  UserCheck,
  UserX,
  Building2,
  FileBadge,
  Stethoscope,
  ExternalLink,
  ChevronRight,
  Sparkles,
  ArrowRight,
  Lock,
  GraduationCap
} from 'lucide-react';
import { DoctorStatus, DoctorProfile } from '../types/auth';

export const AdminDoctors: React.FC = () => {
  const navigate = useNavigate();
  const {
    currentUser,
    isAdmin,
    isSubAdmin,
    isEducationalSubAdmin,
    isHospitalSubAdmin,
    doctorsList,
    approveDoctor,
    rejectDoctor,
    suspendDoctor,
    switchUser,
    login
  } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | DoctorStatus>('all');
  const [filterInstitution, setFilterInstitution] = useState<string>('all');
  const [filterRole, setFilterRole] = useState<'all' | 'doctor' | 'hospital_admin' | 'college_admin'>('all');
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Check if current user has administrative permissions
  const hasAccess = isAdmin || isSubAdmin;

  // For Sub-Admin, determine if a doctor belongs to their institute
  const isDoctorInMyInstitute = (doc: DoctorProfile) => {
    if (isAdmin) return true;
    if (!currentUser?.institution) return false;
    const docInst = doc.institution.toLowerCase().trim();
    const myInst = currentUser.institution.toLowerCase().trim();
    return docInst === myInst || docInst.includes(myInst) || myInst.includes(docInst);
  };

  // Base list depending on role:
  // Sub-Admin only manages doctors of their institute
  // Admin manages all doctors
  const manageableDoctors = doctorsList.filter((doc) => {
    if (isAdmin) return true;
    if (isSubAdmin) return isDoctorInMyInstitute(doc);
    return false;
  });

  // Statistics
  const totalDoctors = manageableDoctors.length;
  const pendingDoctors = manageableDoctors.filter((d) => d.status === 'pending');
  const approvedDoctors = manageableDoctors.filter((d) => d.status === 'approved');
  const rejectedOrSuspended = manageableDoctors.filter(
    (d) => d.status === 'rejected' || d.status === 'suspended'
  );

  // Unique institutions for admin filter dropdown
  const uniqueInstitutions = Array.from(
    new Set(doctorsList.map((d) => d.institution).filter(Boolean))
  );

  // Filtered List sorted by: Approved -> Pending -> Rejected
  const statusPriority: Record<string, number> = {
    approved: 1,
    pending: 2,
    rejected: 3,
    suspended: 4,
  };

  const filteredList = manageableDoctors
    .filter((doc) => {
      const matchesSearch =
        doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.licenseNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.institution.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.email.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = filterStatus === 'all' ? true : doc.status === filterStatus;
      const matchesInst =
        filterInstitution === 'all' || doc.institution === filterInstitution;

      const matchesRole =
        filterRole === 'all'
          ? true
          : filterRole === 'doctor'
            ? doc.role === 'doctor'
            : filterRole === 'hospital_admin'
              ? doc.role === 'sub_admin' && (doc.institutionType === 'hospital' || doc.subAdminType === 'hospital')
              : doc.role === 'sub_admin' && (doc.institutionType === 'educational' || doc.subAdminType === 'educational');

      return matchesSearch && matchesStatus && matchesInst && matchesRole;
    })
    .sort((a, b) => {
      if (filterStatus === 'all') {
        const prioA = statusPriority[a.status] || 99;
        const prioB = statusPriority[b.status] || 99;
        if (prioA !== prioB) return prioA - prioB;
      }
      return 0;
    });

  const handleApprove = (doc: DoctorProfile) => {
    try {
      approveDoctor(doc.id);
      setActionNotice(
        `Successfully approved Dr. ${doc.name} (License: ${doc.licenseNumber}). Photogrammetric access granted.`
      );
      setTimeout(() => setActionNotice(null), 5000);
    } catch (err: any) {
      alert(err.message || 'Approval failed');
    }
  };

  const handleReject = (doc: DoctorProfile) => {
    const reason = window.prompt(
      `Enter reason for rejecting Dr. ${doc.name}:`,
      'License credentials could not be verified in State Dental Council registry.'
    );
    if (reason !== null) {
      try {
        rejectDoctor(doc.id, reason);
        setActionNotice(`Marked Dr. ${doc.name} as rejected.`);
        setTimeout(() => setActionNotice(null), 5000);
      } catch (err: any) {
        alert(err.message || 'Rejection failed');
      }
    }
  };

  const handleSuspend = (doc: DoctorProfile) => {
    if (window.confirm(`Suspend Dr. ${doc.name}'s cephalometric scan clearance?`)) {
      try {
        suspendDoctor(doc.id);
        setActionNotice(`Suspended Dr. ${doc.name}.`);
        setTimeout(() => setActionNotice(null), 5000);
      } catch (err: any) {
        alert(err.message || 'Suspension failed');
      }
    }
  };

  const handleImpersonate = (doc: DoctorProfile) => {
    switchUser(doc.id);
    if (doc.role === 'admin' || doc.role === 'sub_admin') navigate('/admin');
    else navigate('/');
  };

  // If not admin and not sub-admin, provide clean switch screen
  if (!hasAccess) {
    return (
      <div className="max-w-md mx-auto py-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-alert-rose/10 text-alert-rose flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="font-display text-2xl text-indigo-ink">Administrative Authority Required</h2>
        <p className="text-xs text-lavender-mist leading-relaxed">
          {currentUser ? (
            <>
              You are currently signed in as <strong>{currentUser.name}</strong> ({currentUser.role}). Doctor credential verification and license approval is reserved for Platform Administrators, Hospital Administrators, and College Administrators.
            </>
          ) : (
            'You must be signed in with administrative credentials to access the Doctor Licensure & Approvals registry.'
          )}
        </p>
        <button
          onClick={() => navigate('/login')}
          className="px-6 py-2.5 rounded-pill bg-indigo-ink text-paper-white text-xs font-medium shadow-lovi hover:bg-indigo-ink/90 transition-all inline-flex items-center gap-2 cursor-pointer"
        >
          <span>Sign In with Administrative Credentials</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-ink/5 border border-indigo-ink/10 text-[11px] font-medium text-indigo-ink">
            <ShieldCheck className="w-3.5 h-3.5 text-verified-green" />
            <span>
              {isAdmin
                ? 'Platform Administrator Verification Governance'
                : isHospitalSubAdmin
                  ? `Hospital Admin Governance — ${currentUser?.institution}`
                  : `College Admin Governance — ${currentUser?.institution}`}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl text-indigo-ink font-normal tracking-tight">
            {isAdmin ? 'Platform Doctor Approvals' : isHospitalSubAdmin ? 'Hospital Doctor Approvals' : 'College Doctor Approvals'}
          </h1>
          <p className="text-xs text-lavender-mist">
            {isAdmin
              ? 'Accept or review doctor licenses across all dental institutes and university departments.'
              : `Review and approve clinical licenses for doctors applying from ${currentUser?.institution}.`}
          </p>
        </div>

        {/* Quick status pill */}
        <div className="flex items-center gap-2 self-start sm:self-center max-w-full">
          <div className="px-3.5 py-1.5 rounded-full bg-paper-white border border-fog/60 shadow-xs text-xs font-sans max-w-full truncate">
            <span className="text-lavender-mist">Signed in as: </span>
            <strong className="text-indigo-ink font-medium">{currentUser?.name}</strong>{' '}
            <span className="text-[10px] text-electric-violet font-semibold">
              ({isAdmin ? 'Admin' : isHospitalSubAdmin ? 'Hospital Admin' : 'College Admin'})
            </span>
          </div>
        </div>
      </div>

      {/* Action Notice Toast */}
      {actionNotice && (
        <div className="p-3.5 rounded-2xl bg-verified-green/10 border border-verified-green/20 text-verified-green text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span className="font-medium">{actionNotice}</span>
          </div>
          <button
            onClick={() => setActionNotice(null)}
            className="text-[11px] hover:underline ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Summary Tiles: All -> Approved -> Pending -> Rejected */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. All Doctors */}
        <div className="bg-paper-white rounded-card p-6 shadow-lovi">
          <div className="flex items-center justify-between text-lavender-mist mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">
              {isAdmin ? 'All System Doctors' : 'All Institute Doctors'}
            </span>
            <Building2 className="w-4 h-4 text-indigo-ink" />
          </div>
          <div className="text-3xl font-display font-medium text-indigo-ink">
            {totalDoctors}
          </div>
          <p className="text-xs text-graphite/70 mt-1">
            {isAdmin ? 'Across all healthcare facilities' : currentUser?.institution}
          </p>
        </div>

        {/* 2. Approved Doctors */}
        <div className="bg-paper-white rounded-card p-6 shadow-lovi">
          <div className="flex items-center justify-between text-lavender-mist mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Approved Authorized</span>
            <CheckCircle2 className="w-4 h-4 text-verified-green" />
          </div>
          <div className="text-3xl font-display font-medium text-verified-green">
            {approvedDoctors.length}
          </div>
          <p className="text-xs text-graphite/70 mt-1">Full photogrammetric scan access</p>
        </div>

        {/* 3. Pending Approvals */}
        <div className="bg-paper-white rounded-card p-6 shadow-lovi">
          <div className="flex items-center justify-between text-lavender-mist mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Pending Approvals</span>
            <Clock className="w-4 h-4 text-alert-rose" />
          </div>
          <div className="text-3xl font-display font-medium text-alert-rose">
            {pendingDoctors.length}
          </div>
          <p className="text-xs text-graphite/70 mt-1">
            {isAdmin ? 'Requires admin or sub-admin review' : 'Awaiting your institute clearance'}
          </p>
        </div>

        {/* 4. Rejected & Suspended */}
        <div className="bg-paper-white rounded-card p-6 shadow-lovi">
          <div className="flex items-center justify-between text-lavender-mist mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Rejected / Denied</span>
            <XCircle className="w-4 h-4 text-lavender-mist" />
          </div>
          <div className="text-3xl font-display font-medium text-graphite">
            {rejectedOrSuspended.length}
          </div>
          <p className="text-xs text-graphite/70 mt-1">Denied or revoked clearance</p>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 w-full sm:max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-lavender-mist" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search doctors by name, license, email..."
            className="w-full h-9 pl-9 pr-3 rounded-full bg-paper-white border border-fog/60 text-xs text-indigo-ink focus:outline-none focus:border-indigo-ink shadow-3xs"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          {/* Admin institution filter */}
          {isAdmin && (
            <select
              value={filterInstitution}
              onChange={(e) => setFilterInstitution(e.target.value)}
              className="h-9 px-3 rounded-full bg-paper-white border border-fog/60 text-xs text-indigo-ink focus:outline-none shadow-3xs w-full sm:w-auto sm:max-w-[220px] truncate"
            >
              <option value="all">All Institutes</option>
              {uniqueInstitutions.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          )}

          {/* Admin role filter */}
          {isAdmin && (
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value as any)}
              className="h-9 px-3 rounded-full bg-paper-white border border-fog/60 text-xs text-indigo-ink focus:outline-none shadow-3xs w-full sm:w-auto max-w-full"
            >
              <option value="all">All Roles (Doctors & Admins)</option>
              <option value="doctor">Doctors Only</option>
              <option value="hospital_admin">Hospital Admins (admin)</option>
              <option value="college_admin">College Admins (admin)</option>
            </select>
          )}

          {/* Status Pills: All -> Approved -> Pending -> Rejected */}
          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            {(['all', 'approved', 'pending', 'rejected'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-all cursor-pointer ${filterStatus === st
                    ? 'bg-indigo-ink text-paper-white shadow-xs'
                    : 'bg-porcelain text-indigo-ink/70 hover:text-indigo-ink hover:bg-bone'
                  }`}
              >
                {st === 'all'
                  ? `All (${totalDoctors})`
                  : `${st} (${manageableDoctors.filter((d) => d.status === st).length})`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Approval Queue Cards */}
      <div className="space-y-4">
        {filteredList.length === 0 ? (
          <div className="bg-paper-white rounded-card p-12 text-center text-xs text-lavender-mist shadow-lovi">
            No doctors match the selected filter criteria.
          </div>
        ) : (
          filteredList.map((doc) => {
            const isPending = doc.status === 'pending';
            const isApproved = doc.status === 'approved';
            const isRejected = doc.status === 'rejected';
            const isSuspended = doc.status === 'suspended';

            return (
              <div
                key={doc.id}
                className="bg-paper-white rounded-card p-5 sm:p-6 shadow-lovi flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all hover:border-indigo-ink/20"
              >
                {/* Doctor Identity & Licensure Info */}
                <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-indigo-ink/5 border border-fog/60 flex items-center justify-center flex-shrink-0 text-indigo-ink font-display font-medium text-base">
                    {doc.name.replace(/^Dr\.\s*/, '').slice(0, 2).toUpperCase()}
                  </div>

                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg text-indigo-ink font-medium">
                        {doc.name}
                      </h3>
                      {doc.role === 'admin' ? (
                        <span className="px-2 py-0.5 rounded-full bg-electric-violet/15 text-indigo-ink text-[10px] font-semibold">
                          Admin Authority
                        </span>
                      ) : doc.role === 'sub_admin' ? (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 ${doc.institutionType === 'hospital' || doc.subAdminType === 'hospital'
                              ? 'bg-indigo-ink/10 text-indigo-ink border border-indigo-ink/20'
                              : 'bg-amber-800/10 text-amber-900 border border-amber-800/20'
                            }`}
                        >
                          {doc.institutionType === 'hospital' || doc.subAdminType === 'hospital' ? (
                            <>
                              <Building2 className="w-3 h-3 text-indigo-ink" />
                              <span>Hospital Admin (admin)</span>
                            </>
                          ) : (
                            <>
                              <GraduationCap className="w-3 h-3 text-amber-800" />
                              <span>College Admin (admin)</span>
                            </>
                          )}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-bone text-graphite border border-fog/60 text-[10px] font-medium flex items-center gap-1">
                          <Stethoscope className="w-3 h-3 text-verified-green" />
                          <span>Practicing Doctor</span>
                        </span>
                      )}

                      {/* Status Badge */}
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${isApproved
                            ? 'bg-verified-green/10 text-verified-green'
                            : isPending
                              ? 'bg-alert-rose/10 text-alert-rose'
                              : isRejected
                                ? 'bg-gray-100 text-graphite'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                      >
                        {isApproved && <CheckCircle2 className="w-3 h-3" />}
                        {isPending && <Clock className="w-3 h-3" />}
                        {isRejected && <XCircle className="w-3 h-3" />}
                        <span className="capitalize">{doc.status}</span>
                      </span>
                    </div>

                    <p className="text-xs text-lavender-mist font-normal">
                      {doc.speciality}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs text-graphite/80">
                      <span className="flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-lavender-mist shrink-0" />
                        <span>{doc.institution}</span>
                      </span>
                      <span className="hidden sm:inline">•</span>
                      <span className="flex items-center gap-1 font-mono text-[11px] bg-porcelain px-2 py-0.5 rounded border border-fog/60">
                        <FileBadge className="w-3 h-3 text-indigo-ink shrink-0" />
                        <span>License: {doc.licenseNumber}</span>
                      </span>
                      <span className="hidden sm:inline">•</span>
                      <span className="text-[11px] text-lavender-mist break-all">
                        {doc.email}
                      </span>
                    </div>

                    {/* Metadata: Created and Approved info */}
                    <div className="text-[11px] text-lavender-mist pt-0.5">
                      Applied on: {new Date(doc.createdAt).toLocaleDateString()}
                      {doc.approvedBy && (
                        <span className="ml-2 text-verified-green">
                          ✓ Verified by {doc.approvedBy} on {new Date(doc.approvedAt!).toLocaleDateString()}
                        </span>
                      )}
                      {doc.rejectionReason && (
                        <span className="ml-2 text-alert-rose block">
                          Reason: {doc.rejectionReason}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Controls */}
                <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
                  {isPending && (
                    <>
                      <button
                        onClick={() => handleApprove(doc)}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-pill bg-indigo-ink hover:bg-indigo-ink/90 text-paper-white text-xs font-medium shadow-lovi transition-all active:scale-[0.98] cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-verified-green" />
                        <span>Approve License</span>
                      </button>
                      <button
                        onClick={() => handleReject(doc)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-pill bg-paper-white hover:bg-bone border border-fog/80 text-alert-rose text-xs font-medium transition-all cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </>
                  )}

                  {isApproved && doc.role === 'doctor' && (
                    <button
                      onClick={() => handleSuspend(doc)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-paper-white hover:bg-bone border border-fog/80 text-graphite/70 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      <UserX className="w-3 h-3 text-alert-rose" />
                      <span>Suspend</span>
                    </button>
                  )}

                  {(isRejected || isSuspended) && (
                    <button
                      onClick={() => handleApprove(doc)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-indigo-ink text-paper-white text-[11px] font-medium hover:bg-indigo-ink/90 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3 text-verified-green" />
                      <span>Re-Approve</span>
                    </button>
                  )}

                  {/* Switch to this user */}
                  <button
                    onClick={() => handleImpersonate(doc)}
                    title={`Preview platform logged in as ${doc.name}`}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-porcelain hover:bg-bone border border-fog/60 text-[11px] text-indigo-ink font-medium transition-colors cursor-pointer"
                  >
                    <span>View as User</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
