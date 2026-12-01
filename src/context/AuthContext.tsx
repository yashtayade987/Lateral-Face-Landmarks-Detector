import React, { createContext, useContext, useState, useEffect } from 'react';
import { DoctorProfile, SubAdminType } from '../types/auth';
import { authService } from '../services/authService';

interface AuthContextType {
  currentUser: DoctorProfile | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isSubAdmin: boolean;
  isEducationalSubAdmin: boolean;
  isHospitalSubAdmin: boolean;
  isDoctor: boolean;
  isApproved: boolean;
  canLaunchScan: boolean;
  canAccessNorms: boolean;
  rolePrefix: string;
  roleDisplayName: string;
  roleBadgeLabel: string;
  doctorsList: DoctorProfile[];
  pendingCount: number;
  login: (email: string, password?: string) => Promise<DoctorProfile>;
  register: (data: {
    name: string;
    email: string;
    licenseNumber: string;
    speciality: string;
    institution: string;
    role?: 'doctor' | 'sub_admin';
    institutionType?: SubAdminType;
    subAdminType?: SubAdminType;
    phoneNumber?: string;
  }) => Promise<DoctorProfile>;
  logout: () => void;
  approveDoctor: (id: string) => void;
  rejectDoctor: (id: string, reason?: string) => void;
  suspendDoctor: (id: string) => void;
  refreshDoctors: () => void;
  switchUser: (doctorId: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<DoctorProfile | null>(() => authService.getCurrentUser());
  const [doctorsList, setDoctorsList] = useState<DoctorProfile[]>(() => authService.getDoctors());

  const refreshDoctors = () => {
    const list = authService.getDoctors();
    setDoctorsList([...list]);
    const current = authService.getCurrentUser();
    setCurrentUser(current);
  };

  useEffect(() => {
    const handleDoctorsUpdate = () => {
      setDoctorsList([...authService.getDoctors()]);
    };
    const handleSessionUpdate = (e: any) => {
      if (e && e.detail !== undefined) {
        setCurrentUser(e.detail);
      } else {
        setCurrentUser(authService.getCurrentUser());
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'cephametrix_registered_doctors_v6') {
        setDoctorsList([...authService.getDoctors()]);
      } else if (e.key === 'cephametrix_active_session_v6') {
        setCurrentUser(authService.getCurrentUser());
      }
    };

    window.addEventListener('cephametrix:doctors-updated', handleDoctorsUpdate);
    window.addEventListener('cephametrix:session-updated', handleSessionUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('cephametrix:doctors-updated', handleDoctorsUpdate);
      window.removeEventListener('cephametrix:session-updated', handleSessionUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const login = async (email: string, password?: string): Promise<DoctorProfile> => {
    const user = authService.login(email, password);
    setCurrentUser(user);
    refreshDoctors();
    return user;
  };

  const register = async (data: {
    name: string;
    email: string;
    licenseNumber: string;
    speciality: string;
    institution: string;
    role?: 'doctor' | 'sub_admin';
    institutionType?: SubAdminType;
    subAdminType?: SubAdminType;
    phoneNumber?: string;
  }): Promise<DoctorProfile> => {
    const newDoc = authService.registerDoctor(data);
    authService.setCurrentUser(newDoc);
    setCurrentUser(newDoc);
    refreshDoctors();
    return newDoc;
  };

  const logout = () => {
    authService.logout();
    setCurrentUser(null);
  };

  const approveDoctor = (id: string) => {
    authService.approveDoctor(id, currentUser || undefined);
    refreshDoctors();
  };

  const rejectDoctor = (id: string, reason?: string) => {
    authService.rejectDoctor(id, reason, currentUser || undefined);
    refreshDoctors();
  };

  const suspendDoctor = (id: string) => {
    authService.suspendDoctor(id, currentUser || undefined);
    refreshDoctors();
  };

  const switchUser = (doctorId: string) => {
    const doc = authService.getDoctorById(doctorId);
    if (doc) {
      authService.setCurrentUser(doc);
      setCurrentUser(doc);
    }
  };

  const isAuthenticated = !!currentUser;
  const isAdmin = currentUser?.role === 'admin';
  const isSubAdmin = currentUser?.role === 'sub_admin';
  const isDoctor = currentUser?.role === 'doctor';
  const isApproved = currentUser?.status === 'approved';

  // Sub-Admin Variants:
  // 1st: Educational Institute Sub-Admin (Oversight & Approvals only; no scans, no norms)
  // 2nd: Hospital Sub-Admin (Has ALL powers of the doctor + ALL powers of the sub_admin)
  const isHospitalSubAdmin =
    isSubAdmin &&
    (currentUser?.institutionType === 'hospital' ||
      currentUser?.subAdminType === 'hospital' ||
      (currentUser?.institution?.toLowerCase().includes('hospital') ?? false));

  const isEducationalSubAdmin = isSubAdmin && !isHospitalSubAdmin;

  // Hospital sub_admin has all the powers of doctor (can launch scan, can access norms)
  const canLaunchScan = isApproved && (isDoctor || isHospitalSubAdmin);
  const canAccessNorms = isDoctor || isHospitalSubAdmin;

  // URL Prefix: /admin for all admin roles (Platform Admin, Hospital Admin, College Admin)
  const rolePrefix = isAdmin || isSubAdmin ? '/admin' : '';

  // Display names everywhere: "Hospital Admin" or "College Admin"
  const roleDisplayName = isAdmin
    ? 'Platform Administrator'
    : isHospitalSubAdmin
      ? 'Hospital Admin'
      : isSubAdmin
        ? 'College Admin'
        : 'Licensed Practitioner';

  const roleBadgeLabel = isAdmin
    ? 'Admin'
    : isHospitalSubAdmin
      ? 'Hospital Admin'
      : isSubAdmin
        ? 'College Admin'
        : 'Doctor';

  // Pending count calculation:
  // For admin: pending doctors across all institutes
  // For sub_admin: pending doctors belonging to their institute
  // For doctor: 0
  const pendingCount = doctorsList.filter((d) => {
    if (d.status !== 'pending') return false;
    if (isAdmin) return true;
    if (isSubAdmin && currentUser?.institution) {
      const docInst = d.institution.toLowerCase().trim();
      const myInst = currentUser.institution.toLowerCase().trim();
      return docInst === myInst || docInst.includes(myInst) || myInst.includes(docInst);
    }
    return false;
  }).length;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        isAdmin,
        isSubAdmin,
        isEducationalSubAdmin,
        isHospitalSubAdmin,
        isDoctor,
        isApproved,
        canLaunchScan,
        canAccessNorms,
        rolePrefix,
        roleDisplayName,
        roleBadgeLabel,
        doctorsList,
        pendingCount,
        login,
        register,
        logout,
        approveDoctor,
        rejectDoctor,
        suspendDoctor,
        refreshDoctors,
        switchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
