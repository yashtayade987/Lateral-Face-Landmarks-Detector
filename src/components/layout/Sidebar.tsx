import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  History,
  Users,
  BookOpen,
  FileText,
  Settings,
  Sun,
  Moon,
  Activity,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Building2
} from 'lucide-react';
import { useThemeStore } from '../../store/useThemeStore';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/cn';

export const Sidebar: React.FC = () => {
  const { theme, toggleTheme } = useThemeStore();
  const {
    currentUser,
    isAdmin,
    isSubAdmin,
    isEducationalSubAdmin,
    isHospitalSubAdmin,
    isDoctor,
    rolePrefix,
    pendingCount
  } = useAuth();

  const navItems = isDoctor
    ? [
      { to: '/', label: 'Overview', icon: LayoutDashboard },
      { to: '/new-analysis', label: 'New Analysis', icon: PlusCircle, badge: 'AI' },
      { to: '/history', label: 'Analysis History', icon: History },
      { to: '/patients', label: 'Patient Records', icon: Users },
      { to: '/reference', label: 'Norms Reference', icon: BookOpen },
      { to: '/reports', label: 'Reports', icon: FileText },
      { to: '/settings', label: 'Settings', icon: Settings },
    ]
    : isAdmin
      ? [
        { to: '/admin', label: 'Overview', icon: LayoutDashboard },
        { to: '/admin/history', label: 'Analysis History', icon: History },
        { to: '/admin/patients', label: 'Patient Records', icon: Users },
        { to: '/admin/reports', label: 'Reports', icon: FileText },
        { to: '/admin/doctors', label: 'Doctor Approvals', icon: ShieldCheck, badge: pendingCount > 0 ? String(pendingCount) : undefined },
        { to: '/admin/settings', label: 'Settings', icon: Settings },
      ]
      : isHospitalSubAdmin
        ? [
          { to: '/admin', label: 'Overview', icon: LayoutDashboard },
          { to: '/new-analysis', label: 'New Analysis', icon: PlusCircle, badge: 'AI' },
          { to: '/admin/history', label: 'Analysis History', icon: History },
          { to: '/admin/patients', label: 'Patient Records', icon: Users },
          { to: '/reference', label: 'Norms Reference', icon: BookOpen },
          { to: '/admin/reports', label: 'Reports', icon: FileText },
          { to: '/admin/doctors', label: 'Doctor Approvals', icon: ShieldCheck, badge: pendingCount > 0 ? String(pendingCount) : undefined },
          { to: '/admin/settings', label: 'Settings', icon: Settings },
        ]
        : [
          { to: '/admin', label: 'Overview', icon: LayoutDashboard },
          { to: '/admin/history', label: 'Analysis History', icon: History },
          { to: '/admin/patients', label: 'Patient Records', icon: Users },
          { to: '/admin/reports', label: 'Reports', icon: FileText },
          { to: '/admin/doctors', label: 'Doctor Approvals', icon: ShieldCheck, badge: pendingCount > 0 ? String(pendingCount) : undefined },
          { to: '/admin/settings', label: 'Settings', icon: Settings },
        ];

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col justify-between border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors select-none">
      {/* Top Branding */}
      <div>
        <div className="p-5 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-sky-700 text-white shadow-sm shadow-sky-500/20">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base tracking-tight text-slate-900 dark:text-slate-100">
                  CephaMetrics<span className="text-sky-600 dark:text-sky-400">.ai</span>
                </span>
                <span className="text-[10px] uppercase font-semibold px-1.5 py-0.2 bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 rounded">
                  v2.4
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {isAdmin ? 'System Admin Portal' : isHospitalSubAdmin ? 'Hospital Admin' : isSubAdmin ? 'College Admin' : 'Facial Soft-Tissue Analysis'}
              </p>
            </div>
          </div>

          {/* Research Paper Citation pill */}
          <div className="mt-4 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
            <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 font-semibold mb-1">
              <span className="flex items-center gap-1 text-sky-600 dark:text-sky-400">
                <Sparkles className="w-3 h-3" /> Research Basis
              </span>
              <span className="text-[10px] text-slate-400 font-mono">IJCPD 2019</span>
            </div>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-tight">
              Preschool Children Normative Study (Thiruvananthapuram, Kerala)
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/' || item.to === '/admin' || item.to === '/sub_admin'}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all group',
                  isActive
                    ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <item.icon
                      className={cn(
                        'w-4 h-4 transition-colors',
                        isActive
                          ? 'text-sky-600 dark:text-sky-400'
                          : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                      )}
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-sky-600 text-white">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom Section: Theme, Documentation & User Profile */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
        <div className="flex items-center justify-between px-2 py-1">
          <button
            onClick={toggleTheme}
            className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          >
            {theme === 'light' ? (
              <>
                <Moon className="w-4 h-4 text-slate-500" />
                <span>Dark Theme</span>
              </>
            ) : (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Light Theme</span>
              </>
            )}
          </button>

          <a
            href="https://www.ijcpd.com"
            target="_blank"
            rel="noreferrer"
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Open Research Publication"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* User Card */}
        <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
          <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200">
            {currentUser?.name.replace(/^Dr\.\s*/, '').slice(0, 2).toUpperCase() || 'CM'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {currentUser?.name || 'Practitioner'}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
              <Building2 className="w-2.5 h-2.5 flex-shrink-0" />
              {currentUser?.institution || 'CephaMetrics Lab'}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};
