export type UserRole = 'admin' | 'sub_admin' | 'doctor';
export type SubAdminType = 'educational' | 'hospital';
export type DoctorStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface DoctorProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: DoctorStatus;
  licenseNumber: string;
  speciality: string;
  institution: string;
  institutionType?: SubAdminType;
  subAdminType?: SubAdminType;
  phoneNumber?: string;
  createdAt: string;
  approvedAt?: string;
  approvedBy?: string;
  rejectionReason?: string;
}

export interface AuthState {
  currentUser: DoctorProfile | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isSubAdmin: boolean;
  isEducationalSubAdmin: boolean;
  isHospitalSubAdmin: boolean;
  isDoctor: boolean;
}
