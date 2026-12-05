import {
  AuditAlert,
  AuthUserSession,
  BankDepositConfirmation,
  BranchItem,
  CashTillItem,
  CenterInfo,
  CustomerGroupItem,
  CustomerItem,
  ExternalLabOrder,
  InsuranceClaimRecord,
  InvoiceRecord,
  StaffMember
} from '../types';
import { normalizeRole, securityService } from '../services/securityService';

export const REVOCATION_ALERT_MESSAGE = 'تم إيقاف صلاحية الدخول، يرجى مراجعة الإدارة';

export const OWNER_PRIMARY_PHONE = '733367588';

/**
 * Converts Arabic-Indic (٠-٩) and Extended Arabic-Indic (۰-۹) digits to English ASCII (0-9).
 */
export function normalizeAsciiDigits(raw: string): string {
  return String(raw || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

/**
 * Sanitizes phone input by converting Arabic digits to English and removing spaces/separators.
 */
export function sanitizePhoneInput(raw: string): string {
  return normalizeAsciiDigits(raw).replace(/[\s\-\(\)\u200E\u200F\u202A-\u202E]+/g, '');
}

/**
 * Sanitizes PIN input by converting Arabic digits to English and removing all spaces/marks.
 */
export function sanitizePinInput(raw: string): string {
  return normalizeAsciiDigits(raw).replace(/[\s\u200E\u200F\u202A-\u202E]+/g, '');
}

/**
 * Normalizes Yemeni/Arabic/international phone numbers to comparable local digits.
 */
export function normalizePhoneDigits(rawPhone: string): string {
  let digits = normalizeAsciiDigits(rawPhone).replace(/\D/g, '');
  if (digits.startsWith('00967') && digits.length > 9) {
    digits = digits.slice(5);
  } else if (digits.startsWith('967') && digits.length > 9) {
    digits = digits.slice(3);
  }
  if (digits.startsWith('0') && digits.length === 10) {
    digits = digits.slice(1);
  }
  return digits;
}

/**
 * Ensures the trusted Owner / General Manager & Accountant record is never lost, deactivated,
 * or overwritten across localStorage edits or Firestore staff collection syncs.
 */
export function ensureOwnerStaffRecord(
  staffList: StaffMember[],
  center?: CenterInfo
): StaffMember[] {
  const safeList = Array.isArray(staffList) ? [...staffList] : [];
  const supervisorPin = sanitizePinInput(securityService.getSupervisorPin()) || '1234';
  const centerPhoneClean = normalizePhoneDigits(center?.phone || '');
  const ownerPhone = centerPhoneClean.length >= 6 ? centerPhoneClean : OWNER_PRIMARY_PHONE;

  const ownerIdx = safeList.findIndex(
    (s) =>
      s.id === 'staff-01' ||
      (s.email && s.email.trim().toLowerCase() === 'admin@mabarzi-optics.ye') ||
      (s.email && s.email.trim().toLowerCase() === 'mahboobmabrzy@gmail.com')
  );

  if (ownerIdx >= 0) {
    const existing = safeList[ownerIdx];
    const existingPhone = normalizePhoneDigits(existing.phone || '');
    const existingPin = sanitizePinInput(existing.pin || '');
    safeList[ownerIdx] = {
      ...existing,
      id: existing.id || 'staff-01',
      role: 'admin',
      active: true,
      phone: existingPhone.length >= 6 ? existing.phone : ownerPhone,
      email: existing.email || 'admin@mabarzi-optics.ye',
      pin: existingPin.length >= 4 ? existingPin : supervisorPin
    };
    return safeList;
  }

  const hasAnyActiveAdmin = safeList.some(
    (s) => normalizeRole(s.role) === 'admin' && s.active !== false && normalizePhoneDigits(s.phone).length >= 6
  );
  if (hasAnyActiveAdmin) {
    return safeList;
  }

  const defaultOwner: StaffMember = {
    id: 'staff-01',
    name: 'محسن السقاف (المدير والمحاسب المالي)',
    role: 'admin',
    roleLabel: 'مدير عام ومحاسب مالي',
    profession: 'مدير عام ومحاسب مالي معتمد',
    hireDate: '2023-01-10',
    branchId: 'br-mabarzi-main',
    branchName: center?.name || 'المركز الرئيسي - شارع الزبيري',
    phone: ownerPhone,
    email: 'admin@mabarzi-optics.ye',
    salaryYER: 380000,
    baseSalaryYER: 380000,
    commissionPercentage: 0,
    shift: 'دوام كامل',
    workingHours: '9:00 ص - 9:00 م',
    maxAdvanceLimitYER: 150000,
    currentAdvanceBalanceYER: 0,
    pin: supervisorPin,
    assignedCashTillId: 'till-mabarzi-main',
    assignedCustomerGroupId: 'grp-branch-main',
    active: true
  };

  return [defaultOwner, ...safeList];
}

export interface PhonePinAuthResult {
  ok: boolean;
  errorCode?:
    | 'missing'
    | 'missing_phone'
    | 'missing_pin'
    | 'no_pin'
    | 'not_found'
    | 'suspended'
    | 'wrong_pin'
    | 'no_branch';
  message?: string;
  session?: AuthUserSession;
}

/**
 * Safely resolves an invited employee from URL parameters (?staff=<id> or ?phone=<phone>)
 * without ever trusting or embedding PINs in query strings.
 */
export function findInvitedStaffByQuery(
  staff: StaffMember[],
  rawStaffId?: string | null,
  rawPhone?: string | null,
  center?: CenterInfo
): StaffMember | null {
  const protectedStaff = ensureOwnerStaffRecord(staff, center);
  const cleanId = String(rawStaffId || '').trim();
  if (cleanId) {
    const byId = protectedStaff.find((s) => s.id === cleanId);
    if (byId) return byId;
  }
  const cleanPhone = normalizePhoneDigits(rawPhone || '');
  if (cleanPhone.length >= 6) {
    const byPhone =
      protectedStaff.find((s) => s.active !== false && normalizePhoneDigits(s.phone) === cleanPhone) ||
      protectedStaff.find((s) => normalizePhoneDigits(s.phone) === cleanPhone);
    if (byPhone) return byPhone;
  }
  return null;
}

/**
 * Authenticates an employee or General Manager strictly using registered phone + PIN.
 * Enforces active-status check, PIN match, and strict branch/till/group routing.
 */
export function authenticateStaffByPhoneAndPin(
  rawPhone: string,
  rawPin: string,
  staff: StaffMember[],
  branches: BranchItem[],
  cashTills: CashTillItem[],
  customerGroups: CustomerGroupItem[],
  center?: CenterInfo
): PhonePinAuthResult {
  const cleanPhone = normalizePhoneDigits(rawPhone);
  const cleanPin = sanitizePinInput(rawPin);

  if (cleanPhone.length < 6) {
    return {
      ok: false,
      errorCode: 'missing_phone',
      message: 'يرجى إدخال رقم الجوال المسجل كاملاً (لا يقل عن 6 أرقام).'
    };
  }

  if (!cleanPin) {
    return {
      ok: false,
      errorCode: 'missing_pin',
      message: 'يرجى إدخال رمز الدخول الشخصي (PIN).'
    };
  }

  const protectedStaff = ensureOwnerStaffRecord(staff, center);
  const matchedCandidates = protectedStaff.filter((s) => normalizePhoneDigits(s.phone) === cleanPhone);

  if (matchedCandidates.length > 0) {
    // Prefer an active member matching PIN, then any active member, else suspended member
    const activeCandidates = matchedCandidates.filter((s) => s.active !== false);
    if (activeCandidates.length === 0) {
      return {
        ok: false,
        errorCode: 'suspended',
        message: REVOCATION_ALERT_MESSAGE
      };
    }

    const member =
      activeCandidates.find((s) => {
        const expected = sanitizePinInput(s.pin || '');
        const isAdm = normalizeRole(s.role) === 'admin';
        return (expected.length > 0 && cleanPin === expected) || (isAdm && securityService.verifyPin(cleanPin));
      }) || activeCandidates[0];

    const normalizedRole = normalizeRole(member.role);
    const expectedPin = sanitizePinInput(member.pin || '');
    if (normalizedRole !== 'admin' && expectedPin.length === 0) {
      return {
        ok: false,
        errorCode: 'no_pin',
        message: 'لم يتم تعيين رمز دخول (PIN) لهذا الحساب بعد، يرجى مراجعة المدير العام لتعيين الرمز وتفعيله.'
      };
    }

    const isPinValid =
      normalizedRole === 'admin'
        ? (expectedPin.length > 0 && cleanPin === expectedPin) || securityService.verifyPin(cleanPin)
        : expectedPin.length > 0 && cleanPin === expectedPin;

    if (!isPinValid) {
      return {
        ok: false,
        errorCode: 'wrong_pin',
        message:
          normalizedRole === 'admin'
            ? 'رمز الدخول الإداري (PIN) غير صحيح، يرجى التأكد وإعادة المحاولة.'
            : 'رمز الدخول الشخصي (PIN) غير صحيح لهذا الرقم، يرجى التأكد وإعادة المحاولة.'
      };
    }

    const isGeneralAdmin =
      normalizedRole === 'admin' ||
      member.staffScope === 'general_admin' ||
      member.branchId === 'all';

    if (isGeneralAdmin) {
      return {
        ok: true,
        session: {
          staffId: member.id,
          email: member.email || 'mahboobmabrzy@gmail.com',
          name: member.name,
          role: 'admin',
          branchId: 'all',
          branchName: member.generalAdminRole
            ? `عام لجميع الفروع (${member.generalAdminRole})`
            : 'كافة الفروع والإدارات',
          permissions: member.permissions,
          token: `staff-admin-${Date.now()}`,
          loginTime: new Date().toISOString()
        }
      };
    }

    const targetBranch =
      branches.find((b) => b.id === member.branchId) ||
      branches.find((b) => b.name && member.branchName && b.name.trim() === member.branchName.trim());

    if ((!targetBranch && branches.length > 0) || (!targetBranch && !member.branchId)) {
      return {
        ok: false,
        errorCode: 'no_branch',
        message: 'لم يتم ربط حساب الموظف بفرع نشط معتمد حالياً، يرجى مراجعة الإدارة لتخصيص الفرع.'
      };
    }

    const branchId = targetBranch?.id || member.branchId;
    const branchName = targetBranch?.name || member.branchName || 'الفرع المخصص';
    const resolvedTill = resolveBranchCashTill(branchId, branches, cashTills, member.assignedCashTillId);
    const resolvedGroup = resolveBranchCustomerGroups(
      branchId,
      branches,
      customerGroups,
      true,
      member.assignedCustomerGroupId
    )[0];

    return {
      ok: true,
      session: {
        staffId: member.id,
        email: member.email || `staff.${member.id}@mabarzi-optics.ye`,
        name: member.name,
        role: normalizedRole,
        branchId,
        branchName,
        assignedCashTillId: resolvedTill?.id,
        assignedCustomerGroupId: resolvedGroup?.id,
        permissions: member.permissions,
        token: `staff-token-${Date.now()}`,
        loginTime: new Date().toISOString()
      }
    };
  }

  // Fallback recovery check for Center General Manager / Accountant primary phone(s)
  const centerPhoneDigits = normalizePhoneDigits(center?.phone || '');
  const isOwnerRecoveryPhone =
    cleanPhone === OWNER_PRIMARY_PHONE ||
    (centerPhoneDigits.length >= 6 && cleanPhone === centerPhoneDigits);

  if (isOwnerRecoveryPhone) {
    const ownerRecord = protectedStaff.find(
      (s) => s.id === 'staff-01' || normalizeRole(s.role) === 'admin'
    );
    const ownerStoredPin = sanitizePinInput(ownerRecord?.pin || '');
    const isOwnerPinMatch =
      securityService.verifyPin(cleanPin) ||
      (ownerStoredPin.length > 0 && cleanPin === ownerStoredPin);

    if (!isOwnerPinMatch) {
      return {
        ok: false,
        errorCode: 'wrong_pin',
        message: 'رمز الأمان الإداري (PIN) غير صحيح، يرجى التأكد والمحاولة مرة أخرى.'
      };
    }
    const centerShort = center?.shortName || center?.name || 'المبرزي للبصريات';
    return {
      ok: true,
      session: {
        staffId: ownerRecord?.id || 'staff-01',
        email: ownerRecord?.email || 'mahboobmabrzy@gmail.com',
        name: ownerRecord?.name || `المدير العام والمحاسب (${centerShort})`,
        role: 'admin',
        branchId: 'all',
        branchName: 'كافة الفروع والإدارات',
        permissions: ownerRecord?.permissions,
        token: `master-admin-${Date.now()}`,
        loginTime: new Date().toISOString()
      }
    };
  }

  return {
    ok: false,
    errorCode: 'not_found',
    message: 'رقم الجوال غير مسجل في سجل الموظفين النشطين أو الإدارة، يرجى مراجعة الرقم والمحاولة.'
  };
}

export function isInsuranceCustomerGroup(group: CustomerGroupItem | undefined | null): boolean {
  if (!group) return false;
  if (group.isInsuranceGroup) return true;
  const name = group.name || '';
  return (
    name.includes('تأمين') ||
    name.includes('المتخصصه') ||
    name.includes('متخصصه') ||
    group.id === 'grp-insurance' ||
    group.id === 'grp-insurance-specialized'
  );
}

export function isOrdersCustomerGroup(group: CustomerGroupItem | undefined | null): boolean {
  if (!group) return false;
  if (group.isOrdersGroup) return true;
  if (group.id === 'grp-orders') return true;
  const name = group.name || '';
  return name.includes('الطلبيات') || name.includes('طلبية');
}

/**
 * Resolves a concrete branch ID when operating under branch-restricted (sales) mode.
 * Never returns 'all' when restricted so tills/customers/staff remain strictly isolated.
 */
export function resolveEffectiveBranchId(
  isBranchRestricted: boolean,
  sessionBranchId: string | undefined,
  selectedBranchId: string | undefined,
  branches: BranchItem[],
  staff?: StaffMember[],
  currentUserRole?: string
): string {
  if (isBranchRestricted) {
    if (sessionBranchId && sessionBranchId !== 'all' && branches.some((b) => b.id === sessionBranchId)) {
      return sessionBranchId;
    }
    if (selectedBranchId && selectedBranchId !== 'all' && branches.some((b) => b.id === selectedBranchId)) {
      return selectedBranchId;
    }
    const roleMatchedStaff = staff?.find((s) => s.active !== false && s.role === currentUserRole && s.branchId && s.branchId !== 'all');
    if (roleMatchedStaff && branches.some((b) => b.id === roleMatchedStaff.branchId)) {
      return roleMatchedStaff.branchId;
    }
    return branches[0]?.id || '';
  }

  if (selectedBranchId && selectedBranchId !== 'all' && branches.some((b) => b.id === selectedBranchId)) {
    return selectedBranchId;
  }
  return branches[0]?.id || '';
}

/**
 * Resolves the primary cash till bound to a specific branch.
 */
export function resolveBranchCashTill(
  branchId: string,
  branches: BranchItem[],
  cashTills: CashTillItem[],
  preferredTillId?: string
): CashTillItem | undefined {
  const branch = branches.find((b) => b.id === branchId);
  if (preferredTillId) {
    const preferred = cashTills.find(
      (t) => t.id === preferredTillId && (t.branchId === branchId || (branch?.cashTillId && t.id === branch.cashTillId))
    );
    if (preferred) return preferred;
  }
  if (branch?.cashTillId) {
    const linked = cashTills.find((t) => t.id === branch.cashTillId);
    if (linked) return linked;
  }
  return cashTills.find((t) => t.branchId === branchId);
}

/**
 * Resolves allowed cash tills. When branch-restricted, returns strictly the tills
 * belonging to the active branch (preferring the assigned/primary till).
 */
export function resolveBranchTills(
  branchId: string,
  branches: BranchItem[],
  cashTills: CashTillItem[],
  isBranchRestricted: boolean,
  preferredTillId?: string
): CashTillItem[] {
  if (!branchId || branchId === 'all') {
    return isBranchRestricted ? cashTills.slice(0, 1) : cashTills;
  }
  const branch = branches.find((b) => b.id === branchId);
  const matching = cashTills.filter(
    (t) => t.branchId === branchId || (branch?.cashTillId && t.id === branch.cashTillId)
  );
  if (isBranchRestricted) {
    if (preferredTillId) {
      const preferred = matching.find((t) => t.id === preferredTillId);
      if (preferred) return [preferred];
    }
    // Prioritize branch's primary cashTillId so cashier cannot pick workshop or other tills by mistake
    if (branch?.cashTillId) {
      const primary = matching.find((t) => t.id === branch.cashTillId);
      if (primary) return [primary];
    }
    return matching.length > 0 ? [matching[0]] : [];
  }
  return matching.length > 0 ? matching : cashTills;
}

/**
 * Resolves customer groups visible in the invoice / customer selector.
 * When branch-restricted, strictly shows ONLY that branch's customer groups + Insurance groups.
 */
export function resolveBranchCustomerGroups(
  branchId: string,
  branches: BranchItem[],
  customerGroups: CustomerGroupItem[],
  isBranchRestricted: boolean,
  preferredGroupId?: string
): CustomerGroupItem[] {
  const branch = branches.find((b) => b.id === branchId);
  const branchSpecificNonInsurance = customerGroups.filter(
    (g) =>
      !isInsuranceCustomerGroup(g) &&
      !isOrdersCustomerGroup(g) &&
      (g.branchId === branchId || (branch?.customerGroupId && g.id === branch.customerGroupId))
  );
  const ordersGroups = customerGroups.filter(
    (g) =>
      isOrdersCustomerGroup(g) &&
      (!g.branchId ||
        g.branchId === 'all' ||
        g.branchId === branchId ||
        (branch?.customerGroupId && g.id === branch.customerGroupId))
  );
  const insuranceGroups = customerGroups.filter(
    (g) =>
      isInsuranceCustomerGroup(g) &&
      (!g.branchId ||
        g.branchId === 'all' ||
        g.branchId === branchId ||
        (branch?.customerGroupId && g.id === branch.customerGroupId))
  );

  const prioritize = (list: CustomerGroupItem[]): CustomerGroupItem[] => {
    if (!preferredGroupId) return list;
    const pref = list.find((g) => g.id === preferredGroupId);
    if (!pref) return list;
    return [pref, ...list.filter((g) => g.id !== preferredGroupId)];
  };

  if (isBranchRestricted) {
    // If branch has dedicated non-insurance group(s), include them + orders group + insurance groups
    if (branchSpecificNonInsurance.length > 0) {
      const seen = new Set<string>();
      return prioritize(
        [...branchSpecificNonInsurance, ...ordersGroups, ...insuranceGroups].filter((g) => {
          if (seen.has(g.id)) return false;
          seen.add(g.id);
          return true;
        })
      );
    }
    // Fallback if a newly created branch has no dedicated non-insurance group yet
    const fallbackGeneral = customerGroups.filter((g) => g.id === 'grp-retail' || g.branchId === branchId);
    const seen = new Set<string>();
    return prioritize(
      [...fallbackGeneral, ...ordersGroups, ...insuranceGroups].filter((g) => {
        if (seen.has(g.id)) return false;
        seen.add(g.id);
        return true;
      })
    );
  }

  return prioritize(
    customerGroups.filter(
      (g) =>
        g.branchId === branchId ||
        g.branchId === 'all' ||
        !g.branchId ||
        (branch?.customerGroupId && g.id === branch.customerGroupId)
    )
  );
}

/**
 * Resolves staff list strictly filtered to the active branch when branch-restricted.
 */
export function resolveBranchStaff(
  branchId: string,
  staff: StaffMember[],
  isBranchRestricted: boolean
): StaffMember[] {
  const activeStaff = staff.filter((s) => s.active !== false);
  if (!isBranchRestricted || !branchId || branchId === 'all') {
    return activeStaff;
  }
  return activeStaff.filter((s) => s.branchId === branchId);
}

/**
 * Resolves customers strictly scoped to the active branch when restricted or filtered.
 */
export function resolveBranchCustomers(
  branchId: string,
  customers: CustomerItem[],
  isBranchRestricted: boolean
): CustomerItem[] {
  if (!isBranchRestricted && (!branchId || branchId === 'all')) {
    return customers;
  }
  if (!branchId || branchId === 'all') return [];
  return customers.filter((c) => c.branchId === branchId);
}

/**
 * Resolves external lab orders strictly scoped to the active branch when restricted or filtered.
 */
export function resolveBranchLabOrders(
  branchId: string,
  branches: BranchItem[],
  labOrders: ExternalLabOrder[],
  isBranchRestricted: boolean
): ExternalLabOrder[] {
  if (!isBranchRestricted && (!branchId || branchId === 'all')) {
    return labOrders;
  }
  if (!branchId || branchId === 'all') return [];
  const branch = branches.find((b) => b.id === branchId);
  return labOrders.filter(
    (o) => o.branchId === branchId || (branch?.name ? o.branchName === branch.name : false)
  );
}

/**
 * Checks whether a notification/alert belongs strictly to the active branch.
 * Prevents cross-branch leakage of customer orders, reminders, and deposit confirmations.
 */
export function isAlertInBranch(
  alert: AuditAlert,
  branchId: string,
  branches: BranchItem[],
  isBranchRestricted: boolean
): boolean {
  if (!isBranchRestricted && (!branchId || branchId === 'all')) {
    return true;
  }
  if (!branchId || branchId === 'all') return false;
  if (alert.branchId === 'all') {
    return !isBranchRestricted || alert.type === 'branch_reminder';
  }
  const branch = branches.find((b) => b.id === branchId);
  if (alert.branchId && alert.branchId === branchId) {
    return true;
  }
  if (branch?.name && alert.branchName && alert.branchName === branch.name) {
    return true;
  }
  return false;
}

export function resolveBranchAlerts(
  branchId: string,
  branches: BranchItem[],
  alerts: AuditAlert[],
  isBranchRestricted: boolean
): AuditAlert[] {
  return alerts.filter((a) => isAlertInBranch(a, branchId, branches, isBranchRestricted));
}

export function resolveBranchBankDeposits(
  branchId: string,
  branches: BranchItem[],
  deposits: BankDepositConfirmation[],
  isBranchRestricted: boolean
): BankDepositConfirmation[] {
  if (!isBranchRestricted && (!branchId || branchId === 'all')) {
    return deposits;
  }
  if (!branchId || branchId === 'all') return [];
  const branch = branches.find((b) => b.id === branchId);
  return deposits.filter(
    (d) => d.branchId === branchId || (branch?.name ? d.branchName === branch.name : false)
  );
}

export function resolveBranchInvoices(
  branchId: string,
  branches: BranchItem[],
  invoices: InvoiceRecord[],
  isBranchRestricted: boolean
): InvoiceRecord[] {
  if (!isBranchRestricted && (!branchId || branchId === 'all')) {
    return invoices;
  }
  if (!branchId || branchId === 'all') return [];
  const branch = branches.find((b) => b.id === branchId);
  return invoices.filter(
    (inv) => inv.branchId === branchId || (branch?.name ? inv.branchName === branch.name : false)
  );
}

export function resolveBranchInsuranceClaims(
  branchId: string,
  branches: BranchItem[],
  claims: InsuranceClaimRecord[],
  isBranchRestricted: boolean
): InsuranceClaimRecord[] {
  if (!isBranchRestricted && (!branchId || branchId === 'all')) {
    return claims;
  }
  if (!branchId || branchId === 'all') return [];
  const branch = branches.find((b) => b.id === branchId);
  return claims.filter(
    (c) => c.branchId === branchId || (branch?.name ? c.branchName === branch.name : false)
  );
}

export interface StaffSessionValidationResult {
  status: 'valid' | 'synced' | 'revoked';
  reason?: string;
  updatedSession?: AuthUserSession;
}

/**
 * Validates active session against live staff records, enforces immediate revocation on suspend/delete,
 * and auto-synchronizes branch, cash till, customer group, and permissions upon staff transfer/update.
 */
export function validateAndSyncStaffSession(
  session: AuthUserSession,
  staff: StaffMember[],
  branches: BranchItem[],
  cashTills: CashTillItem[],
  customerGroups: CustomerGroupItem[]
): StaffSessionValidationResult {
  if (!session || session.email === 'unauthenticated@center.local' || !session.token) {
    return { status: 'revoked', reason: REVOCATION_ALERT_MESSAGE };
  }

  // Already in locked revoked placeholder state
  if (session.email === 'revoked@center.local') {
    return { status: 'revoked', reason: REVOCATION_ALERT_MESSAGE };
  }

  const normalizedEmail = (session.email || '').trim().toLowerCase();
  const isTrustedMasterOwner =
    session.role === 'admin' &&
    (normalizedEmail === 'mahboobmabrzy@gmail.com' ||
      normalizedEmail === 'admin@mabarzi-optics.ye' ||
      session.staffId === 'staff-01');

  let matchedStaff: StaffMember | undefined;
  if (session.staffId) {
    matchedStaff = staff.find((s) => s.id === session.staffId);
    // Staff member deleted from roster -> instant session revocation (except trusted Master Owner / Accountant)
    if (!matchedStaff) {
      if (isTrustedMasterOwner) {
        return { status: 'valid' };
      }
      return { status: 'revoked', reason: REVOCATION_ALERT_MESSAGE };
    }
  } else if (normalizedEmail && normalizedEmail !== 'cashier@center.local') {
    matchedStaff = staff.find((s) => s.email && s.email.trim().toLowerCase() === normalizedEmail);
  }

  if (isTrustedMasterOwner && (!matchedStaff || matchedStaff.active === false)) {
    return { status: 'valid' };
  }

  if (matchedStaff) {
    if (matchedStaff.active === false) {
      return { status: 'revoked', reason: REVOCATION_ALERT_MESSAGE };
    }

    const isGeneralAdmin =
      matchedStaff.role === 'admin' ||
      matchedStaff.staffScope === 'general_admin' ||
      matchedStaff.branchId === 'all';
    const nextRole = isGeneralAdmin
      ? ('admin' as const)
      : normalizeRole(matchedStaff.role) === 'branch_manager'
      ? ('branch_manager' as const)
      : ('sales' as const);
    const targetBranch = isGeneralAdmin
      ? undefined
      : branches.find((b) => b.id === matchedStaff.branchId) || branches[0];
    const nextBranchId = isGeneralAdmin
      ? 'all'
      : targetBranch?.id || matchedStaff.branchId || session.branchId;
    const nextBranchName = isGeneralAdmin
      ? matchedStaff.generalAdminRole
        ? `عام لجميع الفروع (${matchedStaff.generalAdminRole})`
        : 'كافة الفروع والإدارات'
      : targetBranch?.name || matchedStaff.branchName || session.branchName;

    const resolvedTill = isGeneralAdmin
      ? undefined
      : resolveBranchCashTill(nextBranchId, branches, cashTills, matchedStaff.assignedCashTillId);
    const nextTillId = resolvedTill?.id || '';

    const branchGroups = isGeneralAdmin
      ? []
      : resolveBranchCustomerGroups(nextBranchId, branches, customerGroups, true, matchedStaff.assignedCustomerGroupId);
    const resolvedGroupId = isGeneralAdmin
      ? ''
      : branchGroups.find((g) => g.id === matchedStaff.assignedCustomerGroupId)?.id ||
        branchGroups.find((g) => g.id === targetBranch?.customerGroupId)?.id ||
        branchGroups[0]?.id ||
        '';

    const permsChanged =
      JSON.stringify(session.permissions || null) !== JSON.stringify(matchedStaff.permissions || null);

    if (
      session.staffId !== matchedStaff.id ||
      session.name !== matchedStaff.name ||
      session.role !== nextRole ||
      session.branchId !== nextBranchId ||
      session.branchName !== nextBranchName ||
      (session.assignedCashTillId || '') !== nextTillId ||
      (session.assignedCustomerGroupId || '') !== resolvedGroupId ||
      permsChanged
    ) {
      return {
        status: 'synced',
        updatedSession: {
          ...session,
          staffId: matchedStaff.id,
          email: matchedStaff.email || session.email,
          name: matchedStaff.name,
          role: nextRole,
          branchId: nextBranchId,
          branchName: nextBranchName,
          assignedCashTillId: nextTillId || undefined,
          assignedCustomerGroupId: resolvedGroupId || undefined,
          permissions: matchedStaff.permissions
        }
      };
    }

    return { status: 'valid' };
  }

  // Generic branch cashier preset session: keep cashTill & customerGroup synchronized with branch
  if (session.role !== 'admin' && session.branchId && session.branchId !== 'all') {
    const targetBranch = branches.find((b) => b.id === session.branchId) || branches[0];
    if (targetBranch) {
      const resolvedTill = resolveBranchCashTill(targetBranch.id, branches, cashTills, session.assignedCashTillId);
      const branchGroups = resolveBranchCustomerGroups(targetBranch.id, branches, customerGroups, true, session.assignedCustomerGroupId);
      const nextTillId = resolvedTill?.id || '';
      const nextGroupId =
        branchGroups.find((g) => g.id === targetBranch.customerGroupId)?.id || branchGroups[0]?.id || '';
      if (
        session.branchId !== targetBranch.id ||
        session.branchName !== targetBranch.name ||
        (session.assignedCashTillId || '') !== nextTillId ||
        (session.assignedCustomerGroupId || '') !== nextGroupId
      ) {
        return {
          status: 'synced',
          updatedSession: {
            ...session,
            branchId: targetBranch.id,
            branchName: targetBranch.name,
            assignedCashTillId: nextTillId || undefined,
            assignedCustomerGroupId: nextGroupId || undefined
          }
        };
      }
    }
  }

  return { status: 'valid' };
}
