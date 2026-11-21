/**
 * securityService.ts
 * نظام حماية الصلاحيات والأمان والرقابة المالية (صدى للبصريات والسمعيات)
 * Role-Based Access Control (RBAC), Supervisor PIN verification, and Audit Logging
 */

import { UserRole, AuditAlert, AuditActionCategory } from '../types';

const PIN_STORAGE_KEY = 'mabarzi_supervisor_pin_v1';
const DEFAULT_SUPERVISOR_PIN = '1234';

export interface RolePermissionRule {
  canAccessDashboard: boolean;
  canAccessSales: boolean;
  canAccessInsurance: boolean;
  canAccessCustomers: boolean;
  canAccessSuppliers: boolean;
  canAccessExpenses: boolean;
  canAccessBranches: boolean;
  canAccessStaff: boolean;
  canAccessSettings: boolean;
  canDeleteInvoices: boolean;
  canEditInvoices: boolean;
  canEditFinancials: boolean;
  canDeleteExpenses: boolean;
  canSendWhatsApp: boolean;
  canDeleteBranches: boolean;
  canDeleteTills: boolean;
  canDeleteBanks: boolean;
  canDeleteProducts: boolean;
  canEditBranches: boolean;
  canEditBanks: boolean;
  canResetData: boolean;
  canExportFinancials: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissionRule> = {
  admin: {
    canAccessDashboard: true,
    canAccessSales: true,
    canAccessInsurance: true,
    canAccessCustomers: true,
    canAccessSuppliers: true,
    canAccessExpenses: true,
    canAccessBranches: true,
    canAccessStaff: true,
    canAccessSettings: true,
    canDeleteInvoices: true,
    canEditInvoices: true,
    canEditFinancials: true,
    canDeleteExpenses: true,
    canSendWhatsApp: true,
    canDeleteBranches: true,
    canDeleteTills: true,
    canDeleteBanks: true,
    canDeleteProducts: true,
    canEditBranches: true,
    canEditBanks: true,
    canResetData: true,
    canExportFinancials: true
  },
  branch_manager: {
    canAccessDashboard: true,
    canAccessSales: true,
    canAccessInsurance: true,
    canAccessCustomers: true,
    canAccessSuppliers: true,
    canAccessExpenses: true,
    canAccessBranches: true,
    canAccessStaff: true,
    canAccessSettings: false,
    canDeleteInvoices: false,
    canEditInvoices: false,
    canEditFinancials: false,
    canDeleteExpenses: false,
    canSendWhatsApp: true,
    canDeleteBranches: false,
    canDeleteTills: false,
    canDeleteBanks: false,
    canDeleteProducts: false,
    canEditBranches: false,
    canEditBanks: false,
    canResetData: false,
    canExportFinancials: true
  },
  sales: {
    canAccessDashboard: false,
    canAccessSales: true,
    canAccessInsurance: true,
    canAccessCustomers: true,
    canAccessSuppliers: false,
    canAccessExpenses: true,
    canAccessBranches: false,
    canAccessStaff: false,
    canAccessSettings: false,
    canDeleteInvoices: false,
    canEditInvoices: false,
    canEditFinancials: false,
    canDeleteExpenses: false,
    canSendWhatsApp: false,
    canDeleteBranches: false,
    canDeleteTills: false,
    canDeleteBanks: false,
    canDeleteProducts: false,
    canEditBranches: false,
    canEditBanks: false,
    canResetData: false,
    canExportFinancials: false
  },
  technician: {
    canAccessDashboard: false,
    canAccessSales: true,
    canAccessInsurance: false,
    canAccessCustomers: true,
    canAccessSuppliers: false,
    canAccessExpenses: true,
    canAccessBranches: false,
    canAccessStaff: false,
    canAccessSettings: false,
    canDeleteInvoices: false,
    canEditInvoices: false,
    canEditFinancials: false,
    canDeleteExpenses: false,
    canSendWhatsApp: true,
    canDeleteBranches: false,
    canDeleteTills: false,
    canDeleteBanks: false,
    canDeleteProducts: false,
    canEditBranches: false,
    canEditBanks: false,
    canResetData: false,
    canExportFinancials: false
  }
};

export const securityService = {
  /**
   * Get configured supervisor PIN
   */
  getSupervisorPin(): string {
    if (typeof window === 'undefined') return DEFAULT_SUPERVISOR_PIN;
    try {
      return localStorage.getItem(PIN_STORAGE_KEY) || DEFAULT_SUPERVISOR_PIN;
    } catch {
      return DEFAULT_SUPERVISOR_PIN;
    }
  },

  /**
   * Verify entered PIN
   */
  verifyPin(enteredPin: string): boolean {
    const current = this.getSupervisorPin();
    return enteredPin.trim() === current.trim();
  },

  /**
   * Update supervisor PIN
   */
  setSupervisorPin(oldPin: string, newPin: string): { success: boolean; message: string } {
    if (!this.verifyPin(oldPin)) {
      return { success: false, message: 'رمز الأمان الحالي غير صحيح' };
    }
    if (!newPin || newPin.trim().length < 4) {
      return { success: false, message: 'يجب ألا يقل رمز الأمان الجديد عن 4 أرقام' };
    }
    try {
      localStorage.setItem(PIN_STORAGE_KEY, newPin.trim());
    } catch {}
    return { success: true, message: 'تم تحديث رمز أمان المشرف بنجاح' };
  },

  /**
   * Check permissions for role
   */
  can(role: UserRole, action: keyof RolePermissionRule): boolean {
    return !!ROLE_PERMISSIONS[role]?.[action];
  },

  /**
   * Check if role can access tab
   */
  canAccessTab(role: UserRole, tabId: string): boolean {
    switch (tabId) {
      case 'dashboard':
        return ROLE_PERMISSIONS[role].canAccessDashboard;
      case 'sales':
        return ROLE_PERMISSIONS[role].canAccessSales;
      case 'insurance':
        return ROLE_PERMISSIONS[role].canAccessInsurance;
      case 'customers':
        return ROLE_PERMISSIONS[role].canAccessCustomers;
      case 'suppliers':
        return ROLE_PERMISSIONS[role].canAccessSuppliers;
      case 'expenses':
        return ROLE_PERMISSIONS[role].canAccessExpenses;
      case 'branches':
        return ROLE_PERMISSIONS[role].canAccessBranches;
      case 'staff':
        return ROLE_PERMISSIONS[role].canAccessStaff;
      case 'settings':
        return ROLE_PERMISSIONS[role].canAccessSettings;
      default:
        return true;
    }
  },

  /**
   * Create an audit alert / activity log record for critical operations
   */
  createSecurityAuditAlert(
    title: string,
    description: string,
    severity: 'warning' | 'critical' | 'info' = 'warning',
    referenceId?: string,
    meta?: {
      type?: AuditAlert['type'];
      actorName?: string;
      actorRole?: UserRole;
      actionCategory?: AuditActionCategory;
      branchName?: string;
      previousValue?: string;
      newValue?: string;
      timestamp?: string;
    }
  ): AuditAlert {
    const nowIso = meta?.timestamp || new Date().toISOString();
    return {
      id: `sec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: meta?.type || 'security_event',
      title,
      description,
      severity,
      date: nowIso.slice(0, 10),
      referenceId,
      isResolved: false,
      actorName: meta?.actorName,
      actorRole: meta?.actorRole,
      actionCategory: meta?.actionCategory,
      timestamp: nowIso,
      branchName: meta?.branchName,
      previousValue: meta?.previousValue,
      newValue: meta?.newValue
    };
  }
};
