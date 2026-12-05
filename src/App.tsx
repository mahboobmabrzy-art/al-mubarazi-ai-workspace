import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense } from 'react';
import { X, Plus, RotateCcw, ChevronDown, Layers, LayoutGrid, Pin } from 'lucide-react';
import { Sidebar } from './components/navigation/Sidebar';
import { AppHeader } from './components/navigation/AppHeader';
import { Toast, ToastData } from './components/ui/Toast';
import { NetworkResilienceBanner } from './components/ui/NetworkResilienceBanner';
import { lazyWithRetry } from './utils/lazyWithRetry';

const SalesInvoicesView = lazyWithRetry(() =>
  import('./components/views/SalesInvoicesView').then((m) => ({ default: m.SalesInvoicesView }))
);
const DashboardView = lazyWithRetry(() =>
  import('./components/views/DashboardView').then((m) => ({ default: m.DashboardView }))
);
const CustomersView = lazyWithRetry(() =>
  import('./components/views/CustomersView').then((m) => ({ default: m.CustomersView }))
);
const SuppliersView = lazyWithRetry(() =>
  import('./components/views/SuppliersView').then((m) => ({ default: m.SuppliersView }))
);
const ExpensesWorkshopView = lazyWithRetry(() =>
  import('./components/views/ExpensesWorkshopView').then((m) => ({
    default: m.ExpensesWorkshopView
  }))
);
const BranchesBanksView = lazyWithRetry(() =>
  import('./components/views/BranchesBanksView').then((m) => ({ default: m.BranchesBanksView }))
);
const StaffAttendanceAdvancesView = lazyWithRetry(() =>
  import('./components/views/StaffAttendanceAdvancesView').then((m) => ({
    default: m.StaffAttendanceAdvancesView
  }))
);
const SettingsRolesView = lazyWithRetry(() =>
  import('./components/views/SettingsRolesView').then((m) => ({ default: m.SettingsRolesView }))
);
const InsuranceClaimsView = lazyWithRetry(() =>
  import('./components/views/InsuranceClaimsView').then((m) => ({ default: m.InsuranceClaimsView }))
);

const AuditControlCenterModal = lazyWithRetry(() =>
  import('./components/modals/AuditControlCenterModal').then((m) => ({
    default: m.AuditControlCenterModal
  }))
);
const CurrencyManagerModal = lazyWithRetry(() =>
  import('./components/modals/CurrencyManagerModal').then((m) => ({
    default: m.CurrencyManagerModal
  }))
);
const ReceiptVoucherModal = lazyWithRetry(() =>
  import('./components/modals/ReceiptVoucherModal').then((m) => ({
    default: m.ReceiptVoucherModal
  }))
);
const ThermalReceiptModal = lazyWithRetry(() =>
  import('./components/ThermalReceiptModal').then((m) => ({ default: m.ThermalReceiptModal }))
);
const PWAInstallModal = lazyWithRetry(() =>
  import('./components/PWAInstallModal').then((m) => ({ default: m.PWAInstallModal }))
);
const GoogleSheetsSyncModal = lazyWithRetry(() =>
  import('./components/modals/GoogleSheetsSyncModal').then((m) => ({
    default: m.GoogleSheetsSyncModal
  }))
);
import { AuthLoginModal } from './components/modals/AuthLoginModal';
const ExternalLabOrdersModal = lazyWithRetry(() =>
  import('./components/modals/ExternalLabOrdersModal').then((m) => ({
    default: m.ExternalLabOrdersModal
  }))
);
const EndOfDayReportModal = lazyWithRetry(() =>
  import('./components/modals/EndOfDayReportModal').then((m) => ({
    default: m.EndOfDayReportModal
  }))
);
const StaffChatBotModal = lazyWithRetry(() =>
  import('./components/modals/StaffChatBotModal').then((m) => ({ default: m.StaffChatBotModal }))
);
const DailyExportHubModal = lazyWithRetry(() =>
  import('./components/modals/DailyExportHubModal').then((m) => ({
    default: m.DailyExportHubModal
  }))
);
const DocumentArchiveModal = lazyWithRetry(() =>
  import('./components/modals/DocumentArchiveModal').then((m) => ({
    default: m.DocumentArchiveModal
  }))
);
const BackupRestoreModal = lazyWithRetry(() =>
  import('./components/modals/BackupRestoreModal').then((m) => ({
    default: m.BackupRestoreModal
  }))
);
import { storageService, STORAGE_KEYS } from './services/storageService';
import { syncQueueService } from './services/syncQueueService';
import { securityService, normalizeRole } from './services/securityService';
import { hasValidAccessToken, googleSignIn } from './services/googleSheetsService';
import { filterRecordsForActiveShift } from './utils/shiftFilter';
import { DEFAULT_BANK_DIRECTORY, DEFAULT_SUPPLIER_CATEGORIES, INITIAL_CUSTOMER_GROUPS } from './data/mockData';
import {
  enrichBankAccountsWithCatalog,
  inferBankEntityType,
  resolveActiveBankDirectoryNames
} from './utils/bankDirectoryUtils';
import {
  resolveEffectiveBranchId,
  resolveBranchCashTill,
  resolveBranchTills,
  resolveBranchCustomerGroups,
  resolveBranchStaff,
  resolveBranchCustomers,
  resolveBranchLabOrders,
  resolveBranchAlerts,
  resolveBranchBankDeposits,
  resolveBranchInvoices,
  resolveBranchInsuranceClaims,
  isAlertInBranch,
  validateAndSyncStaffSession,
  ensureOwnerStaffRecord,
  findInvitedStaffByQuery,
  REVOCATION_ALERT_MESSAGE
} from './utils/branchIsolation';
import {
  NetworkIssueState,
  subscribeNetworkIssues,
  notifyNetworkIssue,
  clearNetworkIssue,
  clearAppCachesAndReload
} from './services/networkResilienceService';
import {
  CloudSyncState,
  auth,
  startFirestoreRealtimeSync,
  syncWorkspaceSettingsToFirestore,
  syncTypedDoc,
  syncRelationalDoc,
  deleteCloudDoc,
  syncInvoiceRelationalBatch,
  pushAllLocalSnapshotToFirestore,
  getPendingCloudSnapshotState,
  flushPendingCloudOps
} from './services/firestoreSyncService';
import {
  AppNavTab,
  UserRole,
  InvoiceRecord,
  PatientExamRecord,
  ReceiptVoucher,
  MaintenanceTicket,
  ProductItem,
  CenterInfo,
  BranchItem,
  CashTillItem,
  BankAccountItem,
  BankEntityType,
  CustomerGroupItem,
  CustomerItem,
  SupplierItem,
  StaffMember,
  ExpenseItem,
  StaffAttendanceRecord,
  StaffAdvanceRecord,
  BankDepositConfirmation,
  AuditAlert,
  AuditActionCategory,
  CurrencyConfig,
  CurrencyCode,
  ExpenseCategoryItem,
  InsuranceCompanyItem,
  InsuranceClaimRecord,
  ExternalLabOrder,
  LabOrderStatus,
  SupplyInvoice,
  AuthUserSession,
  OpticalCatalogSettings,
  ThermalPrinterConfig,
  StaffChatMessage,
  StaffChatReply,
  PurchaseReferenceItem,
  SalesReturnRecord,
  DocumentArchiveRecord
} from './types';

export type TabKey = AppNavTab | 'receipt';

export interface DynamicTabItem {
  id: TabKey;
  label: string;
  isPinned?: boolean;
}

export const ALL_SYSTEM_TABS: DynamicTabItem[] = [
  { id: 'sales', label: '🧾 المبيعات والفواتير', isPinned: true },
  { id: 'suppliers', label: '🚚 الموردون والمشتريات', isPinned: true },
  { id: 'expenses', label: '💸 المصروفات', isPinned: true },
  { id: 'dashboard', label: '📊 لوحة التحكم', isPinned: true },
  { id: 'settings', label: '⚙️ الإعدادات', isPinned: true }
];

const DEFAULT_OPEN_TABS: DynamicTabItem[] = [
  { id: 'sales', label: '🧾 المبيعات والفواتير', isPinned: true },
  { id: 'suppliers', label: '🚚 الموردون والمشتريات', isPinned: true },
  { id: 'expenses', label: '💸 المصروفات', isPinned: true },
  { id: 'dashboard', label: '📊 لوحة التحكم', isPinned: true },
  { id: 'settings', label: '⚙️ الإعدادات', isPinned: true }
];

const getPermittedTabsForRole = (role: UserRole): DynamicTabItem[] => {
  const norm = normalizeRole(role);
  if (norm === 'admin') return DEFAULT_OPEN_TABS;
  return ALL_SYSTEM_TABS.filter((t) => securityService.canAccessTab(norm, t.id));
};

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isIOS] = useState(() =>
    typeof navigator !== 'undefined' ? /iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase()) : false
  );

  useEffect(() => {
    const checkStandalone = () => {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
        document.referrer.includes('android-app://');
      setIsInstalled(isStandalone);
    };

    checkStandalone();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsInstallable(false);
      setDeferredPrompt(null);
    };

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const installApp = async (): Promise<boolean> => {
    if (!deferredPrompt) {
      return false;
    }

    try {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setIsInstalled(true);
        setIsInstallable(false);
        setDeferredPrompt(null);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error during PWA installation:', err);
      return false;
    }
  };

  return {
    isInstallable,
    isInstalled,
    isOnline,
    isIOS,
    installApp
  };
}

