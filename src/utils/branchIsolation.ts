import {
  AuthUserSession,
  BranchItem,
  CashTillItem,
  CustomerGroupItem,
  StaffMember
} from '../types';

export const REVOCATION_ALERT_MESSAGE = 'تم إيقاف صلاحية الدخول، يرجى مراجعة الإدارة';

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
    (g) => !isInsuranceCustomerGroup(g) && (g.branchId === branchId || (branch?.customerGroupId && g.id === branch.customerGroupId))
  );
  const insuranceGroups = customerGroups.filter((g) => isInsuranceCustomerGroup(g));

  const prioritize = (list: CustomerGroupItem[]): CustomerGroupItem[] => {
    if (!preferredGroupId) return list;
    const pref = list.find((g) => g.id === preferredGroupId);
    if (!pref) return list;
    return [pref, ...list.filter((g) => g.id !== preferredGroupId)];
  };

  if (isBranchRestricted) {
    // If branch has dedicated non-insurance group(s), strictly exclude generic 'all' non-insurance groups
    if (branchSpecificNonInsurance.length > 0) {
      const seen = new Set<string>();
      return prioritize(
        [...branchSpecificNonInsurance, ...insuranceGroups].filter((g) => {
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
      [...fallbackGeneral, ...insuranceGroups].filter((g) => {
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
        (branch?.customerGroupId && g.id === branch.customerGroupId) ||
        isInsuranceCustomerGroup(g)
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
  if (!session) {
    return { status: 'revoked', reason: REVOCATION_ALERT_MESSAGE };
  }

  // Already in locked revoked placeholder state
  if (session.email === 'revoked@center.local') {
    return { status: 'revoked', reason: REVOCATION_ALERT_MESSAGE };
  }

  const normalizedEmail = (session.email || '').trim().toLowerCase();
  const isMasterOwnerAdmin = normalizedEmail === 'mahboobmabrzy@gmail.com' && session.role === 'admin' && !session.staffId;
  if (isMasterOwnerAdmin) {
    return { status: 'valid' };
  }

  let matchedStaff: StaffMember | undefined;
  if (session.staffId) {
    matchedStaff = staff.find((s) => s.id === session.staffId);
    // Staff member deleted from roster -> instant session revocation
    if (!matchedStaff) {
      return { status: 'revoked', reason: REVOCATION_ALERT_MESSAGE };
    }
  } else if (normalizedEmail && normalizedEmail !== 'cashier@center.local') {
    matchedStaff = staff.find((s) => s.email && s.email.trim().toLowerCase() === normalizedEmail);
  }

  if (matchedStaff) {
    if (matchedStaff.active === false) {
      return { status: 'revoked', reason: REVOCATION_ALERT_MESSAGE };
    }

    const nextRole = matchedStaff.role === 'admin' ? ('admin' as const) : ('sales' as const);
    const targetBranch = branches.find((b) => b.id === matchedStaff.branchId) || branches[0];
    const nextBranchId = nextRole === 'admin' ? 'all' : (targetBranch?.id || matchedStaff.branchId || session.branchId);
    const nextBranchName =
      nextRole === 'admin'
        ? 'كافة الفروع والإدارات'
        : (targetBranch?.name || matchedStaff.branchName || session.branchName);

    const resolvedTill =
      nextRole === 'admin'
        ? undefined
        : resolveBranchCashTill(nextBranchId, branches, cashTills, matchedStaff.assignedCashTillId);
    const nextTillId = resolvedTill?.id || '';

    const branchGroups =
      nextRole === 'admin'
        ? []
        : resolveBranchCustomerGroups(nextBranchId, branches, customerGroups, true, matchedStaff.assignedCustomerGroupId);
    const resolvedGroupId =
      nextRole === 'admin'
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
