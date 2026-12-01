import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { Dashboard } from './pages/Dashboard';
import { NewAnalysis } from './pages/NewAnalysis';
import { AnalysisResults } from './pages/AnalysisResults';
import { AnalysisHistory } from './pages/AnalysisHistory';
import { PatientRecords } from './pages/PatientRecords';
import { MeasurementReference } from './pages/MeasurementReference';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { Login } from './pages/Login';
import { AdminDoctors } from './pages/AdminDoctors';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

/**
 * Smart Root Redirector:
 * - Unauthenticated visitors land on public Dashboard (overview)
 * - Admin and Sub-Admin (Hospital Admin, College Admin) users automatically land on /admin
 * - Logged-in Doctors land on / (practitioner Dashboard)
 */
const RootRedirect: React.FC = () => {
  const { isAuthenticated, isAdmin, isHospitalSubAdmin, isSubAdmin } = useAuth();
  if (!isAuthenticated) return <Dashboard />;
  if (isAdmin || isHospitalSubAdmin || isSubAdmin) return <Navigate to="/admin" replace />;
  return <Dashboard />;
};


export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<AppLayout />}>
            {/* Common / Auth / Public */}
            <Route path="/login" element={<Login />} />
            <Route path="/reference" element={<MeasurementReference />} />

            {/* Doctor Routes (prefix "") */}
            <Route path="/" element={<RootRedirect />} />
            <Route
              path="/new-analysis"
              element={
                <ProtectedRoute allowedRoles={['doctor', 'sub_admin']} requireApproval requireScanAuthority>
                  <NewAnalysis />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analysis/:id"
              element={
                <ProtectedRoute allowedRoles={['doctor', 'sub_admin', 'admin']}>
                  <AnalysisResults />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analysis"
              element={
                <ProtectedRoute allowedRoles={['doctor', 'sub_admin', 'admin']}>
                  <AnalysisResults />
                </ProtectedRoute>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedRoute allowedRoles={['doctor']}>
                  <AnalysisHistory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patients"
              element={
                <ProtectedRoute allowedRoles={['doctor']}>
                  <PatientRecords />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedRoute allowedRoles={['doctor']}>
                  <Reports />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute allowedRoles={['doctor']}>
                  <Settings />
                </ProtectedRoute>
              }
            />

            {/* Admin & Sub-Admin (Hospital Admin, College Admin) Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin', 'sub_admin']}>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/overview"
              element={
                <ProtectedRoute allowedRoles={['admin', 'sub_admin']}>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/doctors"
              element={
                <ProtectedRoute allowedRoles={['admin', 'sub_admin']}>
                  <AdminDoctors />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/history"
              element={
                <ProtectedRoute allowedRoles={['admin', 'sub_admin']}>
                  <AnalysisHistory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/patients"
              element={
                <ProtectedRoute allowedRoles={['admin', 'sub_admin']}>
                  <PatientRecords />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute allowedRoles={['admin', 'sub_admin']}>
                  <Reports />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/analysis/:id"
              element={
                <ProtectedRoute allowedRoles={['admin', 'sub_admin']}>
                  <AnalysisResults />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/analysis"
              element={
                <ProtectedRoute allowedRoles={['admin', 'sub_admin']}>
                  <AnalysisResults />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute allowedRoles={['admin', 'sub_admin']}>
                  <Settings />
                </ProtectedRoute>
              }
            />
            {/* Scans and Norms redirects */}
            <Route path="/admin/new-analysis" element={<Navigate to="/new-analysis" replace />} />
            <Route path="/admin/reference" element={<Navigate to="/reference" replace />} />

            {/* Backward-compatibility /HAdmin, /EAdmin, /sub_admin route redirects to /admin */}
            <Route path="/HAdmin" element={<Navigate to="/admin" replace />} />
            <Route path="/HAdmin/overview" element={<Navigate to="/admin" replace />} />
            <Route path="/HAdmin/doctors" element={<Navigate to="/admin/doctors" replace />} />
            <Route path="/HAdmin/history" element={<Navigate to="/admin/history" replace />} />
            <Route path="/HAdmin/patients" element={<Navigate to="/admin/patients" replace />} />
            <Route path="/HAdmin/reports" element={<Navigate to="/admin/reports" replace />} />
            <Route path="/HAdmin/analysis/:id" element={<Navigate to="/admin/history" replace />} />
            <Route path="/HAdmin/analysis" element={<Navigate to="/admin/history" replace />} />
            <Route path="/HAdmin/settings" element={<Navigate to="/admin/settings" replace />} />
            <Route path="/HAdmin/new-analysis" element={<Navigate to="/new-analysis" replace />} />
            <Route path="/HAdmin/reference" element={<Navigate to="/reference" replace />} />
            <Route path="/HAdmin/*" element={<Navigate to="/admin" replace />} />

            <Route path="/EAdmin" element={<Navigate to="/admin" replace />} />
            <Route path="/EAdmin/overview" element={<Navigate to="/admin" replace />} />
            <Route path="/EAdmin/doctors" element={<Navigate to="/admin/doctors" replace />} />
            <Route path="/EAdmin/history" element={<Navigate to="/admin/history" replace />} />
            <Route path="/EAdmin/patients" element={<Navigate to="/admin/patients" replace />} />
            <Route path="/EAdmin/reports" element={<Navigate to="/admin/reports" replace />} />
            <Route path="/EAdmin/analysis/:id" element={<Navigate to="/admin/history" replace />} />
            <Route path="/EAdmin/analysis" element={<Navigate to="/admin/history" replace />} />
            <Route path="/EAdmin/settings" element={<Navigate to="/admin/settings" replace />} />
            <Route path="/EAdmin/new-analysis" element={<Navigate to="/admin" replace />} />
            <Route path="/EAdmin/reference" element={<Navigate to="/admin" replace />} />
            <Route path="/EAdmin/*" element={<Navigate to="/admin" replace />} />

            <Route path="/sub_admin" element={<Navigate to="/admin" replace />} />
            <Route path="/sub_admin/overview" element={<Navigate to="/admin" replace />} />
            <Route path="/sub_admin/doctors" element={<Navigate to="/admin/doctors" replace />} />
            <Route path="/sub_admin/history" element={<Navigate to="/admin/history" replace />} />
            <Route path="/sub_admin/patients" element={<Navigate to="/admin/patients" replace />} />
            <Route path="/sub_admin/reports" element={<Navigate to="/admin/reports" replace />} />
            <Route path="/sub_admin/analysis/:id" element={<Navigate to="/admin/history" replace />} />
            <Route path="/sub_admin/analysis" element={<Navigate to="/admin/history" replace />} />
            <Route path="/sub_admin/settings" element={<Navigate to="/admin/settings" replace />} />
            <Route path="/sub_admin/new-analysis" element={<Navigate to="/new-analysis" replace />} />
            <Route path="/sub_admin/reference" element={<Navigate to="/reference" replace />} />
            <Route path="/sub_admin/*" element={<Navigate to="/admin" replace />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
