/**
 * securityService.ts
 * نظام حماية الصلاحيات والأمان والرقابة المالية (المبرزي للبصريات والسمعيات)
 * Role-Based Access Control (RBAC), Supervisor PIN verification, and Audit Logging
 */

import { UserRole, AuditAlert, AuditActionCategory } from '../types';

const PIN_STORAGE_KEY = 'sada_supervisor_pin_v2';
const LEGACY_PIN_STORAGE_KEY = 'mabarzi_supervisor_pin_v1';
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

export const normalizeRole = (role: UserRole): 'admin' | 'sales' =>
  role === 'admin' ? 'admin' : 'sales';

const ADMIN_PERMISSIONS: RolePermissionRule = {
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
};

const SALES_PERMISSIONS: RolePermissionRule = {
  canAccessDashboard: false,
  canAccessSales: true,
  canAccessInsurance: false,
  canAccessCustomers: false,
  canAccessSuppliers: true, // Restricted inside SuppliersView strictly to daily lens/frame purchase entry
  canAccessExpenses: true, // Restricted inside ExpensesWorkshopView strictly to daily operational expense entry
  canAccessBranches: false,
  canAccessStaff: true, // Restricted inside StaffAttendanceAdvancesView strictly to daily personal advances entry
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
};

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissionRule> = {
  admin: ADMIN_PERMISSIONS,
  branch_manager: SALES_PERMISSIONS,
  sales: SALES_PERMISSIONS,
  technician: SALES_PERMISSIONS
};

const normalizePinValue = (raw: string): string =>
  String(raw || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[\s\u200E\u200F\u202A-\u202E]+/g, '');

export const securityService = {
  /**
   * Get configured supervisor PIN
   */
  getSupervisorPin(): string {
    if (typeof window === 'undefined') return DEFAULT_SUPERVISOR_PIN;
    try {
      const v2 = localStorage.getItem(PIN_STORAGE_KEY);
      if (v2 && normalizePinValue(v2).length > 0) return normalizePinValue(v2);
      const legacy = localStorage.getItem(LEGACY_PIN_STORAGE_KEY);
      if (legacy && normalizePinValue(legacy).length > 0) {
        const normalizedLegacy = normalizePinValue(legacy);
        localStorage.setItem(PIN_STORAGE_KEY, normalizedLegacy);
        return normalizedLegacy;
      }
      return DEFAULT_SUPERVISOR_PIN;
    } catch {
      return DEFAULT_SUPERVISOR_PIN;
    }
  },

  /**
   * Check whether default PIN is still active
   */
  isDefaultPinActive(): boolean {
    return this.getSupervisorPin() === DEFAULT_SUPERVISOR_PIN;
  },

  /**
   * Verify entered PIN (supports Arabic/English numerals and strips whitespace)
   */
  verifyPin(enteredPin: string): boolean {
    const current = this.getSupervisorPin();
    const cleaned = normalizePinValue(enteredPin);
    return cleaned.length > 0 && cleaned === current;
  },

  /**
   * Update supervisor PIN (takes effect immediately in RBAC login verification)
   */
  setSupervisorPin(oldPin: string, newPin: string): { success: boolean; message: string } {
    if (!this.verifyPin(oldPin)) {
      return { success: false, message: 'رمز الأمان الحالي غير صحيح' };
    }
    const cleanedNew = normalizePinValue(newPin);
    if (cleanedNew.length < 4) {
      return { success: false, message: 'يجب ألا يقل رمز الأمان الجديد عن 4 أرقام أو أحرف' };
    }
    if (cleanedNew.length > 20) {
      return { success: false, message: 'يجب ألا يتجاوز رمز الأمان الجديد 20 خانة' };
    }
    try {
      localStorage.setItem(PIN_STORAGE_KEY, cleanedNew);
    } catch {}
    return { success: true, message: 'تم تحديث وتفعيل رمز الدخول الإداري الجديد بنجاح' };
  },

  /**
   * Restore default supervisor PIN (Admin backup recovery option)
   */
  resetSupervisorPinToDefault(): { success: boolean; message: string } {
    try {
      localStorage.setItem(PIN_STORAGE_KEY, DEFAULT_SUPERVISOR_PIN);
    } catch {}
    return {
      success: true,
      message: 'تمت استعادة رمز الدخول الإداري الافتراضي بنجاح'
    };
  },

  /**
   * Check permissions for role
   */
  can(role: UserRole, action: keyof RolePermissionRule): boolean {
    return !!ROLE_PERMISSIONS[normalizeRole(role)]?.[action];
  },

  /**
   * Check if role can access tab
   */
  canAccessTab(role: UserRole, tabId: string): boolean {
    const rule = ROLE_PERMISSIONS[normalizeRole(role)];
    switch (tabId) {
      case 'dashboard':
        return rule.canAccessDashboard;
      case 'sales':
        return rule.canAccessSales;
      case 'insurance':
        return rule.canAccessInsurance;
      case 'customers':
        return rule.canAccessCustomers;
      case 'suppliers':
        return rule.canAccessSuppliers;
      case 'expenses':
        return rule.canAccessExpenses;
      case 'branches':
        return rule.canAccessBranches;
      case 'staff':
        return rule.canAccessStaff;
      case 'settings':
        return rule.canAccessSettings;
      default:
        return false;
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
