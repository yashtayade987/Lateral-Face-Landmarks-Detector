import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/auth';

interface ProtectedRouteProps {
  children: React.ReactElement;
  allowedRoles?: UserRole[];
  requireApproval?: boolean;
  requireScanAuthority?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  requireApproval = false,
  requireScanAuthority = false,
}) => {
  const { currentUser, isAuthenticated, isApproved, canLaunchScan, rolePrefix } = useAuth();
  const location = useLocation();

  // If user is not authenticated, redirect to /login preserving origin
  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If route requires an approved license and doctor is pending/rejected
  if (requireApproval && !isApproved) {
    return <Navigate to="/login" replace />;
  }

  // If route requires active clinical scan authority (Hospital Admin or Doctor)
  if (requireScanAuthority && !canLaunchScan) {
    return <Navigate to={rolePrefix || '/'} replace />;
  }

  // If role is restricted
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to={rolePrefix || '/'} replace />;
  }

  return children;
};

