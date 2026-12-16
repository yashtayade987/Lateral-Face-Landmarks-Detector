import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ShieldCheck,
  UserCheck,
  AlertCircle,
  Clock,
  Sparkles,
  CheckCircle2,
  Lock,
  Mail,
  Building2,
  FileCheck2,
  Stethoscope,
  ArrowRight,
  ChevronRight,
  GraduationCap
} from 'lucide-react';
import { cn } from '../utils/cn';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, logout, currentUser, switchUser, doctorsList } = useAuth();

  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Registration Form Fields & Role Selection
  const [selectedRegType, setSelectedRegType] = useState<'hospital_admin' | 'college_admin' | 'doctor'>('hospital_admin');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regLicense, setRegLicense] = useState('');
  const [regSpeciality, setRegSpeciality] = useState('Department of Craniofacial Surgery & Orthodontics');
  const [regInstitution, setRegInstitution] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const handleSelectRegType = (type: 'hospital_admin' | 'college_admin' | 'doctor') => {
    setSelectedRegType(type);
    setError(null);
    if (type === 'hospital_admin') {
      setRegSpeciality('Department of Craniofacial Surgery & Orthodontics');
    } else if (type === 'college_admin') {
      setRegSpeciality('Department of Pedodontics & Preventive Dentistry');
    } else {
      setRegSpeciality('Pedodontics & Preventive Dentistry');
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!email) {
      setError('Please provide your registered professional email address.');
      return;
    }

    try {
      const user = await login(email, password);
      // Check if redirect origin was specified
      const redirectOrigin = (location.state as any)?.from?.pathname;
      if (redirectOrigin && redirectOrigin !== '/login') {
        if (redirectOrigin.startsWith('/admin') && user.role === 'doctor') {
          navigate('/');
        } else {
          navigate(redirectOrigin);
        }
        return;
      }

      if (user.role === 'admin' || user.role === 'sub_admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please check credentials.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!regName || !regEmail || !regLicense || !regInstitution) {
      setError('Please complete all mandatory clinical license and institution fields.');
      return;
    }

    if (!acceptedTerms) {
      setError('You must affirm your clinical/institutional licensure and agreement to ethics guidelines.');
      return;
    }

    try {
      const isSubAdmin = selectedRegType === 'hospital_admin' || selectedRegType === 'college_admin';
      const role: 'doctor' | 'sub_admin' = isSubAdmin ? 'sub_admin' : 'doctor';
      const subAdminType: 'hospital' | 'educational' | undefined =
        selectedRegType === 'hospital_admin' ? 'hospital' : selectedRegType === 'college_admin' ? 'educational' : undefined;
      const derivedInstType = subAdminType || (regInstitution.toLowerCase().includes('hospital') ? 'hospital' : 'educational');

      const newDoc = await register({
        name: regName,
        email: regEmail,
        licenseNumber: regLicense,
        speciality: regSpeciality,
        institution: regInstitution,
        role: role,
        institutionType: derivedInstType,
        subAdminType: subAdminType,
        phoneNumber: regPhone,
      });

      if (selectedRegType === 'hospital_admin') {
        setSuccessMsg(
          `Hospital Admin Application Submitted! ${newDoc.name}, your registration for "${newDoc.institution}" has been logged. The Platform Administrator (Yash Tayade) will verify your hospital credentials before access to admin is activated.`
        );
      } else if (selectedRegType === 'college_admin') {
        setSuccessMsg(
          `College Admin Application Submitted! ${newDoc.name}, your registration for "${newDoc.institution}" has been logged. The Platform Administrator (Yash Tayade) will verify your academic credentials before access to admin is activated.`
        );
      } else {
        setSuccessMsg(
          `Doctor Licensure Application Submitted! ${newDoc.name}, your license application (#${newDoc.licenseNumber}) is pending review. Your institute's Administrator (${newDoc.institution}) or the Platform Administrator will review your credentials before scan access is activated.`
        );
      }

      setMode('signin');
      setEmail(newDoc.email);
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    }
  };

  const handleQuickDemo = async (demoEmail: string, demoPass?: string) => {
    setEmail(demoEmail);
    if (demoPass) setPassword(demoPass);
    try {
      const u = await login(demoEmail, demoPass);
      const redirectOrigin = (location.state as any)?.from?.pathname;
      if (redirectOrigin && redirectOrigin !== '/login') {
        if (redirectOrigin.startsWith('/admin') && u.role === 'doctor') {
          navigate('/');
        } else {
          navigate(redirectOrigin);
        }
        return;
      }

      if (u.role === 'admin' || u.role === 'sub_admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-4 sm:py-8 space-y-6 animate-in fade-in duration-300">
      {/* Brand Header */}
      <div className="text-center space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl text-indigo-ink font-normal tracking-tight">
          Clinical Practitioner & Admin Portal
        </h1>
        <p className="text-sm text-lavender-mist max-w-lg mx-auto">
          Role-Based Access: Platform Administrator, Hospital Administrators, College Administrators, and Licensed Doctors.
        </p>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex p-1 bg-paper-white rounded-pill shadow-lovi border border-fog/50 max-w-sm mx-auto">
        <button
          type="button"
          onClick={() => {
            setMode('signin');
            setError(null);
          }}
          className={`flex-1 py-2 text-xs font-medium rounded-pill transition-all cursor-pointer ${mode === 'signin'
              ? 'bg-indigo-ink text-paper-white shadow-xs'
              : 'text-indigo-ink/70 hover:text-indigo-ink'
            }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError(null);
          }}
          className={`flex-1 py-2 text-xs font-medium rounded-pill transition-all cursor-pointer ${mode === 'register'
              ? 'bg-indigo-ink text-paper-white shadow-xs'
              : 'text-indigo-ink/70 hover:text-indigo-ink'
            }`}
        >
          Register License
        </button>
      </div>

      {/* Main Form Card */}
      <div className="bg-paper-white rounded-card p-4 sm:p-8 shadow-lovi space-y-6">
        {/* Error notification */}
        {error && (
          <div className="p-3.5 rounded-2xl bg-alert-rose/10 border border-alert-rose/20 text-alert-rose text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Success notification */}
        {successMsg && (
          <div className="p-3.5 rounded-2xl bg-verified-green/10 border border-verified-green/20 text-verified-green text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-semibold block">Application Submitted</span>
              <p className="text-graphite">{successMsg}</p>
            </div>
          </div>
        )}

        {/* Pending Approval Notice if current user is pending */}
        {currentUser && currentUser.status === 'pending' && mode === 'signin' && (
          <div className="p-4 rounded-2xl bg-bone border border-fog/80 text-xs space-y-2">
            <div className="flex items-center gap-2 text-indigo-ink font-medium">
              <Clock className="w-4 h-4 text-electric-violet" />
              <span>Account Status: Pending Clinical Verification</span>
            </div>
            <p className="text-graphite/80 leading-relaxed">
              Dr. {currentUser.name}, your license application (#{currentUser.licenseNumber}) for {currentUser.institution} is awaiting review. Your institute's Sub-Admin or the platform Administrator can accept your clearance.
            </p>
          </div>
        )}

        {/* Active Session Notice if user is already signed in */}
        {currentUser && currentUser.status === 'approved' && mode === 'signin' && (
          <div className="p-4 rounded-2xl bg-paper-white border border-verified-green/30 text-xs space-y-2.5 shadow-3xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-verified-green flex-shrink-0" />
                <span className="text-indigo-ink font-medium">
                  Currently Signed In: <strong>{currentUser.name}</strong> ({currentUser.role})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (currentUser.role === 'admin' || currentUser.role === 'sub_admin') {
                      navigate('/admin');
                    } else {
                      navigate('/');
                    }
                  }}
                  className="px-3 py-1.5 rounded-pill bg-indigo-ink text-paper-white text-xs font-medium hover:bg-indigo-ink/90 cursor-pointer"
                >
                  Enter Workspace &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="px-3 py-1.5 rounded-pill bg-alert-rose/10 text-alert-rose text-xs font-medium hover:bg-alert-rose/20 cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {mode === 'signin' ? (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-indigo-ink">Practitioner / Admin Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3 text-lavender-mist" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. yashtayade987@gmail.com, subadmin.kerala@cephametrix.ai, or doctor email"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-indigo-ink">Password</label>
                <span className="text-[11px] text-lavender-mist">Admin: "yash1234"</span>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-lavender-mist" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (yash1234 for Admin)"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-3 rounded-pill bg-indigo-ink hover:bg-indigo-ink/90 text-paper-white text-xs font-medium shadow-lovi transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Sign In to Clinical Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-5">
            {/* Step 1: Prominent Role / Clearance Selector */}
            <div className="space-y-2.5 pb-3 border-b border-fog/60">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-indigo-ink">
                  Select Registration Clearance & Role
                </span>
                <span className="text-[10px] text-lavender-mist">
                  Hospital Admin, College Admin, or Clinical Doctor
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* 1. Hospital Admin */}
                <button
                  type="button"
                  onClick={() => handleSelectRegType('hospital_admin')}
                  className={cn(
                    "p-3.5 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col justify-between group",
                    selectedRegType === 'hospital_admin'
                      ? "border-indigo-ink bg-indigo-ink/5 ring-2 ring-indigo-ink/20 shadow-sm"
                      : "border-fog/70 bg-paper-white hover:bg-bone hover:border-fog"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 rounded-xl bg-indigo-ink/10 flex items-center justify-center text-indigo-ink group-hover:scale-105 transition-transform">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-ink text-paper-white text-[9.5px] font-mono font-medium">
                        admin
                      </span>
                    </div>
                    <h4 className="font-display font-medium text-xs text-indigo-ink">Hospital Admin</h4>
                    <p className="text-[10.5px] text-graphite/80 leading-snug mt-1">
                      For hospital medical directors, dental surgery heads & clinic administrators.
                    </p>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-fog/40 flex items-center justify-between text-[10px] text-indigo-ink font-medium">
                    <span>Clinical Scans & Approvals</span>
                    {selectedRegType === 'hospital_admin' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-verified-green" />
                    ) : (
                      <span className="text-lavender-mist">Select &rarr;</span>
                    )}
                  </div>
                </button>

                {/* 2. College Admin */}
                <button
                  type="button"
                  onClick={() => handleSelectRegType('college_admin')}
                  className={cn(
                    "p-3.5 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col justify-between group",
                    selectedRegType === 'college_admin'
                      ? "border-amber-600 bg-amber-500/5 ring-2 ring-amber-500/20 shadow-sm"
                      : "border-fog/70 bg-paper-white hover:bg-bone hover:border-fog"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-800 group-hover:scale-105 transition-transform">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-amber-800 text-paper-white text-[9.5px] font-mono font-medium">
                        admin
                      </span>
                    </div>
                    <h4 className="font-display font-medium text-xs text-indigo-ink">College Admin</h4>
                    <p className="text-[10.5px] text-graphite/80 leading-snug mt-1">
                      For dental college deans, academic HODs & university department heads.
                    </p>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-fog/40 flex items-center justify-between text-[10px] text-amber-900 font-medium">
                    <span>Academic Oversight & Reports</span>
                    {selectedRegType === 'college_admin' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-verified-green" />
                    ) : (
                      <span className="text-lavender-mist">Select &rarr;</span>
                    )}
                  </div>
                </button>

                {/* 3. Practicing Doctor */}
                <button
                  type="button"
                  onClick={() => handleSelectRegType('doctor')}
                  className={cn(
                    "p-3.5 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col justify-between group",
                    selectedRegType === 'doctor'
                      ? "border-verified-green bg-verified-green/5 ring-2 ring-verified-green/20 shadow-sm"
                      : "border-fog/70 bg-paper-white hover:bg-bone hover:border-fog"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 rounded-xl bg-verified-green/10 flex items-center justify-center text-verified-green group-hover:scale-105 transition-transform">
                        <Stethoscope className="w-4 h-4" />
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-verified-green text-paper-white text-[9.5px] font-mono font-medium">
                        Doctor (/)
                      </span>
                    </div>
                    <h4 className="font-display font-medium text-xs text-indigo-ink">Practicing Doctor</h4>
                    <p className="text-[10.5px] text-graphite/80 leading-snug mt-1">
                      For pediatric dentists, orthodontists & general dental practitioners.
                    </p>
                  </div>
                  <div className="mt-2.5 pt-2 border-t border-fog/40 flex items-center justify-between text-[10px] text-verified-green font-medium">
                    <span>Individual Patient Scans</span>
                    {selectedRegType === 'doctor' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-verified-green" />
                    ) : (
                      <span className="text-lavender-mist">Select &rarr;</span>
                    )}
                  </div>
                </button>
              </div>
            </div>

            {/* Role Context & Authority Banner */}
            {selectedRegType === 'hospital_admin' && (
              <div className="p-3.5 rounded-2xl bg-indigo-ink/5 border border-indigo-ink/15 text-xs text-indigo-ink flex items-start gap-3">
                <Building2 className="w-4 h-4 text-indigo-ink flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-xs">Hospital Admin Clearance (admin)</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-indigo-ink/10 text-indigo-ink text-[9.5px] font-mono font-medium">
                      Full Clinical + Admin Authority
                    </span>
                  </div>
                  <p className="text-[11px] text-graphite/80 leading-relaxed">
                    Hospital Admins hold full clinical authority to launch cephalometric scans, inspect research norms, and approve clinical doctors applying from this hospital.
                  </p>
                </div>
              </div>
            )}

            {selectedRegType === 'college_admin' && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 flex items-start gap-3">
                <GraduationCap className="w-4 h-4 text-amber-800 flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-xs">College Admin Clearance (admin)</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-amber-800/10 text-amber-900 text-[9.5px] font-mono font-medium">
                      Academic Oversight Authority
                    </span>
                  </div>
                  <p className="text-[11px] text-graphite/80 leading-relaxed">
                    College Admins manage academic department approvals, student and faculty credentials, and college-wide clinical reports without direct patient scan launching or norm modifications.
                  </p>
                </div>
              </div>
            )}

            {selectedRegType === 'doctor' && (
              <div className="p-3.5 rounded-2xl bg-verified-green/10 border border-verified-green/20 text-xs text-verified-green flex items-start gap-3">
                <Stethoscope className="w-4 h-4 text-verified-green flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-xs text-indigo-ink">Practicing Doctor License (Clinical Workspace)</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-verified-green/15 text-verified-green text-[9.5px] font-mono font-medium">
                      Scan Authority
                    </span>
                  </div>
                  <p className="text-[11px] text-graphite/80 leading-relaxed">
                    Practicing doctors have full authority to upload patient profile photos, adjust 5px landmarks, calibrate camera distance, and generate all 10 cephalometric outputs.
                  </p>
                </div>
              </div>
            )}

            {/* Dynamic Registration Fields */}
            {selectedRegType === 'hospital_admin' ? (
              /* HOSPITAL ADMIN FORM: Hospital Name, Head of Institute Name, Hospital Email ID, Institutional License No */
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Hospital Name</label>
                    <input
                      type="text"
                      value={regInstitution}
                      onChange={(e) => setRegInstitution(e.target.value)}
                      placeholder="Enter hospital name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Head of Institute Name</label>
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Enter head of institute / medical director name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Hospital Email ID</label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="Enter official hospital email ID"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Institutional License No</label>
                    <input
                      type="text"
                      value={regLicense}
                      onChange={(e) => setRegLicense(e.target.value)}
                      placeholder="Enter institutional license no (e.g. NABH / DCI)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink font-mono placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Hospital Clinical Department / Division</label>
                    <select
                      value={regSpeciality}
                      onChange={(e) => setRegSpeciality(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                    >
                      <option value="Department of Craniofacial Surgery & Orthodontics">
                        Department of Craniofacial Surgery & Orthodontics
                      </option>
                      <option value="Pedodontics & Preventive Dental Clinic">
                        Pedodontics & Preventive Dental Clinic
                      </option>
                      <option value="Maxillofacial Surgery & Facial Aesthetics">
                        Maxillofacial Surgery & Facial Aesthetics
                      </option>
                      <option value="Hospital Dental Services & Surgery">
                        Hospital Dental Services & Surgery
                      </option>
                      <option value="Interceptive Orthodontics Unit">
                        Interceptive Orthodontics Unit
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Hospital Office Phone / Helpline</label>
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="Enter hospital office phone / helpline"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                    />
                  </div>
                </div>
              </div>
            ) : selectedRegType === 'college_admin' ? (
              /* COLLEGE ADMIN FORM: College Name, Head of Institute Name, College Email ID, Institutional License No */
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Dental College / University Name</label>
                    <input
                      type="text"
                      value={regInstitution}
                      onChange={(e) => setRegInstitution(e.target.value)}
                      placeholder="Enter dental college or university name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Head of Institute Name (Dean / Principal / HOD)</label>
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Enter dean / principal / HOD name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">College Email ID</label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="Enter official college email ID"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Institutional License No</label>
                    <input
                      type="text"
                      value={regLicense}
                      onChange={(e) => setRegLicense(e.target.value)}
                      placeholder="Enter institutional license no (e.g. DCI code)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink font-mono placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Academic Department / Faculty</label>
                    <select
                      value={regSpeciality}
                      onChange={(e) => setRegSpeciality(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                    >
                      <option value="Department of Pedodontics & Preventive Dentistry">
                        Department of Pedodontics & Preventive Dentistry
                      </option>
                      <option value="Department of Orthodontics & Dentofacial Orthopedics">
                        Department of Orthodontics & Dentofacial Orthopedics
                      </option>
                      <option value="Faculty of Dental Sciences & Academic Board">
                        Faculty of Dental Sciences & Academic Board
                      </option>
                      <option value="Interceptive Pedodontics Academic Division">
                        Interceptive Pedodontics Academic Division
                      </option>
                      <option value="Postgraduate Clinical Orthodontics Unit">
                        Postgraduate Clinical Orthodontics Unit
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">College Office Phone / Extension</label>
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="Enter college office phone / extension"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* DOCTOR REGISTRATION FORM */
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Doctor Full Professional Name</label>
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Enter doctor full professional name"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Professional Clinical Email</label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="Enter professional clinical email"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">State Dental Council License # (DCI)</label>
                    <input
                      type="text"
                      value={regLicense}
                      onChange={(e) => setRegLicense(e.target.value)}
                      placeholder="Enter State Dental Council license #"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink font-mono placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Affiliated Hospital or Dental College</label>
                    <input
                      type="text"
                      value={regInstitution}
                      onChange={(e) => setRegInstitution(e.target.value)}
                      placeholder="Enter affiliated hospital or dental college"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Speciality & Department</label>
                    <select
                      value={regSpeciality}
                      onChange={(e) => setRegSpeciality(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                    >
                      <option value="Pedodontics & Preventive Dentistry">
                        Pedodontics & Preventive Dentistry
                      </option>
                      <option value="Orthodontics & Dentofacial Orthopedics">
                        Orthodontics & Dentofacial Orthopedics
                      </option>
                      <option value="Interceptive Orthodontics">
                        Interceptive Orthodontics
                      </option>
                      <option value="Craniofacial Surgery & Aesthetics">
                        Craniofacial Surgery & Aesthetics
                      </option>
                      <option value="General Dental Practice">
                        General Dental Practice
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-indigo-ink">Contact Phone (Optional)</label>
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-porcelain border border-fog/80 text-xs text-indigo-ink placeholder:text-lavender-mist focus:outline-none focus:ring-2 focus:ring-indigo-ink/20"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Licensure & Governance Affirmation */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 rounded text-indigo-ink focus:ring-indigo-ink/30 cursor-pointer"
                  required
                />
                <span className="text-[11px] text-graphite/80 leading-relaxed">
                  {selectedRegType === 'hospital_admin'
                    ? 'I affirm that I am authorized to register on behalf of this hospital under clinical dental governance guidelines. Clearance is activated upon Platform Administrator review.'
                    : selectedRegType === 'college_admin'
                      ? 'I affirm that I am authorized to register on behalf of this dental college / university under academic dental governance guidelines. Clearance is activated upon Platform Administrator review.'
                      : 'I affirm my clinical licensure and understand that approvals are accepted by my institute\'s Administrator or the Platform Administrator under medical governance guidelines.'}
                </span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full mt-3 py-3 rounded-pill bg-indigo-ink hover:bg-indigo-ink/90 text-paper-white text-xs font-medium shadow-lovi transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {selectedRegType === 'hospital_admin'
                  ? 'Register Hospital Admin License & Clearance'
                  : selectedRegType === 'college_admin'
                    ? 'Register College Admin Clearance'
                    : 'Submit Doctor License Application'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        )}

        {/* Quick Demo One-Click Role Testing */}
        <div className="pt-4 border-t border-fog/50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-lavender-mist">
            <span className="font-medium text-indigo-ink/80">⚡ Quick Demo One-Click Logins:</span>
            <span className="text-[10px]">Test each role & routing</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* 1. Super Admin */}
            <button
              type="button"
              onClick={() => handleQuickDemo('yashtayade987@gmail.com', 'yash1234')}
              className="p-3 rounded-xl bg-bone hover:bg-porcelain text-xs text-left border border-fog/60 transition-all group cursor-pointer"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-medium text-indigo-ink">Yash Tayade</span>
                <span className="px-1.5 py-0.2 rounded-full bg-electric-violet/15 text-indigo-ink text-[9px] font-bold shrink-0">
                  Admin (/admin)
                </span>
              </div>
              <p className="text-[10px] text-lavender-mist truncate mt-0.5">
                All Platform Reports • No Scan • Approves Any Doctor
              </p>
            </button>

            {/* 2. College Admin Kerala */}
            <button
              type="button"
              onClick={() => handleQuickDemo('subadmin.kerala@cephametrix.ai')}
              className="p-3 rounded-xl bg-bone hover:bg-porcelain text-xs text-left border border-fog/60 transition-all group cursor-pointer"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-medium text-indigo-ink">Dr. K. Narayanan</span>
                <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-900 text-[9px] font-bold shrink-0">
                  College Admin (admin)
                </span>
              </div>
              <p className="text-[10px] text-lavender-mist truncate mt-0.5">
                Dental College Admin • Governance & Approvals • Academic Reports
              </p>
            </button>

            {/* 3. Hospital Admin AIIMS */}
            <button
              type="button"
              onClick={() => handleQuickDemo('subadmin.aiims@cephametrix.ai')}
              className="p-3 rounded-xl bg-bone hover:bg-porcelain text-xs text-left border border-fog/60 transition-all group cursor-pointer"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-medium text-indigo-ink">Dr. Sunita Mehta</span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-ink/10 text-indigo-ink text-[9px] font-medium shrink-0">
                  Hospital Admin (admin)
                </span>
              </div>
              <p className="text-[10px] text-lavender-mist truncate mt-0.5">
                Hospital Admin • Can Launch Scans & Norms • Approvals & Reports
              </p>
            </button>

            {/* 4. Doctor Kerala (Approved) */}
            <button
              type="button"
              onClick={() => handleQuickDemo('sheela.ortho@kerala.gov.in')}
              className="p-3 rounded-xl bg-bone hover:bg-porcelain text-xs text-left border border-fog/60 transition-all group cursor-pointer"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-medium text-indigo-ink">Dr. Sheela S.</span>
                <span className="px-1.5 py-0.2 rounded-full bg-verified-green/15 text-verified-green text-[9px] font-bold shrink-0">
                  Doctor (/)
                </span>
              </div>
              <p className="text-[10px] text-lavender-mist truncate mt-0.5">
                Can Launch Scans • Norms Active • Own Reports Only
              </p>
            </button>

            {/* 5. Doctor AIIMS (Pending Approval) */}
            <button
              type="button"
              onClick={() => handleQuickDemo('rohit.verma@aiims.edu')}
              className="p-3 rounded-xl bg-bone hover:bg-porcelain text-xs text-left border border-fog/60 transition-all group cursor-pointer sm:col-span-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-medium text-indigo-ink">Dr. Rohit Verma (AIIMS)</span>
                <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 text-[9px] font-bold shrink-0">
                  Doctor — Pending Verification
                </span>
              </div>
              <p className="text-[10px] text-lavender-mist truncate mt-0.5">
                Pending Approval • Sub-Admin Dr. Sunita Mehta or Admin Yash can approve
              </p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
