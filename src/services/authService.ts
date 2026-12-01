import { DoctorProfile, DoctorStatus, SubAdminType } from '../types/auth';

const STORAGE_USERS_KEY = 'cephametrix_registered_doctors_v7';
const STORAGE_SESSION_KEY = 'cephametrix_active_session_v7';

export const INITIAL_DOCTORS: DoctorProfile[] = [
  {
    id: 'ADMIN-YASH-01',
    name: 'Yash Tayade',
    email: 'yashtayade987@gmail.com',
    role: 'admin',
    status: 'approved',
    licenseNumber: 'ADMIN-YT-01',
    speciality: 'Chief System Administrator & Clinical Lead',
    institution: 'All Institutes (CephaMetrics AI Global)',
    phoneNumber: '+91 99999 99999',
    createdAt: '2026-01-01T00:00:00Z',
    approvedAt: '2026-01-01T00:00:00Z',
    approvedBy: 'System',
  },
  {
    id: 'SUB-KERALA-01',
    name: 'Dr. K. Narayanan (College Admin)',
    email: 'subadmin.kerala@cephametrix.ai',
    role: 'sub_admin',
    institutionType: 'educational',
    subAdminType: 'educational',
    status: 'approved',
    licenseNumber: 'KDC-SUB-01',
    speciality: 'HOD & College Administrator',
    institution: 'Government Dental College, Thiruvananthapuram',
    phoneNumber: '+91 98470 11223',
    createdAt: '2026-01-10T00:00:00Z',
    approvedAt: '2026-01-10T00:00:00Z',
    approvedBy: 'Yash Tayade (Admin)',
  },
  {
    id: 'SUB-AIIMS-02',
    name: 'Dr. Sunita Mehta (Hospital Admin)',
    email: 'subadmin.aiims@cephametrix.ai',
    role: 'sub_admin',
    institutionType: 'hospital',
    subAdminType: 'hospital',
    status: 'approved',
    licenseNumber: 'AIIMS-SUB-02',
    speciality: 'Clinical Director & Hospital Administrator',
    institution: 'AIIMS New Delhi Dental Department',
    phoneNumber: '+91 98110 44556',
    createdAt: '2026-01-12T00:00:00Z',
    approvedAt: '2026-01-12T00:00:00Z',
    approvedBy: 'Yash Tayade (Admin)',
  },
  {
    id: 'DOC-SHEELA-01',
    name: 'Dr. Sheela S.',
    email: 'sheela.ortho@kerala.gov.in',
    role: 'doctor',
    institutionType: 'educational',
    status: 'approved',
    licenseNumber: 'DCI-KL-8824',
    speciality: 'Pedodontics & Preventive Dentistry',
    institution: 'Government Dental College, Thiruvananthapuram',
    phoneNumber: '+91 94471 23456',
    createdAt: '2026-01-15T00:00:00Z',
    approvedAt: '2026-01-15T00:00:00Z',
    approvedBy: 'Dr. K. Narayanan (College Admin)',
  },
  {
    id: 'DOC-ANANYA-02',
    name: 'Dr. Ananya Sen',
    email: 'ananya.sen@kerala.gov.in',
    role: 'doctor',
    institutionType: 'educational',
    status: 'pending',
    licenseNumber: 'DCI-KL-9102',
    speciality: 'Interceptive Orthodontics',
    institution: 'Government Dental College, Thiruvananthapuram',
    phoneNumber: '+91 94472 88990',
    createdAt: '2026-02-01T00:00:00Z',
  },
  {
    id: 'DOC-VIKRAM-01',
    name: 'Dr. Vikram Malhotra',
    email: 'vikram.malhotra@aiims.edu',
    role: 'doctor',
    institutionType: 'hospital',
    status: 'approved',
    licenseNumber: 'DCI-DL-5431',
    speciality: 'Orthodontics & Dentofacial Orthopedics',
    institution: 'AIIMS New Delhi Dental Department',
    phoneNumber: '+91 98112 33445',
    createdAt: '2026-01-18T00:00:00Z',
    approvedAt: '2026-01-18T00:00:00Z',
    approvedBy: 'Dr. Sunita Mehta (Hospital Admin)',
  },
  {
    id: 'DOC-ROHIT-02',
    name: 'Dr. Rohit Verma',
    email: 'rohit.verma@aiims.edu',
    role: 'doctor',
    institutionType: 'hospital',
    status: 'pending',
    licenseNumber: 'DCI-DL-6729',
    speciality: 'Pedodontics',
    institution: 'AIIMS New Delhi Dental Department',
    phoneNumber: '+91 98114 77889',
    createdAt: '2026-02-03T00:00:00Z',
  },
];

