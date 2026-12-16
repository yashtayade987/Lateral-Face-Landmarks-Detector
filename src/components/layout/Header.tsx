import React, { useState, useEffect, useRef } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import {
  Cpu,
  ShieldCheck,
  ChevronDown,
  Upload,
  History as HistoryIcon,
  Users,
  Settings as SettingsIcon,
  LogOut,
  FileText,
  Activity,
  Menu,
  X,
  Building2,
  Stethoscope
} from 'lucide-react';
import { aiService } from '../../services/aiService';
import loviLogo from '../../assets/lovi-logo.png';
import { useAuth } from '../../context/AuthContext';

export const Header: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    currentUser,
    isAdmin,
    isSubAdmin,
    isEducationalSubAdmin,
    isHospitalSubAdmin,
    isDoctor,
    rolePrefix,
    pendingCount,
    logout,
    switchUser,
    doctorsList
  } = useAuth();

  const [isAiOnline, setIsAiOnline] = useState<boolean>(true);
  const [roboflowConfig, setRoboflowConfig] = useState<any>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    aiService.checkHealth().then((online) => setIsAiOnline(online));
    aiService.getRoboflowConfig().then((cfg) => setRoboflowConfig(cfg));
  }, [location.pathname]);

  // Close menus when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  // Click outside to close user menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Determine navigation links based on role:
  // - Logged Out: Overview (/), Norms (/reference), Sign In (/login)
  // - Admin: /admin/*, NO 'New Scan', NO 'Norms'
  // - Educational Sub-Admin: /sub_admin/*, NO 'New Scan', NO 'Norms'
  // - Hospital Sub-Admin: /sub_admin/*, HAS all doctor powers (New Scan, Norms) + sub_admin powers (Doctor Approvals)
  // - Doctor: /*, has 'New Scan' and 'Norms'
  const navLinks = !currentUser
    ? [
      { to: '/', label: 'Overview' },
      { to: '/reference', label: 'Norms' },
      { to: '/login', label: 'Sign In' },
    ]
    : isDoctor
      ? [
        { to: '/', label: 'Overview' },
        { to: '/new-analysis', label: 'New Scan' },
        { to: '/history', label: 'History' },
        { to: '/patients', label: 'Patients' },
        { to: '/reference', label: 'Norms' },
        { to: '/reports', label: 'Reports' },
        { to: '/settings', label: 'Settings' },
      ]
      : isAdmin
        ? [
          { to: '/admin', label: 'Overview' },
          { to: '/admin/history', label: 'History' },
          { to: '/admin/patients', label: 'Patients' },
          { to: '/admin/reports', label: 'Reports' },
          { to: '/admin/doctors', label: 'Doctor Approvals', badge: pendingCount },
          { to: '/admin/settings', label: 'Settings' },
        ]
        : isHospitalSubAdmin
          ? [
            // Hospital Admin: has all powers of doctor + all powers of sub_admin
            { to: '/admin', label: 'Overview' },
            { to: '/new-analysis', label: 'New Scan' },
            { to: '/admin/history', label: 'History' },
            { to: '/admin/patients', label: 'Patients' },
            { to: '/reference', label: 'Norms' },
            { to: '/admin/reports', label: 'Reports' },
            { to: '/admin/doctors', label: 'Doctor Approvals', badge: pendingCount },
            { to: '/admin/settings', label: 'Settings' },
          ]
          : [
            // College/Educational Sub-Admin: governance & approvals only (no scan, no norms)
            { to: '/admin', label: 'Overview' },
            { to: '/admin/history', label: 'History' },
            { to: '/admin/patients', label: 'Patients' },
            { to: '/admin/reports', label: 'Reports' },
            { to: '/admin/doctors', label: 'Doctor Approvals', badge: pendingCount },
            { to: '/admin/settings', label: 'Settings' },
          ];

  const handleSwitchUser = (targetId: string) => {
    const target = doctorsList.find((d) => d.id === targetId);
    switchUser(targetId);
    setUserMenuOpen(false);
    if (target?.role === 'admin' || target?.role === 'sub_admin') {
      navigate('/admin');
    } else {
      navigate('/');
    }
  };

  const canScan = isDoctor || isHospitalSubAdmin;
  const scanPath = '/new-analysis';

  return (
    <header className="sticky top-0 z-30 w-full bg-paper-white/95 backdrop-blur-md border-b border-fog/60 px-3 sm:px-6 lg:px-8 py-2.5 transition-all">
      <div className="w-full relative flex items-center justify-between gap-2">

        {/* =========================================================================
            GROUP 1 (LEFT): BRAND IDENTITY & CEPHAMETRICS BADGE (EXTREME LEFT)
           ========================================================================= */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-shrink z-10">
          <Link to={rolePrefix || '/'} className="flex items-center gap-2 group shrink-0">
            <img
              src={loviLogo}
              alt="Lóvi Logo"
              className="h-6 sm:h-7 w-auto object-contain transition-transform group-hover:scale-105"
            />
          </Link>

          <span className="hidden min-[360px]:inline-flex text-[9px] sm:text-[10px] uppercase font-bold tracking-wider sm:tracking-widest px-2 sm:px-2.5 py-0.5 rounded-full bg-electric-violet/10 text-indigo-ink border border-electric-violet/25 select-none whitespace-nowrap shadow-3xs">
            CephaMetrics
          </span>

          {/* Role badge */}
          {isAdmin && (
            <span className="hidden sm:inline-flex text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-electric-violet/15 text-indigo-ink border border-electric-violet/30">
              Admin Portal
            </span>
          )}
          {isHospitalSubAdmin && (
            <span className="hidden sm:inline-flex text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
              Hospital Admin
            </span>
          )}
          {isEducationalSubAdmin && (
            <span className="hidden sm:inline-flex text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300">
              College Admin
            </span>
          )}
        </div>

        {/* =========================================================================
            GROUP 2 (CENTER): PRIMARY NAVIGATION PILL CONTAINER (EXACTLY CENTERED)
           ========================================================================= */}
        <nav className="hidden lg:flex items-center justify-center absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-porcelain/90 p-1 rounded-full border border-fog/60 shadow-3xs z-10 pointer-events-auto">
          <div className="flex items-center gap-0.5 sm:gap-1">
            {navLinks.map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap flex items-center gap-1.5 ${active
                      ? 'bg-indigo-ink text-paper-white shadow-xs'
                      : 'text-indigo-ink/75 hover:text-indigo-ink hover:bg-paper-white/80'
                    }`}
                >
                  <span>{link.label}</span>
                  {link.badge !== undefined && link.badge > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-alert-rose text-white animate-pulse">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* =========================================================================
            GROUP 3 (RIGHT): AI STATUS, SCAN CTA, & DOCTOR PROFILE (EXTREME RIGHT)
           ========================================================================= */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 z-10 ml-auto">

          {/* Roboflow AI Status Pill */}
          <Link
            to={currentUser ? `${rolePrefix}/settings` : '/login'}
            title="Configure Roboflow AI Engine"
            className="hidden md:flex items-center gap-2 h-9 px-3.5 rounded-full bg-porcelain hover:bg-bone border border-fog/80 text-xs transition-colors whitespace-nowrap shadow-3xs"
          >
            <span className="flex h-2 w-2 relative">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isAiOnline ? 'bg-verified-green' : 'bg-alert-rose'} opacity-75`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${isAiOnline ? 'bg-verified-green' : 'bg-alert-rose'}`}></span>
            </span>
            <span className="text-[11px] font-sans font-medium text-graphite flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-indigo-ink" />
              <span>
                AI:{' '}
                <strong className="text-indigo-ink font-semibold">
                  {roboflowConfig?.is_configured ? `Roboflow` : 'Roboflow'}
                </strong>
              </span>
            </span>
          </Link>

          {/* User Account / Profile Pill with Dropdown */}
          <div className="relative" ref={menuRef}>
            {currentUser ? (
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-1.5 sm:gap-2 h-9 px-2.5 sm:px-3 rounded-full bg-bone hover:bg-porcelain border border-fog/80 text-xs transition-all text-indigo-ink shadow-xs whitespace-nowrap cursor-pointer max-w-[175px] sm:max-w-none"
              >
                <div className="w-5 h-5 rounded-full bg-indigo-ink text-paper-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                  {currentUser.name.replace(/^Dr\.\s*/, '').slice(0, 1)}
                </div>
                <span className="font-medium max-w-[170px] truncate hidden sm:inline">
                  {currentUser.name}
                </span>
                {currentUser.role === 'admin' ? (
                  <span className="px-1.5 py-0.2 rounded-full bg-electric-violet/15 text-indigo-ink text-[9px] font-bold">
                    Admin
                  </span>
                ) : isHospitalSubAdmin ? (
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-bold">
                    Hospital Admin
                  </span>
                ) : isEducationalSubAdmin ? (
                  <span className="px-1.5 py-0.2 rounded-full bg-sky-100 text-sky-800 text-[9px] font-bold">
                    College Admin
                  </span>
                ) : currentUser.status === 'pending' ? (
                  <span className="px-1.5 py-0.2 rounded-full bg-alert-rose/15 text-alert-rose text-[9px] font-bold">
                    Pending
                  </span>
                ) : (
                  <span className="px-1.5 py-0.2 rounded-full bg-verified-green/15 text-verified-green text-[9px] font-bold">
                    Doctor
                  </span>
                )}
                <ChevronDown className="w-3 h-3 text-lavender-mist flex-shrink-0" />
              </button>
            ) : (
              <Link
                to="/login"
                className="flex items-center h-9 px-4 rounded-pill bg-indigo-ink text-paper-white text-xs font-medium shadow-lovi hover:bg-indigo-ink/90 transition-all whitespace-nowrap"
              >
                Sign In
              </Link>
            )}

            {/* Dropdown Menu */}
            {userMenuOpen && currentUser && (
              <div className="fixed left-3 right-3 top-14 sm:left-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-72 max-h-[80dvh] overflow-y-auto bg-paper-white rounded-card p-3 shadow-lovi border border-fog/60 z-50 space-y-2 animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="px-2 py-1.5 border-b border-fog/40">
                  <p className="text-xs font-semibold text-indigo-ink truncate">
                    {currentUser.name}
                  </p>
                  <p className="text-[10px] text-lavender-mist truncate">
                    {currentUser.email}
                  </p>
                  <div className="mt-1 flex flex-col gap-0.5">
                    <span className="text-[10px] text-graphite/80 font-mono truncate">
                      License: {currentUser.licenseNumber}
                    </span>
                    <span className="text-[10px] text-graphite/70 truncate flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-lavender-mist flex-shrink-0" />
                      {currentUser.institution}
                    </span>
                    {currentUser.role === 'sub_admin' && (
                      <span className="text-[9.5px] text-indigo-ink font-semibold mt-0.5">
                        Role: {isHospitalSubAdmin ? 'Hospital Admin' : 'College Admin'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Role Specific Shortcuts */}
                <div className="space-y-1">
                  {/* Start scan for doctor AND hospital sub_admin */}
                  {canScan && (
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate(scanPath);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl hover:bg-porcelain text-left text-xs text-indigo-ink font-medium flex items-center gap-2 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-indigo-ink" />
                      <span>Start Facial & Profile Scan</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate(`${rolePrefix}/history`);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl hover:bg-porcelain text-left text-xs text-indigo-ink font-medium flex items-center gap-2 cursor-pointer"
                  >
                    <HistoryIcon className="w-3.5 h-3.5 text-indigo-ink" />
                    <span>Analysis History</span>
                  </button>

                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate(`${rolePrefix}/patients`);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl hover:bg-porcelain text-left text-xs text-indigo-ink font-medium flex items-center gap-2 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-indigo-ink" />
                    <span>Patients Registry</span>
                  </button>

                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate(`${rolePrefix}/reports`);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl hover:bg-porcelain text-left text-xs text-indigo-ink font-medium flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-indigo-ink" />
                    <span>Clinical Reports</span>
                  </button>

                  {(isAdmin || isSubAdmin) && (
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigate(`${rolePrefix}/doctors`);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl hover:bg-porcelain text-left text-xs text-indigo-ink font-medium flex items-center justify-between cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-verified-green" />
                        <span>Doctor Approvals Queue</span>
                      </span>
                      {pendingCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-alert-rose text-white">
                          {pendingCount}
                        </span>
                      )}
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate(`${rolePrefix}/settings`);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-xl hover:bg-porcelain text-left text-xs text-indigo-ink font-medium flex items-center gap-2 cursor-pointer"
                  >
                    <SettingsIcon className="w-3.5 h-3.5 text-indigo-ink" />
                    <span>Settings & Roboflow AI</span>
                  </button>
                </div>

                {/* Account Switcher */}
                <div className="pt-2 border-t border-fog/40">
                  <p className="text-[10px] font-medium text-lavender-mist uppercase tracking-wider px-2 mb-1">
                    Switch Active Account
                  </p>
                  <div className="space-y-0.5 max-h-40 overflow-y-auto">
                    {doctorsList
                      .filter((d) => d.id !== currentUser.id)
                      .map((d) => (
                        <button
                          key={d.id}
                          onClick={() => handleSwitchUser(d.id)}
                          className="w-full px-2 py-1.5 rounded-lg text-left text-[11px] text-graphite hover:bg-porcelain flex items-center justify-between cursor-pointer"
                        >
                          <div className="min-w-0 pr-1">
                            <p className="font-medium truncate text-indigo-ink">{d.name}</p>
                            <p className="text-[9px] text-lavender-mist truncate">{d.institution}</p>
                          </div>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold capitalize whitespace-nowrap ${d.role === 'admin'
                              ? 'bg-electric-violet/15 text-indigo-ink'
                              : d.role === 'sub_admin' && (d.institutionType === 'hospital' || d.subAdminType === 'hospital')
                                ? 'bg-emerald-100 text-emerald-800'
                                : d.role === 'sub_admin'
                                  ? 'bg-sky-100 text-sky-800'
                                  : 'bg-bone text-graphite'
                            }`}>
                            {d.role === 'sub_admin'
                              ? d.institutionType === 'hospital' || d.subAdminType === 'hospital'
                                ? 'Hospital Admin'
                                : 'College Admin'
                              : d.role}
                          </span>
                        </button>
                      ))}
                  </div>
                </div>

                {/* Logout Button */}
                <div className="pt-2 border-t border-fog/40">
                  <button
                    onClick={() => {
                      logout();
                      setUserMenuOpen(false);
                      navigate('/login');
                    }}
                    className="w-full px-2 py-1.5 rounded-lg text-left text-xs text-alert-rose hover:bg-alert-rose/10 flex items-center gap-2 font-medium cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Navigation Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden flex items-center justify-center w-9 h-9 rounded-full bg-bone hover:bg-porcelain border border-fog/80 text-indigo-ink transition-colors cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-2.5 pt-2 border-t border-fog/40 pb-2 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex flex-col gap-1 bg-porcelain/95 p-2 rounded-2xl border border-fog/60">
            {navLinks.map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-all flex items-center justify-between ${active
                      ? 'bg-indigo-ink text-paper-white shadow-xs'
                      : 'text-indigo-ink/80 hover:text-indigo-ink hover:bg-paper-white/80'
                    }`}
                >
                  <span>{link.label}</span>
                  {link.badge !== undefined && link.badge > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-alert-rose text-white">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {/* AI Engine Status in Mobile Drawer */}
            <Link
              to={currentUser ? `${rolePrefix}/settings` : '/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="mt-1 px-3.5 py-2 rounded-xl bg-paper-white/80 border border-fog/60 text-xs font-medium flex items-center justify-between text-indigo-ink"
            >
              <span className="flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-indigo-ink" />
                <span>AI Engine: <strong>Roboflow</strong></span>
              </span>
              <span className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span className={`inline-flex rounded-full h-2 w-2 ${isAiOnline ? 'bg-verified-green' : 'bg-alert-rose'}`} />
                <span className={isAiOnline ? 'text-verified-green' : 'text-alert-rose'}>
                  {isAiOnline ? 'Online' : 'Offline'}
                </span>
              </span>
            </Link>

            {/* Mobile Profile & Sign Out CTA if signed in */}
            {currentUser && (
              <div className="pt-2 mt-1 border-t border-fog/60 flex items-center justify-between px-2">
                <div className="min-w-0 pr-2">
                  <p className="text-xs font-semibold text-indigo-ink truncate">{currentUser.name}</p>
                  <p className="text-[10px] text-lavender-mist truncate">{currentUser.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                    navigate('/login');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-alert-rose/10 text-alert-rose text-xs font-medium hover:bg-alert-rose/20 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
