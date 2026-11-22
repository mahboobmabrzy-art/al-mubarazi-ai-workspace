import {
  BranchItem,
  CashTillItem,
  CustomerGroupItem,
  StaffMember
} from '../types';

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
    const roleMatchedStaff = staff?.find((s) => s.role === currentUserRole && s.branchId && s.branchId !== 'all');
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
  cashTills: CashTillItem[]
): CashTillItem | undefined {
  const branch = branches.find((b) => b.id === branchId);
  if (branch?.cashTillId) {
    const linked = cashTills.find((t) => t.id === branch.cashTillId);
    if (linked) return linked;
  }
  return cashTills.find((t) => t.branchId === branchId);
}

/**
 * Resolves allowed cash tills. When branch-restricted, returns strictly the tills
 * belonging to the active branch (preferring the branch's assigned primary till).
 */
export function resolveBranchTills(
  branchId: string,
  branches: BranchItem[],
  cashTills: CashTillItem[],
  isBranchRestricted: boolean
): CashTillItem[] {
  if (!branchId || branchId === 'all') {
    return isBranchRestricted ? cashTills.slice(0, 1) : cashTills;
  }
  const branch = branches.find((b) => b.id === branchId);
  const matching = cashTills.filter(
    (t) => t.branchId === branchId || (branch?.cashTillId && t.id === branch.cashTillId)
  );
  if (isBranchRestricted) {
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
  isBranchRestricted: boolean
): CustomerGroupItem[] {
  const branch = branches.find((b) => b.id === branchId);
  const branchSpecificNonInsurance = customerGroups.filter(
    (g) => !isInsuranceCustomerGroup(g) && (g.branchId === branchId || (branch?.customerGroupId && g.id === branch.customerGroupId))
  );
  const insuranceGroups = customerGroups.filter((g) => isInsuranceCustomerGroup(g));

  if (isBranchRestricted) {
    // If branch has dedicated non-insurance group(s), strictly exclude generic 'all' non-insurance groups
    if (branchSpecificNonInsurance.length > 0) {
      const seen = new Set<string>();
      return [...branchSpecificNonInsurance, ...insuranceGroups].filter((g) => {
        if (seen.has(g.id)) return false;
        seen.add(g.id);
        return true;
      });
    }
    // Fallback if a newly created branch has no dedicated non-insurance group yet
    const fallbackGeneral = customerGroups.filter((g) => g.id === 'grp-retail' || g.branchId === branchId);
    const seen = new Set<string>();
    return [...fallbackGeneral, ...insuranceGroups].filter((g) => {
      if (seen.has(g.id)) return false;
      seen.add(g.id);
      return true;
    });
  }

  return customerGroups.filter(
    (g) =>
      g.branchId === branchId ||
      g.branchId === 'all' ||
      !g.branchId ||
      (branch?.customerGroupId && g.id === branch.customerGroupId) ||
      isInsuranceCustomerGroup(g)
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