function getStoredDoctors(): DoctorProfile[] {
  try {
    // Purge outdated caches from prior mock doctor iterations
    localStorage.removeItem('cephametrix_registered_doctors_v1');
    localStorage.removeItem('cephametrix_registered_doctors_v2');
    localStorage.removeItem('cephametrix_registered_doctors_v3');
    localStorage.removeItem('cephametrix_registered_doctors_v4');
    localStorage.removeItem('cephametrix_registered_doctors_v5');
    localStorage.removeItem('cephametrix_registered_doctors_v6');
    localStorage.removeItem('cephametrix_active_session_v1');
    localStorage.removeItem('cephametrix_active_session_v2');
    localStorage.removeItem('cephametrix_active_session_v3');
    localStorage.removeItem('cephametrix_active_session_v4');
    localStorage.removeItem('cephametrix_active_session_v5');
    localStorage.removeItem('cephametrix_active_session_v6');

    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Failed to parse doctors from localStorage:', err);
  }
  // Initialize default
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(INITIAL_DOCTORS));
  return INITIAL_DOCTORS;
}

function saveStoredDoctors(doctors: DoctorProfile[]): void {
  try {
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(doctors));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cephametrix:doctors-updated', { detail: doctors }));
    }
  } catch (err) {
    console.warn('Failed to save doctors to localStorage:', err);
  }
}

