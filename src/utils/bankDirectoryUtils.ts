import { BankAccountItem, BankEntityType, OpticalCatalogSettings } from '../types';
import { DEFAULT_BANK_DIRECTORY } from '../data/mockData';

export interface ManagedBankDirectoryEntry {
  name: string;
  entityType: BankEntityType;
  hidden: boolean;
  isDefault: boolean;
  linkedAccountsCount: number;
}

export function inferBankEntityType(
  name: string,
  entityTypesMap?: Record<string, BankEntityType>,
  accountId?: string
): BankEntityType {
  const cleanName = (name || '').trim();
  if (accountId && entityTypesMap?.[accountId]) {
    return entityTypesMap[accountId];
  }
  if (cleanName && entityTypesMap?.[cleanName]) {
    return entityTypesMap[cleanName];
  }
  const lower = cleanName.toLowerCase();
  if (
    lower.includes('محفظة') ||
    lower.includes('كاش') ||
    lower.includes('جيب') ||
    lower.includes('جوالي') ||
    lower.includes('فلوسك') ||
    lower.includes('موني') ||
    lower.includes('onecash') ||
    lower.includes('jeeb') ||
    lower.includes('jawali') ||
    lower.includes('floosak') ||
    lower.includes('wallet')
  ) {
    return 'محفظة';
  }
  if (
    lower.includes('صراف') ||
    lower.includes('تحويل') ||
    lower.includes('النجم') ||
    lower.includes('الحزمي') ||
    lower.includes('البسيري') ||
    lower.includes('العمقي') ||
    lower.includes('العالمية') ||
    lower.includes('الأكوع') ||
    lower.includes('exchange')
  ) {
    return 'صراف';
  }
  return 'بنك';
}

export function getBankEntityTypeBadge(entityType: BankEntityType): {
  icon: string;
  label: string;
  badgeClass: string;
} {
  if (entityType === 'محفظة') {
    return {
      icon: '📱',
      label: 'محفظة رقمية',
      badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30'
    };
  }
  if (entityType === 'صراف') {
    return {
      icon: '💱',
      label: 'شركة صرافة',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
    };
  }
  return {
    icon: '🏦',
    label: 'بنك / مصرف',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30'
  };
}

export function enrichBankAccountsWithCatalog(
  bankAccounts: BankAccountItem[],
  catalog?: OpticalCatalogSettings
): BankAccountItem[] {
  const archivedIds = new Set(catalog?.archivedBankAccountIds || []);
  const typeMap = catalog?.bankEntityTypes || {};
  return bankAccounts.map((acc) => {
    const isArchived = archivedIds.has(acc.id) || acc.active === false;
    const entityType = acc.entityType || inferBankEntityType(acc.bankName, typeMap, acc.id);
    return {
      ...acc,
      active: !isArchived,
      entityType
    };
  });
}

export function resolveActiveBankDirectoryNames(
  catalog?: OpticalCatalogSettings,
  bankAccounts: BankAccountItem[] = []
): string[] {
  const hiddenSet = new Set(
    (catalog?.hiddenBankDirectoryNames || []).map((n) => String(n || '').trim()).filter(Boolean)
  );
  const configured = Array.isArray(catalog?.bankDirectory) ? catalog.bankDirectory : [];
  const activeAccountNames = bankAccounts
    .filter((b) => b.active !== false)
    .map((b) => String(b.bankName || '').trim())
    .filter(Boolean);

  const baseSource = configured.length > 0 ? configured : DEFAULT_BANK_DIRECTORY;
  const combined = Array.from(
    new Set([
      ...baseSource.map((n) => String(n || '').trim()).filter(Boolean),
      ...activeAccountNames
    ])
  );
  return combined.filter((name) => !hiddenSet.has(name));
}

export function resolveManagedBankDirectoryEntries(
  catalog?: OpticalCatalogSettings,
  bankAccounts: BankAccountItem[] = []
): ManagedBankDirectoryEntry[] {
  const hiddenSet = new Set(
    (catalog?.hiddenBankDirectoryNames || []).map((n) => String(n || '').trim()).filter(Boolean)
  );
  const typeMap = catalog?.bankEntityTypes || {};
  const defaultSet = new Set(DEFAULT_BANK_DIRECTORY.map((n) => n.trim()));

  const countByName = new Map<string, number>();
  bankAccounts.forEach((b) => {
    const k = String(b.bankName || '').trim();
    if (!k) return;
    countByName.set(k, (countByName.get(k) || 0) + 1);
  });

  const orderedNames = Array.from(
    new Set([
      ...((catalog?.bankDirectory || []).map((n) => String(n || '').trim()).filter(Boolean)),
      ...bankAccounts.map((b) => String(b.bankName || '').trim()).filter(Boolean),
      ...DEFAULT_BANK_DIRECTORY.map((n) => n.trim()),
      ...Array.from(hiddenSet)
    ])
  );

  return orderedNames.map((name) => ({
    name,
    entityType: inferBankEntityType(name, typeMap),
    hidden: hiddenSet.has(name),
    isDefault: defaultSet.has(name),
    linkedAccountsCount: countByName.get(name) || 0
  }));
}
