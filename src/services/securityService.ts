/**
 * securityService.ts
 * نظام حماية الصلاحيات والأمان والرقابة المالية (المبرزي للبصريات والسمعيات)
 * Role-Based Access Control (RBAC), Supervisor PIN verification, and Audit Logging
 */

import { UserRole, AuditAlert, AuditActionCategory } from '../types';

const PIN_STORAGE_KEY = 'sada_supervisor_pin_v2';
const LEGACY_PIN_STORAGE_KEY = 'mabarzi_supervisor_pin_v1';

export interface RolePermissionRule {
  canAccessDashboard: boolean;
  canAccessSales: boolean;
  canAccessReceipts: boolean;
  canAccessLabOrders: boolean;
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

export type EffectiveUserRole = 'admin' | 'branch_manager' | 'sales';

export const normalizeRole = (role: UserRole): EffectiveUserRole => {
  if (role === 'admin') return 'admin';
  if (role === 'branch_manager') return 'branch_manager';
  return 'sales';
};

const ADMIN_PERMISSIONS: RolePermissionRule = {
  canAccessDashboard: true,
  canAccessSales: true,
  canAccessReceipts: true,
  canAccessLabOrders: true,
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

const BRANCH_MANAGER_PERMISSIONS: RolePermissionRule = {
  canAccessDashboard: false,
  canAccessSales: true,
  canAccessReceipts: true,
  canAccessLabOrders: true,
  canAccessInsurance: false,
  canAccessCustomers: false,
  canAccessSuppliers: true, // Branch-isolated purchases & lab orders management
  canAccessExpenses: true, // Branch-isolated daily operational expenses entry
  canAccessBranches: false,
  canAccessStaff: true, // Branch-isolated staff advances entry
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
};

const SALES_PERMISSIONS: RolePermissionRule = {
  canAccessDashboard: false,
  canAccessSales: true, // Strictly Sales & Invoices + Receipt Vouchers only
  canAccessReceipts: true,
  canAccessLabOrders: false,
  canAccessInsurance: false,
  canAccessCustomers: false,
  canAccessSuppliers: false,
  canAccessExpenses: false,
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
};

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissionRule> = {
  admin: ADMIN_PERMISSIONS,
  branch_manager: BRANCH_MANAGER_PERMISSIONS,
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
    if (typeof window === 'undefined') return '';
    try {
      const v2 = localStorage.getItem(PIN_STORAGE_KEY);
      if (v2 && normalizePinValue(v2).length > 0) return normalizePinValue(v2);
      const legacy = localStorage.getItem(LEGACY_PIN_STORAGE_KEY);
      if (legacy && normalizePinValue(legacy).length > 0) {
        const normalizedLegacy = normalizePinValue(legacy);
        localStorage.setItem(PIN_STORAGE_KEY, normalizedLegacy);
        return normalizedLegacy;
      }
      return '';
    } catch {
      return '';
    }
  },

  /**
   * Report whether no local supervisor PIN is configured.
   */
  isDefaultPinActive(): boolean {
    return this.getSupervisorPin().length === 0;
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

  /** Clear the local PIN; secure admin authentication must be configured separately. */
  clearSupervisorPin(): { success: boolean; message: string } {
    try {
      localStorage.removeItem(PIN_STORAGE_KEY);
      localStorage.removeItem(LEGACY_PIN_STORAGE_KEY);
    } catch {
      return { success: false, message: 'تعذر إزالة رمز المشرف المحلي' };
    }
    return {
      success: true,
      message: 'تم تعطيل رمز المشرف المحلي؛ يلزم إعداد مصادقة خلفية موثوقة'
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