export const authService = {
  getDoctors(): DoctorProfile[] {
    return getStoredDoctors();
  },

  getDoctorById(id: string): DoctorProfile | undefined {
    return getStoredDoctors().find((d) => d.id === id);
  },

  registerDoctor(data: {
    name: string;
    email: string;
    licenseNumber: string;
    speciality: string;
    institution: string;
    role?: 'doctor' | 'sub_admin';
    institutionType?: SubAdminType;
    subAdminType?: SubAdminType;
    phoneNumber?: string;
  }): DoctorProfile {
    const doctors = getStoredDoctors();
    const cleanEmail = data.email.toLowerCase().trim();
    const existing = doctors.find((d) => d.email.toLowerCase() === cleanEmail);
    if (existing) {
      throw new Error(`An account with email ${data.email} is already registered.`);
    }

    const assignedType = data.subAdminType || data.institutionType || 'educational';

    const newDoctor: DoctorProfile = {
      id: `DOC-REG-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
      name: data.name.startsWith('Dr.') ? data.name : `Dr. ${data.name}`,
      email: cleanEmail,
      role: data.role || 'doctor',
      institutionType: assignedType,
      subAdminType: data.role === 'sub_admin' ? assignedType : undefined,
      status: 'pending',
      licenseNumber: data.licenseNumber.trim(),
      speciality: data.speciality.trim(),
      institution: data.institution.trim(),
      phoneNumber: data.phoneNumber?.trim(),
      createdAt: new Date().toISOString(),
    };

    doctors.push(newDoctor);
    saveStoredDoctors(doctors);
    return newDoctor;
  },

  /**
   * Approves a doctor.
   * Can be performed by the platform admin OR the doctor's institute sub_admin (educational or hospital).
   */
  approveDoctor(id: string, approver?: DoctorProfile | string): DoctorProfile {
    const doctors = getStoredDoctors();
    const doc = doctors.find((d) => d.id === id);
    if (!doc) throw new Error(`Doctor with ID ${id} not found.`);

    let approverName = 'System Admin';
    if (typeof approver === 'object' && approver) {
      // Permission check: If approver is sub_admin, must match institution
      if (approver.role === 'sub_admin') {
        const docInst = doc.institution.toLowerCase().trim();
        const appInst = approver.institution.toLowerCase().trim();
        if (docInst !== appInst && !docInst.includes(appInst) && !appInst.includes(docInst)) {
          throw new Error(`Sub-Admins can only approve doctors within their own institute (${approver.institution}).`);
        }
        const subTypeLabel = approver.institutionType === 'hospital' ? 'Hospital Admin' : 'College Admin';
        approverName = `${approver.name} (${subTypeLabel})`;
      } else {
        approverName = `${approver.name} (Platform Admin)`;
      }
    } else if (typeof approver === 'string') {
      approverName = approver;
    }

    doc.status = 'approved';
    doc.approvedAt = new Date().toISOString();
    doc.approvedBy = approverName;
    delete doc.rejectionReason;

    saveStoredDoctors(doctors);

    // If current session is this doctor, update session
    const current = this.getCurrentUser();
    if (current && current.id === id) {
      this.setCurrentUser(doc);
    }

    return doc;
  },

  /**
   * Rejects a doctor.
   * Can be performed by platform admin OR institute sub_admin.
   */
  rejectDoctor(
    id: string,
    reason: string = 'License documentation could not be verified.',
    approver?: DoctorProfile | string
  ): DoctorProfile {
    const doctors = getStoredDoctors();
    const doc = doctors.find((d) => d.id === id);
    if (!doc) throw new Error(`Doctor with ID ${id} not found.`);

    if (typeof approver === 'object' && approver && approver.role === 'sub_admin') {
      const docInst = doc.institution.toLowerCase().trim();
      const appInst = approver.institution.toLowerCase().trim();
      if (docInst !== appInst && !docInst.includes(appInst) && !appInst.includes(docInst)) {
        throw new Error(`Sub-Admins can only reject doctors within their own institute (${approver.institution}).`);
      }
    }

    doc.status = 'rejected';
    doc.rejectionReason = reason;

    saveStoredDoctors(doctors);

    const current = this.getCurrentUser();
    if (current && current.id === id) {
      this.setCurrentUser(doc);
    }

    return doc;
  },

  /**
   * Suspends a doctor.
   */
  suspendDoctor(id: string, approver?: DoctorProfile | string): DoctorProfile {
    const doctors = getStoredDoctors();
    const doc = doctors.find((d) => d.id === id);
    if (!doc) throw new Error(`Doctor with ID ${id} not found.`);

    if (typeof approver === 'object' && approver && approver.role === 'sub_admin') {
      const docInst = doc.institution.toLowerCase().trim();
      const appInst = approver.institution.toLowerCase().trim();
      if (docInst !== appInst && !docInst.includes(appInst) && !appInst.includes(docInst)) {
        throw new Error(`Sub-Admins can only suspend doctors within their own institute (${approver.institution}).`);
      }
    }

    doc.status = 'suspended';
    saveStoredDoctors(doctors);

    const current = this.getCurrentUser();
    if (current && current.id === id) {
      this.setCurrentUser(doc);
    }

    return doc;
  },

  login(email: string, password?: string): DoctorProfile {
    const doctors = getStoredDoctors();
    const cleanEmail = email.toLowerCase().trim();
    const doc = doctors.find((d) => d.email.toLowerCase() === cleanEmail);
    if (!doc) {
      throw new Error(`No account found with email "${email}". Please verify credentials or register.`);
    }

    // Verify admin Yash Tayade password
    if (cleanEmail === 'yashtayade987@gmail.com' || doc.role === 'admin') {
      if (!password || password.trim() !== 'yash1234') {
        throw new Error('Incorrect password for Administrator account. Please enter "yash1234".');
      }
    }

    // Optional password verification for pre-seeded accounts if provided
    if (cleanEmail === 'subadmin.kerala@cephametrix.ai' && password && password !== 'kerala1234') {
      throw new Error('Incorrect password for Kerala Sub-Admin. Please use "kerala1234".');
    }
    if (cleanEmail === 'subadmin.aiims@cephametrix.ai' && password && password !== 'aiims1234') {
      throw new Error('Incorrect password for AIIMS Sub-Admin. Please use "aiims1234".');
    }
    if (cleanEmail === 'sheela.ortho@kerala.gov.in' && password && password !== 'doctor123') {
      throw new Error('Incorrect password for Dr. Sheela. Please use "doctor123".');
    }

    this.setCurrentUser(doc);
    return doc;
  },

  getCurrentUser(): DoctorProfile | null {
    try {
      const raw = localStorage.getItem(STORAGE_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.id || parsed.email)) {
          // Re-validate against live stored doctors list to sync any approval changes
          const doctors = getStoredDoctors();
          const live = doctors.find(
            (d) => d.id === parsed.id || d.email.toLowerCase() === (parsed.email || '').toLowerCase()
          );
          if (live) {
            return live;
          }
          return parsed;
        }
      }
    } catch (err) {
      console.warn('Failed to parse active user session:', err);
    }
    // Return null when signed out — NEVER default or auto-resurrect an admin session!
    return null;
  },

  setCurrentUser(user: DoctorProfile | null): void {
    try {
      if (user) {
        localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_SESSION_KEY);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('cephametrix:session-updated', { detail: user }));
      }
    } catch (err) {
      console.warn('Failed to save user session:', err);
    }
  },

  logout(): void {
    this.setCurrentUser(null);
  },
};