export default function App() {
  // Core Entities State from storageService (lazy initializers so JSON.parse runs strictly once on mount)
  const [centerInfo, setCenterInfo] = useState<CenterInfo>(() => storageService.getCenterInfo());
  const [products, setProducts] = useState<ProductItem[]>(() => storageService.getProducts());
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(() => storageService.getInvoices());
  const [exams, setExams] = useState<PatientExamRecord[]>(() => storageService.getExams());
  const [receipts, setReceipts] = useState<ReceiptVoucher[]>(() => storageService.getReceipts());
  const [tickets, setTickets] = useState<MaintenanceTicket[]>(() => storageService.getMaintenance());
  const [branches, setBranches] = useState<BranchItem[]>(() => storageService.getBranches());
  const [cashTills, setCashTills] = useState<CashTillItem[]>(() => storageService.getCashTills());
  const [bankAccounts, setBankAccounts] = useState<BankAccountItem[]>(() => storageService.getBankAccounts());
  const [customerGroups, setCustomerGroups] = useState<CustomerGroupItem[]>(() => storageService.getCustomerGroups());
  const [customers, setCustomers] = useState<CustomerItem[]>(() => storageService.getCustomers());
  const [suppliers, setSuppliers] = useState<SupplierItem[]>(() => storageService.getSuppliers());
  const [staff, setStaff] = useState<StaffMember[]>(() => storageService.getStaff());
  const [expenses, setExpenses] = useState<ExpenseItem[]>(() => storageService.getExpenses());
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategoryItem[]>(() => storageService.getExpenseCategories());
  const [attendance, setAttendance] = useState<StaffAttendanceRecord[]>(() => storageService.getAttendance());
  const [advances, setAdvances] = useState<StaffAdvanceRecord[]>(() => storageService.getAdvances());
  const [bankDeposits, setBankDeposits] = useState<BankDepositConfirmation[]>(() => storageService.getBankDeposits());
  const [auditAlerts, setAuditAlerts] = useState<AuditAlert[]>(() => storageService.getAuditAlerts());
  const [insuranceCompanies, setInsuranceCompanies] = useState<InsuranceCompanyItem[]>(() => storageService.getInsuranceCompanies());
  const [insuranceClaims, setInsuranceClaims] = useState<InsuranceClaimRecord[]>(() => storageService.getInsuranceClaims());
  const [labOrders, setLabOrders] = useState<ExternalLabOrder[]>(() => storageService.getLabOrders());
  const [supplyInvoices, setSupplyInvoices] = useState<SupplyInvoice[]>(() => storageService.getSupplyInvoices());
  const [opticalCatalog, setOpticalCatalog] = useState<OpticalCatalogSettings>(() => storageService.getOpticalCatalog());
  const [printerSettings, setPrinterSettings] = useState<ThermalPrinterConfig>(() => storageService.getPrinterSettings());
  const [purchaseReferenceItems, setPurchaseReferenceItems] = useState<PurchaseReferenceItem[]>(() =>
    storageService.getPurchaseReferenceItems()
  );
  const [salesReturns, setSalesReturns] = useState<SalesReturnRecord[]>(() =>
    storageService.getSalesReturns()
  );
  const [documentArchives, setDocumentArchives] = useState<DocumentArchiveRecord[]>(() =>
    storageService.getDocumentArchives()
  );

  // Resolve persisted session safely from localStorage on startup:
  // - First-time / logged-out / suspended -> Mandatory Phone + PIN Login Gate first
  // - Valid active session -> Preserved cleanly across browser refresh without data loss
  const [initialBootAuth] = useState(() => {
    const storedSession = storageService.getAuthSession();
    const isMissingOrUnauth =
      !storedSession ||
      !storedSession.token ||
      storedSession.email === 'unauthenticated@center.local' ||
      storedSession.email === 'revoked@center.local';

    if (isMissingOrUnauth) {
      return {
        authenticated: false,
        session: {
          email: 'unauthenticated@center.local',
          name: 'غير مسجل الدخول',
          role: 'sales' as UserRole,
          branchId: '',
          branchName: '',
          token: '',
          loginTime: ''
        } as AuthUserSession,
        role: 'sales' as UserRole,
        tab: 'sales' as AppNavTab,
        branchId: '',
        revokedReason: null as string | null,
        forcedGate: false
      };
    }

    const check = validateAndSyncStaffSession(
      storedSession,
      staff,
      branches,
      cashTills,
      customerGroups
    );
    if (check.status === 'revoked') {
      return {
        authenticated: false,
        session: {
          ...storedSession,
          email: 'revoked@center.local',
          token: '',
          role: 'sales' as UserRole
        } as AuthUserSession,
        role: 'sales' as UserRole,
        tab: 'sales' as AppNavTab,
        branchId: '',
        revokedReason: check.reason || REVOCATION_ALERT_MESSAGE,
        forcedGate: true
      };
    }

    const resolvedSession = check.status === 'synced' && check.updatedSession ? check.updatedSession : storedSession;
    const normalizedRole = normalizeRole(resolvedSession.role);
    const normalizedSession: AuthUserSession = {
      ...resolvedSession,
      role: normalizedRole
    };
    if (check.status === 'synced') {
      storageService.saveAuthSession(normalizedSession);
    }

    const storedBranch = storageService.getBranchFilter();
    const initialBranchId =
      normalizedRole !== 'admin'
        ? normalizedSession.branchId || resolveEffectiveBranchId(true, normalizedSession.branchId, storedBranch, branches, staff, normalizedRole)
        : storedBranch || 'all';

    const savedTab = storageService.getActiveTab() as AppNavTab | null;
    const defaultTab: AppNavTab = normalizedRole === 'admin' ? 'dashboard' : 'sales';
    const validTabIds = new Set<AppNavTab>(['sales', 'suppliers', 'expenses', 'dashboard', 'settings', 'staff']);
    const restoredTab: AppNavTab =
      savedTab && validTabIds.has(savedTab) && securityService.canAccessTab(normalizedRole, savedTab)
        ? savedTab
        : defaultTab;

    return {
      authenticated: true,
      session: normalizedSession,
      role: normalizedRole,
      tab: restoredTab,
      branchId: initialBranchId,
      revokedReason: null as string | null,
      forcedGate: false
    };
  });

  // Navigation & User Role State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(initialBootAuth.authenticated);
  const [currentUserRole, setCurrentUserRole] = useState<UserRole>(initialBootAuth.role);
  const [currentTab, setCurrentTab] = useState<AppNavTab>(initialBootAuth.tab);
  const [selectedBranchId, setSelectedBranchId] = useState<string>(initialBootAuth.branchId);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hasUnsavedViewChanges, setHasUnsavedViewChanges] = useState(false);
  const quickSaveHandlerRef = useRef<(() => void) | null>(null);
  const registerViewQuickSave = useCallback((handler: (() => void) | null) => {
    quickSaveHandlerRef.current = handler;
  }, []);

  // Modals & Notifications
  const [toast, setToast] = useState<ToastData | null>(null);
  const [selectedReceiptInvoice, setSelectedReceiptInvoice] = useState<InvoiceRecord | null>(null);
  const [showPWAInstallModal, setShowPWAInstallModal] = useState(false);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [auditModalInitialFilter, setAuditModalInitialFilter] = useState<'all' | 'resolved'>('all');
  const [invitedStaffParam, setInvitedStaffParam] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('staff')?.trim() || '';
  });
  const [invitedPhoneParam, setInvitedPhoneParam] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('phone')?.trim() || '';
  });
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showLabOrdersModal, setShowLabOrdersModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showEndOfDayModal, setShowEndOfDayModal] = useState(false);
  const [showStaffChatModal, setShowStaffChatModal] = useState(false);
  const [showDailyExportHubModal, setShowDailyExportHubModal] = useState(false);
  const [showDocumentArchiveModal, setShowDocumentArchiveModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [staffInitialSubTab, setStaffInitialSubTab] = useState<'staff_list' | 'attendance' | 'advances' | 'performance' | undefined>(undefined);
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncState>('local');
  const [networkIssue, setNetworkIssue] = useState<NetworkIssueState | null>(null);
  const [isRetryingNetwork, setIsRetryingNetwork] = useState(false);
  const [syncRetryNonce, setSyncRetryNonce] = useState(0);
  const [staffChatMessages, setStaffChatMessages] = useState<StaffChatMessage[]>(() =>
    storageService.getStaffChatMessages()
  );
  const [authSession, setAuthSession] = useState<AuthUserSession>(initialBootAuth.session);
  const [sessionRevokedMessage, setSessionRevokedMessage] = useState<string | null>(initialBootAuth.revokedReason);
  const [isForcedLoginGate, setIsForcedLoginGate] = useState<boolean>(initialBootAuth.forcedGate);
  const [shiftCutoffAt, setShiftCutoffAt] = useState<string | null>(() =>
    storageService.getShiftCutoffAt()
  );
  const [receiptModalInitialVoucher, setReceiptModalInitialVoucher] = useState<ReceiptVoucher | null>(null);
  const [receiptModalInitialType, setReceiptModalInitialType] = useState<'قبض' | 'صرف' | undefined>(undefined);
  const [receiptModalInitialChannel, setReceiptModalInitialChannel] = useState<'till' | 'bank' | undefined>(undefined);

  const invitedStaffMember = useMemo(
    () => findInvitedStaffByQuery(staff, invitedStaffParam, invitedPhoneParam, centerInfo),
    [staff, invitedStaffParam, invitedPhoneParam, centerInfo]
  );

  const clearInviteQueryParams = useCallback(() => {
    setInvitedStaffParam('');
    setInvitedPhoneParam('');
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has('staff') || url.searchParams.has('phone')) {
          url.searchParams.delete('staff');
          url.searchParams.delete('phone');
          const nextSearch = url.searchParams.toString();
          window.history.replaceState({}, '', `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`);
        }
      } catch {}
    }
  }, []);

  const effectiveUserRole = normalizeRole(currentUserRole);
  const isAdmin = effectiveUserRole === 'admin';
  const isBranchManager = effectiveUserRole === 'branch_manager';
  const effectiveSalesBranchId = resolveEffectiveBranchId(
    !isAdmin,
    authSession.branchId,
    selectedBranchId,
    branches,
    staff,
    effectiveUserRole
  );
  const effectiveActiveBranchId = isAdmin ? selectedBranchId : effectiveSalesBranchId;

  const revokeActiveSession = (reason: string = REVOCATION_ALERT_MESSAGE) => {
    const fallbackBranch = branches[0];
    const revokedSession: AuthUserSession = {
      email: 'revoked@center.local',
      name: 'حساب موقوف',
      role: 'sales',
      branchId: fallbackBranch?.id || 'all',
      branchName: fallbackBranch?.name || 'غير محدد',
      staffId: undefined,
      assignedCashTillId: undefined,
      assignedCustomerGroupId: undefined,
      token: '',
      loginTime: new Date().toISOString()
    };
    setIsAuthenticated(false);
    setSessionRevokedMessage(reason);
    setIsForcedLoginGate(true);
    setAuthSession(revokedSession);
    storageService.saveAuthSession(revokedSession);
    setCurrentUserRole('sales');
    storageService.saveUserRole('sales');
    setShowAuthModal(true);
    setToast({
      id: `toast-revoked-${Date.now()}`,
      message: reason,
      type: 'error'
    });
  };

  // Synchronous write-path guard invoked before any save/transaction
  const assertActiveSessionForWrite = (): boolean => {
    if (
      !isAuthenticated ||
      isForcedLoginGate ||
      authSession.email === 'revoked@center.local' ||
      authSession.email === 'unauthenticated@center.local' ||
      !authSession.token
    ) {
      revokeActiveSession(REVOCATION_ALERT_MESSAGE);
      return false;
    }
    const check = validateAndSyncStaffSession(
      authSession,
      staff,
      branches,
      cashTills,
      customerGroups
    );
    if (check.status === 'revoked') {
      revokeActiveSession(check.reason || REVOCATION_ALERT_MESSAGE);
      return false;
    }
    if (check.status === 'synced' && check.updatedSession) {
      const next = check.updatedSession;
      setAuthSession(next);
      storageService.saveAuthSession(next);
      const nextRole = normalizeRole(next.role);
      setCurrentUserRole(nextRole);
      storageService.saveUserRole(nextRole);
      if (nextRole !== 'admin' && next.branchId) {
        setSelectedBranchId(next.branchId);
        storageService.saveBranchFilter(next.branchId);
      }
    }
    return true;
  };

  // Validate active session once authenticated and whenever staff/branch/till/group records update
  useEffect(() => {
    if (!isAuthenticated) return;
    const check = validateAndSyncStaffSession(
      authSession,
      staff,
      branches,
      cashTills,
      customerGroups
    );
    if (check.status === 'revoked') {
      if (!isForcedLoginGate || !showAuthModal || sessionRevokedMessage !== (check.reason || REVOCATION_ALERT_MESSAGE)) {
        revokeActiveSession(check.reason || REVOCATION_ALERT_MESSAGE);
      }
      return;
    }
    if (check.status === 'synced' && check.updatedSession) {
      const next = check.updatedSession;
      const branchChanged = next.branchId !== authSession.branchId || (next.assignedCashTillId || '') !== (authSession.assignedCashTillId || '');
      setAuthSession(next);
      storageService.saveAuthSession(next);
      const nextRole = normalizeRole(next.role);
      if (nextRole !== effectiveUserRole) {
        setCurrentUserRole(nextRole);
        storageService.saveUserRole(nextRole);
      }
      if (nextRole !== 'admin' && next.branchId) {
        setSelectedBranchId(next.branchId);
        storageService.saveBranchFilter(next.branchId);
      }
      if (branchChanged) {
        setToast({
          id: `toast-sync-${Date.now()}`,
          message: `🔄 تم تحديث بيانات فرعك وصندوقك تلقائياً إلى: ${next.branchName}`,
          type: 'info'
        });
      }
      return;
    }

    if (!isAdmin && effectiveSalesBranchId && effectiveSalesBranchId !== 'all') {
      if (selectedBranchId !== effectiveSalesBranchId) {
        setSelectedBranchId(effectiveSalesBranchId);
        storageService.saveBranchFilter(effectiveSalesBranchId);
      }
      const matchedBranch = branches.find((b) => b.id === effectiveSalesBranchId);
      if (authSession.branchId !== effectiveSalesBranchId && matchedBranch) {
        const nextSession: AuthUserSession = {
          ...authSession,
          branchId: matchedBranch.id,
          branchName: matchedBranch.name
        };
        setAuthSession(nextSession);
        storageService.saveAuthSession(nextSession);
      }
    }
  }, [
    isAuthenticated,
    staff,
    branches,
    cashTills,
    customerGroups,
    authSession,
    isAdmin,
    effectiveSalesBranchId,
    selectedBranchId,
    currentUserRole,
    isForcedLoginGate,
    showAuthModal,
    sessionRevokedMessage
  ]);

  // Cross-tab instant synchronization (supports offline multi-tab suspension/transfer detection)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (!e.key) return;
      if (e.key === STORAGE_KEYS.STAFF) {
        setStaff(storageService.getStaff());
      } else if (e.key === STORAGE_KEYS.BRANCHES) {
        setBranches(storageService.getBranches());
      } else if (e.key === STORAGE_KEYS.CASH_TILLS) {
        setCashTills(storageService.getCashTills());
      } else if (e.key === STORAGE_KEYS.CUSTOMER_GROUPS) {
        setCustomerGroups(storageService.getCustomerGroups());
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Active-shift + strict branch isolated datasets for 'sales' role
  const activeSalesBranchObj = useMemo(
    () => branches.find((b) => b.id === effectiveSalesBranchId),
    [branches, effectiveSalesBranchId]
  );

  const isRecordInSalesBranch = (branchId?: string, branchName?: string): boolean => {
    if (!effectiveSalesBranchId || effectiveSalesBranchId === 'all') return true;
    if (branchId && branchId === effectiveSalesBranchId) return true;
    if (!branchId && activeSalesBranchObj?.name && branchName === activeSalesBranchObj.name) return true;
    return false;
  };

  const activeSalesInvoices = useMemo(
    () =>
      filterRecordsForActiveShift(invoices, shiftCutoffAt).filter((inv) =>
        isRecordInSalesBranch(inv.branchId, inv.branchName)
      ),
    [invoices, shiftCutoffAt, effectiveSalesBranchId, activeSalesBranchObj]
  );
  const activeSalesReceipts = useMemo(
    () =>
      filterRecordsForActiveShift(receipts, shiftCutoffAt).filter((rec) => {
        if (!effectiveSalesBranchId || effectiveSalesBranchId === 'all') return true;
        if (activeSalesBranchObj?.name && rec.branchName === activeSalesBranchObj.name) return true;
        if (rec.channelType === 'till' && rec.channelDestination) {
          const matchedTill = cashTills.find(
            (t) => t.branchId === effectiveSalesBranchId && t.name === rec.channelDestination
          );
          if (matchedTill) return true;
        }
        return false;
      }),
    [receipts, shiftCutoffAt, effectiveSalesBranchId, activeSalesBranchObj, cashTills]
  );
  const activeSalesExpenses = useMemo(
    () =>
      filterRecordsForActiveShift(expenses, shiftCutoffAt).filter((exp) =>
        isRecordInSalesBranch(exp.branchId, exp.branchName)
      ),
    [expenses, shiftCutoffAt, effectiveSalesBranchId, activeSalesBranchObj]
  );
  const activeSalesAdvances = useMemo(
    () =>
      filterRecordsForActiveShift(advances, shiftCutoffAt).filter((adv) => {
        if (!effectiveSalesBranchId || effectiveSalesBranchId === 'all') return true;
        const till = cashTills.find((t) => t.id === adv.paidFromCashTillId);
        return Boolean(till && till.branchId === effectiveSalesBranchId);
      }),
    [advances, shiftCutoffAt, effectiveSalesBranchId, cashTills]
  );
  const activeSalesSupplyInvoices = useMemo(
    () =>
      filterRecordsForActiveShift(supplyInvoices, shiftCutoffAt).filter((sup) =>
        isRecordInSalesBranch(sup.branchId, sup.branchName)
      ),
    [supplyInvoices, shiftCutoffAt, effectiveSalesBranchId, activeSalesBranchObj]
  );
  const activeSalesReturns = useMemo(
    () =>
      filterRecordsForActiveShift(salesReturns, shiftCutoffAt).filter((ret) =>
        isRecordInSalesBranch(ret.branchId, ret.branchName)
      ),
    [salesReturns, shiftCutoffAt, effectiveSalesBranchId, activeSalesBranchObj]
  );
  const activeSalesLabOrders = useMemo(
    () => resolveBranchLabOrders(effectiveSalesBranchId, branches, labOrders, true),
    [effectiveSalesBranchId, branches, labOrders]
  );
  const activeSalesCustomers = useMemo(
    () => resolveBranchCustomers(effectiveSalesBranchId, customers, true),
    [effectiveSalesBranchId, customers]
  );

  // Strict UI arrays passed to headers, views, and modals (completely isolate non-admin employees to their own branch)
  const scopedBranchesForUI = useMemo(
    () => (isAdmin ? branches : activeSalesBranchObj ? [activeSalesBranchObj] : branches.slice(0, 1)),
    [isAdmin, branches, activeSalesBranchObj]
  );
  const scopedTillsForUI = useMemo(
    () =>
      isAdmin
        ? cashTills
        : resolveBranchTills(effectiveSalesBranchId, branches, cashTills, true, authSession.assignedCashTillId),
    [isAdmin, effectiveSalesBranchId, branches, cashTills, authSession.assignedCashTillId]
  );
  const scopedGroupsForUI = useMemo(
    () =>
      isAdmin
        ? customerGroups
        : resolveBranchCustomerGroups(effectiveSalesBranchId, branches, customerGroups, true, authSession.assignedCustomerGroupId),
    [isAdmin, effectiveSalesBranchId, branches, customerGroups, authSession.assignedCustomerGroupId]
  );
  const scopedStaffForUI = useMemo(
    () => (isAdmin ? staff : resolveBranchStaff(effectiveSalesBranchId, staff, true)),
    [isAdmin, effectiveSalesBranchId, staff]
  );
  const scopedBankDepositsForUI = useMemo(
    () => (isAdmin ? bankDeposits : resolveBranchBankDeposits(effectiveSalesBranchId, branches, bankDeposits, true)),
    [isAdmin, effectiveSalesBranchId, branches, bankDeposits]
  );
  const scopedDocArchivesForUI = useMemo(
    () =>
      isAdmin
        ? documentArchives
        : documentArchives.filter((d) => d.branchId === effectiveSalesBranchId),
    [isAdmin, documentArchives, effectiveSalesBranchId]
  );
  const scopedAlertsForUI = useMemo(
    () => (isAdmin ? auditAlerts : resolveBranchAlerts(effectiveSalesBranchId, branches, auditAlerts, true)),
    [isAdmin, effectiveSalesBranchId, branches, auditAlerts]
  );
  const enrichedBankAccounts = useMemo(
    () => enrichBankAccountsWithCatalog(bankAccounts, opticalCatalog),
    [bankAccounts, opticalCatalog]
  );

  const activeBankAccountsForDropdowns = useMemo(
    () => enrichedBankAccounts.filter((b) => b.active !== false),
    [enrichedBankAccounts]
  );

  const activeBankDirectoryNames = useMemo(
    () => resolveActiveBankDirectoryNames(opticalCatalog, enrichedBankAccounts),
    [opticalCatalog, enrichedBankAccounts]
  );

  const scopedBankAccountsForUI = useMemo(
    () =>
      isAdmin
        ? activeBankAccountsForDropdowns
        : activeBankAccountsForDropdowns
            .filter(
              (b) =>
                !b.branchId ||
                b.branchId === 'all' ||
                b.branchId === effectiveSalesBranchId ||
                !branches.some((br) => br.id === b.branchId)
            )
            .map((b) => ({
              ...b,
              currentBalanceYER: 0,
              openingBalanceInCurrency: 0,
              currentBalanceInCurrency: 0,
              currencyBalances: undefined,
              branchBalances: undefined
            })),
    [isAdmin, activeBankAccountsForDropdowns, effectiveSalesBranchId, branches]
  );

  const handleShiftClosed = (closedAtIso: string) => {
    storageService.saveShiftCutoffAt(closedAtIso);
    setShiftCutoffAt(closedAtIso);
  };

  // Toast Helper
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({
      id: `toast-${Date.now()}`,
      message,
      type
    });
  };

  // Multi-Currency & Exchange Rates State
  const [currencies, setCurrencies] = useState<CurrencyConfig[]>(() => storageService.getCurrencySettings());
  const [activeCurrency, setActiveCurrency] = useState<CurrencyCode>(() => storageService.getActiveCurrency());

  const handleSaveCurrencySettings = (newConfigs: CurrencyConfig[], newActiveCode: CurrencyCode) => {
    setCurrencies(newConfigs);
    setActiveCurrency(newActiveCode);
    storageService.saveCurrencySettings(newConfigs);
    storageService.saveActiveCurrency(newActiveCode);
    syncWorkspaceSettingsToFirestore(centerInfo, newActiveCode, newConfigs, opticalCatalog, printerSettings).catch(() => {});
    showToast(`تم حفظ وتحديث أسعار الصرف واعتماد (${newActiveCode}) كعملة نشطة بنجاح`, 'success');
  };

  const { isInstallable, isInstalled, isOnline, isIOS, installApp } = usePWAInstall();

  // Dynamic Tabs State & Management (نظام إدارة وإغلاق التبويبات)
  const [openTabs, setOpenTabs] = useState<DynamicTabItem[]>(() =>
    getPermittedTabsForRole(initialBootAuth.role)
  );
  const [showAddTabDropdown, setShowAddTabDropdown] = useState(false);
  const addTabDropdownRef = useRef<HTMLDivElement>(null);

  // Google Sheets & Offline Sync Queue State
  const [showGoogleSheetsModal, setShowGoogleSheetsModal] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() => syncQueueService.getPendingCount());

  useEffect(() => {
    const unsub = syncQueueService.subscribe((q) => {
      const pending = q.filter((i) => i.status === 'pending' || i.status === 'failed').length;
      setPendingSyncCount(pending);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        window.__SADA_BOOT_STAGE__ = 'app-mounted';
        if (typeof window.__SADA_MARK_BOOTED__ === 'function') {
          window.__SADA_MARK_BOOTED__();
        }
      } catch {}
    }
    return subscribeNetworkIssues((issue) => setNetworkIssue(issue));
  }, []);

  useEffect(() => {
    // Run dual-tier IndexedDB hydration and pending background sync AFTER first paint/idle so startup is instantaneous
    let cancelled = false;
    const runDeferredInit = () => {
      if (cancelled) return;
      try {
        storageService.initDualPersistence().catch((err) => {
          console.warn('Dual persistence background init warning:', err);
        });
      } catch (err) {
        console.warn('Dual persistence background init warning:', err);
      }
      try {
        if (navigator.onLine && hasValidAccessToken() && syncQueueService.getPendingCount() > 0) {
          syncQueueService.processQueue().catch((err) => {
            console.warn('Background queue sync deferred:', err);
          });
        }
      } catch (err) {
        console.warn('Background queue sync check warning:', err);
      }
    };
    const bgTimer = setTimeout(runDeferredInit, 1200);
    return () => {
      cancelled = true;
      clearTimeout(bgTimer);
    };
  }, []);

  // Integrated Relational Cloud Firestore Real-time Sync (non-blocking background task with 4.5s timeout guard)
  useEffect(() => {
    let unsubFirestore: (() => void) | null = null;
    const startTimer = setTimeout(() => {
      try {
        unsubFirestore = startFirestoreRealtimeSync({
          onSyncStateChange: (st) => {
          setCloudSyncState(st);
          if (st === 'synced') {
            clearNetworkIssue();
          }
        },
        onNetworkError: (msg) => {
          notifyNetworkIssue({
            source: 'cloud',
            title: 'تعذر المزامنة السحابية بسبب ضعف الشبكة',
            message: msg
          });
        },
        onWorkspaceSettings: (ws) => {
        if (ws.center && ws.center.name) {
          setCenterInfo((prev) => {
            const next = { ...prev, ...ws.center } as CenterInfo;
            storageService.saveCenterInfo(next);
            return next;
          });
        }
        if (ws.activeCurrency) {
          setActiveCurrency(ws.activeCurrency);
          storageService.saveActiveCurrency(ws.activeCurrency);
        }
        if (ws.currencies && ws.currencies.length > 0) {
          setCurrencies(ws.currencies);
          storageService.saveCurrencySettings(ws.currencies);
        }
        if (ws.opticalCatalog) {
          setOpticalCatalog((prev) => {
            const hiddenNames = Array.from(
              new Set([
                ...(ws.opticalCatalog?.hiddenBankDirectoryNames || []),
                ...(prev.hiddenBankDirectoryNames || [])
              ].map((n) => String(n || '').trim()).filter(Boolean))
            );
            const hiddenSet = new Set(hiddenNames);
            const archivedIds = Array.from(
              new Set(
                Array.isArray(ws.opticalCatalog?.archivedBankAccountIds)
                  ? ws.opticalCatalog.archivedBankAccountIds
                  : prev.archivedBankAccountIds || []
              )
            );
            const mergedEntityTypes = {
              ...(prev.bankEntityTypes || {}),
              ...(ws.opticalCatalog?.bankEntityTypes || {})
            };
            const wsDir = ws.opticalCatalog?.bankDirectory;
            const baseDir =
              Array.isArray(wsDir) && wsDir.length > 0
                ? wsDir
                : Array.isArray(prev.bankDirectory) && prev.bankDirectory.length > 0
                ? prev.bankDirectory
                : DEFAULT_BANK_DIRECTORY;

            const nextCatalog: OpticalCatalogSettings = {
              ...prev,
              ...ws.opticalCatalog,
              bankDirectory: Array.from(
                new Set(baseDir.map((n) => String(n || '').trim()).filter(Boolean))
              ).filter((n) => !hiddenSet.has(n)),
              hiddenBankDirectoryNames: hiddenNames,
              bankEntityTypes: mergedEntityTypes,
              archivedBankAccountIds: archivedIds,
              supplierCategories: Array.from(
                new Set([
                  ...(ws.opticalCatalog?.supplierCategories || []),
                  ...(prev.supplierCategories || []),
                  ...DEFAULT_SUPPLIER_CATEGORIES
                ])
              )
            };
            storageService.saveOpticalCatalog(nextCatalog);
            return nextCatalog;
          });
        }
        if (ws.printerSettings) {
          setPrinterSettings(ws.printerSettings);
          storageService.savePrinterSettings(ws.printerSettings);
        }
      },
      onCollectionUpdate: (colName, cloudItems) => {
        if (!Array.isArray(cloudItems)) return;
        const { pendingUpserts, deletedIds } = getPendingCloudSnapshotState(colName);
        if (cloudItems.length === 0 && pendingUpserts.length === 0) return;
        const mergedMap = new Map<string, any>();
        for (const item of cloudItems) {
          const itemId = String(item?.id ?? '');
          if (itemId && !deletedIds.has(itemId)) {
            mergedMap.set(itemId, item);
          }
        }
        for (const pendingItem of pendingUpserts) {
          const pendingId = String(pendingItem?.id ?? '');
          if (pendingId && !deletedIds.has(pendingId)) {
            mergedMap.set(pendingId, pendingItem);
          }
        }
        const items = Array.from(mergedMap.values());
        if (items.length === 0 && deletedIds.size === 0) return;

        switch (colName) {
          case 'branches':
            setBranches(items);
            storageService.saveBranches(items);
            break;
          case 'cashTills':
            setCashTills(items);
            storageService.saveCashTills(items);
            break;
          case 'bankAccounts':
            setBankAccounts(items);
            storageService.saveBankAccounts(items);
            break;
          case 'invoices':
            setInvoices(items);
            storageService.saveInvoices(items);
            break;
          case 'receipts':
            setReceipts(items);
            storageService.saveReceipts(items);
            break;
          case 'expenses':
            setExpenses(items);
            storageService.saveExpenses(items);
            break;
          case 'suppliers':
            setSuppliers(items);
            storageService.saveSuppliers(items);
            break;
          case 'supplyInvoices':
            setSupplyInvoices(items);
            storageService.saveSupplyInvoices(items);
            break;
          case 'customers':
            setCustomers(items);
            storageService.saveCustomers(items);
            break;
          case 'exams':
            setExams(items);
            storageService.saveExams(items);
            break;
          case 'products':
            setProducts(items);
            storageService.saveProducts(items);
            break;
          case 'staff': {
            const protectedStaff = ensureOwnerStaffRecord(items, centerInfo);
            setStaff(protectedStaff);
            storageService.saveStaff(protectedStaff);
            break;
          }
          case 'attendance':
            setAttendance(items);
            storageService.saveAttendance(items);
            break;
          case 'advances':
            setAdvances(items);
            storageService.saveAdvances(items);
            break;
          case 'customerGroups': {
            const hasOrdersGroup = items.some(
              (g: CustomerGroupItem) =>
                g.id === 'grp-orders' || Boolean(g.isOrdersGroup) || g.name.includes('طلبيات')
            );
            const nextGroups = hasOrdersGroup
              ? items
              : [...items, ...INITIAL_CUSTOMER_GROUPS.filter((g) => g.id === 'grp-orders')];
            setCustomerGroups(nextGroups);
            storageService.saveCustomerGroups(nextGroups);
            break;
          }
          case 'expenseCategories':
            setExpenseCategories(items);
            storageService.saveExpenseCategories(items);
            break;
          case 'labOrders':
            setLabOrders(items);
            storageService.saveLabOrders(items);
            break;
          case 'insuranceCompanies':
            setInsuranceCompanies(items);
            storageService.saveInsuranceCompanies(items);
            break;
          case 'insuranceClaims':
            setInsuranceClaims(items);
            storageService.saveInsuranceClaims(items);
            break;
          case 'maintenance':
            setTickets(items);
            storageService.saveMaintenance(items);
            break;
          case 'bankDeposits':
            setBankDeposits(items);
            storageService.saveBankDeposits(items);
            break;
          case 'auditAlerts':
            setAuditAlerts(items);
            storageService.saveAuditAlerts(items);
            break;
          case 'eodReports':
            storageService.saveEndOfDayReports(items);
            break;
          case 'staffChat':
            setStaffChatMessages(items);
            storageService.saveStaffChatMessages(items);
            break;
          case 'purchaseReferenceItems':
            setPurchaseReferenceItems(items);
            storageService.savePurchaseReferenceItems(items);
            break;
          case 'salesReturns':
            setSalesReturns(items);
            storageService.saveSalesReturns(items);
            break;
          case 'documentArchives':
            setDocumentArchives(items);
            storageService.saveDocumentArchives(items);
            break;
        }
      }
        });
      } catch (syncErr) {
        console.warn('Firestore realtime startup deferred safely:', syncErr);
        setCloudSyncState('local');
      }
    }, 1000);

    return () => {
      clearTimeout(startTimer);
      if (unsubFirestore) unsubFirestore();
    };
  }, [syncRetryNonce]);

  // Maximum 4.5s connecting timeout guard so slow/restricted networks never hang connecting state
  useEffect(() => {
    if (cloudSyncState !== 'connecting') return;
    const timeoutGuard = setTimeout(() => {
      setCloudSyncState((prev) => (prev === 'connecting' ? 'local' : prev));
      notifyNetworkIssue({
        source: 'timeout',
        title: 'استغرق الاتصال السحابي وقتاً أطول من المعتاد',
        message: 'تم فتح الواجهة فوراً بالبيانات المحلية المحفوظة. يمكنك إعادة محاولة المزامنة أو تفريغ الكاش عند الحاجة.'
      });
    }, 4500);
    return () => clearTimeout(timeoutGuard);
  }, [cloudSyncState]);

  const handleRetryNetworkConnection = async () => {
    if (networkIssue?.source === 'chunk') {
      window.location.reload();
      return;
    }
    setIsRetryingNetwork(true);
    clearNetworkIssue();
    try {
      setSyncRetryNonce((n) => n + 1);
      if (navigator.onLine) {
        flushPendingCloudOps().catch(() => {});
        if (hasValidAccessToken() && syncQueueService.getPendingCount() > 0) {
          await syncQueueService.processQueue();
        }
      }
      showToast(
        navigator.onLine
          ? 'جاري إعادة الاتصال والمزامنة في الخلفية...'
          : 'الجهاز ما زال غير متصل — يستمر الحفظ المحلي بأمان',
        'info'
      );
    } finally {
      setTimeout(() => setIsRetryingNetwork(false), 800);
    }
  };

  const handleSyncAllToCloud = async () => {
    try {
      if (!auth.currentUser) {
        const res = await googleSignIn(false);
        if (!res) {
          showToast('تم إلغاء تسجيل الدخول بحساب Google — البيانات محفوظة محلياً بأمان', 'info');
          return;
        }
      }
      setCloudSyncState('syncing');
      const count = await pushAllLocalSnapshotToFirestore({
        center: centerInfo,
        activeCurrency,
        currencies,
        opticalCatalog,
        printerSettings,
        branches,
        cashTills,
        bankAccounts,
        customerGroups,
        expenseCategories,
        products,
        customers,
        exams,
        invoices,
        receipts,
        expenses,
        suppliers,
        supplyInvoices,
        staff,
        attendance,
        advances,
        maintenance: tickets,
        labOrders,
        insuranceCompanies,
        insuranceClaims,
        bankDeposits,
        auditAlerts,
        eodReports: storageService.getEndOfDayReports(),
        staffChat: staffChatMessages,
        purchaseReferenceItems,
        salesReturns,
        documentArchives
      });
      setCloudSyncState('synced');
      showToast(`تمت مزامنة ${count} سجل مع قاعدة البيانات المركزية بنجاح ☁️`, 'success');
    } catch (err: any) {
      setCloudSyncState('error');
      showToast(err?.message || 'تعذرت المزامنة السحابية — يرجى التحقق من الاتصال والصلاحيات', 'error');
    }
  };

  // Dynamic Global Brand & Document Title/Meta Sync (ينعكس فوراً في التبويب وعند التعديل من الإعدادات)
  useEffect(() => {
    if (typeof document !== 'undefined' && centerInfo?.name) {
      const fullTitle = `${centerInfo.name} - النظام المؤسسي VIP`;
      const shortBrand = centerInfo.shortName || centerInfo.name;
      const descContent = `النظام المحاسبي المركزي الموحد - ${centerInfo.name} (${centerInfo.city || 'صنعاء'} - ${centerInfo.address}). هاتف: ${centerInfo.phone}`;

      document.title = fullTitle;
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.setAttribute('content', fullTitle);
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', descContent);
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute('content', descContent);
      const appNameMeta = document.querySelector('meta[name="application-name"]');
      if (appNameMeta) appNameMeta.setAttribute('content', shortBrand);
      const appleTitleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (appleTitleMeta) appleTitleMeta.setAttribute('content', shortBrand);
    }
  }, [centerInfo]);

  useEffect(() => {
    const handleOnlineEvent = () => {
      flushPendingCloudOps().catch(() => {});
      if (hasValidAccessToken()) {
        showToast('تمت استعادة الاتصال بالإنترنت - جاري مزامنة الطابور مع Google Sheets تلقائياً', 'info');
        syncQueueService.processQueue();
      } else {
        showToast('تمت استعادة الاتصال بالإنترنت — البيانات محفوظة محلياً', 'info');
      }
    };
    window.addEventListener('online', handleOnlineEvent);
    return () => window.removeEventListener('online', handleOnlineEvent);
  }, []);

  // Electronic Invoice Link Handler (?invoice=INV-2026-xxx) - strictly after login & branch-scoped
  useEffect(() => {
    if (typeof window === 'undefined' || !isAuthenticated) return;
    const urlParams = new URLSearchParams(window.location.search);
    const invoiceNum = urlParams.get('invoice');
    if (invoiceNum) {
      const pool = isAdmin ? invoices : activeSalesInvoices;
      const matched = pool.find(
        (i) => i.invoiceNumber.toLowerCase() === invoiceNum.toLowerCase()
      );
      if (matched) {
        setSelectedReceiptInvoice(matched);
        showToast(`تم فتح الفاتورة الإلكترونية للعميل: ${matched.customerName}`, 'info');
      }
    }
  }, [isAuthenticated, isAdmin]);

  // Direct Invite Link Handler (?staff=<id> / ?phone=<phone>) when already signed in on the same device
  useEffect(() => {
    if (!isAuthenticated || (!invitedStaffParam && !invitedPhoneParam)) return;
    if (invitedStaffMember && authSession.staffId === invitedStaffMember.id) {
      clearInviteQueryParams();
      if (normalizeRole(authSession.role) !== 'admin') {
        openTabDirectly('sales');
      }
      return;
    }
    setShowAuthModal(true);
    if (invitedStaffMember) {
      showToast(
        `أدخل رمز PIN الخاص بالموظف (${invitedStaffMember.name}) لفتح واجهته المخصصة`,
        'info'
      );
    }
  }, [
    isAuthenticated,
    invitedStaffParam,
    invitedPhoneParam,
    invitedStaffMember,
    authSession.staffId,
    authSession.role,
    clearInviteQueryParams
  ]);

  const guardNavigation = (_label: string, proceed: () => void) => {
    if (hasUnsavedViewChanges && quickSaveHandlerRef.current) {
      try {
        quickSaveHandlerRef.current();
      } catch {
        // Proceed cleanly without blocking navigation
      }
      setHasUnsavedViewChanges(false);
    }
    proceed();
  };

  // Close Tab Mechanism:
  // زر إغلاق مرئي ✕، التحول التلقائي للتبويب النشط المجاور لسهولة وسرعة العمل
  const closeTab = (tabId: TabKey | string) => {
    const tabToClose = openTabs.find((t) => t.id === tabId);
    if (!tabToClose) return;

    const isCurrentActive =
      (tabId === 'receipt' && showReceiptModal) ||
      (currentTab === tabId && !showReceiptModal);

    const executeClose = () => {
      const currentIndex = openTabs.findIndex((t) => t.id === tabId);
      const remainingTabs = openTabs.filter((t) => t.id !== tabId);
      setOpenTabs(remainingTabs);

      if (isCurrentActive) {
        if (tabId === 'receipt') {
          setShowReceiptModal(false);
        }
        if (remainingTabs.length > 0) {
          // التحول التلقائي للتبويب النشط المجاور (السابق أو التالي)
          const adjacentIndex = currentIndex > 0 ? currentIndex - 1 : 0;
          const adjacentTab = remainingTabs[Math.min(adjacentIndex, remainingTabs.length - 1)];
          if (adjacentTab.id === 'receipt') {
            setShowReceiptModal(true);
          } else {
            setCurrentTab(adjacentTab.id as AppNavTab);
            setShowReceiptModal(false);
          }
        }
      }

      showToast(`تم إغلاق تبويب (${tabToClose.label}) والتحول التلقائي للتبويب المجاور`, 'info');
    };

    if (isCurrentActive && hasUnsavedViewChanges) {
      guardNavigation(`إغلاق تبويب (${tabToClose.label})`, executeClose);
      return;
    }

    executeClose();
  };

  // Open or switch to a tab while enforcing strict RBAC isolation for sales staff
  const openTab = (tabId: TabKey) => {
    if (
      !isAdmin &&
      tabId !== 'receipt' &&
      !securityService.canAccessTab(effectiveUserRole, tabId)
    ) {
      showToast(
        isBranchManager
          ? '🔒 هذه الشاشة مخصصة للإدارة والمحاسبة العامة فقط'
          : '🔒 هذه الشاشة مخصصة لمدير الفرع أو الإدارة والمحاسبة فقط',
        'info'
      );
      return;
    }
    if (tabId !== 'receipt' && tabId !== currentTab) {
      const targetMeta = ALL_SYSTEM_TABS.find((t) => t.id === tabId);
      guardNavigation(`الانتقال إلى (${targetMeta?.label || tabId})`, () => openTabDirectly(tabId));
      return;
    }
    openTabDirectly(tabId);
  };

  const openTabDirectly = (tabId: TabKey) => {
    if (!openTabs.some((t) => t.id === tabId)) {
      const tabMeta = ALL_SYSTEM_TABS.find((t) => t.id === tabId) || { id: tabId, label: tabId };
      setOpenTabs((prev) => [...prev, tabMeta]);
    }

    if (tabId === 'receipt') {
      setShowReceiptModal(true);
    } else {
      setCurrentTab(tabId as AppNavTab);
      storageService.saveActiveTab(tabId);
      setShowReceiptModal(false);
    }
    setShowAddTabDropdown(false);
  };

  const handleSelectTab = (tab: AppNavTab) => {
    openTab(tab);
  };

  const restoreAllTabs = () => {
    guardNavigation('استعادة التبويبات والانتقال للمبيعات', () => {
      setOpenTabs(DEFAULT_OPEN_TABS);
      openTabDirectly('sales');
      setShowAddTabDropdown(false);
      showToast('تمت استعادة كافة التبويبات الأساسية بنجاح', 'success');
    });
  };

  const closeOtherTabs = (keepTabId: TabKey) => {
    const tabToKeep = openTabs.find((t) => t.id === keepTabId) || ALL_SYSTEM_TABS.find((t) => t.id === keepTabId);
    if (tabToKeep) {
      setOpenTabs([tabToKeep]);
      openTab(keepTabId);
      setShowAddTabDropdown(false);
      showToast(`تم إبقاء تبويب (${tabToKeep.label}) وإغلاق بقية التبويبات`, 'info');
    }
  };

  // Global Keyboard Shortcuts for Speed and Ease of Use (strictly disabled on Login Gate)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (!isAuthenticated || isForcedLoginGate) return;
      // F1 -> Open New Invoice modal
      if (e.key === 'F1') {
        e.preventDefault();
        openTabDirectly('sales');
        const newInvBtn = document.getElementById('btn-new-sales-invoice');
        if (newInvBtn) newInvBtn.click();
      }
      // F2 -> Switch to Sales tab
      if (e.key === 'F2') {
        e.preventDefault();
        openTabDirectly('sales');
      }
      // F4 -> Quick Receipt Voucher inside Sales Tab
      if (e.key === 'F4') {
        e.preventDefault();
        openTabDirectly('sales');
        setShowReceiptModal(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isAuthenticated, isForcedLoginGate, openTabs, currentUserRole]);

  // Expose closeTab on window matching user function signature and exact DOM logic
  useEffect(() => {
    (window as any).closeTab = (tabId: string) => {
      const tabElement = document.getElementById(`tab-${tabId}`);
      const contentElement = document.getElementById(`content-${tabId}`);
      if (tabElement && contentElement) {
        tabElement.remove();
        contentElement.remove();
        const remainingTabs = document.querySelectorAll('.tab-item');
        if (remainingTabs.length > 0) {
          const lastTab = remainingTabs[remainingTabs.length - 1] as HTMLElement;
          lastTab?.click();
        }
      }
      closeTab(tabId as TabKey);
    };
    return () => {
      delete (window as any).closeTab;
    };
  }, [openTabs, currentTab, showReceiptModal]);

  // Handle outside click for Add Tab dropdown
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (addTabDropdownRef.current && !addTabDropdownRef.current.contains(e.target as Node)) {
        setShowAddTabDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Enforce strict RBAC tab & modal lock whenever role is branch_manager or sales
  useEffect(() => {
    if (!isAdmin) {
      if (!securityService.canAccessTab(effectiveUserRole, currentTab)) {
        setCurrentTab('sales');
      }
      if (effectiveUserRole === 'sales') {
        setShowLabOrdersModal(false);
      }
      setShowCurrencyModal(false);
      setShowGoogleSheetsModal(false);
      setShowDailyExportHubModal(false);
    }
  }, [isAdmin, effectiveUserRole, currentTab]);

  // User Role Switcher - admin can preview branch_manager or sales mode; unlocking back to admin requires Admin PIN
  const handleRoleChange = (role: UserRole) => {
    const normalized = normalizeRole(role);
    if (normalized === effectiveUserRole) return;

    if (normalized === 'admin') {
      // Strictly gate switching back to Manager / Accountant behind Admin PIN modal
      setShowAuthModal(true);
      showToast('🔒 يتطلب الدخول إلى واجهة المدير / المحاسب إدخال رمز الأمان الإداري', 'info');
      return;
    }

    const applyBranchRoleSwitch = () => {
      const targetBranch = branches.find((b) => b.id === selectedBranchId) || branches[0];
      const updatedSession: AuthUserSession = {
        ...authSession,
        role: normalized,
        branchId: targetBranch?.id || authSession.branchId || 'all',
        branchName: targetBranch?.name || authSession.branchName || 'الفرع النشط',
        token: authSession.token || `session-${Date.now()}`
      };

      setCurrentUserRole(normalized);
      storageService.saveUserRole(normalized);
      setAuthSession(updatedSession);
      storageService.saveAuthSession(updatedSession);

      if (targetBranch) {
        setSelectedBranchId(targetBranch.id);
        storageService.saveBranchFilter(targetBranch.id);
      }
      setOpenTabs(getPermittedTabsForRole(normalized));
      openTabDirectly('sales');
      showToast(
        normalized === 'branch_manager'
          ? 'تم التبديل إلى وضع مدير الفرع (المبيعات، الطلبيات، المصروفات، والمشتريات المعزولة) 🏢'
          : 'تم التبديل إلى وضع موظف المبيعات (المبيعات وسندات القبض فقط) 💼',
        'info'
      );
    };

    guardNavigation(
      normalized === 'branch_manager' ? 'التبديل إلى وضع مدير الفرع' : 'التبديل إلى وضع موظف المبيعات',
      applyBranchRoleSwitch
    );
  };

  // Quick Session Lock (قفل الجلسة السريع لكاونتر المبيعات لمنع التلاعب)
  const handleQuickLockSession = () => {
    const firstBranch = branches[0];
    const lockedSession: AuthUserSession = {
      ...authSession,
      role: 'sales',
      branchId: selectedBranchId !== 'all' ? selectedBranchId : (firstBranch?.id || 'all'),
      branchName:
        selectedBranchId !== 'all'
          ? (branches.find((b) => b.id === selectedBranchId)?.name || firstBranch?.name || 'الفرع النشط')
          : (firstBranch?.name || 'الفرع النشط'),
      token: authSession.token || `session-${Date.now()}`
    };
    setAuthSession(lockedSession);
    storageService.saveAuthSession(lockedSession);
    setCurrentUserRole('sales');
    storageService.saveUserRole('sales');
    if (lockedSession.branchId) {
      setSelectedBranchId(lockedSession.branchId);
      storageService.saveBranchFilter(lockedSession.branchId);
    }
    openTabDirectly('sales');
    showToast('تم قفل الجلسة بنجاح والتحويل إلى وضع موظف المبيعات الآمن 🔒', 'info');
  };

  // Request Admin / Supervisor Access (ALWAYS gated behind Supervisor PIN modal)
  const handleRequestSupervisor = () => {
    if (isAdmin) return;
    setShowAuthModal(true);
  };

  // Official RBAC Authentication Handlers
  const handleLoginSuccess = (session: AuthUserSession) => {
    const check = validateAndSyncStaffSession(session, staff, branches, cashTills, customerGroups);
    if (check.status === 'revoked') {
      revokeActiveSession(check.reason || REVOCATION_ALERT_MESSAGE);
      return;
    }
    const resolvedSession = check.status === 'synced' && check.updatedSession ? check.updatedSession : session;
    const normalizedRole = normalizeRole(resolvedSession.role);
    const normalizedSession: AuthUserSession = {
      ...resolvedSession,
      role: normalizedRole
    };
    setSessionRevokedMessage(null);
    setIsForcedLoginGate(false);
    setIsAuthenticated(true);
    setShowAuthModal(false);
    setIsMobileDrawerOpen(false);
    setShowAuditModal(false);
    setShowBackupModal(false);
    setShowCurrencyModal(false);
    setShowGoogleSheetsModal(false);
    setShowDailyExportHubModal(false);
    setShowLabOrdersModal(false);
    setShowReceiptModal(false);
    setShowEndOfDayModal(false);
    setShowStaffChatModal(false);
    setShowDocumentArchiveModal(false);
    setSelectedReceiptInvoice(null);
    setSearchQuery('');
    clearInviteQueryParams();
    setAuthSession(normalizedSession);
    storageService.saveAuthSession(normalizedSession);
    setCurrentUserRole(normalizedRole);
    storageService.saveUserRole(normalizedRole);
    setOpenTabs(getPermittedTabsForRole(normalizedRole));
    if (normalizedRole !== 'admin') {
      setSelectedBranchId(normalizedSession.branchId);
      storageService.saveBranchFilter(normalizedSession.branchId);
      setCurrentTab('sales');
      storageService.saveActiveTab('sales');
      const roleBanner = normalizedRole === 'branch_manager' ? '[مدير الفرع]' : '[موظف المبيعات]';
      showToast(`مرحباً ${normalizedSession.name} ${roleBanner} — تم فتح واجهة ${normalizedSession.branchName} المعزولة`, 'success');
    } else {
      setSelectedBranchId('all');
      storageService.saveBranchFilter('all');
      setCurrentTab('dashboard');
      storageService.saveActiveTab('dashboard');
      showToast(`مرحباً بك: ${normalizedSession.name} [المدير العام / المحاسب]`, 'success');
    }
  };

  const handleLogout = () => {
    const unauthSession: AuthUserSession = {
      email: 'unauthenticated@center.local',
      name: 'غير مسجل الدخول',
      role: 'sales',
      branchId: '',
      branchName: '',
      token: '',
      loginTime: ''
    };
    setIsAuthenticated(false);
    setIsForcedLoginGate(false);
    setSessionRevokedMessage(null);
    setShowAuthModal(false);
    setIsMobileDrawerOpen(false);
    setShowAuditModal(false);
    setShowReceiptModal(false);
    setShowLabOrdersModal(false);
    setShowEndOfDayModal(false);
    setShowStaffChatModal(false);
    setShowDocumentArchiveModal(false);
    setShowBackupModal(false);
    setShowDailyExportHubModal(false);
    setShowGoogleSheetsModal(false);
    setShowCurrencyModal(false);
    setSearchQuery('');
    setAuthSession(unauthSession);
    storageService.saveAuthSession(unauthSession);
    setCurrentUserRole('sales');
    storageService.saveUserRole('sales');
    setSelectedBranchId('');
    storageService.saveBranchFilter('');
    storageService.saveActiveTab('');
    openTabDirectly('sales');
    showToast('تم تسجيل الخروج بنجاح — يرجى تسجيل الدخول برقم الجوال وPIN للمتابعة 🔒', 'info');
  };

  // Branch Filter Change
  const handleBranchFilterChange = (branchId: string) => {
    if (!isAdmin || normalizeRole(authSession.role) !== 'admin') {
      const targetId = authSession.branchId || branches[0]?.id || 'all';
      setSelectedBranchId(targetId);
      storageService.saveBranchFilter(targetId);
      return;
    }
    setSelectedBranchId(branchId);
    storageService.saveBranchFilter(branchId);
  };

  // Multi-currency Till & Bank balance adjuster helper (preserves per-branch movement ledger when branchId provided)
  const applyAccountDeltaYER = <T extends {
    currentBalanceYER: number;
    currency?: 'YER' | 'SAR' | 'USD';
    currentBalanceInCurrency?: number;
    currencyBalances?: Partial<Record<'YER' | 'SAR' | 'USD', number>>;
    branchBalances?: Record<string, Partial<Record<'YER' | 'SAR' | 'USD', number>>>;
  }>(
    account: T,
    deltaYER: number,
    clampZero = false,
    branchMeta?: { branchId?: string; txCurrency?: CurrencyCode; txDeltaInCurrency?: number }
  ): T => {
    const nextYER = clampZero
      ? Math.max(0, account.currentBalanceYER + deltaYER)
      : account.currentBalanceYER + deltaYER;
    const cur = account.currency || 'YER';
    const rate = currencies.find((c) => c.code === cur)?.rateToYER || (cur === 'SAR' ? 140 : cur === 'USD' ? 535 : 1);
    const deltaInCur = rate > 0 ? Number((deltaYER / rate).toFixed(2)) : deltaYER;
    const baseInCur = account.currentBalanceInCurrency ?? (rate > 0 ? Number((account.currentBalanceYER / rate).toFixed(2)) : account.currentBalanceYER);
    const nextInCur = clampZero
      ? Math.max(0, Number((baseInCur + deltaInCur).toFixed(2)))
      : Number((baseInCur + deltaInCur).toFixed(2));
    const nextCurrencyBalances = account.currencyBalances
      ? {
          ...account.currencyBalances,
          [cur]: clampZero
            ? Math.max(0, Number((((account.currencyBalances[cur] ?? baseInCur) + deltaInCur)).toFixed(2)))
            : Number((((account.currencyBalances[cur] ?? baseInCur) + deltaInCur)).toFixed(2))
        }
      : undefined;

    let nextBranchBalances = account.branchBalances;
    if (branchMeta?.branchId && branchMeta.branchId !== 'all') {
      const txCur: CurrencyCode = branchMeta.txCurrency || cur;
      const txRate =
        currencies.find((c) => c.code === txCur)?.rateToYER ||
        (txCur === 'SAR' ? 140 : txCur === 'USD' ? 535 : 1);
      const txDelta =
        branchMeta.txDeltaInCurrency !== undefined
          ? branchMeta.txDeltaInCurrency
          : txRate > 0
          ? Number((deltaYER / txRate).toFixed(2))
          : deltaYER;
      const prevBranchMap = account.branchBalances?.[branchMeta.branchId] || {};
      nextBranchBalances = {
        ...(account.branchBalances || {}),
        [branchMeta.branchId]: {
          ...prevBranchMap,
          [txCur]: Number(((prevBranchMap[txCur] || 0) + txDelta).toFixed(2))
        }
      };
    }

    return {
      ...account,
      currentBalanceYER: nextYER,
      currentBalanceInCurrency: nextInCur,
      ...(nextCurrencyBalances ? { currencyBalances: nextCurrencyBalances } : {}),
      ...(nextBranchBalances ? { branchBalances: nextBranchBalances } : {})
    };
  };

  const recordAuditLog = (params: {
    type?: AuditAlert['type'];
    actionCategory: AuditActionCategory;
    title: string;
    description: string;
    severity?: AuditAlert['severity'];
    referenceId?: string;
    branchName?: string;
    previousValue?: string;
    newValue?: string;
  }) => {
    const activeBranchObj =
      selectedBranchId !== 'all' ? branches.find((b) => b.id === selectedBranchId) : undefined;
    const alert = securityService.createSecurityAuditAlert(
      params.title,
      params.description,
      params.severity || 'info',
      params.referenceId,
      {
        type: params.type,
        actionCategory: params.actionCategory,
        actorName: authSession.name || 'المدير العام',
        actorRole: currentUserRole,
        branchName: params.branchName || activeBranchObj?.name,
        previousValue: params.previousValue,
        newValue: params.newValue,
        timestamp: new Date().toISOString()
      }
    );
    setAuditAlerts((prev) => {
      const updated = [alert, ...prev];
      storageService.saveAuditAlerts(updated);
      return updated;
    });
    syncRelationalDoc('auditAlerts', alert).catch(() => {});
  };

  // Invoices Handlers with Automatic Till & Bank Balance Accuracy
  const handleAddInvoice = (newInv: InvoiceRecord) => {
    if (!assertActiveSessionForWrite()) return;
    if (
      !Number.isFinite(newInv.totalYER) ||
      newInv.totalYER < 0 ||
      !Number.isFinite(newInv.paidYER) ||
      newInv.paidYER < 0
    ) {
      showToast('بيانات مبالغ الفاتورة غير صالحة، يرجى التحقق من الإجمالي والواصل', 'error');
      return;
    }
    const updated = [newInv, ...invoices];
    setInvoices(updated);
    storageService.saveInvoices(updated);
    syncQueueService.enqueue('invoice', 'create', newInv);

    let updatedTillItem: CashTillItem | undefined;
    let updatedBankItem: BankAccountItem | undefined;
    let updatedStaffItem: StaffMember | undefined;
    let createdVoucherItem: ReceiptVoucher | undefined;
    let createdClaimItem: InsuranceClaimRecord | undefined;

    // Update cash till or bank account balance for financial integrity & till accuracy
    if (newInv.paidYER > 0) {
      if (newInv.paymentChannelType === 'صندوق_نقدي' && newInv.cashTillId) {
        const updatedTills = cashTills.map((t) => {
          if (t.id === newInv.cashTillId) {
            updatedTillItem = applyAccountDeltaYER(t, newInv.paidYER);
            return updatedTillItem;
          }
          return t;
        });
        setCashTills(updatedTills);
        storageService.saveCashTills(updatedTills);
      } else if (newInv.paymentChannelType === 'حساب_مصرفي' && newInv.bankAccountId) {
        const updatedBanks = bankAccounts.map((b) => {
          if (b.id === newInv.bankAccountId) {
            updatedBankItem = applyAccountDeltaYER(b, newInv.paidYER, false, {
              branchId: newInv.branchId,
              txCurrency: newInv.currency || 'YER',
              txDeltaInCurrency: newInv.paidInCurrency
            });
            return updatedBankItem;
          }
          return b;
        });
        setBankAccounts(updatedBanks);
        storageService.saveBankAccounts(updatedBanks);
      }
    }

    // Update staff earned commissions if assigned to this invoice
    if (newInv.salesStaffId && newInv.commissionAmountYER && newInv.commissionAmountYER > 0) {
      const updatedStaff = staff.map((s) => {
        if (s.id === newInv.salesStaffId) {
          updatedStaffItem = {
            ...s,
            totalCommissionsEarnedYER: (s.totalCommissionsEarnedYER || 0) + (newInv.commissionAmountYER || 0)
          };
          return updatedStaffItem;
        }
        return s;
      });
      setStaff(updatedStaff);
      storageService.saveStaff(updatedStaff);
    }

    // Record receipt voucher automatically if paid > 0
    if (newInv.paidYER > 0) {
      const voucherNowIso = new Date().toISOString();
      const resolvedChannelDest =
        newInv.paymentChannelType === 'حساب_مصرفي'
          ? (newInv.bankAccountName || 'حساب بنكي')
          : (newInv.cashTillName ||
             resolveBranchCashTill(newInv.branchId, branches, cashTills)?.name ||
             newInv.branchName ||
             'صندوق الفرع');
      const newVoucher: ReceiptVoucher = {
        id: `rec-${Date.now()}`,
        voucherNumber: `RCV-2026-${Math.floor(100 + Math.random() * 900)}`,
        date: voucherNowIso.slice(0, 10),
        createdAtIso: voucherNowIso,
        type: 'قبض',
        partyName: newInv.customerName,
        amountYER: newInv.paidYER,
        category: newInv.isAudiologyOrder ? 'مبيعات سماعات' : 'مبيعات نظارات',
        referenceInvoiceId: newInv.invoiceNumber,
        branchName: newInv.branchName,
        channelType: newInv.paymentChannelType === 'حساب_مصرفي' ? 'bank' : 'till',
        channelDestination: resolvedChannelDest,
        receivedBy: authSession.name || centerInfo.shortName || 'أمين الصندوق',
        notes: `دفعة عن فاتورة ${newInv.invoiceNumber}`
      };
      createdVoucherItem = newVoucher;
      const updatedVouchers = [newVoucher, ...receipts];
      setReceipts(updatedVouchers);
      storageService.saveReceipts(updatedVouchers);
      syncQueueService.enqueue('receipt', 'create', newVoucher);
    }

    // Auto-record insurance claim if this invoice is an insurance order
    if (newInv.isInsuranceOrder && newInv.insuranceDetails) {
      const claimRecord: InsuranceClaimRecord = {
        id: `clm-${Date.now()}`,
        claimNumber: `CLM-2026-${Math.floor(100 + Math.random() * 900)}`,
        patientName: newInv.customerName,
        patientPhone: newInv.customerPhone,
        insuranceCompanyId: newInv.insuranceDetails.insuranceCompanyId || newInv.insuranceDetails.companyId || 'ins-uii',
        insuranceCompanyName: newInv.insuranceDetails.insuranceCompanyName || newInv.insuranceDetails.companyName || 'شركة تأمين',
        insuranceCode: newInv.insuranceDetails.insuranceCode,
        approvalNumber: newInv.insuranceDetails.approvalNumber,
        approvalDate: newInv.insuranceDetails.approvalDate,
        approvalExpiryDate: newInv.insuranceDetails.approvalExpiryDate,
        doctorName: newInv.insuranceDetails.doctorName,
        serviceType: newInv.isAudiologyOrder ? 'سماعات طبية' : 'نظارات طبية',
        itemDescription: newInv.items.map((it) => it.productName).join(' + ') || 'خدمة بصرية/سمعية',
        totalAmountYER: newInv.insuranceDetails.totalAmountYER,
        discountAmountYER: newInv.insuranceDetails.discountAmountYER,
        netAfterDiscountYER: newInv.insuranceDetails.netAfterDiscountYER || (newInv.insuranceDetails.totalAmountYER - newInv.insuranceDetails.discountAmountYER),
        patientCopayPercentage: newInv.insuranceDetails.patientCopayPercentage,
        patientCopayAmountYER: newInv.insuranceDetails.patientCopayAmountYER,
        insuranceNetClaimYER: newInv.insuranceDetails.insuranceNetClaimYER,
        copayPaidStatus: newInv.paidYER >= newInv.insuranceDetails.patientCopayAmountYER ? 'مدفوع نقداً' : 'آجل / ذمة',
        claimStatus: newInv.insuranceDetails.claimStatus || 'جديدة - بانتظار الرفع',
        branchId: newInv.branchId,
        branchName: newInv.branchName,
        linkedInvoiceId: newInv.id,
        linkedInvoiceNumber: newInv.invoiceNumber,
        createdAt: new Date().toLocaleString('ar-YE')
      };
      createdClaimItem = claimRecord;
      const updatedClaims = [claimRecord, ...insuranceClaims];
      setInsuranceClaims(updatedClaims);
      storageService.saveInsuranceClaims(updatedClaims);
      showToast(`تم قيد مطالبة التأمين ${claimRecord.claimNumber} برقم الموافقة ${claimRecord.approvalNumber}`, 'success');
    }

    // Atomic relational cloud batch sync
    syncInvoiceRelationalBatch({
      invoice: newInv,
      updatedTill: updatedTillItem,
      updatedBank: updatedBankItem,
      createdClaim: createdClaimItem
    }).catch(() => {});
    if (createdVoucherItem) syncTypedDoc('receipts', createdVoucherItem).catch(() => {});
    if (updatedStaffItem) syncRelationalDoc('staff', updatedStaffItem).catch(() => {});

    // Log price overrides / manual discounts for sales transparency
    const priceAdjustedItems = (newInv.items || []).filter((item) => {
      const catalogItem = products.find((p) => p.id === item.productId);
      return catalogItem && catalogItem.sellingPriceYER > 0 && item.unitPriceYER !== catalogItem.sellingPriceYER;
    });
    if ((newInv.discountYER || 0) > 0 || priceAdjustedItems.length > 0) {
      const details: string[] = [];
      if ((newInv.discountYER || 0) > 0) {
        details.push(`خصم مباشر بمبلغ ${newInv.discountYER.toLocaleString()} ر.ي`);
      }
      priceAdjustedItems.forEach((it) => {
        const cat = products.find((p) => p.id === it.productId);
        if (cat) {
          details.push(
            `تعديل سعر (${it.productName}) من ${cat.sellingPriceYER.toLocaleString()} إلى ${it.unitPriceYER.toLocaleString()} ر.ي`
          );
        }
      });
      recordAuditLog({
        type: 'security_event',
        actionCategory: 'price_change',
        title: `تعديل سعر / خصم في فاتورة (${newInv.invoiceNumber})`,
        description: `العميل: ${newInv.customerName} · ${details.join(' | ')}`,
        severity: 'warning',
        referenceId: newInv.invoiceNumber,
        branchName: newInv.branchName,
        previousValue: priceAdjustedItems[0]
          ? `${products.find((p) => p.id === priceAdjustedItems[0].productId)?.sellingPriceYER.toLocaleString()} ر.ي`
          : undefined,
        newValue: priceAdjustedItems[0]
          ? `${priceAdjustedItems[0].unitPriceYER.toLocaleString()} ر.ي`
          : `${newInv.totalYER.toLocaleString()} ر.ي`
      });
    }
  };

  const handleAddReceipt = (newVoucher: ReceiptVoucher) => {
    if (!assertActiveSessionForWrite()) return;
    if (!Number.isFinite(newVoucher.amountYER) || newVoucher.amountYER <= 0) {
      showToast('يرجى إدخال مبلغ صحيح أكبر من الصفر لسند القبض/الصرف', 'error');
      return;
    }
    if (!isAdmin && newVoucher.type === 'صرف') {
      showToast('عذراً، صلاحية موظف المبيعات مقتصرة على سندات القبض فقط دون سندات الصرف', 'error');
      return;
    }
    const updated = [newVoucher, ...receipts];
    setReceipts(updated);
    storageService.saveReceipts(updated);
    syncQueueService.enqueue('receipt', 'create', newVoucher);
    syncTypedDoc('receipts', newVoucher).catch(() => {});

    // 1. Direct automated financial link to invoice: if voucher is linked to an invoice, deduct remaining & add paid
    if (newVoucher.referenceInvoiceId) {
      const refId = newVoucher.referenceInvoiceId.trim();
      const targetInv = invoices.find(
        (inv) => inv.invoiceNumber === refId || inv.id === refId
      );
      if (targetInv && newVoucher.type === 'قبض') {
        const payAmt = Math.min(newVoucher.amountYER, targetInv.remainingYER);
        const newPaid = targetInv.paidYER + payAmt;
        const newRemaining = Math.max(0, targetInv.totalYER - newPaid);
        const newStatus = newRemaining === 0 ? 'تم الاستلام بالكامل' : targetInv.status;
        const updatedTargetInv = { ...targetInv, paidYER: newPaid, remainingYER: newRemaining, status: newStatus };

        const updatedInvoices = invoices.map((inv) =>
          inv.id === targetInv.id ? updatedTargetInv : inv
        );
        setInvoices(updatedInvoices);
        storageService.saveInvoices(updatedInvoices);
        syncTypedDoc('invoices', updatedTargetInv).catch(() => {});
        showToast(
          `تم ربط سند القبض بالفاتورة ${targetInv.invoiceNumber} وخصم ${payAmt.toLocaleString('ar-YE')} ر.ي من المتبقي (المتبقي: ${newRemaining.toLocaleString('ar-YE')} ر.ي)`,
          'success'
        );
      }
    }

    // 2. Direct automated financial link to till or bank balance
    const dest = newVoucher.channelDestination || '';
    const multiplier = newVoucher.type === 'قبض' ? 1 : -1;

    // Check if channelDestination matches a cash till
    const matchedTill = cashTills.find(
      (t) => t.name === dest || t.id === dest || dest.includes(t.name)
    );
    if (matchedTill) {
      const nextTill = applyAccountDeltaYER(matchedTill, multiplier * newVoucher.amountYER, true);
      const updatedTills = cashTills.map((t) => (t.id === matchedTill.id ? nextTill : t));
      setCashTills(updatedTills);
      storageService.saveCashTills(updatedTills);
      syncTypedDoc('cashTills', nextTill).catch(() => {});
    } else {
      // Check if channelDestination matches a bank account
      const matchedBank = bankAccounts.find(
        (b) => b.bankName === dest || b.id === dest || dest.includes(b.bankName)
      );
      if (matchedBank) {
        const voucherBranchObj = branches.find((br) => br.name === newVoucher.branchName);
        const nextBank = applyAccountDeltaYER(matchedBank, multiplier * newVoucher.amountYER, true, {
          branchId: voucherBranchObj?.id || (effectiveActiveBranchId !== 'all' ? effectiveActiveBranchId : undefined)
        });
        const updatedBanks = bankAccounts.map((b) => (b.id === matchedBank.id ? nextBank : b));
        setBankAccounts(updatedBanks);
        storageService.saveBankAccounts(updatedBanks);
        syncTypedDoc('bankAccounts', nextBank).catch(() => {});
      }
    }

    // 3. Payment Voucher Side Effects (سندات الصرف المصنفة: خصم رصيد المورد + ترحيل اختياري للمصروفات التشغيلية)
    if (newVoucher.type === 'صرف') {
      if (newVoucher.linkedSupplierId) {
        let updatedSupItem: SupplierItem | undefined;
        const updatedSuppliers = suppliers.map((sup) => {
          if (sup.id === newVoucher.linkedSupplierId) {
            updatedSupItem = {
              ...sup,
              balanceDueYER: Math.max(0, (sup.balanceDueYER || 0) - newVoucher.amountYER)
            };
            return updatedSupItem;
          }
          return sup;
        });
        setSuppliers(updatedSuppliers);
        storageService.saveSuppliers(updatedSuppliers);
        if (updatedSupItem) syncRelationalDoc('suppliers', updatedSupItem).catch(() => {});
      }

      if (newVoucher.postedToExpenses) {
        const matchedBranch = branches.find((b) => b.name === newVoucher.branchName) || branches[0];
        const expNowIso = new Date().toISOString();
        const newExp: ExpenseItem = {
          id: `exp-vch-${Date.now()}`,
          date: newVoucher.date || expNowIso.slice(0, 10),
          createdAtIso: expNowIso,
          title: `${newVoucher.category} - ${newVoucher.partyName} (سند ${newVoucher.voucherNumber})`,
          category: newVoucher.category,
          amountYER: newVoucher.amountYER,
          branchId: matchedBranch?.id || 'br-main',
          branchName: newVoucher.branchName || matchedBranch?.name || centerInfo.shortName,
          paidFromChannel: newVoucher.channelDestination || 'حساب مصرفي',
          recordedBy: newVoucher.receivedBy || authSession.name || 'المحاسبة',
          notes: newVoucher.notes
            ? `مرحل آلياً من سند الصرف ${newVoucher.voucherNumber} | ${newVoucher.notes}`
            : `مرحل آلياً من سند الصرف ${newVoucher.voucherNumber}`
        };
        const updatedExpenses = [newExp, ...expenses];
        setExpenses(updatedExpenses);
        storageService.saveExpenses(updatedExpenses);
        syncQueueService.enqueue('expense', 'create', newExp);
        syncTypedDoc('expenses', newExp).catch(() => {});
      }
    }
  };

  const handlePayInvoiceInstallment = (
    invoiceId: string,
    amountYER: number,
    channelType: 'صندوق_كاش' | 'حساب_مصرفي',
    tillId?: string,
    bankId?: string,
    notes?: string
  ) => {
    if (!assertActiveSessionForWrite()) return;
    const target = invoices.find((inv) => inv.id === invoiceId);
    if (!target) return;
    if (amountYER <= 0) {
      showToast('يرجى إدخال مبلغ سداد قسط صحيح أكبر من الصفر', 'error');
      return;
    }

    const payAmt = Math.min(amountYER, target.remainingYER);
    const newPaid = target.paidYER + payAmt;
    const newRemaining = Math.max(0, target.totalYER - newPaid);
    const newStatus = newRemaining === 0 ? 'تم الاستلام بالكامل' : target.status;

    const updatedTargetInv = {
      ...target,
      paidYER: newPaid,
      remainingYER: newRemaining,
      status: newStatus
    };

    // 1. Update Invoice balances
    const updatedInvoices = invoices.map((inv) => (inv.id === invoiceId ? updatedTargetInv : inv));
    setInvoices(updatedInvoices);
    storageService.saveInvoices(updatedInvoices);
    syncTypedDoc('invoices', updatedTargetInv).catch(() => {});

    // 2. Update Cash Till or Bank Account balance
    if (channelType === 'صندوق_كاش' && tillId) {
      let nextTill: CashTillItem | undefined;
      const updatedTills = cashTills.map((t) => {
        if (t.id === tillId) {
          nextTill = applyAccountDeltaYER(t, payAmt);
          return nextTill;
        }
        return t;
      });
      setCashTills(updatedTills);
      storageService.saveCashTills(updatedTills);
      if (nextTill) syncTypedDoc('cashTills', nextTill).catch(() => {});
    } else if (channelType === 'حساب_مصرفي' && bankId) {
      let nextBank: BankAccountItem | undefined;
      const updatedBanks = bankAccounts.map((b) => {
        if (b.id === bankId) {
          nextBank = applyAccountDeltaYER(b, payAmt, false, {
            branchId: target.branchId
          });
          return nextBank;
        }
        return b;
      });
      setBankAccounts(updatedBanks);
      storageService.saveBankAccounts(updatedBanks);
      if (nextBank) syncTypedDoc('bankAccounts', nextBank).catch(() => {});
    }

    // 3. Issue formal Receipt Voucher explicitly citing the original invoice number
    const voucherNowIso = new Date().toISOString();
    const fallbackBranchTill = resolveBranchCashTill(target.branchId, branches, cashTills);
    const newVoucher: ReceiptVoucher = {
      id: `rcv-${Date.now()}`,
      voucherNumber: `RCV-2026-${Math.floor(100 + Math.random() * 900)}`,
      date: voucherNowIso.slice(0, 10),
      createdAtIso: voucherNowIso,
      type: 'قبض',
      partyName: target.customerName,
      amountYER: payAmt,
      category: target.isAudiologyOrder ? 'مبيعات سماعات' : 'مبيعات نظارات',
      referenceInvoiceId: target.invoiceNumber, // Explicit original invoice reference
      branchName: target.branchName,
      channelType: channelType === 'حساب_مصرفي' ? 'bank' : 'till',
      channelDestination: channelType === 'صندوق_كاش'
        ? (cashTills.find((t) => t.id === tillId)?.name || fallbackBranchTill?.name || 'صندوق الفرع')
        : (bankAccounts.find((b) => b.id === bankId)?.bankName || 'حساب بنكي'),
      receivedBy: authSession.name || centerInfo.shortName || 'أمين الصندوق',
      notes: notes || `سداد قسط عن الفاتورة الأصلية (${target.invoiceNumber}) - المتبقي بعدها: ${newRemaining.toLocaleString('ar-YE')} ر.ي`
    };
    const updatedVouchers = [newVoucher, ...receipts];
    setReceipts(updatedVouchers);
    storageService.saveReceipts(updatedVouchers);
    syncQueueService.enqueue('receipt', 'create', newVoucher);
    syncTypedDoc('receipts', newVoucher).catch(() => {});

    // Open receipt modal automatically for immediate printing
    setReceiptModalInitialVoucher(newVoucher);
    setShowReceiptModal(true);
    showToast(`تم تسجيل سداد القسط وتوليد سند قبض رقم ${newVoucher.voucherNumber} مرتبط بالفاتورة الأصلية ${target.invoiceNumber}`, 'success');
  };

  const handleAddInsuranceClaim = (claim: InsuranceClaimRecord) => {
    if (!assertActiveSessionForWrite()) return;
    const updated = [claim, ...insuranceClaims];
    setInsuranceClaims(updated);
    storageService.saveInsuranceClaims(updated);
    syncRelationalDoc('insuranceClaims', claim).catch(() => {});
    showToast(`تم تسجيل مطالبة التأمين ${claim.claimNumber} بنجاح`, 'success');
  };

  const handleUpdateInsuranceClaim = (claim: InsuranceClaimRecord) => {
    if (!assertActiveSessionForWrite()) return;
    if (!isAdmin) {
      showToast('🔒 تعديل واعتماد مطالبات التأمين متاح للمدير العام / المحاسب فقط', 'error');
      return;
    }
    const prev = insuranceClaims.find((c) => c.id === claim.id);
    const updated = insuranceClaims.map((c) => (c.id === claim.id ? claim : c));
    setInsuranceClaims(updated);
    storageService.saveInsuranceClaims(updated);
    syncRelationalDoc('insuranceClaims', claim).catch(() => {});
    if (
      prev?.claimStatus !== claim.claimStatus &&
      (claim.claimStatus === 'معتمدة ومطابقة' || claim.claimStatus === 'مسددة من التأمين')
    ) {
      const targetBranch = branches.find((b) => b.id === claim.branchId);
      const nowIso = new Date().toISOString();
      handleTriggerAuditAlert({
        id: `alert-ins-${Date.now()}`,
        type: 'accounting_approval',
        title: `🛡️ اعتماد مطالبة تأمين (${claim.claimNumber})`,
        description: `تم تحديث حالة مطالبة ${claim.patientName} (${claim.insuranceCompanyName}) إلى: ${claim.claimStatus} بمبلغ ${claim.insuranceNetClaimYER.toLocaleString()} ر.ي`,
        severity: 'info',
        date: nowIso.slice(0, 10),
        referenceId: claim.claimNumber,
        isResolved: false,
        isRead: false,
        branchId: claim.branchId || targetBranch?.id,
        branchName: claim.branchName || targetBranch?.name,
        customerName: claim.patientName,
        actorName: authSession.name || 'المحاسب المالي',
        actorRole: currentUserRole,
        actionCategory: 'accounting_approval',
        timestamp: nowIso
      });
    }
    showToast(`تم تحديث مطالبة التأمين ${claim.claimNumber} بنجاح`, 'success');
  };

  const handleDeleteInsuranceClaim = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف مطالبات التأمين يتطلب صلاحية المدير العام', 'error');
      return;
    }
    const updated = insuranceClaims.filter((c) => c.id !== id);
    setInsuranceClaims(updated);
    storageService.saveInsuranceClaims(updated);
    deleteCloudDoc('insuranceClaims', id).catch(() => {});
    showToast('تم حذف مطالبة التأمين بنجاح', 'info');
  };

  const handleAddInsuranceCompany = (company: InsuranceCompanyItem) => {
    if (!assertActiveSessionForWrite()) return;
    const cleanName = company.name.trim();
    if (!cleanName) return;
    const duplicate = insuranceCompanies.find((c) => c.name.trim() === cleanName);
    if (duplicate) {
      showToast(`شركة التأمين (${cleanName}) موجودة مسبقاً في الدليل المعمّم`, 'info');
      return;
    }
    const updated = [...insuranceCompanies, { ...company, name: cleanName }];
    setInsuranceCompanies(updated);
    storageService.saveInsuranceCompanies(updated);
    syncRelationalDoc('insuranceCompanies', updated[updated.length - 1]).catch(() => {});
    showToast(`تمت إضافة شركة التأمين (${cleanName}) وتعميمها على كافة الفروع`, 'success');
  };

  const handleUpdateInsuranceCompany = (company: InsuranceCompanyItem) => {
    if (!isAdmin) {
      showToast('🔒 غير مصرح: تعديل شركات التأمين مقصور على المدير / المحاسب من الإعدادات', 'error');
      return;
    }
    const updated = insuranceCompanies.map((c) => (c.id === company.id ? company : c));
    setInsuranceCompanies(updated);
    storageService.saveInsuranceCompanies(updated);
    syncRelationalDoc('insuranceCompanies', company).catch(() => {});
    showToast(`تم تحديث بيانات شركة التأمين (${company.name}) بنجاح`, 'success');
  };

  const handleDeleteInsuranceCompany = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف شركات التأمين يتطلب صلاحية المدير العام', 'error');
      return;
    }
    const updated = insuranceCompanies.filter((c) => c.id !== id);
    setInsuranceCompanies(updated);
    storageService.saveInsuranceCompanies(updated);
    deleteCloudDoc('insuranceCompanies', id).catch(() => {});
    showToast('تم حذف شركة التأمين من الدليل المركزي بنجاح', 'info');
  };

  // Staff Chat & Interactive Bot Handlers
  const handleAddStaffChatMessage = (msg: StaffChatMessage) => {
    if (!assertActiveSessionForWrite()) return;
    setStaffChatMessages((prev) => {
      const updated = [...prev, msg];
      storageService.saveStaffChatMessages(updated);
      return updated;
    });
    syncRelationalDoc('staffChat', msg).catch(() => {});
  };

  const handleAddStaffChatReply = (messageId: string, reply: StaffChatReply) => {
    setStaffChatMessages((prev) => {
      let modifiedMsg: StaffChatMessage | undefined;
      const updated = prev.map((m) => {
        if (m.id === messageId) {
          modifiedMsg = { ...m, replies: [...(m.replies || []), reply] };
          return modifiedMsg;
        }
        return m;
      });
      storageService.saveStaffChatMessages(updated);
      if (modifiedMsg) syncRelationalDoc('staffChat', modifiedMsg).catch(() => {});
      return updated;
    });
  };

  const handleDeleteInvoice = (id: string) => {
    const target = invoices.find((i) => i.id === id);
    if (!target) return;

    // Enforce admin permission for deleting invoice
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف الفواتير يتطلب صلاحية المدير العام والمحاسب المالي', 'error');
      return;
    }

    // Immutability guard: prevent deletion of approved or return-linked invoices
    if (
      target.status === 'تم الاستلام بالكامل' ||
      target.isApprovedLocked ||
      target.hasReturns ||
      salesReturns.some((r) => r.originalInvoiceId === id)
    ) {
      showToast('🔒 لا يمكن حذف فاتورة معتمدة أو مرتبطة بمردود — يرجى إصدار فاتورة مردود مبيعات مستقلة', 'error');
      return;
    }

    const updated = invoices.filter((i) => i.id !== id);
    setInvoices(updated);
    storageService.saveInvoices(updated);
    deleteCloudDoc('invoices', id).catch(() => {});

    // Record security audit alert for financial transparency & integrity (الأمانة)
    recordAuditLog({
      type: 'record_deleted',
      actionCategory: 'invoice_delete',
      title: `حذف فاتورة مبيعات (${target.invoiceNumber})`,
      description: `قام المستخدم (${authSession.name || currentUserRole}) بحذف الفاتورة رقم ${target.invoiceNumber} للعميل ${target.customerName} بقيمة إجمالية ${target.totalYER.toLocaleString()} ر.ي`,
      severity: 'critical',
      referenceId: target.invoiceNumber,
      branchName: target.branchName,
      previousValue: `${target.totalYER.toLocaleString()} ر.ي`
    });

    showToast(`تم حذف الفاتورة ${target.invoiceNumber} وتوثيق العملية في سجل الرقابة والتدقيق`, 'info');
  };

  const handleUpdateInvoiceStatus = (id: string, status: InvoiceRecord['status']) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تعديل الفواتير وحالاتها متاح للمدير العام فقط', 'error');
      return;
    }
    const previousInv = invoices.find((inv) => inv.id === id);
    if (
      previousInv &&
      (previousInv.status === 'تم الاستلام بالكامل' ||
        previousInv.isApprovedLocked ||
        previousInv.hasReturns ||
        salesReturns.some((r) => r.originalInvoiceId === id)) &&
      status !== 'تم الاستلام بالكامل'
    ) {
      showToast('🔒 الفاتورة معتمدة ولا يمكن التراجع عن حالتها — استخدم فاتورة المردود المستقلة', 'error');
      return;
    }
    let targetInv: InvoiceRecord | undefined;
    const updated = invoices.map((inv) => {
      if (inv.id === id) {
        targetInv = { ...inv, status };
        return targetInv;
      }
      return inv;
    });
    setInvoices(updated);
    storageService.saveInvoices(updated);
    if (targetInv) syncTypedDoc('invoices', targetInv).catch(() => {});
    if (previousInv && previousInv.status !== status) {
      recordAuditLog({
        type: 'security_event',
        actionCategory: 'invoice_edit',
        title: `تعديل حالة فاتورة (${previousInv.invoiceNumber})`,
        description: `تم تغيير حالة فاتورة العميل ${previousInv.customerName} من "${previousInv.status}" إلى "${status}"`,
        severity: 'info',
        referenceId: previousInv.invoiceNumber,
        branchName: previousInv.branchName,
        previousValue: previousInv.status,
        newValue: status
      });
    }
  };

  // Sales Returns & Refunds Handler (محصور بصلاحية أو اعتماد المدير/المحاسب برمز الأمان، ويخصم من الصندوق/المصرف ويحفظ الفاتورة الأصلية)
  const handleAddSalesReturn = (ret: SalesReturnRecord) => {
    if (!assertActiveSessionForWrite()) return;
    if (!isAdmin && !ret.approvedByPinVerified) {
      showToast('🔒 غير مصرح: اعتماد فاتورة المردود مقتصر على المدير / المحاسب برمز الأمان', 'error');
      return;
    }
    const sanitizedReturn: SalesReturnRecord = {
      ...ret,
      approvedBy: ret.approvedBy || (isAdmin ? authSession.name || 'المدير / المحاسب' : undefined)
    };
    setSalesReturns((prev) => {
      const updated = [sanitizedReturn, ...prev];
      storageService.saveSalesReturns(updated);
      return updated;
    });
    syncRelationalDoc('salesReturns', sanitizedReturn).catch(() => {});
    syncQueueService.enqueue('sales_return', 'create', sanitizedReturn);

    // Lock original invoice immutably and accumulate returnedAmountYER without altering totalYER or items
    let updatedOrigInv: InvoiceRecord | undefined;
    const nextInvoices = invoices.map((inv) => {
      if (inv.id === ret.originalInvoiceId) {
        updatedOrigInv = {
          ...inv,
          hasReturns: true,
          isApprovedLocked: true,
          returnedAmountYER: (inv.returnedAmountYER || 0) + ret.returnAmountYER
        };
        return updatedOrigInv;
      }
      return inv;
    });
    if (updatedOrigInv) {
      setInvoices(nextInvoices);
      storageService.saveInvoices(nextInvoices);
      syncTypedDoc('invoices', updatedOrigInv).catch(() => {});
    }

    // Deduct refund from selected branch Cash Till or Bank Account
    if (ret.refundChannelType === 'صندوق_نقدي' && ret.cashTillId) {
      let nextTill: CashTillItem | undefined;
      const nextTills = cashTills.map((t) => {
        if (t.id === ret.cashTillId) {
          nextTill = applyAccountDeltaYER(t, -ret.returnAmountYER, true);
          return nextTill;
        }
        return t;
      });
      setCashTills(nextTills);
      storageService.saveCashTills(nextTills);
      if (nextTill) syncTypedDoc('cashTills', nextTill).catch(() => {});
    } else if (ret.refundChannelType === 'حساب_مصرفي' && ret.bankAccountId) {
      let nextBank: BankAccountItem | undefined;
      const nextBanks = bankAccounts.map((b) => {
        if (b.id === ret.bankAccountId) {
          nextBank = applyAccountDeltaYER(b, -ret.returnAmountYER, true, {
            branchId: ret.branchId,
            txCurrency: ret.currency || 'YER',
            txDeltaInCurrency: ret.returnAmountInCurrency ? -ret.returnAmountInCurrency : undefined
          });
          return nextBank;
        }
        return b;
      });
      setBankAccounts(nextBanks);
      storageService.saveBankAccounts(nextBanks);
      if (nextBank) syncTypedDoc('bankAccounts', nextBank).catch(() => {});
    }

    recordAuditLog({
      type: 'security_event',
      actionCategory: 'invoice_edit',
      title: `فاتورة مردود مبيعات (${sanitizedReturn.returnNumber})`,
      description: `مرتبطة بالفاتورة ${sanitizedReturn.originalInvoiceNumber} (${sanitizedReturn.customerName}) بمبلغ ${sanitizedReturn.returnAmountYER.toLocaleString()} ر.ي — المعتمد: ${sanitizedReturn.approvedBy || authSession.name} — السبب: ${sanitizedReturn.reason}`,
      severity: 'warning',
      referenceId: sanitizedReturn.returnNumber,
      branchName: sanitizedReturn.branchName,
      newValue: `${sanitizedReturn.returnAmountYER.toLocaleString()} ر.ي`
    });

    showToast(
      `تم اعتماد فاتورة المردود ${ret.returnNumber} وخصم ${ret.returnAmountYER.toLocaleString('ar-YE')} ر.ي من ${ret.refundChannelType === 'صندوق_نقدي' ? (ret.cashTillName || 'الصندوق') : (ret.bankAccountName || 'المصرف')}`,
      'success'
    );
  };

  // Document Archiving Handlers (أرشفة الصور الفورية للمستندات والفواتير والسندات)
  const handleAddDocumentArchive = (docInput: Omit<DocumentArchiveRecord, 'id' | 'createdAtIso'>) => {
    if (!assertActiveSessionForWrite()) return;
    const newDoc: DocumentArchiveRecord = {
      ...docInput,
      id: `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAtIso: new Date().toISOString()
    };
    setDocumentArchives((prev) => {
      const updated = [newDoc, ...prev];
      storageService.saveDocumentArchives(updated);
      return updated;
    });
    syncRelationalDoc('documentArchives', newDoc).catch(() => {});
  };

  const handleDeleteDocumentArchive = (id: string) => {
    if (!isAdmin) {
      showToast('عذراً، حذف المستندات المؤرشفة مخصص للمدير العام فقط', 'error');
      return;
    }
    setDocumentArchives((prev) => {
      const updated = prev.filter((d) => d.id !== id);
      storageService.saveDocumentArchives(updated);
      return updated;
    });
    deleteCloudDoc('documentArchives', id).catch(() => {});
    showToast('تم حذف المستند من الأرشيف المصور بنجاح', 'info');
  };

  // Customers Handlers
  const handleAddCustomer = (newCust: CustomerItem) => {
    if (!assertActiveSessionForWrite()) return;
    const updated = [newCust, ...customers];
    setCustomers(updated);
    storageService.saveCustomers(updated);
    syncRelationalDoc('customers', newCust).catch(() => {});
  };

  // Exams Handlers
  const handleAddExam = (newExam: PatientExamRecord) => {
    if (!assertActiveSessionForWrite()) return;
    const updated = [newExam, ...exams];
    setExams(updated);
    storageService.saveExams(updated);
    syncRelationalDoc('exams', newExam).catch(() => {});
  };

  // Suppliers Handlers
  const handleAddSupplier = (newSup: SupplierItem) => {
    if (!isAdmin) {
      showToast('🔒 غير مصرح: إضافة الموردين مقصور على المدير / المحاسب من الإعدادات', 'error');
      return;
    }
    const updated = [newSup, ...suppliers];
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
    syncRelationalDoc('suppliers', newSup).catch(() => {});
  };

  const handleUpdateSupplier = (updatedSup: SupplierItem) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تعديل بيانات الموردين متاح للمدير العام فقط', 'error');
      return;
    }
    const updated = suppliers.map((s) => (s.id === updatedSup.id ? updatedSup : s));
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
    syncRelationalDoc('suppliers', updatedSup).catch(() => {});
    showToast(`تم تحديث بيانات المورد (${updatedSup.name}) في كافة القوائم`, 'success');
  };

  const handleDeleteSupplier = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف الموردين متاح للمدير العام فقط', 'error');
      return;
    }
    const target = suppliers.find((s) => s.id === id);
    if (!target) return;
    const hasDue = (target.balanceDueYER || 0) > 0;
    const hasSupplyRef = supplyInvoices.some(
      (si) => si.supplierId === id || si.supplierName === target.name
    );
    const hasOrderRef = labOrders.some(
      (lo) => lo.supplierId === id || lo.labName === target.name
    );
    if (hasDue || hasSupplyRef || hasOrderRef) {
      showToast(
        `🛡️ لا يمكن حذف المورد (${target.name}) لارتباطه برصيد مستحق أو فواتير توريد/طلبيات مسجلة حفاظاً على سلامة السجلات`,
        'error'
      );
      return;
    }
    const updated = suppliers.filter((s) => s.id !== id);
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
    deleteCloudDoc('suppliers', id).catch(() => {});
    showToast(`تم حذف المورد (${target.name}) بنجاح`, 'info');
  };

  const handleRecordSupplierPayment = (id: string, amount: number) => {
    if (!assertActiveSessionForWrite()) return;
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('يرجى إدخال مبلغ سداد صحيح أكبر من الصفر', 'error');
      return;
    }
    let targetSup: SupplierItem | undefined;
    const updated = suppliers.map((s) => {
      if (s.id === id) {
        targetSup = {
          ...s,
          balanceDueYER: Math.max(0, s.balanceDueYER - amount)
        };
        return targetSup;
      }
      return s;
    });
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
    if (targetSup) syncRelationalDoc('suppliers', targetSup).catch(() => {});
  };

  const handleAddSupplyInvoice = (invoice: SupplyInvoice) => {
    if (!assertActiveSessionForWrite()) return;
    const updated = [invoice, ...supplyInvoices];
    setSupplyInvoices(updated);
    storageService.saveSupplyInvoices(updated);
    syncRelationalDoc('supplyInvoices', invoice).catch(() => {});
  };

  // External Rx Lab Orders Handlers (with strict branch-targeted notification routing)
  const resolveOrderBranchMeta = (order: ExternalLabOrder): { branchId?: string; branchName: string } => {
    if (order.branchId) {
      const b = branches.find((br) => br.id === order.branchId);
      return { branchId: order.branchId, branchName: order.branchName || b?.name || centerInfo.shortName };
    }
    const matchedCustomer = customers.find(
      (c) =>
        (order.patientPhone && c.phone === order.patientPhone) ||
        (order.patientName && c.name === order.patientName)
    );
    if (matchedCustomer?.branchId) {
      const b = branches.find((br) => br.id === matchedCustomer.branchId);
      return {
        branchId: matchedCustomer.branchId,
        branchName: matchedCustomer.branchName || b?.name || centerInfo.shortName
      };
    }
    if (order.branchName) {
      const b = branches.find((br) => br.name === order.branchName);
      return { branchId: b?.id, branchName: order.branchName };
    }
    const fallbackId = effectiveActiveBranchId !== 'all' ? effectiveActiveBranchId : branches[0]?.id;
    const fallbackBranch = branches.find((br) => br.id === fallbackId);
    return { branchId: fallbackBranch?.id, branchName: fallbackBranch?.name || centerInfo.shortName };
  };

  const handleSaveLabOrder = (newOrder: ExternalLabOrder, options?: { silentToast?: boolean }) => {
    if (!assertActiveSessionForWrite()) return;
    const branchMeta = resolveOrderBranchMeta(newOrder);
    const enrichedOrder: ExternalLabOrder = {
      ...newOrder,
      branchId: branchMeta.branchId,
      branchName: branchMeta.branchName
    };
    const prevOrder = labOrders.find((o) => o.id === enrichedOrder.id);
    const isExisting = Boolean(prevOrder);
    const updated = isExisting
      ? labOrders.map((o) => (o.id === enrichedOrder.id ? enrichedOrder : o))
      : [enrichedOrder, ...labOrders];
    setLabOrders(updated);
    storageService.saveLabOrders(updated);
    syncRelationalDoc('labOrders', enrichedOrder).catch(() => {});

    if (!isExisting) {
      const nowIso = new Date().toISOString();
      const isPendingApproval = enrichedOrder.isApproved === false || enrichedOrder.status === 'بانتظار الاعتماد';
      handleTriggerAuditAlert({
        id: `alert-lab-${Date.now()}`,
        type: 'lab_order_update',
        title: isPendingApproval
          ? `📤 طلبية فرع مرفوعة للاعتماد (${enrichedOrder.patientName})`
          : `🔬 طلبية خارجية جديدة للعميل (${enrichedOrder.patientName})`,
        description: `فاتورة/طلب #${enrichedOrder.linkedInvoiceNumber || enrichedOrder.orderNumber} (${enrichedOrder.lensType}) — المورد: ${enrichedOrder.labName || 'قيد التحديد من الإدارة'}${
          enrichedOrder.costYER > 0
            ? ` — السعر: ${enrichedOrder.costYER.toLocaleString()} ر.ي`
            : (enrichedOrder.priceSAR || 0) > 0
            ? ` — السعر: ${(enrichedOrder.priceSAR || 0).toLocaleString()} ر.س`
            : ''
        }${enrichedOrder.requestedFor ? ` — لمن طُلبت: ${enrichedOrder.requestedFor}` : ''}${
          enrichedOrder.invoiceAttachmentUrl ? ' — 🧾 مرفق صورة الفاتورة' : ''
        }`,
        severity: isPendingApproval ? 'warning' : 'info',
        date: nowIso.slice(0, 10),
        referenceId: enrichedOrder.orderNumber,
        isResolved: false,
        isRead: false,
        branchId: enrichedOrder.branchId,
        branchName: enrichedOrder.branchName,
        customerName: enrichedOrder.patientName,
        labOrderId: enrichedOrder.id,
        actorName: authSession.name || 'المبيعات',
        actorRole: currentUserRole,
        actionCategory: 'lab_order',
        timestamp: nowIso
      });
    } else if (
      prevOrder &&
      (prevOrder.status !== enrichedOrder.status ||
        prevOrder.labName !== enrichedOrder.labName ||
        prevOrder.costYER !== enrichedOrder.costYER)
    ) {
      const nowIso = new Date().toISOString();
      handleTriggerAuditAlert({
        id: `alert-lab-upd-${Date.now()}`,
        type: 'lab_order_update',
        title: `🧪 تحديث طلبية #${enrichedOrder.linkedInvoiceNumber || enrichedOrder.orderNumber} (${enrichedOrder.patientName})`,
        description: `الحالة: ${enrichedOrder.status}${
          enrichedOrder.labName ? ` · المورد: ${enrichedOrder.labName}` : ''
        }${enrichedOrder.costYER > 0 ? ` · سعر الطلبية: ${enrichedOrder.costYER.toLocaleString()} ر.ي` : ''}`,
        severity: 'info',
        date: nowIso.slice(0, 10),
        referenceId: enrichedOrder.orderNumber,
        isResolved: false,
        isRead: false,
        branchId: enrichedOrder.branchId,
        branchName: enrichedOrder.branchName,
        customerName: enrichedOrder.patientName,
        labOrderId: enrichedOrder.id,
        actorName: authSession.name || 'الإدارة',
        actorRole: currentUserRole,
        actionCategory: 'lab_order',
        timestamp: nowIso
      });
    }

    if (!options?.silentToast) {
      showToast(
        isExisting
          ? `تم حفظ وتحديث الطلبية ${enrichedOrder.linkedInvoiceNumber || enrichedOrder.orderNumber} بنجاح`
          : `تم حفظ وإرسال الطلبية ${enrichedOrder.linkedInvoiceNumber || enrichedOrder.orderNumber} بنجاح`,
        'success'
      );
    }
  };

  const handleUpdateLabOrderStatus = (orderId: string, newStatus: LabOrderStatus) => {
    if (!assertActiveSessionForWrite()) return;
    let updatedOrder: ExternalLabOrder | undefined;
    const updated: ExternalLabOrder[] = labOrders.map((o) => {
      if (o.id === orderId) {
        const meta = resolveOrderBranchMeta(o);
        const nextItem: ExternalLabOrder = {
          ...o,
          branchId: o.branchId || meta.branchId,
          branchName: o.branchName || meta.branchName,
          status: newStatus
        };
        updatedOrder = nextItem;
        return nextItem;
      }
      return o;
    });
    setLabOrders(updated);
    storageService.saveLabOrders(updated);
    if (updatedOrder) {
      syncRelationalDoc('labOrders', updatedOrder).catch(() => {});
      const nowIso = new Date().toISOString();
      const isReadyOrDone =
        newStatus === 'جاهزة للتسليم للعميل' ||
        newStatus === 'وصلت من المعمل وفحص الجودة';
      handleTriggerAuditAlert({
        id: `alert-lab-st-${Date.now()}`,
        type: 'lab_order_update',
        title: `${isReadyOrDone ? '✅' : '🔄'} تحديث حالة طلبية #${updatedOrder.orderNumber} (${updatedOrder.patientName})`,
        description: `أصبحت حالة الطلبية الآن: "${newStatus}" — موعد التسليم: ${updatedOrder.expectedDeliveryDate}`,
        severity: isReadyOrDone ? 'warning' : 'info',
        date: nowIso.slice(0, 10),
        referenceId: updatedOrder.orderNumber,
        isResolved: false,
        isRead: false,
        branchId: updatedOrder.branchId,
        branchName: updatedOrder.branchName,
        customerName: updatedOrder.patientName,
        labOrderId: updatedOrder.id,
        actorName: authSession.name || 'المشرف',
        actorRole: currentUserRole,
        actionCategory: 'lab_order',
        timestamp: nowIso
      });
    }
    showToast(`تم تحديث حالة طلبية المعمل إلى: ${newStatus}`, 'info');
  };

  // Maintenance Handlers
  const handleAddMaintenance = (newTicket: MaintenanceTicket) => {
    if (!assertActiveSessionForWrite()) return;
    const updated = [newTicket, ...tickets];
    setTickets(updated);
    storageService.saveMaintenance(updated);
    syncRelationalDoc('maintenance', newTicket).catch(() => {});
  };

  const handleDeleteMaintenance = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف أوامر الصيانة متاح للمدير العام فقط', 'error');
      return;
    }
    const updated = tickets.filter((t) => t.id !== id);
    setTickets(updated);
    storageService.saveMaintenance(updated);
    deleteCloudDoc('maintenance', id).catch(() => {});
  };

  const handleUpdateMaintenanceStatus = (id: string, status: MaintenanceTicket['status']) => {
    if (!isAdmin) {
      showToast('عذراً، تعديل حالة الصيانة متاح للمدير العام فقط', 'error');
      return;
    }
    let updatedTicket: MaintenanceTicket | undefined;
    const updated = tickets.map((t) => {
      if (t.id === id) {
        updatedTicket = { ...t, status };
        return updatedTicket;
      }
      return t;
    });
    setTickets(updated);
    storageService.saveMaintenance(updated);
    if (updatedTicket) syncRelationalDoc('maintenance', updatedTicket).catch(() => {});
  };

  // Expenses Handlers
  const handleAddExpense = (newExp: ExpenseItem) => {
    if (!assertActiveSessionForWrite()) return;
    if (!Number.isFinite(newExp.amountYER) || newExp.amountYER <= 0) {
      showToast('يرجى إدخال مبلغ مصروف صحيح أكبر من الصفر', 'error');
      return;
    }
    const updated = [newExp, ...expenses];
    setExpenses(updated);
    storageService.saveExpenses(updated);
    syncQueueService.enqueue('expense', 'create', newExp);
    syncTypedDoc('expenses', newExp).catch(() => {});
  };

  const handleDeleteExpense = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف المصروفات والحركات المالية متاح للمدير العام فقط', 'error');
      return;
    }
    const target = expenses.find((e) => e.id === id);
    const updated = expenses.filter((e) => e.id !== id);
    setExpenses(updated);
    storageService.saveExpenses(updated);
    syncQueueService.enqueue('expense', 'delete', { id });
    deleteCloudDoc('expenses', id).catch(() => {});
    if (target) {
      recordAuditLog({
        type: 'record_deleted',
        actionCategory: 'expense_delete',
        title: `حذف مصروف تشغيلي (${target.title})`,
        description: `تم حذف مصروف "${target.title}" ضمن بند "${target.category}" بمبلغ ${target.amountYER.toLocaleString()} ر.ي`,
        severity: 'critical',
        referenceId: target.id,
        branchName: target.branchName,
        previousValue: `${target.amountYER.toLocaleString()} ر.ي`
      });
    }
  };

  // Branches Handlers
  const handleAddBranch = (newBranch: BranchItem) => {
    if (!isAdmin) {
      showToast('🔒 غير مصرح: إضافة الفروع مقصور على المدير / المحاسب من الإعدادات', 'error');
      return;
    }
    const updated = [...branches, newBranch];
    setBranches(updated);
    storageService.saveBranches(updated);
    syncQueueService.enqueue('branch', 'create', newBranch);
    syncTypedDoc('branches', newBranch).catch(() => {});
  };

  // Mandatory 3-part branch creation linkage: [Branch -> Cash Till + Customer Group + Branch Manager]
  const handleAddBranchWithLinks = (payload: {
    branch: BranchItem;
    cashTill: CashTillItem;
    customerGroup: CustomerGroupItem;
    managerStaff: StaffMember;
    isExistingManager: boolean;
  }) => {
    if (!isAdmin) {
      showToast('🔒 غير مصرح: إضافة الفروع مقصور على المدير / المحاسب من الإعدادات', 'error');
      return;
    }
    const linkedBranch: BranchItem = {
      ...payload.branch,
      cashTillId: payload.cashTill.id,
      customerGroupId: payload.customerGroup.id,
      managerStaffId: payload.managerStaff.id,
      managerName: payload.managerStaff.name
    };

    const nextBranches = [...branches, linkedBranch];
    setBranches(nextBranches);
    storageService.saveBranches(nextBranches);
    syncQueueService.enqueue('branch', 'create', linkedBranch);
    syncTypedDoc('branches', linkedBranch).catch(() => {});

    const nextTills = [...cashTills, payload.cashTill];
    setCashTills(nextTills);
    storageService.saveCashTills(nextTills);
    syncTypedDoc('cashTills', payload.cashTill).catch(() => {});

    const nextGroups = [...customerGroups, payload.customerGroup];
    setCustomerGroups(nextGroups);
    storageService.saveCustomerGroups(nextGroups);
    syncRelationalDoc('customerGroups', payload.customerGroup).catch(() => {});

    const nextStaff = payload.isExistingManager
      ? staff.map((s) => (s.id === payload.managerStaff.id ? payload.managerStaff : s))
      : [...staff, payload.managerStaff];
    setStaff(nextStaff);
    storageService.saveStaff(nextStaff);
    syncRelationalDoc('staff', payload.managerStaff).catch(() => {});

    showToast(
      `تمت إضافة الفرع (${linkedBranch.name}) وربطه إلزامياً بالصندوق والمجموعة ومدير الفرع بنجاح`,
      'success'
    );
  };

  const handleUpdateBranch = (updatedB: BranchItem) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تعديل الفروع متاح للمدير العام فقط', 'error');
      return;
    }
    const prevBranch = branches.find((b) => b.id === updatedB.id);
    const updated = branches.map((b) => (b.id === updatedB.id ? updatedB : b));
    setBranches(updated);
    storageService.saveBranches(updated);
    syncQueueService.enqueue('branch', 'update', updatedB);
    syncTypedDoc('branches', updatedB).catch(() => {});

    // Cascade branch name update to linked CashTills, CustomerGroups & Staff for relational integrity
    if (prevBranch && prevBranch.name !== updatedB.name) {
      const nextTills = cashTills.map((t) =>
        t.branchId === updatedB.id ? { ...t, branchName: updatedB.name } : t
      );
      setCashTills(nextTills);
      storageService.saveCashTills(nextTills);
      nextTills
        .filter((t) => t.branchId === updatedB.id)
        .forEach((t) => syncTypedDoc('cashTills', t).catch(() => {}));

      const nextGroups = customerGroups.map((g) =>
        g.branchId === updatedB.id ? { ...g, branchName: updatedB.name } : g
      );
      setCustomerGroups(nextGroups);
      storageService.saveCustomerGroups(nextGroups);
      nextGroups
        .filter((g) => g.branchId === updatedB.id)
        .forEach((g) => syncRelationalDoc('customerGroups', g).catch(() => {}));

      const nextStaff = staff.map((s) =>
        s.branchId === updatedB.id ? { ...s, branchName: updatedB.name } : s
      );
      setStaff(nextStaff);
      storageService.saveStaff(nextStaff);
      nextStaff
        .filter((s) => s.branchId === updatedB.id)
        .forEach((s) => syncRelationalDoc('staff', s).catch(() => {}));
    }
  };

  const handleDeleteBranch = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف الفروع متاح للمدير العام فقط', 'error');
      return;
    }
    if (branches.length <= 1) {
      showToast('🛡️ لا يمكن حذف الفرع الوحيد المتبقي في النظام', 'error');
      return;
    }
    const target = branches.find((b) => b.id === id);
    if (!target) return;
    const isLinkedToRecords =
      invoices.some((i) => i.branchId === id) ||
      expenses.some((e) => e.branchId === id) ||
      supplyInvoices.some((s) => s.branchId === id) ||
      labOrders.some((o) => o.branchId === id) ||
      insuranceClaims.some((c) => c.branchId === id) ||
      bankDeposits.some((d) => d.branchId === id) ||
      cashTills.some((t) => t.branchId === id) ||
      staff.some((s) => s.branchId === id);
    if (isLinkedToRecords) {
      showToast(
        `🛡️ لا يمكن حذف الفرع (${target.name}) لارتباطه بفواتير أو صناديق أو موظفين مسجلين حفاظاً على سلامة قاعدة البيانات`,
        'error'
      );
      return;
    }
    const updated = branches.filter((b) => b.id !== id);
    setBranches(updated);
    storageService.saveBranches(updated);
    syncQueueService.enqueue('branch', 'delete', { id });
    deleteCloudDoc('branches', id).catch(() => {});
    if (selectedBranchId === id) {
      setSelectedBranchId('all');
      storageService.saveBranchFilter('all');
    }
    showToast(`تم حذف الفرع (${target.name}) وتحديث جميع القوائم المنسدلة فوراً`, 'info');
  };

  // Cash Tills Handlers
  const handleAddCashTill = (newTill: CashTillItem) => {
    if (!isAdmin) {
      showToast('🔒 غير مصرح: إضافة الصناديق مقصور على المدير / المحاسب من الإعدادات', 'error');
      return;
    }
    const updated = [...cashTills, newTill];
    setCashTills(updated);
    storageService.saveCashTills(updated);
    syncTypedDoc('cashTills', newTill).catch(() => {});
    showToast(`تمت إضافة الصندوق (${newTill.name}) وتحديث القوائم المنسدلة`, 'success');
  };

  const handleUpdateCashTill = (updatedT: CashTillItem) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تعديل أرصدة الصناديق متاح للمدير العام فقط', 'error');
      return;
    }
    const updated = cashTills.map((t) => (t.id === updatedT.id ? updatedT : t));
    setCashTills(updated);
    storageService.saveCashTills(updated);
    syncTypedDoc('cashTills', updatedT).catch(() => {});
    showToast(`تم تحديث بيانات الصندوق (${updatedT.name}) بنجاح`, 'success');
  };

  const handleDeleteCashTill = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف الصناديق متاح للمدير العام فقط', 'error');
      return;
    }
    if (cashTills.length <= 1) {
      showToast('🛡️ لا يمكن حذف الصندوق النقدي الوحيد في النظام', 'error');
      return;
    }
    const target = cashTills.find((t) => t.id === id);
    if (!target) return;
    const isReferenced =
      target.currentBalanceYER !== 0 ||
      branches.some((b) => b.cashTillId === id) ||
      invoices.some((i) => i.cashTillId === id) ||
      salesReturns.some((r) => r.cashTillId === id) ||
      advances.some((a) => a.paidFromCashTillId === id) ||
      expenses.some((e) => e.paidFromChannel === target.name) ||
      receipts.some((r) => r.channelDestination === target.name);
    if (isReferenced) {
      showToast(
        `🛡️ لا يمكن حذف الصندوق (${target.name}) لوجود رصيد حالي أو ارتباطه بفرع أو حركات مالية مسجلة`,
        'error'
      );
      return;
    }
    const updated = cashTills.filter((t) => t.id !== id);
    setCashTills(updated);
    storageService.saveCashTills(updated);
    deleteCloudDoc('cashTills', id).catch(() => {});
    showToast(`تم حذف الصندوق (${target.name}) وإزالته من القوائم المنسدلة`, 'info');
  };

  // Bank Accounts Handlers
  const persistOpticalCatalogChanges = (nextCatalog: OpticalCatalogSettings) => {
    setOpticalCatalog(nextCatalog);
    storageService.saveOpticalCatalog(nextCatalog);
    syncWorkspaceSettingsToFirestore(centerInfo, activeCurrency, currencies, nextCatalog, printerSettings).catch(() => {});
  };

  const handleAddBankAccount = (newAcc: BankAccountItem) => {
    if (!isAdmin) {
      showToast('🔒 غير مصرح: إضافة المصارف مقصور على المدير / المحاسب من الإعدادات', 'error');
      return;
    }
    const entityType = newAcc.entityType || inferBankEntityType(newAcc.bankName, opticalCatalog.bankEntityTypes, newAcc.id);
    const cleanAcc: BankAccountItem = { ...newAcc, entityType, active: newAcc.active !== false };
    const updated = [...bankAccounts, cleanAcc];
    setBankAccounts(updated);
    storageService.saveBankAccounts(updated);
    syncTypedDoc('bankAccounts', cleanAcc).catch(() => {});

    const cleanName = cleanAcc.bankName.trim();
    const nextHidden = (opticalCatalog.hiddenBankDirectoryNames || []).filter((n) => n.trim() !== cleanName);
    const currentDir = opticalCatalog.bankDirectory || DEFAULT_BANK_DIRECTORY;
    const nextDir = currentDir.some((b) => b.trim() === cleanName) ? currentDir : [...currentDir, cleanName];
    const nextCatalog: OpticalCatalogSettings = {
      ...opticalCatalog,
      bankDirectory: nextDir,
      hiddenBankDirectoryNames: nextHidden,
      bankEntityTypes: {
        ...(opticalCatalog.bankEntityTypes || {}),
        [cleanAcc.id]: entityType,
        [cleanName]: entityType
      }
    };
    persistOpticalCatalogChanges(nextCatalog);
    showToast(`تمت إضافة الحساب المصرفي (${cleanAcc.bankName}) بنجاح`, 'success');
  };

  const handleUpdateBankAccount = (updatedAcc: BankAccountItem) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تعديل الحسابات المصرفية متاح للمدير العام فقط', 'error');
      return;
    }
    const entityType =
      updatedAcc.entityType || inferBankEntityType(updatedAcc.bankName, opticalCatalog.bankEntityTypes, updatedAcc.id);
    const isActive = updatedAcc.active !== false;
    const cleanAcc: BankAccountItem = { ...updatedAcc, entityType, active: isActive };
    const updated = bankAccounts.map((a) => (a.id === cleanAcc.id ? cleanAcc : a));
    setBankAccounts(updated);
    storageService.saveBankAccounts(updated);
    syncTypedDoc('bankAccounts', cleanAcc).catch(() => {});

    const cleanName = cleanAcc.bankName.trim();
    const prevArchived = opticalCatalog.archivedBankAccountIds || [];
    const nextArchived = isActive
      ? prevArchived.filter((id) => id !== cleanAcc.id)
      : Array.from(new Set([...prevArchived, cleanAcc.id]));
    const nextHidden = isActive
      ? (opticalCatalog.hiddenBankDirectoryNames || []).filter((n) => n.trim() !== cleanName)
      : opticalCatalog.hiddenBankDirectoryNames || [];
    const currentDir = opticalCatalog.bankDirectory || DEFAULT_BANK_DIRECTORY;
    const nextDir =
      isActive && cleanName && !currentDir.some((b) => b.trim() === cleanName)
        ? [...currentDir, cleanName]
        : currentDir;

    persistOpticalCatalogChanges({
      ...opticalCatalog,
      bankDirectory: nextDir,
      hiddenBankDirectoryNames: nextHidden,
      archivedBankAccountIds: nextArchived,
      bankEntityTypes: {
        ...(opticalCatalog.bankEntityTypes || {}),
        [cleanAcc.id]: entityType,
        [cleanName]: entityType
      }
    });
    showToast(`تم تحديث بيانات الحساب المصرفي (${cleanAcc.bankName}) بنجاح`, 'success');
  };

  const handleToggleBankAccountActive = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تفعيل أو إخفاء البنوك والمصارف متاح للمدير العام فقط', 'error');
      return;
    }
    const target = enrichedBankAccounts.find((b) => b.id === id);
    if (!target) return;
    const nextActive = target.active === false;
    const prevArchived = opticalCatalog.archivedBankAccountIds || [];
    const nextArchived = nextActive
      ? prevArchived.filter((itemId) => itemId !== id)
      : Array.from(new Set([...prevArchived, id]));

    const updatedAccounts = bankAccounts.map((acc) =>
      acc.id === id ? { ...acc, active: nextActive } : acc
    );
    setBankAccounts(updatedAccounts);
    storageService.saveBankAccounts(updatedAccounts);

    persistOpticalCatalogChanges({
      ...opticalCatalog,
      archivedBankAccountIds: nextArchived
    });

    showToast(
      nextActive
        ? `👁️ تم تفعيل وإظهار (${target.bankName}) في جميع القوائم المنسدلة`
        : `🙈 تم إخفاء (${target.bankName}) من القوائم المنسدلة مع بقاء كافة الفواتير والحركات والأرصدة السابقة آمنة`,
      'success'
    );
  };

  const handleDeleteBankAccount = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف الحسابات المصرفية متاح للمدير العام فقط', 'error');
      return;
    }
    const target = bankAccounts.find((b) => b.id === id);
    if (!target) return;
    const isReferenced =
      target.currentBalanceYER !== 0 ||
      invoices.some((i) => i.bankAccountId === id) ||
      bankDeposits.some((d) => d.bankAccountId === id) ||
      salesReturns.some((r) => r.bankAccountId === id) ||
      receipts.some((r) => r.channelDestination === target.bankName || r.channelDestination === id);
    if (isReferenced) {
      showToast(
        `🛡️ لا يمكن حذف (${target.bankName}) لوجود رصيد أو حركات مرتبطة — استخدم زر "إخفاء" لإخفائه من القوائم دون المساس بالبيانات السابقة`,
        'error'
      );
      return;
    }
    const updated = bankAccounts.filter((b) => b.id !== id);
    setBankAccounts(updated);
    storageService.saveBankAccounts(updated);
    deleteCloudDoc('bankAccounts', id).catch(() => {});
    showToast(`تم حذف الحساب المصرفي (${target.bankName}) وإزالته من القوائم المنسدلة`, 'info');
  };

  // Products Handlers (لإدارة وتعديل وحذف الأصناف في القوائم المنسدلة)
  const handleAddProduct = (newProd: ProductItem) => {
    if (!isAdmin) {
      showToast('🔒 غير مصرح: إضافة الأصناف مقصور على المدير / المحاسب من الإعدادات', 'error');
      return;
    }
    const updated = [...products, newProd];
    setProducts(updated);
    storageService.saveProducts(updated);
    syncRelationalDoc('products', newProd).catch(() => {});
    showToast(`تمت إضافة الصنف (${newProd.name}) إلى قائمة الأصناف بنجاح`, 'success');
  };

  const handleUpdateProduct = (updatedProd: ProductItem) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تعديل الأصناف والأسعار متاح للمدير العام فقط', 'error');
      return;
    }
    const previousProd = products.find((p) => p.id === updatedProd.id);
    const updated = products.map((p) => (p.id === updatedProd.id ? updatedProd : p));
    setProducts(updated);
    storageService.saveProducts(updated);
    syncRelationalDoc('products', updatedProd).catch(() => {});

    if (
      previousProd &&
      (previousProd.sellingPriceYER !== updatedProd.sellingPriceYER ||
        previousProd.costPriceYER !== updatedProd.costPriceYER)
    ) {
      const priceParts: string[] = [];
      if (previousProd.sellingPriceYER !== updatedProd.sellingPriceYER) {
        priceParts.push(
          `سعر البيع من ${previousProd.sellingPriceYER.toLocaleString()} إلى ${updatedProd.sellingPriceYER.toLocaleString()} ر.ي`
        );
      }
      if (previousProd.costPriceYER !== updatedProd.costPriceYER) {
        priceParts.push(
          `التكلفة من ${previousProd.costPriceYER.toLocaleString()} إلى ${updatedProd.costPriceYER.toLocaleString()} ر.ي`
        );
      }
      recordAuditLog({
        type: 'security_event',
        actionCategory: 'price_change',
        title: `تغيير سعر الصنف (${updatedProd.name})`,
        description: `تم تعديل ${priceParts.join(' و ')} للصنف "${updatedProd.name}"`,
        severity: 'warning',
        referenceId: updatedProd.id,
        previousValue: `${previousProd.sellingPriceYER.toLocaleString()} ر.ي`,
        newValue: `${updatedProd.sellingPriceYER.toLocaleString()} ر.ي`
      });
    }

    showToast(`تم تحديث بيانات الصنف (${updatedProd.name}) في كافة القوائم`, 'success');
  };

  const handleDeleteProduct = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف الأصناف متاح للمدير العام فقط', 'error');
      return;
    }
    const target = products.find((p) => p.id === id);
    if (!target) return;
    const isUsedInInvoices = invoices.some((inv) =>
      (inv.items || []).some((it) => it.productId === id)
    );
    if (isUsedInInvoices) {
      showToast(
        `🛡️ لا يمكن حذف الصنف (${target.name}) لارتباطه بفواتير مبيعات مسجلة — يمكنك تعديله بدلاً من حذفه`,
        'error'
      );
      return;
    }
    const updated = products.filter((p) => p.id !== id);
    setProducts(updated);
    storageService.saveProducts(updated);
    deleteCloudDoc('products', id).catch(() => {});
    showToast(`تم حذف الصنف (${target.name}) وإزالته من القوائم المنسدلة`, 'info');
  };

  // Customer Groups Handlers
  const handleAddCustomerGroup = (newGrp: CustomerGroupItem) => {
    if (!isAdmin) {
      showToast('🔒 غير مصرح: إضافة مجموعات العملاء مقصور على المدير / المحاسب من الإعدادات', 'error');
      return;
    }
    const updated = [...customerGroups, newGrp];
    setCustomerGroups(updated);
    storageService.saveCustomerGroups(updated);
    syncRelationalDoc('customerGroups', newGrp).catch(() => {});
    showToast(`تمت إضافة تصنيف العملاء (${newGrp.name}) وتحديث القوائم المنسدلة فوراً`, 'success');
  };

  const handleUpdateCustomerGroup = (updatedGrp: CustomerGroupItem) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تعديل مجموعات العملاء متاح للمدير العام فقط', 'error');
      return;
    }
    const updated = customerGroups.map((g) => (g.id === updatedGrp.id ? updatedGrp : g));
    setCustomerGroups(updated);
    storageService.saveCustomerGroups(updated);
    syncRelationalDoc('customerGroups', updatedGrp).catch(() => {});
    showToast(`تم تحديث تصنيف العملاء (${updatedGrp.name}) في جميع شاشات النظام`, 'success');
  };

  const handleDeleteCustomerGroup = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف مجموعات العملاء متاح للمدير العام فقط', 'error');
      return;
    }
    if (id === 'grp-orders' || id.startsWith('grp-insurance')) {
      showToast('🛡️ هذه المجموعة مرجعية أساسية في النظام ولا يمكن حذفها', 'error');
      return;
    }
    const target = customerGroups.find((g) => g.id === id);
    if (!target) return;
    const isReferenced =
      branches.some((b) => b.customerGroupId === id) ||
      customers.some((c) => c.groupId === id) ||
      invoices.some((i) => i.customerGroupId === id);
    if (isReferenced) {
      showToast(
        `🛡️ لا يمكن حذف مجموعة العملاء (${target.name}) لارتباطها بفرع أو عملاء أو فواتير مسجلة`,
        'error'
      );
      return;
    }
    const updated = customerGroups.filter((g) => g.id !== id);
    setCustomerGroups(updated);
    storageService.saveCustomerGroups(updated);
    deleteCloudDoc('customerGroups', id).catch(() => {});
    showToast(`تم حذف تصنيف العملاء (${target.name}) وإزالته من كافة القوائم المنسدلة`, 'info');
  };

  // Expense Categories Handlers (معمّمة على جميع الفروع وقابلة للإضافة المباشرة)
  const handleAddExpenseCategory = (cat: ExpenseCategoryItem) => {
    if (!assertActiveSessionForWrite()) return;
    const cleanName = cat.name.trim();
    if (!cleanName) return;
    if (expenseCategories.some((c) => c.name.trim() === cleanName)) {
      showToast(`بند المصروف (${cleanName}) موجود مسبقاً ومعمّم على كافة الفروع`, 'info');
      return;
    }
    const nextCat = { ...cat, name: cleanName };
    const updated = [...expenseCategories, nextCat];
    setExpenseCategories(updated);
    storageService.saveExpenseCategories(updated);
    syncRelationalDoc('expenseCategories', nextCat).catch(() => {});
    showToast(`تمت إضافة بند المصروف (${cleanName}) وتعميمه على كافة الفروع فوراً`, 'success');
  };

  const handleUpdateExpenseCategory = (updatedCat: ExpenseCategoryItem) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تعديل بنود المصروفات متاح للمدير العام فقط', 'error');
      return;
    }
    const updated = expenseCategories.map((c) => (c.id === updatedCat.id ? updatedCat : c));
    setExpenseCategories(updated);
    storageService.saveExpenseCategories(updated);
    syncRelationalDoc('expenseCategories', updatedCat).catch(() => {});
    showToast(`تم تحديث تصنيف المصروفات (${updatedCat.name}) بنجاح`, 'success');
  };

  const handleDeleteExpenseCategory = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف بنود المصروفات متاح للمدير العام فقط', 'error');
      return;
    }
    const target = expenseCategories.find((c) => c.id === id);
    if (!target) return;
    const isUsed = expenses.some((e) => e.category === target.name);
    if (isUsed) {
      showToast(
        `🛡️ لا يمكن حذف بند المصروف (${target.name}) لوجود مصروفات تشغيلية مسجلة ضمنه`,
        'error'
      );
      return;
    }
    const updated = expenseCategories.filter((c) => c.id !== id);
    setExpenseCategories(updated);
    storageService.saveExpenseCategories(updated);
    deleteCloudDoc('expenseCategories', id).catch(() => {});
    showToast(`تم حذف تصنيف المصروفات (${target.name}) وإزالته من القوائم`, 'info');
  };

  // Purchase Reference Items Handlers (Admin-Only Add/Edit/Delete; All users can read & use in Supply Invoices)
  const handleAddPurchaseRefItem = (item: PurchaseReferenceItem) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، إضافة أصناف المشتريات المرجعية مخصصة للمدير / المحاسب فقط', 'error');
      return;
    }
    const updated = [...purchaseReferenceItems, item];
    setPurchaseReferenceItems(updated);
    storageService.savePurchaseReferenceItems(updated);
    syncRelationalDoc('purchaseReferenceItems', item).catch(() => {});
    showToast(`تمت إضافة الصنف المرجعي (${item.itemName}) بنجاح`, 'success');
  };

  const handleUpdatePurchaseRefItem = (updatedItem: PurchaseReferenceItem) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تعديل أصناف المشتريات المرجعية مخصص للمدير / المحاسب فقط', 'error');
      return;
    }
    const updated = purchaseReferenceItems.map((it) => (it.id === updatedItem.id ? updatedItem : it));
    setPurchaseReferenceItems(updated);
    storageService.savePurchaseReferenceItems(updated);
    syncRelationalDoc('purchaseReferenceItems', updatedItem).catch(() => {});
    showToast(`تم تحديث الصنف المرجعي (${updatedItem.itemName}) بنجاح`, 'success');
  };

  const handleDeletePurchaseRefItem = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف أصناف المشتريات المرجعية مخصص للمدير / المحاسب فقط', 'error');
      return;
    }
    const target = purchaseReferenceItems.find((it) => it.id === id);
    const updated = purchaseReferenceItems.filter((it) => it.id !== id);
    setPurchaseReferenceItems(updated);
    storageService.savePurchaseReferenceItems(updated);
    deleteCloudDoc('purchaseReferenceItems', id).catch(() => {});
    showToast(`تم حذف الصنف المرجعي (${target?.itemName || ''}) بنجاح`, 'info');
  };

  // Master Dropdown Reset & Clean Slate
  const handleResetAllDropdowns = () => {
    storageService.resetDropdownsToCleanSlate();
    setBranches(storageService.getBranches());
    setCashTills(storageService.getCashTills());
    setBankAccounts(storageService.getBankAccounts());
    setCustomerGroups(storageService.getCustomerGroups());
    setExpenseCategories(storageService.getExpenseCategories());
    setOpticalCatalog(storageService.getOpticalCatalog());
    setPurchaseReferenceItems(storageService.getPurchaseReferenceItems());
    showToast(`تم بنجاح تطهير وإعادة ضبط كافة القوائم المنسدلة وفق هوية ${centerInfo.name}`, 'success');
  };

  // Optical Catalog & Shared Directory Handlers (البنوك والمصارف + فئات الموردين المعمّمة)
  const handleUpdateOpticalCatalog = (nextCatalog: OpticalCatalogSettings) => {
    if (!isAdmin) {
      showToast('🔒 غير مصرح: تعديل قوائم البصريات مقصور على المدير / المحاسب من الإعدادات', 'error');
      return;
    }
    setOpticalCatalog(nextCatalog);
    storageService.saveOpticalCatalog(nextCatalog);
    syncWorkspaceSettingsToFirestore(centerInfo, activeCurrency, currencies, nextCatalog, printerSettings).catch(() => {});
    showToast('تم تحديث قوائم الأصناف والأنواع والألوان في كافة شاشات المبيعات فوراً', 'success');
  };

  const handleAddBankDirectoryName = (rawName: string, entityType?: BankEntityType) => {
    if (!assertActiveSessionForWrite()) return;
    const cleanName = rawName.trim();
    if (!cleanName) return;
    const resolvedType = entityType || inferBankEntityType(cleanName, opticalCatalog.bankEntityTypes);
    const currentList = opticalCatalog.bankDirectory || DEFAULT_BANK_DIRECTORY;
    const nextHidden = (opticalCatalog.hiddenBankDirectoryNames || []).filter((n) => n.trim() !== cleanName);
    const nextList = currentList.some((b) => b.trim() === cleanName) ? currentList : [...currentList, cleanName];
    const nextCatalog: OpticalCatalogSettings = {
      ...opticalCatalog,
      bankDirectory: nextList,
      hiddenBankDirectoryNames: nextHidden,
      bankEntityTypes: {
        ...(opticalCatalog.bankEntityTypes || {}),
        [cleanName]: resolvedType
      }
    };
    persistOpticalCatalogChanges(nextCatalog);
    showToast(`تمت إضافة وتفعيل (${cleanName}) في دليل البنوك والمصارف المعمّم`, 'success');
  };

  const handleSaveBankDirectoryEntry = (params: {
    previousName?: string;
    name: string;
    entityType: BankEntityType;
  }) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تعديل دليل البنوك والمصارف متاح للمالك والإدارة فقط', 'error');
      return;
    }
    const cleanName = params.name.trim();
    const prevName = params.previousName?.trim();
    if (!cleanName) {
      showToast('يرجى إدخال اسم البنك أو الصراف أو المحفظة', 'error');
      return;
    }

    const currentList = opticalCatalog.bankDirectory || DEFAULT_BANK_DIRECTORY;
    let nextDir = [...currentList];
    let nextHidden = [...(opticalCatalog.hiddenBankDirectoryNames || [])];
    const nextEntityTypes: Record<string, BankEntityType> = {
      ...(opticalCatalog.bankEntityTypes || {}),
      [cleanName]: params.entityType
    };

    if (prevName && prevName !== cleanName) {
      const idx = nextDir.findIndex((n) => n.trim() === prevName);
      if (idx >= 0) {
        nextDir[idx] = cleanName;
      } else if (!nextDir.some((n) => n.trim() === cleanName)) {
        nextDir.push(cleanName);
      }
      nextDir = Array.from(new Set(nextDir.map((n) => n.trim()).filter(Boolean)));
      nextHidden = nextHidden.filter((n) => n.trim() !== cleanName);
      if (DEFAULT_BANK_DIRECTORY.some((d) => d.trim() === prevName) && !nextHidden.includes(prevName)) {
        nextHidden.push(prevName);
      }

      // Safely update linked bankAccounts' display name without touching historical invoices/receipts/expenses/deposits
      const matchingAccounts = bankAccounts.filter((acc) => acc.bankName.trim() === prevName);
      if (matchingAccounts.length > 0) {
        const nextAccounts = bankAccounts.map((acc) =>
          acc.bankName.trim() === prevName
            ? { ...acc, bankName: cleanName, entityType: params.entityType }
            : acc
        );
        setBankAccounts(nextAccounts);
        storageService.saveBankAccounts(nextAccounts);
        matchingAccounts.forEach((acc) => {
          const updatedAcc = { ...acc, bankName: cleanName, entityType: params.entityType };
          nextEntityTypes[acc.id] = params.entityType;
          syncTypedDoc('bankAccounts', updatedAcc).catch(() => {});
        });
      }
    } else {
      if (!nextDir.some((n) => n.trim() === cleanName) && !nextHidden.includes(cleanName)) {
        nextDir.push(cleanName);
      }
      bankAccounts.forEach((acc) => {
        if (acc.bankName.trim() === cleanName) {
          nextEntityTypes[acc.id] = params.entityType;
        }
      });
    }

    persistOpticalCatalogChanges({
      ...opticalCatalog,
      bankDirectory: nextDir,
      hiddenBankDirectoryNames: nextHidden,
      bankEntityTypes: nextEntityTypes
    });
    showToast(
      prevName && prevName !== cleanName
        ? `✅ تم تعديل الاسم إلى (${cleanName}) وتحديث نوعه (${params.entityType}) مع حفظ كافة السجلات السابقة`
        : `✅ تم حفظ (${cleanName}) (${params.entityType}) في الدليل المعتمد`,
      'success'
    );
  };

  const handleToggleBankDirectoryHidden = (rawName: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، إخفاء أو تفعيل البنوك متاح للمالك والإدارة فقط', 'error');
      return;
    }
    const cleanName = rawName.trim();
    if (!cleanName) return;
    const currentHidden = opticalCatalog.hiddenBankDirectoryNames || [];
    const isCurrentlyHidden = currentHidden.some((n) => n.trim() === cleanName);
    const currentDir = opticalCatalog.bankDirectory || DEFAULT_BANK_DIRECTORY;

    const nextHidden = isCurrentlyHidden
      ? currentHidden.filter((n) => n.trim() !== cleanName)
      : Array.from(new Set([...currentHidden, cleanName]));

    const nextDir = isCurrentlyHidden
      ? Array.from(new Set([...currentDir, cleanName]))
      : currentDir.filter((n) => n.trim() !== cleanName);

    persistOpticalCatalogChanges({
      ...opticalCatalog,
      bankDirectory: nextDir,
      hiddenBankDirectoryNames: nextHidden
    });

    showToast(
      isCurrentlyHidden
        ? `👁️ تم إعادة تفعيل (${cleanName}) في قائمة البنوك والمحافظ`
        : `🙈 تم إخفاء (${cleanName}) من القائمة المنسدلة دون المساس بأي بيانات سابقة`,
      'success'
    );
  };

  const handleHideUnusedBankDirectoryEntries = () => {
    if (currentUserRole !== 'admin') return;
    const activeNames = new Set(
      activeBankAccountsForDropdowns.map((b) => String(b.bankName || '').trim()).filter(Boolean)
    );
    const allKnown = Array.from(
      new Set([
        ...DEFAULT_BANK_DIRECTORY.map((n) => n.trim()),
        ...(opticalCatalog.bankDirectory || []).map((n) => n.trim()),
        ...(opticalCatalog.hiddenBankDirectoryNames || []).map((n) => n.trim())
      ].filter(Boolean))
    );
    const toHide = allKnown.filter((name) => !activeNames.has(name));
    const toKeep = allKnown.filter((name) => activeNames.has(name));

    persistOpticalCatalogChanges({
      ...opticalCatalog,
      bankDirectory: toKeep,
      hiddenBankDirectoryNames: toHide
    });
    showToast(
      `✂️ تم تقليص الدليل المنسدل ليقتصر على (${toKeep.length}) جهة مستخدمة حالياً وإخفاء (${toHide.length}) جهة غير مستخدمة بأمان`,
      'success'
    );
  };

  const handleAddSupplierCategory = (rawCategory: string) => {
    if (!assertActiveSessionForWrite()) return;
    const cleanCat = rawCategory.trim();
    if (!cleanCat) return;
    const currentList = opticalCatalog.supplierCategories || DEFAULT_SUPPLIER_CATEGORIES;
    if (currentList.some((c) => c.trim() === cleanCat)) {
      showToast(`فئة الموردين (${cleanCat}) موجودة مسبقاً ومعمّمة على كافة الفروع`, 'info');
      return;
    }
    const nextCatalog: OpticalCatalogSettings = {
      ...opticalCatalog,
      supplierCategories: [...currentList, cleanCat]
    };
    setOpticalCatalog(nextCatalog);
    storageService.saveOpticalCatalog(nextCatalog);
    syncWorkspaceSettingsToFirestore(centerInfo, activeCurrency, currencies, nextCatalog, printerSettings).catch(() => {});
    showToast(`تمت إضافة فئة الموردين (${cleanCat}) وتعميمها على كافة الفروع`, 'success');
  };

  const handleUpdatePrinterSettings = (nextPrinter: ThermalPrinterConfig) => {
    setPrinterSettings(nextPrinter);
    storageService.savePrinterSettings(nextPrinter);
    syncWorkspaceSettingsToFirestore(centerInfo, activeCurrency, currencies, opticalCatalog, nextPrinter).catch(() => {});
    showToast('تم حفظ إعدادات طابعة الكاشير الحرارية محلياً للعمل أوفلاين بدون إنترنت', 'success');
  };

  // Staff Handlers
  const handleAddStaff = (newStaff: StaffMember) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، إضافة الموظفين متاح للمدير العام فقط', 'error');
      return;
    }
    const updated = [...staff, newStaff];
    setStaff(updated);
    storageService.saveStaff(updated);
    syncRelationalDoc('staff', newStaff).catch(() => {});
  };

  const handleUpdateStaff = (updatedStaff: StaffMember) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، تعديل بيانات الموظفين متاح للمدير العام فقط', 'error');
      return;
    }
    const previousStaff = staff.find((s) => s.id === updatedStaff.id);
    const isOwnerAccount =
      updatedStaff.id === 'staff-01' ||
      (updatedStaff.email || '').trim().toLowerCase() === 'admin@mabarzi-optics.ye';
    const safeUpdated = isOwnerAccount
      ? { ...updatedStaff, role: 'admin' as const, active: true }
      : updatedStaff;
    const updated = ensureOwnerStaffRecord(
      staff.map((s) => (s.id === safeUpdated.id ? safeUpdated : s)),
      centerInfo
    );
    setStaff(updated);
    storageService.saveStaff(updated);
    syncRelationalDoc('staff', safeUpdated).catch(() => {});

    // Cascade manager name or transfer change onto linked branches
    const branchUpdatesNeeded = branches.some(
      (b) => b.managerStaffId === safeUpdated.id && (b.managerName !== safeUpdated.name || (safeUpdated.branchId !== 'all' && b.id !== safeUpdated.branchId))
    );
    if (branchUpdatesNeeded) {
      const nextBranches = branches.map((b) => {
        if (b.managerStaffId !== safeUpdated.id) return b;
        if (safeUpdated.branchId !== 'all' && b.id !== safeUpdated.branchId) {
          return { ...b, managerStaffId: undefined, managerName: undefined };
        }
        return { ...b, managerName: safeUpdated.name };
      });
      setBranches(nextBranches);
      storageService.saveBranches(nextBranches);
      nextBranches
        .filter((b, idx) => b !== branches[idx])
        .forEach((b) => syncTypedDoc('branches', b).catch(() => {}));
    }

    if (previousStaff && previousStaff.active !== false && safeUpdated.active === false) {
      recordAuditLog({
        type: 'security_event',
        actionCategory: 'security',
        title: `إيقاف صلاحية موظف (${safeUpdated.name})`,
        description: `تم إيقاف حساب الموظف وإنهاء أي جلسة دخول نشطة له فوراً`,
        severity: 'critical',
        referenceId: safeUpdated.id,
        branchName: safeUpdated.branchName
      });
    } else if (previousStaff && previousStaff.branchId !== safeUpdated.branchId) {
      recordAuditLog({
        type: 'security_event',
        actionCategory: 'security',
        title: `نقل موظف بين الفروع (${safeUpdated.name})`,
        description: `تم نقل الموظف من "${previousStaff.branchName}" إلى "${safeUpdated.branchName}" ومزامنة الصندوق والعملاء تلقائياً`,
        severity: 'info',
        referenceId: safeUpdated.id,
        branchName: safeUpdated.branchName,
        previousValue: previousStaff.branchName,
        newValue: safeUpdated.branchName
      });
    }
  };

  const handleDeleteStaff = (id: string) => {
    if (currentUserRole !== 'admin') {
      showToast('عذراً، حذف الموظفين متاح للمدير العام فقط', 'error');
      return;
    }
    const target = staff.find((s) => s.id === id);
    if (
      id === 'staff-01' ||
      (target?.email || '').trim().toLowerCase() === 'admin@mabarzi-optics.ye'
    ) {
      showToast('🛡️ لا يمكن حذف حساب المالك والمدير العام الرئيسي لضمان عدم فقدان صلاحية الدخول', 'error');
      return;
    }
    const updated = ensureOwnerStaffRecord(
      staff.filter((s) => s.id !== id),
      centerInfo
    );
    setStaff(updated);
    storageService.saveStaff(updated);
    deleteCloudDoc('staff', id).catch(() => {});
    recordAuditLog({
      type: 'record_deleted',
      actionCategory: 'security',
      title: `حذف حساب موظف (${target?.name || id})`,
      description: `تم حذف الموظف من الكادر وإنهاء أي جلسة دخول مرتبطة به فوراً`,
      severity: 'critical',
      referenceId: id,
      branchName: target?.branchName
    });
    showToast(`تم حذف الموظف (${target?.name || ''}) من الكادر بنجاح`, 'info');
  };

  // Attendance Handlers
  const handleUpdateAttendance = (rec: StaffAttendanceRecord) => {
    const updated = attendance.map((a) => (a.id === rec.id ? rec : a));
    setAttendance(updated);
    storageService.saveAttendance(updated);
    syncRelationalDoc('attendance', rec).catch(() => {});
  };

  const handleAddAttendance = (rec: StaffAttendanceRecord) => {
    const updated = [rec, ...attendance];
    setAttendance(updated);
    storageService.saveAttendance(updated);
    syncRelationalDoc('attendance', rec).catch(() => {});
  };

  // Advances & Personal Drawings Handlers
  const handleAddAdvance = (newAdv: StaffAdvanceRecord) => {
    if (!assertActiveSessionForWrite()) return;
    if (!Number.isFinite(newAdv.amountYER) || newAdv.amountYER <= 0) {
      showToast('يرجى إدخال مبلغ سلفة صحيح أكبر من الصفر', 'error');
      return;
    }
    const updatedAdvances = [newAdv, ...advances];
    setAdvances(updatedAdvances);
    storageService.saveAdvances(updatedAdvances);
    syncRelationalDoc('advances', newAdv).catch(() => {});

    // Automatically update staff advance balance
    let updatedStaffMember: StaffMember | undefined;
    const updatedStaff = staff.map((s) => {
      if (s.id === newAdv.staffId) {
        updatedStaffMember = {
          ...s,
          currentAdvanceBalanceYER: (s.currentAdvanceBalanceYER || 0) + newAdv.amountYER
        };
        return updatedStaffMember;
      }
      return s;
    });
    setStaff(updatedStaff);
    storageService.saveStaff(updatedStaff);
    if (updatedStaffMember) syncRelationalDoc('staff', updatedStaffMember).catch(() => {});

    // Deduct cash from the chosen branch cash till
    let updatedTillItem: CashTillItem | undefined;
    const updatedTills = cashTills.map((till) => {
      if (till.id === newAdv.paidFromCashTillId) {
        updatedTillItem = applyAccountDeltaYER(till, -newAdv.amountYER, true);
        return updatedTillItem;
      }
      return till;
    });
    setCashTills(updatedTills);
    storageService.saveCashTills(updatedTills);
    if (updatedTillItem) syncTypedDoc('cashTills', updatedTillItem).catch(() => {});
  };

  const handleDeductAdvanceInstallment = (advanceId: string) => {
    if (!assertActiveSessionForWrite()) return;
    const targetAdv = advances.find((a) => a.id === advanceId);
    if (!targetAdv) return;

    const remaining = Math.max(0, targetAdv.amountYER - targetAdv.totalDeductedYER);
    const deduction = Math.min(remaining, targetAdv.monthlyDeductionYER);

    let updatedAdvItem: StaffAdvanceRecord | undefined;
    const updatedAdvances = advances.map((a) => {
      if (a.id === advanceId) {
        const newTotalDeducted = a.totalDeductedYER + deduction;
        const isDone = newTotalDeducted >= a.amountYER;
        updatedAdvItem = {
          ...a,
          totalDeductedYER: newTotalDeducted,
          repaymentStatus: isDone ? ('مخصوم بالكامل' as const) : ('قيد الخصم' as const)
        };
        return updatedAdvItem;
      }
      return a;
    });
    setAdvances(updatedAdvances);
    storageService.saveAdvances(updatedAdvances);
    if (updatedAdvItem) syncRelationalDoc('advances', updatedAdvItem).catch(() => {});

    // Decrease staff advance balance
    let updatedStaffItem: StaffMember | undefined;
    const updatedStaff = staff.map((s) => {
      if (s.id === targetAdv.staffId) {
        updatedStaffItem = {
          ...s,
          currentAdvanceBalanceYER: Math.max(0, (s.currentAdvanceBalanceYER || 0) - deduction)
        };
        return updatedStaffItem;
      }
      return s;
    });
    setStaff(updatedStaff);
    storageService.saveStaff(updatedStaff);
    if (updatedStaffItem) syncRelationalDoc('staff', updatedStaffItem).catch(() => {});

    showToast(`تم خصم قسط ${deduction.toLocaleString()} ر.ي من حساب ${targetAdv.staffName} بنجاح`, 'success');
  };

  const handleSettleAdvanceFull = (advanceId: string) => {
    if (!assertActiveSessionForWrite()) return;
    const targetAdv = advances.find((a) => a.id === advanceId);
    if (!targetAdv) return;

    const remaining = Math.max(0, targetAdv.amountYER - targetAdv.totalDeductedYER);

    let updatedAdvItem: StaffAdvanceRecord | undefined;
    const updatedAdvances = advances.map((a) => {
      if (a.id === advanceId) {
        updatedAdvItem = {
          ...a,
          totalDeductedYER: a.amountYER,
          repaymentStatus: 'مسدد نقداً' as const
        };
        return updatedAdvItem;
      }
      return a;
    });
    setAdvances(updatedAdvances);
    storageService.saveAdvances(updatedAdvances);
    if (updatedAdvItem) syncRelationalDoc('advances', updatedAdvItem).catch(() => {});

    // Clear staff advance balance
    let updatedStaffItem: StaffMember | undefined;
    const updatedStaff = staff.map((s) => {
      if (s.id === targetAdv.staffId) {
        updatedStaffItem = {
          ...s,
          currentAdvanceBalanceYER: Math.max(0, (s.currentAdvanceBalanceYER || 0) - remaining)
        };
        return updatedStaffItem;
      }
      return s;
    });
    setStaff(updatedStaff);
    storageService.saveStaff(updatedStaff);
    if (updatedStaffItem) syncRelationalDoc('staff', updatedStaffItem).catch(() => {});

    showToast(`تم سداد سلفة ${targetAdv.staffName} بالكامل نقداً`, 'success');
  };

  // Bank Deposits & Shift Custody Clearance Handlers
  const handleAddBankDeposit = (dep: BankDepositConfirmation) => {
    if (!assertActiveSessionForWrite()) return;
    const resolvedBranch =
      branches.find((b) => b.id === dep.branchId) ||
      branches.find((b) => b.name === dep.branchName) ||
      (effectiveActiveBranchId !== 'all' ? branches.find((b) => b.id === effectiveActiveBranchId) : undefined);
    const enrichedDep: BankDepositConfirmation = {
      ...dep,
      branchId: dep.branchId || resolvedBranch?.id,
      branchName: dep.branchName || resolvedBranch?.name
    };
    const updated = [enrichedDep, ...bankDeposits];
    setBankDeposits(updated);
    storageService.saveBankDeposits(updated);
    syncQueueService.enqueue('bank_deposit', 'create', enrichedDep);
    syncRelationalDoc('bankDeposits', enrichedDep).catch(() => {});

    if (enrichedDep.status === 'بانتظار التأكيد') {
      const nowIso = new Date().toISOString();
      handleTriggerAuditAlert({
        id: `alert-dep-pending-${Date.now()}`,
        type: 'bank_unconfirmed',
        title: `🏦 إيداع / تحويل بنكي بانتظار المطابقة (${enrichedDep.bankName})`,
        description: `تم رفع إشعار إيداع بمبلغ ${enrichedDep.amountYER.toLocaleString()} ر.ي — رقم المرجع: ${enrichedDep.referenceNumber} (المودِع: ${enrichedDep.depositorName})`,
        severity: 'warning',
        date: nowIso.slice(0, 10),
        referenceId: enrichedDep.referenceNumber,
        depositRef: enrichedDep.referenceNumber,
        isResolved: false,
        isRead: false,
        branchId: enrichedDep.branchId,
        branchName: enrichedDep.branchName,
        actorName: enrichedDep.depositorName || authSession.name,
        actorRole: currentUserRole,
        actionCategory: 'deposit_confirm',
        timestamp: nowIso
      });
    }
  };

  const handleConfirmDeposit = (id: string) => {
    if (!assertActiveSessionForWrite()) return;
    const target = bankDeposits.find((d) => d.id === id);
    if (!target || target.status === 'مؤكد ومطابق') return;

    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const nowIso = new Date().toISOString();
    const resolvedBranch =
      branches.find((b) => b.id === target.branchId) ||
      branches.find((b) => b.name === target.branchName);

    let updatedDepItem: BankDepositConfirmation | undefined;
    const updatedDeposits = bankDeposits.map((d) => {
      if (d.id === id) {
        updatedDepItem = {
          ...d,
          branchId: d.branchId || resolvedBranch?.id,
          branchName: d.branchName || resolvedBranch?.name,
          status: 'مؤكد ومطابق' as const,
          confirmedBy: authSession.name || `${centerInfo.shortName} (المحاسب المالي)`,
          confirmedAt: now
        };
        return updatedDepItem;
      }
      return d;
    });
    setBankDeposits(updatedDeposits);
    storageService.saveBankDeposits(updatedDeposits);
    if (updatedDepItem) syncRelationalDoc('bankDeposits', updatedDepItem).catch(() => {});

    // Increase target bank account balance
    let updatedBankAcc: BankAccountItem | undefined;
    const updatedAccounts = bankAccounts.map((acc) => {
      if (acc.id === target.bankAccountId) {
        updatedBankAcc = applyAccountDeltaYER(acc, target.amountYER);
        return updatedBankAcc;
      }
      return acc;
    });
    setBankAccounts(updatedAccounts);
    storageService.saveBankAccounts(updatedAccounts);
    if (updatedBankAcc) syncTypedDoc('bankAccounts', updatedBankAcc).catch(() => {});

    // Resolve associated unconfirmed bank transfer alert + record clear Deposit Confirmation notification
    const confirmAlert: AuditAlert = {
      id: `alert-dep-ok-${Date.now()}`,
      type: 'deposit_confirmed',
      title: `✅ تأكيد إيداع مصرفي (${target.bankName})`,
      description: `تمت مطابقة وتأكيد إيداع صافي النقدية/التحويل بمبلغ ${target.amountYER.toLocaleString()} ر.ي عبر ${target.bankName} — رقم المرجع: ${target.referenceNumber} (المودِع: ${target.depositorName})`,
      severity: 'info',
      date: nowIso.slice(0, 10),
      referenceId: target.referenceNumber,
      depositRef: target.referenceNumber,
      isResolved: false,
      isRead: false,
      branchId: target.branchId || resolvedBranch?.id,
      branchName: target.branchName || resolvedBranch?.name,
      actorName: authSession.name || 'المحاسب المالي',
      actorRole: currentUserRole,
      actionCategory: 'deposit_confirm',
      timestamp: nowIso
    };

    const updatedAlerts = [
      confirmAlert,
      ...auditAlerts.map((a) =>
        a.referenceId === target.referenceNumber && a.type === 'bank_unconfirmed'
          ? {
              ...a,
              isResolved: true,
              isRead: true,
              readAt: a.readAt || nowIso,
              resolvedAt: nowIso,
              resolvedBy: authSession.name || 'المحاسب المالي',
              resolvedByRole: effectiveUserRole,
              resolutionNote: 'تمت المطابقة وتأكيد الإيداع المصرفي'
            }
          : a
      )
    ];
    setAuditAlerts(updatedAlerts);
    storageService.saveAuditAlerts(updatedAlerts);
    syncRelationalDoc('auditAlerts', confirmAlert).catch(() => {});
    updatedAlerts
      .filter((a) => a.id !== confirmAlert.id && a.referenceId === target.referenceNumber)
      .forEach((a) => syncRelationalDoc('auditAlerts', a).catch(() => {}));

    showToast(`تم تأكيد ومطابقة الإيداع المصرفي بمبلغ ${target.amountYER.toLocaleString()} ر.ي`, 'success');
  };

  // Audit Alerts, Reminders & Read Tracking Handlers
  const handleResolveAlert = (id: string, resolutionNote?: string) => {
    if (!assertActiveSessionForWrite()) return;
    const nowIso = new Date().toISOString();
    let resolvedAlert: AuditAlert | undefined;
    const updated = auditAlerts.map((a) => {
      if (a.id === id) {
        resolvedAlert = {
          ...a,
          isResolved: true,
          isRead: true,
          readAt: a.readAt || nowIso,
          resolvedAt: nowIso,
          resolvedBy: authSession.name || (isAdmin ? 'المدير / المحاسب' : 'مشرف الفرع'),
          resolvedByRole: effectiveUserRole,
          resolutionNote: resolutionNote?.trim() || 'تمت المراجعة والتسوية'
        };
        return resolvedAlert;
      }
      return a;
    });
    setAuditAlerts(updated);
    storageService.saveAuditAlerts(updated);
    if (resolvedAlert) syncRelationalDoc('auditAlerts', resolvedAlert).catch(() => {});
    showToast('تمت تسوية الإشعار وحفظه في سجل المراجعة والأرشيف ✅', 'info');
  };

  const handleMarkAlertRead = (id: string) => {
    const nowIso = new Date().toISOString();
    let readAlert: AuditAlert | undefined;
    const updated = auditAlerts.map((a) => {
      if (a.id === id) {
        readAlert = { ...a, isRead: true, readAt: nowIso };
        return readAlert;
      }
      return a;
    });
    setAuditAlerts(updated);
    storageService.saveAuditAlerts(updated);
    if (readAlert) syncRelationalDoc('auditAlerts', readAlert).catch(() => {});
  };

  const handleMarkAllAlertsRead = (branchId?: string) => {
    const nowIso = new Date().toISOString();
    const targetBranchId = branchId || effectiveActiveBranchId;
    const changed: AuditAlert[] = [];
    const updated = auditAlerts.map((a) => {
      const inTarget = isAlertInBranch(a, targetBranchId, branches, !isAdmin);
      if (inTarget && a.isRead !== true) {
        const next = { ...a, isRead: true, readAt: nowIso };
        changed.push(next);
        return next;
      }
      return a;
    });
    if (changed.length === 0) return;
    setAuditAlerts(updated);
    storageService.saveAuditAlerts(updated);
    changed.forEach((a) => syncRelationalDoc('auditAlerts', a).catch(() => {}));
    showToast(`تم تحديد ${changed.length} إشعار كمقروء بنجاح`, 'success');
  };

  const handleTriggerAuditAlert = (alert: AuditAlert) => {
    const enriched: AuditAlert = {
      ...alert,
      isRead: alert.isRead ?? false
    };
    const updated = [enriched, ...auditAlerts];
    setAuditAlerts(updated);
    storageService.saveAuditAlerts(updated);
    syncRelationalDoc('auditAlerts', enriched).catch(() => {});
  };

  const handleCreateReminder = (reminder: AuditAlert) => {
    handleTriggerAuditAlert(reminder);
    showToast(`تم حفظ التذكير (${reminder.title}) وإرساله لإشعارات الفرع`, 'success');
  };

  const handleRegisterTillVariance = (tillName: string, expected: number, actual: number, note: string) => {
    const diff = actual - expected;
    const nowIso = new Date().toISOString();
    const alert: AuditAlert = {
      id: `alert-${Date.now()}`,
      type: 'till_variance',
      title: `فارق صندوق نقدي: ${tillName}`,
      description: `تم رصد ${diff < 0 ? 'عجز' : 'فائض'} في جرد الصندوق بمقدار ${Math.abs(diff).toLocaleString()} ر.ي (الرصيد الدفتري: ${expected.toLocaleString()} ر.ي - الفعلي: ${actual.toLocaleString()} ر.ي). ${note}`,
      severity: diff < 0 ? 'critical' : 'warning',
      date: nowIso.slice(0, 10),
      isResolved: false,
      actorName: authSession.name || 'المدير العام',
      actorRole: currentUserRole,
      actionCategory: 'till_variance',
      timestamp: nowIso,
      previousValue: `${expected.toLocaleString()} ر.ي`,
      newValue: `${actual.toLocaleString()} ر.ي`
    };
    handleTriggerAuditAlert(alert);
  };

  const handleUpdateCenterInfo = (info: CenterInfo) => {
    const prevName = centerInfo.name;
    const prevShort = centerInfo.shortName || centerInfo.name;
    const nextShort = info.shortName?.trim() || info.name;

    setCenterInfo(info);
    storageService.saveCenterInfo(info);
    syncWorkspaceSettingsToFirestore(info, activeCurrency, currencies, opticalCatalog, printerSettings).catch(() => {});

    // Cascade updated center name to bank accounts whose holder matched the previous center name
    const hasMatchingHolder = bankAccounts.some(
      (b) => b.accountHolder === prevName || b.accountHolder === prevShort
    );
    if (hasMatchingHolder) {
      const updatedBanks = bankAccounts.map((b) =>
        b.accountHolder === prevName || b.accountHolder === prevShort
          ? { ...b, accountHolder: info.name }
          : b
      );
      setBankAccounts(updatedBanks);
      storageService.saveBankAccounts(updatedBanks);
    }

    // Cascade updated shortName to active admin session label if it's the master admin
    if (isAdmin && authSession.email === 'mahboobmabrzy@gmail.com') {
      const nextSession: AuthUserSession = {
        ...authSession,
        name: `المدير العام والمحاسب المالي (${nextShort})`
      };
      setAuthSession(nextSession);
      storageService.saveAuthSession(nextSession);
    }
  };

  const handleRestoreFullBackup = (restoredCenterName: string) => {
    if (normalizeRole(currentUserRole) !== 'admin') {
      showToast('⛔ استعادة النسخة الاحتياطية مقصورة على المدير العام فقط', 'error');
      return;
    }
    const nextCenter = storageService.getCenterInfo();
    const nextCurrency = storageService.getActiveCurrency();
    const nextCurrencies = storageService.getCurrencySettings();
    const nextCatalog = storageService.getOpticalCatalog();
    const nextPrinter = storageService.getPrinterSettings();
    const nextBranches = storageService.getBranches();
    const nextTills = storageService.getCashTills();
    const nextBanks = storageService.getBankAccounts();
    const nextGroups = storageService.getCustomerGroups();
    const nextCats = storageService.getExpenseCategories();
    const nextProds = storageService.getProducts();
    const nextCustomers = storageService.getCustomers();
    const nextExams = storageService.getExams();
    const nextInvoices = storageService.getInvoices();
    const nextReceipts = storageService.getReceipts();
    const nextExpenses = storageService.getExpenses();
    const nextSuppliers = storageService.getSuppliers();
    const nextSupplyInvoices = storageService.getSupplyInvoices();
    const nextStaff = storageService.getStaff();
    const nextAttendance = storageService.getAttendance();
    const nextAdvances = storageService.getAdvances();
    const nextTickets = storageService.getMaintenance();
    const nextLabs = storageService.getLabOrders();
    const nextInsCompanies = storageService.getInsuranceCompanies();
    const nextClaims = storageService.getInsuranceClaims();
    const nextDeposits = storageService.getBankDeposits();
    const nextAlerts = storageService.getAuditAlerts();
    const nextChat = storageService.getStaffChatMessages();
    const nextPurchaseRefs = storageService.getPurchaseReferenceItems();
    const nextReturns = storageService.getSalesReturns();
    const nextArchives = storageService.getDocumentArchives();

    setCenterInfo(nextCenter);
    setActiveCurrency(nextCurrency);
    setCurrencies(nextCurrencies);
    setOpticalCatalog(nextCatalog);
    setPrinterSettings(nextPrinter);
    setBranches(nextBranches);
    setCashTills(nextTills);
    setBankAccounts(nextBanks);
    setCustomerGroups(nextGroups);
    setExpenseCategories(nextCats);
    setProducts(nextProds);
    setCustomers(nextCustomers);
    setExams(nextExams);
    setInvoices(nextInvoices);
    setReceipts(nextReceipts);
    setExpenses(nextExpenses);
    setSuppliers(nextSuppliers);
    setSupplyInvoices(nextSupplyInvoices);
    setStaff(nextStaff);
    setAttendance(nextAttendance);
    setAdvances(nextAdvances);
    setTickets(nextTickets);
    setLabOrders(nextLabs);
    setInsuranceCompanies(nextInsCompanies);
    setInsuranceClaims(nextClaims);
    setBankDeposits(nextDeposits);
    setAuditAlerts(nextAlerts);
    setStaffChatMessages(nextChat);
    setPurchaseReferenceItems(nextPurchaseRefs);
    setSalesReturns(nextReturns);
    setDocumentArchives(nextArchives);
    setShiftCutoffAt(storageService.getShiftCutoffAt());

    if (auth.currentUser) {
      pushAllLocalSnapshotToFirestore({
        center: nextCenter,
        activeCurrency: nextCurrency,
        currencies: nextCurrencies,
        opticalCatalog: nextCatalog,
        printerSettings: nextPrinter,
        branches: nextBranches,
        cashTills: nextTills,
        bankAccounts: nextBanks,
        customerGroups: nextGroups,
        expenseCategories: nextCats,
        products: nextProds,
        customers: nextCustomers,
        exams: nextExams,
        invoices: nextInvoices,
        receipts: nextReceipts,
        expenses: nextExpenses,
        suppliers: nextSuppliers,
        supplyInvoices: nextSupplyInvoices,
        staff: nextStaff,
        attendance: nextAttendance,
        advances: nextAdvances,
        maintenance: nextTickets,
        labOrders: nextLabs,
        insuranceCompanies: nextInsCompanies,
        insuranceClaims: nextClaims,
        bankDeposits: nextDeposits,
        auditAlerts: nextAlerts,
        eodReports: storageService.getEndOfDayReports(),
        staffChat: nextChat,
        purchaseReferenceItems: nextPurchaseRefs,
        salesReturns: nextReturns,
        documentArchives: nextArchives
      }).catch(() => {});
    }

    showToast(`✅ تمت استعادة النسخة الاحتياطية لـ "${restoredCenterName}" وتحديث النظام فوراً`, 'success');
  };

  // Reset to Defaults
  const handleResetDefaults = () => {
    storageService.resetToDefaults();
    setCenterInfo(storageService.getCenterInfo());
    setProducts(storageService.getProducts());
    setInvoices(storageService.getInvoices());
    setExams(storageService.getExams());
    setReceipts(storageService.getReceipts());
    setTickets(storageService.getMaintenance());
    setBranches(storageService.getBranches());
    setCashTills(storageService.getCashTills());
    setBankAccounts(storageService.getBankAccounts());
    setCustomerGroups(storageService.getCustomerGroups());
    setCustomers(storageService.getCustomers());
    setSuppliers(storageService.getSuppliers());
    setStaff(storageService.getStaff());
    setExpenses(storageService.getExpenses());
    setExpenseCategories(storageService.getExpenseCategories());
    setAttendance(storageService.getAttendance());
    setAdvances(storageService.getAdvances());
    setBankDeposits(storageService.getBankDeposits());
    setAuditAlerts(storageService.getAuditAlerts());
    setInsuranceCompanies(storageService.getInsuranceCompanies());
    setStaffChatMessages(storageService.getStaffChatMessages());
    setOpticalCatalog(storageService.getOpticalCatalog());
    setPrinterSettings(storageService.getPrinterSettings());
    setPurchaseReferenceItems(storageService.getPurchaseReferenceItems());
    setSalesReturns(storageService.getSalesReturns());
    setDocumentArchives(storageService.getDocumentArchives());
    setShiftCutoffAt(null);
    setCurrentUserRole('admin');
    setSelectedBranchId('all');
    showToast('تمت استعادة إعدادات وبيانات المركز الافتراضية بنجاح', 'info');
  };

  // AppHeader Row 1 icons stay strictly uniform across all 5 core tabs (no extra tab-specific button)

  // Compute live branch-scoped notifications count for active branch / logged-in user
  const todayStr = new Date().toISOString().slice(0, 10);
  const scopedHeaderAlerts = resolveBranchAlerts(effectiveActiveBranchId, branches, auditAlerts, !isAdmin);
  const scopedHeaderLabOrders = resolveBranchLabOrders(effectiveActiveBranchId, branches, labOrders, !isAdmin);
  const scopedHeaderDeposits = resolveBranchBankDeposits(effectiveActiveBranchId, branches, bankDeposits, !isAdmin);
  const scopedHeaderInvoices = resolveBranchInvoices(effectiveActiveBranchId, branches, invoices, !isAdmin);
  const scopedHeaderClaims = resolveBranchInsuranceClaims(effectiveActiveBranchId, branches, insuranceClaims, !isAdmin);

  const overdueDebtCount = isAdmin
    ? scopedHeaderInvoices.filter(
        (i) => i.remainingYER > 0 && i.paymentTerm !== 'نقداً' && i.dueDate && i.dueDate <= todayStr
      ).length
    : 0;
  const unconfirmedDepositsCount = scopedHeaderDeposits.filter((d) => d.status === 'بانتظار التأكيد').length;
  const unreadAlertsCount = scopedHeaderAlerts.filter((a) => !a.isResolved && a.isRead !== true).length;
  const overdueLabOrdersCount = scopedHeaderLabOrders.filter(
    (o) => o.status !== 'تم التسليم للعميل' && o.status !== 'ملغاة' && o.expectedDeliveryDate < todayStr
  ).length;
  const dueTodayLabOrdersCount = scopedHeaderLabOrders.filter(
    (o) => o.status !== 'تم التسليم للعميل' && o.status !== 'ملغاة' && o.expectedDeliveryDate === todayStr
  ).length;
  const pendingClaimsCount = isAdmin
    ? scopedHeaderClaims.filter((c) => c.claimStatus === 'جديدة - بانتظار الرفع').length
    : 0;
  const totalActiveAlertsCount =
    overdueDebtCount +
    unconfirmedDepositsCount +
    unreadAlertsCount +
    overdueLabOrdersCount +
    dueTodayLabOrdersCount +
    pendingClaimsCount;
  const closedTabs = ALL_SYSTEM_TABS.filter((t) => !openTabs.some((ot) => ot.id === t.id));

  // Mandatory Pre-Login Gate: block ALL main views, menus, and datasets until Phone + PIN authentication succeeds
  if (
    !isAuthenticated ||
    isForcedLoginGate ||
    authSession.email === 'revoked@center.local' ||
    authSession.email === 'unauthenticated@center.local' ||
    !authSession.token
  ) {
    return (
      <>
        <AuthLoginModal
          isOpen={true}
          onClose={() => {}}
          currentSession={authSession}
          branches={branches}
          staff={staff}
          cashTills={cashTills}
          customerGroups={customerGroups}
          center={centerInfo}
          revocationMessage={sessionRevokedMessage}
          isForcedLogin={true}
          invitedStaffMember={invitedStaffMember}
          invitedStaffParamPresent={Boolean(invitedStaffParam || invitedPhoneParam)}
          invitedPhone={invitedPhoneParam}
          onClearInviteParams={clearInviteQueryParams}
          onLoginSuccess={handleLoginSuccess}
          onLogout={handleLogout}
          onShowToast={showToast}
        />
        <Toast toast={toast} onClose={() => setToast(null)} />
      </>
    );
  }

  return (
    <div
      className="min-h-full bg-slate-950 text-slate-100 flex flex-row w-full font-sans antialiased text-right"
      style={{ touchAction: 'auto' }}
      dir="rtl"
    >
      {/* 1. Collapsible Responsive Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        currentUserRole={effectiveUserRole}
        onChangeUserRole={handleRoleChange}
        center={centerInfo}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileDrawerOpen}
        onCloseMobile={() => setIsMobileDrawerOpen(false)}
        alertsCount={totalActiveAlertsCount}
        onOpenAuditModal={() => {
          setAuditModalInitialFilter('all');
          setShowAuditModal(true);
        }}
        authSession={authSession}
        onOpenAuthModal={() => setShowAuthModal(true)}
      />

      {/* 2. Main Viewport Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-clip h-auto">
        {/* Top Header Bar */}
        <AppHeader
          currentTab={currentTab}
          center={centerInfo}
          branches={scopedBranchesForUI}
          selectedBranchId={effectiveActiveBranchId}
          onSelectBranch={handleBranchFilterChange}
          currentUserRole={effectiveUserRole}
          isOnline={isOnline}
          isInstallable={isInstallable}
          isInstalled={isInstalled}
          cloudSyncState={cloudSyncState}
          onOpenPWAInstall={() => setShowPWAInstallModal(true)}
          onOpenMobileMenu={() => setIsMobileDrawerOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder={
            isAdmin
              ? 'بحث في الفواتير والعملاء والمرضى...'
              : 'بحث في فواتير الوردية الحالية...'
          }
          alertsCount={totalActiveAlertsCount}
          onOpenAuditModal={() => setShowAuditModal(true)}
          activeCurrency={activeCurrency}
          onOpenCurrencyModal={isAdmin ? () => setShowCurrencyModal(true) : undefined}
          pendingSyncCount={pendingSyncCount}
          onOpenGoogleSheetsModal={isAdmin ? () => setShowGoogleSheetsModal(true) : undefined}
          onOpenDailyExportHub={isAdmin ? () => setShowDailyExportHubModal(true) : undefined}
          labOrdersOverdueCount={overdueLabOrdersCount}
          onOpenLabOrdersModal={isAdmin || isBranchManager ? () => setShowLabOrdersModal(true) : undefined}
          onQuickLock={handleQuickLockSession}
          onRequestSupervisor={handleRequestSupervisor}
          onReturnToAdmin={() => handleRoleChange('admin')}
          onQuickToggleRole={() => handleRoleChange(isAdmin ? 'sales' : 'admin')}
          authSession={authSession}
          onOpenAuthModal={() => setShowAuthModal(true)}
          onOpenEndOfDayModal={() => setShowEndOfDayModal(true)}
          onOpenStaffChat={() => setShowStaffChatModal(true)}
          staffChatCount={staffChatMessages.length}
          onOpenDocumentArchive={() => setShowDocumentArchiveModal(true)}
          documentArchiveCount={scopedDocArchivesForUI.length}
          onOpenBackupModal={isAdmin ? () => setShowBackupModal(true) : undefined}
          onOpenBankVoucher={() => openTab('receipt')}
          onSelectTab={(tab) => openTab(tab)}
          isReceiptModalOpen={showReceiptModal}
        />

        <NetworkResilienceBanner
          issue={networkIssue}
          isRetrying={isRetryingNetwork}
          onRetry={handleRetryNetworkConnection}
          onClearCache={clearAppCachesAndReload}
          onDismiss={clearNetworkIssue}
        />

        {/* View Content Viewport with Natural Unrestricted Scrolling */}
        <main
          className="flex-1 p-3 sm:p-6 max-w-7xl mx-auto w-full space-y-4 pb-36 sm:pb-16 overflow-visible"
          style={{ paddingBottom: '140px', touchAction: 'auto' }}
        >
          {!isAdmin && (
            <div
              className={`bg-slate-900/95 border rounded-2xl px-3 py-2 shadow-md flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                isBranchManager ? 'border-sky-500/35' : 'border-amber-500/25'
              }`}
            >
              <div
                className={`flex items-center gap-1.5 font-bold ${
                  isBranchManager ? 'text-sky-300' : 'text-amber-300'
                }`}
              >
                <span>{isBranchManager ? '🏢' : '💼'}</span>
                <span>
                  {isBranchManager
                    ? `وضع مدير الفرع (${authSession.branchName}) — المبيعات وسندات القبض، الطلبيات، المصروفات والمشتريات للفرع فقط`
                    : `وضع موظف المبيعات (${authSession.branchName}) — مقتصر على فواتير المبيعات وسندات القبض للوردية الحالية فقط`}
                </span>
              </div>
            </div>
          )}

          {/* Active Content Container */}
          <div id={`content-${currentTab}`} className="tab-content w-full">
            <Suspense
              fallback={
                <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 text-center space-y-2">
                  <div className="text-2xl">⏳</div>
                  <p className="text-sky-300 font-bold text-sm">جاري تجهيز الشاشة...</p>
                </div>
              }
            >
          {currentTab === 'sales' && (
            <SalesInvoicesView
              invoices={isAdmin ? invoices : activeSalesInvoices}
              expenses={isAdmin ? expenses : activeSalesExpenses}
              products={products}
              branches={scopedBranchesForUI}
              cashTills={scopedTillsForUI}
              bankAccounts={scopedBankAccountsForUI}
              customerGroups={scopedGroupsForUI}
              staff={scopedStaffForUI}
              selectedBranchId={effectiveActiveBranchId}
              center={centerInfo}
              currentUserRole={effectiveUserRole}
              currencyConfigs={currencies}
              activeCurrency={activeCurrency}
              onAddInvoice={handleAddInvoice}
              onDeleteInvoice={handleDeleteInvoice}
              onUpdateInvoiceStatus={handleUpdateInvoiceStatus}
              onOpenReceipt={(inv) => setSelectedReceiptInvoice(inv)}
              onAddBankDeposit={handleAddBankDeposit}
              onShowToast={showToast}
              insuranceCompanies={insuranceCompanies}
              onAddInsuranceCompany={handleAddInsuranceCompany}
              onAddInsuranceClaim={handleAddInsuranceClaim}
              onPayInstallment={handlePayInvoiceInstallment}
              onOpenReceiptModal={() => setShowReceiptModal(true)}
              onOpenBranchLabOrders={isAdmin || isBranchManager ? () => setShowLabOrdersModal(true) : undefined}
              labOrders={
                isAdmin
                  ? resolveBranchLabOrders(effectiveActiveBranchId, branches, labOrders, false)
                  : activeSalesLabOrders
              }
              onSaveLabOrder={handleSaveLabOrder}
              opticalCatalog={opticalCatalog}
              onNavigateToSettings={isAdmin ? () => openTab('settings') : undefined}
              salesReturns={isAdmin ? salesReturns : activeSalesReturns}
              onAddSalesReturn={handleAddSalesReturn}
              onArchiveDocument={handleAddDocumentArchive}
              onOpenDocumentArchive={() => setShowDocumentArchiveModal(true)}
              documentArchivesCount={scopedDocArchivesForUI.length}
              preferredCashTillId={authSession.assignedCashTillId}
              preferredCustomerGroupId={authSession.assignedCustomerGroupId}
            />
          )}

          {currentTab !== 'sales' && (
            <>
              {isAdmin && currentTab === 'dashboard' && (
                <DashboardView
                  center={centerInfo}
                  invoices={invoices}
                  expenses={expenses}
                  receipts={receipts}
                  exams={exams}
                  tickets={tickets}
                  cashTills={cashTills}
                  bankAccounts={enrichedBankAccounts}
                  branches={branches}
                  customerGroups={customerGroups}
                  staff={staff}
                  labOrders={labOrders}
                  suppliers={suppliers}
                  currencies={currencies}
                  insuranceClaims={insuranceClaims}
                  auditAlerts={auditAlerts}
                  bankDeposits={bankDeposits}
                  advances={advances}
                  selectedBranchId={selectedBranchId}
                  onNavigateTab={setCurrentTab}
                  onOpenNewInvoice={() => setCurrentTab('sales')}
                  onOpenNewCustomer={() => setCurrentTab('customers')}
                  onOpenAuditModal={(filter) => {
                    setAuditModalInitialFilter(filter || 'all');
                    setShowAuditModal(true);
                  }}
                  onOpenStaffChat={() => setShowStaffChatModal(true)}
                  onOpenLabOrdersModal={() => setShowLabOrdersModal(true)}
                  onSaveLabOrder={handleSaveLabOrder}
                  onUpdateLabOrderStatus={handleUpdateLabOrderStatus}
                  onOpenDailyExportHub={() => setShowDailyExportHubModal(true)}
                  onOpenStaffPerformance={() => {
                    setStaffInitialSubTab('performance');
                    openTabDirectly('staff');
                  }}
                  onResolveAlert={handleResolveAlert}
                  onConfirmDeposit={handleConfirmDeposit}
                  onShowToast={showToast}
                  currentUserRole="admin"
                />
              )}

              {isAdmin && currentTab === 'insurance' && (
                <InsuranceClaimsView
                  claims={insuranceClaims}
                  onAddClaim={handleAddInsuranceClaim}
                  onUpdateClaim={handleUpdateInsuranceClaim}
                  onDeleteClaim={handleDeleteInsuranceClaim}
                  insuranceCompanies={insuranceCompanies}
                  onAddInsuranceCompany={handleAddInsuranceCompany}
                  branches={branches}
                  staff={staff}
                  center={centerInfo}
                  currentUserRole="admin"
                  selectedBranchId={selectedBranchId}
                  onNavigateToSettings={() => openTab('settings')}
                />
              )}

              {isAdmin && currentTab === 'customers' && (
                <CustomersView
                  customers={customers}
                  exams={exams}
                  invoices={invoices}
                  products={products}
                  branches={branches}
                  cashTills={cashTills}
                  bankAccounts={activeBankAccountsForDropdowns}
                  customerGroups={customerGroups}
                  selectedBranchId={selectedBranchId}
                  center={centerInfo}
                  currentUserRole="admin"
                  receipts={receipts}
                  onAddCustomer={handleAddCustomer}
                  onAddExam={handleAddExam}
                  onAddInvoice={handleAddInvoice}
                  onPayInvoiceInstallment={handlePayInvoiceInstallment}
                  onOpenReceipt={(inv) => setSelectedReceiptInvoice(inv)}
                  onShowToast={showToast}
                />
              )}

              {(isAdmin || isBranchManager) && currentTab === 'suppliers' && (
                <SuppliersView
                  suppliers={suppliers}
                  supplyInvoices={isAdmin ? supplyInvoices : activeSalesSupplyInvoices}
                  labOrders={isAdmin ? labOrders : activeSalesLabOrders}
                  customers={isAdmin ? customers : activeSalesCustomers}
                  exams={isAdmin ? exams : []}
                  cashTills={scopedTillsForUI}
                  bankAccounts={scopedBankAccountsForUI}
                  branches={scopedBranchesForUI}
                  selectedBranchId={effectiveActiveBranchId}
                  purchaseReferenceItems={purchaseReferenceItems}
                  opticalCatalog={opticalCatalog}
                  supplierCategories={opticalCatalog.supplierCategories || DEFAULT_SUPPLIER_CATEGORIES}
                  onAddSupplierCategory={handleAddSupplierCategory}
                  onAddPurchaseRefItem={isAdmin ? handleAddPurchaseRefItem : undefined}
                  onUpdatePurchaseRefItem={isAdmin ? handleUpdatePurchaseRefItem : undefined}
                  onDeletePurchaseRefItem={isAdmin ? handleDeletePurchaseRefItem : undefined}
                  center={centerInfo}
                  currentUserRole={effectiveUserRole}
                  currentUserName={authSession.name || (isAdmin ? 'الإدارة العامة' : 'مدير الفرع')}
                  onAddSupplier={isAdmin ? handleAddSupplier : undefined}
                  onDeleteSupplier={isAdmin ? handleDeleteSupplier : undefined}
                  onRecordSupplierPayment={handleRecordSupplierPayment}
                  onAddSupplyInvoice={handleAddSupplyInvoice}
                  onSaveLabOrder={handleSaveLabOrder}
                  onUpdateLabOrderStatus={handleUpdateLabOrderStatus}
                  onOpenNewLabOrder={() => setShowLabOrdersModal(true)}
                  onShowToast={showToast}
                  onNavigateToSettings={isAdmin ? () => openTab('settings') : undefined}
                  activeBranchName={effectiveActiveBranchId !== 'all' ? branches.find((b) => b.id === effectiveActiveBranchId)?.name : undefined}
                  customerGroups={customerGroups}
                  currencies={currencies}
                  onArchiveDocument={handleAddDocumentArchive}
                  onDirtyChange={setHasUnsavedViewChanges}
                  onRegisterQuickSave={registerViewQuickSave}
                />
              )}

              {(isAdmin || isBranchManager) && currentTab === 'expenses' && (
                <ExpensesWorkshopView
                  tickets={isAdmin ? tickets : []}
                  expenses={isAdmin ? expenses : activeSalesExpenses}
                  invoices={isAdmin ? invoices : activeSalesInvoices}
                  expenseCategories={expenseCategories}
                  onAddExpenseCategory={handleAddExpenseCategory}
                  branches={scopedBranchesForUI}
                  cashTills={scopedTillsForUI}
                  bankAccounts={isAdmin ? activeBankAccountsForDropdowns : []}
                  selectedBranchId={effectiveActiveBranchId}
                  center={centerInfo}
                  currentUserRole={effectiveUserRole}
                  onAddTicket={handleAddMaintenance}
                  onDeleteTicket={handleDeleteMaintenance}
                  onUpdateTicketStatus={handleUpdateMaintenanceStatus}
                  onAddExpense={handleAddExpense}
                  onDeleteExpense={handleDeleteExpense}
                  onShowToast={showToast}
                  onNavigateToSettings={isAdmin ? () => openTab('settings') : undefined}
                  onArchiveDocument={handleAddDocumentArchive}
                  onDirtyChange={setHasUnsavedViewChanges}
                />
              )}

              {isAdmin && currentTab === 'branches' && (
                <BranchesBanksView
                  branches={branches}
                  cashTills={cashTills}
                  bankAccounts={enrichedBankAccounts}
                  bankDeposits={bankDeposits}
                  customerGroups={customerGroups}
                  expenseCategories={expenseCategories}
                  currencies={currencies}
                  center={centerInfo}
                  currentUserRole="admin"
                  onAddBranch={handleAddBranch}
                  onUpdateBranch={handleUpdateBranch}
                  onDeleteBranch={handleDeleteBranch}
                  onAddCashTill={handleAddCashTill}
                  onUpdateCashTill={handleUpdateCashTill}
                  onDeleteCashTill={handleDeleteCashTill}
                  onAddBankAccount={handleAddBankAccount}
                  onUpdateBankAccount={handleUpdateBankAccount}
                  onToggleBankAccountActive={handleToggleBankAccountActive}
                  onDeleteBankAccount={handleDeleteBankAccount}
                  onConfirmDeposit={handleConfirmDeposit}
                  onAddBankDeposit={handleAddBankDeposit}
                  onAddCustomerGroup={handleAddCustomerGroup}
                  onUpdateCustomerGroup={handleUpdateCustomerGroup}
                  onDeleteCustomerGroup={handleDeleteCustomerGroup}
                  onAddExpenseCategory={handleAddExpenseCategory}
                  onUpdateExpenseCategory={handleUpdateExpenseCategory}
                  onDeleteExpenseCategory={handleDeleteExpenseCategory}
                  onResetAllDropdowns={handleResetAllDropdowns}
                  onRegisterTillVariance={handleRegisterTillVariance}
                  onShowToast={showToast}
                  onNavigateToSettings={() => openTab('settings')}
                  onOpenBankPaymentVoucher={() => {
                    setReceiptModalInitialVoucher(null);
                    setReceiptModalInitialType('صرف');
                    setReceiptModalInitialChannel('bank');
                    setShowReceiptModal(true);
                  }}
                  onArchiveDocument={handleAddDocumentArchive}
                  bankDirectory={activeBankDirectoryNames}
                  opticalCatalog={opticalCatalog}
                  onAddBankDirectoryName={handleAddBankDirectoryName}
                  onSaveBankDirectoryEntry={handleSaveBankDirectoryEntry}
                  onToggleBankDirectoryHidden={handleToggleBankDirectoryHidden}
                />
              )}

              {(isAdmin || isBranchManager) && currentTab === 'staff' && (
                <StaffAttendanceAdvancesView
                  staff={scopedStaffForUI}
                  attendance={isAdmin ? attendance : []}
                  advances={isAdmin ? advances : activeSalesAdvances}
                  branches={scopedBranchesForUI}
                  cashTills={scopedTillsForUI}
                  selectedBranchId={effectiveActiveBranchId}
                  center={centerInfo}
                  currentUserRole={effectiveUserRole}
                  invoices={isAdmin ? invoices : activeSalesInvoices}
                  initialSubTab={staffInitialSubTab}
                  onAddStaff={handleAddStaff}
                  onUpdateStaff={handleUpdateStaff}
                  onUpdateAttendance={handleUpdateAttendance}
                  onAddAttendance={handleAddAttendance}
                  onAddAdvance={handleAddAdvance}
                  onDeductAdvanceInstallment={handleDeductAdvanceInstallment}
                  onSettleAdvanceFull={handleSettleAdvanceFull}
                  onTriggerAuditAlert={handleTriggerAuditAlert}
                  onShowToast={showToast}
                  onNavigateToSettings={isAdmin ? () => openTab('settings') : undefined}
                  onDirtyChange={setHasUnsavedViewChanges}
                />
              )}

              {isAdmin && currentTab === 'settings' && (
                <SettingsRolesView
                  center={centerInfo}
                  currentUserRole="admin"
                  onChangeUserRole={handleRoleChange}
                  onUpdateCenterInfo={handleUpdateCenterInfo}
                  onResetDefaults={handleResetDefaults}
                  onShowToast={showToast}
                  branches={branches}
                  cashTills={cashTills}
                  bankAccounts={enrichedBankAccounts}
                  bankDeposits={bankDeposits}
                  expenseCategories={expenseCategories}
                  currencies={currencies}
                  onAddBranch={handleAddBranch}
                  onAddBranchWithLinks={handleAddBranchWithLinks}
                  onUpdateBranch={handleUpdateBranch}
                  onDeleteBranch={handleDeleteBranch}
                  onAddCashTill={handleAddCashTill}
                  onUpdateCashTill={handleUpdateCashTill}
                  onDeleteCashTill={handleDeleteCashTill}
                  onAddBankAccount={handleAddBankAccount}
                  onUpdateBankAccount={handleUpdateBankAccount}
                  onToggleBankAccountActive={handleToggleBankAccountActive}
                  onDeleteBankAccount={handleDeleteBankAccount}
                  onAddExpenseCategory={handleAddExpenseCategory}
                  onUpdateExpenseCategory={handleUpdateExpenseCategory}
                  onDeleteExpenseCategory={handleDeleteExpenseCategory}
                  onRegisterTillVariance={handleRegisterTillVariance}
                  staff={staff}
                  onAddStaff={handleAddStaff}
                  onUpdateStaff={handleUpdateStaff}
                  onDeleteStaff={handleDeleteStaff}
                  suppliers={suppliers}
                  onAddSupplier={handleAddSupplier}
                  onUpdateSupplier={handleUpdateSupplier}
                  onDeleteSupplier={handleDeleteSupplier}
                  customerGroups={customerGroups}
                  onAddCustomerGroup={handleAddCustomerGroup}
                  onUpdateCustomerGroup={handleUpdateCustomerGroup}
                  onDeleteCustomerGroup={handleDeleteCustomerGroup}
                  opticalCatalog={opticalCatalog}
                  onUpdateOpticalCatalog={handleUpdateOpticalCatalog}
                  bankDirectory={activeBankDirectoryNames}
                  onAddBankDirectoryName={handleAddBankDirectoryName}
                  onSaveBankDirectoryEntry={handleSaveBankDirectoryEntry}
                  onToggleBankDirectoryHidden={handleToggleBankDirectoryHidden}
                  onHideUnusedBankDirectory={handleHideUnusedBankDirectoryEntries}
                  supplierCategories={opticalCatalog.supplierCategories || DEFAULT_SUPPLIER_CATEGORIES}
                  onAddSupplierCategory={handleAddSupplierCategory}
                  invoices={invoices}
                  receipts={receipts}
                  expenses={expenses}
                  printerSettings={printerSettings}
                  onUpdatePrinterSettings={handleUpdatePrinterSettings}
                  onOpenAttendanceView={() => openTab('staff')}
                  insuranceCompanies={insuranceCompanies}
                  onAddInsuranceCompany={handleAddInsuranceCompany}
                  onUpdateInsuranceCompany={handleUpdateInsuranceCompany}
                  onDeleteInsuranceCompany={handleDeleteInsuranceCompany}
                  products={products}
                  onAddProduct={handleAddProduct}
                  onUpdateProduct={handleUpdateProduct}
                  onDeleteProduct={handleDeleteProduct}
                  purchaseReferenceItems={purchaseReferenceItems}
                  onAddPurchaseRefItem={handleAddPurchaseRefItem}
                  onUpdatePurchaseRefItem={handleUpdatePurchaseRefItem}
                  onDeletePurchaseRefItem={handleDeletePurchaseRefItem}
                  onAdminPinChanged={(action) => {
                    const updatedSupervisorPin = securityService.getSupervisorPin();
                    setStaff((prev) => {
                      const nextStaff = ensureOwnerStaffRecord(
                        prev.map((member) =>
                          member.id === 'staff-01' || normalizeRole(member.role) === 'admin'
                            ? { ...member, pin: updatedSupervisorPin, active: true }
                            : member
                        ),
                        centerInfo
                      );
                      storageService.saveStaff(nextStaff);
                      const ownerEntry = nextStaff.find((m) => m.id === 'staff-01' || normalizeRole(m.role) === 'admin');
                      if (ownerEntry) {
                        syncRelationalDoc('staff', ownerEntry).catch(() => {});
                      }
                      return nextStaff;
                    });
                    recordAuditLog({
                      type: 'security_event',
                      actionCategory: 'security',
                      title:
                        action === 'reset'
                          ? 'استعادة رمز الدخول الإداري الافتراضي'
                          : 'تحديث رمز الدخول الإداري (RBAC)',
                      description:
                        action === 'reset'
                          ? 'قام المدير العام باستعادة رمز الأمان الإداري الافتراضي من الإعدادات'
                          : 'قام المدير العام بتحديث رمز الأمان الإداري وتفعيله على شاشة الدخول',
                      severity: 'warning',
                      referenceId: 'RBAC-PIN'
                    });
                  }}
                  onOpenBackupModal={() => setShowBackupModal(true)}
                  onDirtyChange={setHasUnsavedViewChanges}
                  onRegisterQuickSave={registerViewQuickSave}
                />
              )}
            </>
          )}
            </Suspense>
          </div>
        </main>
      </div>

      {/* Branch-Scoped Smart Notification & Audit Control Center Modal */}
      {showAuditModal && (
        <Suspense fallback={null}>
          <AuditControlCenterModal
            isOpen={showAuditModal}
            onClose={() => {
              setShowAuditModal(false);
              setAuditModalInitialFilter('all');
            }}
            initialFilter={auditModalInitialFilter}
            alerts={scopedAlertsForUI}
            invoices={isAdmin ? invoices : activeSalesInvoices}
            staff={scopedStaffForUI}
            advances={isAdmin ? advances : activeSalesAdvances}
            bankDeposits={scopedBankDepositsForUI}
            cashTills={scopedTillsForUI}
            labOrders={isAdmin ? labOrders : activeSalesLabOrders}
            insuranceClaims={isAdmin ? insuranceClaims : []}
            branches={scopedBranchesForUI}
            activeBranchId={effectiveActiveBranchId}
            customers={isAdmin ? customers : activeSalesCustomers}
            center={centerInfo}
            currentUserRole={effectiveUserRole}
            onResolveAlert={handleResolveAlert}
            onMarkAlertRead={handleMarkAlertRead}
            onMarkAllAlertsRead={handleMarkAllAlertsRead}
            onCreateReminder={handleCreateReminder}
            onConfirmDeposit={handleConfirmDeposit}
            onUpdateLabOrderStatus={handleUpdateLabOrderStatus}
            onShowToast={showToast}
          />
        </Suspense>
      )}

      {/* Global Modals: Thermal Receipt & PWA Install */}
      {!!selectedReceiptInvoice && (
        <Suspense fallback={null}>
          <ThermalReceiptModal
            isOpen={!!selectedReceiptInvoice}
            invoice={selectedReceiptInvoice}
            center={centerInfo}
            printerConfig={printerSettings}
            currentUserRole={effectiveUserRole}
            onClose={() => setSelectedReceiptInvoice(null)}
          />
        </Suspense>
      )}

      {showPWAInstallModal && (
        <Suspense fallback={null}>
          <PWAInstallModal
            isOpen={showPWAInstallModal}
            onClose={() => setShowPWAInstallModal(false)}
            onInstall={installApp}
            isInstallable={isInstallable}
            isInstalled={isInstalled}
            isIOS={isIOS}
            center={centerInfo}
          />
        </Suspense>
      )}

      {/* Multi-Currency & Exchange Rates Manager Modal (Admin only) */}
      {isAdmin && showCurrencyModal && (
        <Suspense fallback={null}>
          <CurrencyManagerModal
            isOpen={showCurrencyModal}
            onClose={() => setShowCurrencyModal(false)}
            currencyConfigs={currencies}
            activeCurrency={activeCurrency}
            onUpdateCurrencies={(newConfigs) => {
              const rateChanges = newConfigs
                .map((cfg) => {
                  const prev = currencies.find((c) => c.code === cfg.code);
                  return prev && prev.rateToYER !== cfg.rateToYER ? { prev, next: cfg } : null;
                })
                .filter(Boolean) as Array<{ prev: CurrencyConfig; next: CurrencyConfig }>;
              setCurrencies(newConfigs);
              storageService.saveCurrencySettings(newConfigs);
              syncWorkspaceSettingsToFirestore(centerInfo, activeCurrency, newConfigs, opticalCatalog, printerSettings).catch(() => {});
              rateChanges.forEach(({ prev, next }) => {
                recordAuditLog({
                  type: 'security_event',
                  actionCategory: 'exchange_rate',
                  title: `تغيير سعر صرف (${next.name})`,
                  description: `تم تعديل سعر صرف ${next.name} (${next.code}) من ${prev.rateToYER.toLocaleString()} إلى ${next.rateToYER.toLocaleString()} ر.ي`,
                  severity: 'warning',
                  referenceId: next.code,
                  previousValue: `${prev.rateToYER.toLocaleString()} ر.ي`,
                  newValue: `${next.rateToYER.toLocaleString()} ر.ي`
                });
              });
              showToast('تم تحديث أسعار الصرف بنجاح', 'success');
            }}
            onSelectActiveCurrency={(code) => {
              setActiveCurrency(code);
              storageService.saveActiveCurrency(code);
              syncWorkspaceSettingsToFirestore(centerInfo, code, currencies, opticalCatalog, printerSettings).catch(() => {});
              showToast(`تم تعيين العملة النشطة إلى (${code}) بنجاح`, 'success');
            }}
            onShowToast={showToast}
          />
        </Suspense>
      )}

      {/* Receipt & Payment Vouchers (سند قبض / سند صرف مصنف) Modal */}
      {showReceiptModal && (
        <Suspense fallback={null}>
          <ReceiptVoucherModal
            isOpen={showReceiptModal}
            onClose={() => {
              setShowReceiptModal(false);
              setReceiptModalInitialVoucher(null);
              setReceiptModalInitialType(undefined);
              setReceiptModalInitialChannel(undefined);
            }}
            receipts={isAdmin ? receipts : activeSalesReceipts}
            invoices={isAdmin ? invoices : activeSalesInvoices}
            branches={scopedBranchesForUI}
            cashTills={scopedTillsForUI}
            bankAccounts={scopedBankAccountsForUI}
            currencyConfigs={currencies}
            activeCurrency={activeCurrency}
            center={centerInfo}
            initialVoucher={receiptModalInitialVoucher}
            currentUserRole={effectiveUserRole}
            lockedBranchId={effectiveActiveBranchId}
            expenseCategories={expenseCategories}
            onAddExpenseCategory={handleAddExpenseCategory}
            suppliers={suppliers}
            staff={scopedStaffForUI}
            initialVoucherType={receiptModalInitialType}
            initialChannelType={receiptModalInitialChannel}
            onAddReceipt={handleAddReceipt}
            onNavigateToSettings={
              isAdmin
                ? () => {
                    setShowReceiptModal(false);
                    setReceiptModalInitialVoucher(null);
                    setReceiptModalInitialType(undefined);
                    setReceiptModalInitialChannel(undefined);
                    openTab('settings');
                  }
                : undefined
            }
            onShowToast={showToast}
            preferredCashTillId={authSession.assignedCashTillId}
          />
        </Suspense>
      )}

      {/* Central Google Sheets & Offline-First Sync Queue Modal (Admin only) */}
      {isAdmin && showGoogleSheetsModal && (
        <Suspense fallback={null}>
          <GoogleSheetsSyncModal
            isOpen={showGoogleSheetsModal}
            onClose={() => setShowGoogleSheetsModal(false)}
            invoices={invoices}
            receipts={receipts}
            branches={branches}
            expenses={expenses}
            isOnline={isOnline}
            onShowToast={showToast}
          />
        </Suspense>
      )}

      {/* External Rx Lab Lens Orders Modal (Branch-Isolated for Branch Manager & Full for Admin) */}
      {showLabOrdersModal && (isAdmin || isBranchManager) && (
        <Suspense fallback={null}>
          <ExternalLabOrdersModal
            isOpen={showLabOrdersModal}
            onClose={() => setShowLabOrdersModal(false)}
            orders={isAdmin ? labOrders : activeSalesLabOrders}
            onSaveOrder={handleSaveLabOrder}
            onUpdateStatus={handleUpdateLabOrderStatus}
            exams={isAdmin ? exams : []}
            customers={isAdmin ? customers : activeSalesCustomers}
            centerInfo={centerInfo}
            branches={scopedBranchesForUI}
            activeBranchId={effectiveActiveBranchId}
            currentUserRole={effectiveUserRole}
            currentUserName={authSession.name || (isAdmin ? 'الإدارة العامة' : 'مدير الفرع')}
            suppliers={suppliers}
            customerGroups={customerGroups}
            currencies={currencies}
            activeBranchName={
              effectiveActiveBranchId !== 'all'
                ? branches.find((b) => b.id === effectiveActiveBranchId)?.name || centerInfo.shortName
                : centerInfo.shortName
            }
          />
        </Suspense>
      )}

      {/* Official RBAC Authentication Modal */}
      {showAuthModal && (
        <Suspense fallback={null}>
          <AuthLoginModal
            isOpen={showAuthModal}
            onClose={() => {
              if (!isForcedLoginGate) {
                setShowAuthModal(false);
                clearInviteQueryParams();
              }
            }}
            currentSession={authSession}
            branches={branches}
            staff={staff}
            cashTills={cashTills}
            customerGroups={customerGroups}
            center={centerInfo}
            revocationMessage={sessionRevokedMessage}
            isForcedLogin={isForcedLoginGate}
            invitedStaffMember={invitedStaffMember}
            invitedStaffParamPresent={Boolean(invitedStaffParam || invitedPhoneParam)}
            invitedPhone={invitedPhoneParam}
            onClearInviteParams={clearInviteQueryParams}
            onLoginSuccess={handleLoginSuccess}
            onLogout={handleLogout}
            onShowToast={showToast}
          />
        </Suspense>
      )}

      {/* End-of-Day Reconciliation, Batch Google Sheets Closure & Shift Reset Modal */}
      {showEndOfDayModal && (
        <Suspense fallback={null}>
          <EndOfDayReportModal
            isOpen={showEndOfDayModal}
            onClose={() => setShowEndOfDayModal(false)}
            currentSession={authSession}
            invoices={isAdmin ? invoices : activeSalesInvoices}
            receipts={isAdmin ? receipts : activeSalesReceipts}
            expenses={isAdmin ? expenses : activeSalesExpenses}
            supplyInvoices={isAdmin ? supplyInvoices : activeSalesSupplyInvoices}
            advances={isAdmin ? advances : activeSalesAdvances}
            cashTills={scopedTillsForUI}
            bankAccounts={scopedBankAccountsForUI}
            branches={scopedBranchesForUI}
            staff={isAdmin ? staff : scopedStaffForUI}
            shiftCutoffAt={shiftCutoffAt}
            onShiftClosed={handleShiftClosed}
            onAddBankDeposit={handleAddBankDeposit}
            salesReturns={isAdmin ? salesReturns : activeSalesReturns}
            currencies={currencies}
            onArchiveDocument={handleAddDocumentArchive}
            onShowToast={showToast}
            center={centerInfo}
          />
        </Suspense>
      )}

      {/* Admin-Only Full JSON Backup & Safe Schema-Validated Restore Modal */}
      {isAdmin && showBackupModal && (
        <Suspense fallback={null}>
          <BackupRestoreModal
            isOpen={showBackupModal}
            onClose={() => setShowBackupModal(false)}
            center={centerInfo}
            currentUserRole={currentUserRole}
            onRestoreComplete={handleRestoreFullBackup}
          />
        </Suspense>
      )}

      {/* Document Capture & Visual Archive Modal */}
      {showDocumentArchiveModal && (
        <Suspense fallback={null}>
          <DocumentArchiveModal
            isOpen={showDocumentArchiveModal}
            onClose={() => setShowDocumentArchiveModal(false)}
            documents={scopedDocArchivesForUI}
            branches={scopedBranchesForUI}
            selectedBranchId={effectiveActiveBranchId}
            currentUserRole={effectiveUserRole}
            recordedByName={authSession.name || (isAdmin ? 'المدير العام' : isBranchManager ? 'مدير الفرع' : 'موظف المبيعات')}
            onAddDocument={handleAddDocumentArchive}
            onDeleteDocument={handleDeleteDocumentArchive}
            onShowToast={showToast}
          />
        </Suspense>
      )}

      {/* Internal Staff Chat & Interactive Bot Modal */}
      {showStaffChatModal && (
        <Suspense fallback={null}>
          <StaffChatBotModal
            isOpen={showStaffChatModal}
            onClose={() => setShowStaffChatModal(false)}
            center={centerInfo}
            messages={staffChatMessages}
            onAddMessage={handleAddStaffChatMessage}
            onAddReply={handleAddStaffChatReply}
            authSession={authSession}
            branches={scopedBranchesForUI}
            selectedBranchId={effectiveActiveBranchId}
            invoices={isAdmin ? invoices : activeSalesInvoices}
            expenses={isAdmin ? expenses : activeSalesExpenses}
            cashTills={scopedTillsForUI}
            bankAccounts={isAdmin ? bankAccounts : []}
            products={products}
            opticalCatalog={opticalCatalog}
            labOrders={isAdmin ? labOrders : activeSalesLabOrders}
            tickets={isAdmin ? tickets : []}
            onShowToast={showToast}
          />
        </Suspense>
      )}

      {/* 1-Click Daily Branch Export Hub (Admin only) */}
      {isAdmin && showDailyExportHubModal && (
        <Suspense fallback={null}>
          <DailyExportHubModal
            isOpen={showDailyExportHubModal}
            onClose={() => setShowDailyExportHubModal(false)}
            center={centerInfo}
            branches={branches}
            selectedBranchId={selectedBranchId}
            currentUserRole="admin"
            invoices={invoices}
            receipts={receipts}
            expenses={expenses}
            supplyInvoices={supplyInvoices}
            advances={advances}
            attendance={attendance}
            bankDeposits={bankDeposits}
            eodReports={storageService.getEndOfDayReports()}
            cashTills={cashTills}
            bankAccounts={enrichedBankAccounts}
            alertsSummary={{
              totalAlerts: totalActiveAlertsCount,
              overdueDebts: overdueDebtCount,
              pendingDeposits: unconfirmedDepositsCount,
              overdueLabOrders: overdueLabOrdersCount,
              pendingClaims: pendingClaimsCount
            }}
            cloudSyncState={cloudSyncState}
            onSyncAllToCloud={handleSyncAllToCloud}
            onOpenGoogleSheetsModal={() => setShowGoogleSheetsModal(true)}
            onShowToast={showToast}
          />
        </Suspense>
      )}

      {/* Offline Banner (وضع العمل بدون إنترنت PWA - بعيداً عن أزرار الكاميرا والتحكم) */}
      {!isOnline && (
        <div className="fixed bottom-16 right-3 sm:bottom-4 sm:right-4 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-950/95 border border-amber-500/40 text-amber-200 text-[11px] font-bold shadow-lg backdrop-blur-md">
          <span>📴</span>
          <span>وضع عدم الاتصال — حفظ محلي</span>
          <button
            type="button"
            onClick={handleRetryNetworkConnection}
            className="px-2 py-0.5 rounded-full bg-sky-600/80 hover:bg-sky-500 text-white text-[10px] font-bold transition cursor-pointer active:scale-95"
          >
            🔄 إعادة المحاولة
          </button>
        </div>
      )}

      {/* Toast Notification Banner */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
