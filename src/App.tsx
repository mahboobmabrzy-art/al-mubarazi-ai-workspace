import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, RotateCcw, ChevronDown, Layers, LayoutGrid, Pin } from 'lucide-react';
import { Sidebar } from './components/navigation/Sidebar';
import { AppHeader } from './components/navigation/AppHeader';
import { Toast, ToastData } from './components/ui/Toast';
import { DashboardView } from './components/views/DashboardView';
import { SalesInvoicesView } from './components/views/SalesInvoicesView';
import { CustomersView } from './components/views/CustomersView';
import { SuppliersView } from './components/views/SuppliersView';
import { ExpensesWorkshopView } from './components/views/ExpensesWorkshopView';
import { BranchesBanksView } from './components/views/BranchesBanksView';
import { StaffAttendanceAdvancesView } from './components/views/StaffAttendanceAdvancesView';
import { SettingsRolesView } from './components/views/SettingsRolesView';
import { InsuranceClaimsView } from './components/views/InsuranceClaimsView';
import { AuditControlCenterModal } from './components/modals/AuditControlCenterModal';
import { CurrencyManagerModal } from './components/modals/CurrencyManagerModal';
import { ReceiptVoucherModal } from './components/modals/ReceiptVoucherModal';
import { ThermalReceiptModal } from './components/ThermalReceiptModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { GoogleSheetsSyncModal } from './components/modals/GoogleSheetsSyncModal';
import { ExternalLabOrdersModal } from './components/modals/ExternalLabOrdersModal';
import { AuthLoginModal } from './components/modals/AuthLoginModal';
import { EndOfDayReportModal } from './components/modals/EndOfDayReportModal';
import { StaffChatBotModal } from './components/modals/StaffChatBotModal';
import { DailyExportHubModal } from './components/modals/DailyExportHubModal';
import { storageService } from './services/storageService';
import { syncQueueService } from './services/syncQueueService';
import { securityService } from './services/securityService';
import { hasValidAccessToken, googleSignIn } from './services/googleSheetsService';
import {
  CloudSyncState,
  auth,
  startFirestoreRealtimeSync,
  syncWorkspaceSettingsToFirestore,
  syncTypedDoc,
  syncRelationalDoc,
  deleteCloudDoc,
  syncInvoiceRelationalBatch,
  pushAllLocalSnapshotToFirestore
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
  CustomerGroupItem,
  CustomerItem,
  SupplierItem,
  StaffMember,
  ExpenseItem,
  StaffAttendanceRecord,
  StaffAdvanceRecord,
  BankDepositConfirmation,
  AuditAlert,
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
  StaffChatReply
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
  // Core Entities State from storageService
  const [centerInfo, setCenterInfo] = useState<CenterInfo>(storageService.getCenterInfo());
  const [products, setProducts] = useState<ProductItem[]>(storageService.getProducts());
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(storageService.getInvoices());
  const [exams, setExams] = useState<PatientExamRecord[]>(storageService.getExams());
  const [receipts, setReceipts] = useState<ReceiptVoucher[]>(storageService.getReceipts());
  const [tickets, setTickets] = useState<MaintenanceTicket[]>(storageService.getMaintenance());
  const [branches, setBranches] = useState<BranchItem[]>(storageService.getBranches());
  const [cashTills, setCashTills] = useState<CashTillItem[]>(storageService.getCashTills());
  const [bankAccounts, setBankAccounts] = useState<BankAccountItem[]>(storageService.getBankAccounts());
  const [customerGroups, setCustomerGroups] = useState<CustomerGroupItem[]>(storageService.getCustomerGroups());
  const [customers, setCustomers] = useState<CustomerItem[]>(storageService.getCustomers());
  const [suppliers, setSuppliers] = useState<SupplierItem[]>(storageService.getSuppliers());
  const [staff, setStaff] = useState<StaffMember[]>(storageService.getStaff());
  const [expenses, setExpenses] = useState<ExpenseItem[]>(storageService.getExpenses());
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategoryItem[]>(storageService.getExpenseCategories());
  const [attendance, setAttendance] = useState<StaffAttendanceRecord[]>(storageService.getAttendance());
  const [advances, setAdvances] = useState<StaffAdvanceRecord[]>(storageService.getAdvances());
  const [bankDeposits, setBankDeposits] = useState<BankDepositConfirmation[]>(storageService.getBankDeposits());
  const [auditAlerts, setAuditAlerts] = useState<AuditAlert[]>(storageService.getAuditAlerts());
  const [insuranceCompanies, setInsuranceCompanies] = useState<InsuranceCompanyItem[]>(storageService.getInsuranceCompanies());
  const [insuranceClaims, setInsuranceClaims] = useState<InsuranceClaimRecord[]>(storageService.getInsuranceClaims());
  const [labOrders, setLabOrders] = useState<ExternalLabOrder[]>(storageService.getLabOrders());
  const [supplyInvoices, setSupplyInvoices] = useState<SupplyInvoice[]>(storageService.getSupplyInvoices());
  const [opticalCatalog, setOpticalCatalog] = useState<OpticalCatalogSettings>(storageService.getOpticalCatalog());
  const [printerSettings, setPrinterSettings] = useState<ThermalPrinterConfig>(storageService.getPrinterSettings());

  // Navigation & User Role State
  const [currentTab, setCurrentTab] = useState<AppNavTab>('sales');
  const [currentUserRole, setCurrentUserRole] = useState<UserRole>(storageService.getUserRole());
  const [selectedBranchId, setSelectedBranchId] = useState<string>(storageService.getBranchFilter());
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Notifications
  const [toast, setToast] = useState<ToastData | null>(null);
  const [selectedReceiptInvoice, setSelectedReceiptInvoice] = useState<InvoiceRecord | null>(null);
  const [showPWAInstallModal, setShowPWAInstallModal] = useState(false);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showLabOrdersModal, setShowLabOrdersModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showEndOfDayModal, setShowEndOfDayModal] = useState(false);
  const [showStaffChatModal, setShowStaffChatModal] = useState(false);
  const [showDailyExportHubModal, setShowDailyExportHubModal] = useState(false);
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncState>('local');
  const [staffChatMessages, setStaffChatMessages] = useState<StaffChatMessage[]>(() =>
    storageService.getStaffChatMessages()
  );
  const [authSession, setAuthSession] = useState<AuthUserSession>(() => storageService.getAuthSession());
  const [receiptModalInitialVoucher, setReceiptModalInitialVoucher] = useState<ReceiptVoucher | null>(null);
  const [receiptModalInitialType, setReceiptModalInitialType] = useState<'قبض' | 'صرف' | undefined>(undefined);
  const [receiptModalInitialChannel, setReceiptModalInitialChannel] = useState<'till' | 'bank' | undefined>(undefined);

  // Toast Helper
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({
      id: `toast-${Date.now()}`,
      message,
      type
    });
  };

  // Multi-Currency & Exchange Rates State
  const [currencies, setCurrencies] = useState<CurrencyConfig[]>(storageService.getCurrencySettings());
  const [activeCurrency, setActiveCurrency] = useState<CurrencyCode>(storageService.getActiveCurrency());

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
  const [openTabs, setOpenTabs] = useState<DynamicTabItem[]>(DEFAULT_OPEN_TABS);
  const [showAddTabDropdown, setShowAddTabDropdown] = useState(false);
  const addTabDropdownRef = useRef<HTMLDivElement>(null);

  // Google Sheets & Offline Sync Queue State
  const [showGoogleSheetsModal, setShowGoogleSheetsModal] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(syncQueueService.getPendingCount());

  useEffect(() => {
    const unsub = syncQueueService.subscribe((q) => {
      const pending = q.filter((i) => i.status === 'pending' || i.status === 'failed').length;
      setPendingSyncCount(pending);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    // Initialise dual-tier IndexedDB + LocalStorage sync
    storageService.initDualPersistence();
    if (navigator.onLine && hasValidAccessToken() && syncQueueService.getPendingCount() > 0) {
      syncQueueService.processQueue();
    }
  }, []);

  // Integrated Relational Cloud Firestore Real-time Sync (when Google authenticated)
  useEffect(() => {
    const unsubFirestore = startFirestoreRealtimeSync({
      onSyncStateChange: (st) => setCloudSyncState(st),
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
          setOpticalCatalog(ws.opticalCatalog);
          storageService.saveOpticalCatalog(ws.opticalCatalog);
        }
        if (ws.printerSettings) {
          setPrinterSettings(ws.printerSettings);
          storageService.savePrinterSettings(ws.printerSettings);
        }
      },
      onCollectionUpdate: (colName, items) => {
        if (!Array.isArray(items) || items.length === 0) return;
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
          case 'staff':
            setStaff(items);
            storageService.saveStaff(items);
            break;
          case 'attendance':
            setAttendance(items);
            storageService.saveAttendance(items);
            break;
          case 'advances':
            setAdvances(items);
            storageService.saveAdvances(items);
            break;
          case 'customerGroups':
            setCustomerGroups(items);
            storageService.saveCustomerGroups(items);
            break;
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
        }
      }
    });
    return () => unsubFirestore();
  }, []);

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
        staffChat: staffChatMessages
      });
      setCloudSyncState('synced');
      showToast(`تمت مزامنة ${count} سجل مع قاعدة البيانات المركزية بنجاح ☁️`, 'success');
    } catch (err: any) {
      setCloudSyncState('error');
      showToast(err?.message || 'تعذرت المزامنة السحابية — يرجى التحقق من الاتصال والصلاحيات', 'error');
    }
  };

  // Dynamic Global Brand & Document Title Sync (ينعكس فوراً في التبويب وعند التعديل من الإعدادات)
  useEffect(() => {
    if (typeof document !== 'undefined' && centerInfo?.name) {
      document.title = `${centerInfo.name} - النظام المؤسسي VIP`;
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) {
        ogTitle.setAttribute('content', `${centerInfo.name} - النظام المؤسسي VIP`);
      }
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute(
          'content',
          `النظام المحاسبي المركزي الموحد - ${centerInfo.name} (${centerInfo.address}). هاتف: ${centerInfo.phone}`
        );
      }
    }
  }, [centerInfo]);

  useEffect(() => {
    const handleOnlineEvent = () => {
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

  // Electronic Invoice Link Handler (?invoice=INV-2026-xxx)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const invoiceNum = urlParams.get('invoice');
    if (invoiceNum) {
      const allInvoices = storageService.getInvoices();
      const matched = allInvoices.find(
        (i) => i.invoiceNumber.toLowerCase() === invoiceNum.toLowerCase()
      );
      if (matched) {
        setSelectedReceiptInvoice(matched);
        showToast(`تم فتح الفاتورة الإلكترونية للعميل: ${matched.customerName}`, 'info');
      }
    }
  }, []);

  // Close Tab Mechanism:
  // زر إغلاق مرئي ✕، التحول التلقائي للتبويب النشط المجاور لسهولة وسرعة العمل
  const closeTab = (tabId: TabKey | string) => {
    const tabToClose = openTabs.find((t) => t.id === tabId);
    if (!tabToClose) return;

    const currentIndex = openTabs.findIndex((t) => t.id === tabId);
    const remainingTabs = openTabs.filter((t) => t.id !== tabId);
    setOpenTabs(remainingTabs);

    const isCurrentActive =
      (tabId === 'receipt' && showReceiptModal) ||
      (currentTab === tabId && !showReceiptModal);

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

  // Open or switch to a tab while enforcing clean RBAC isolation without jarring redirect loops
  const openTab = (tabId: TabKey) => {
    if (
      currentUserRole === 'sales' &&
      tabId !== 'receipt' &&
      !securityService.canAccessTab(currentUserRole, tabId)
    ) {
      showToast(
        '🔒 وضع كاشير الفرع مقتصر على المبيعات وسندات القبض — يمكنك تبديل الحساب من أيقونة الحساب بالأعلى',
        'info'
      );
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
      setShowReceiptModal(false);
    }
    setShowAddTabDropdown(false);
  };

  const handleSelectTab = (tab: AppNavTab) => {
    openTab(tab);
  };

  const restoreAllTabs = () => {
    setOpenTabs(DEFAULT_OPEN_TABS);
    openTab('sales');
    setShowAddTabDropdown(false);
    showToast('تمت استعادة كافة التبويبات الأساسية بنجاح', 'success');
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

  // Global Keyboard Shortcuts for Speed and Ease of Use
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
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
      // F4 -> Quick Receipt Voucher
      if (e.key === 'F4') {
        e.preventDefault();
        setShowReceiptModal(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [openTabs, currentUserRole]);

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

  // User Role Switcher - 100% DIRECT, keeps authSession synchronized cleanly across reloads
  const handleRoleChange = (role: UserRole) => {
    if (role === currentUserRole) return;
    const roleName =
      role === 'admin'
        ? 'مدير عام ومحاسب مالي'
        : role === 'branch_manager'
        ? 'مدير فرع'
        : role === 'sales'
        ? 'موظف مبيعات'
        : 'فني ورشة';

    const targetBranch =
      role === 'sales'
        ? (branches.find((b) => b.id === selectedBranchId) || branches[0])
        : undefined;

    const updatedSession: AuthUserSession = {
      ...authSession,
      role,
      branchId: role === 'admin' ? 'all' : (targetBranch?.id || authSession.branchId || branches[0]?.id || 'all'),
      branchName: role === 'admin' ? 'كافة الفروع والإدارات' : (targetBranch?.name || authSession.branchName || 'الفرع النشط'),
      token: authSession.token || `session-${Date.now()}`
    };

    setCurrentUserRole(role);
    storageService.saveUserRole(role);
    setAuthSession(updatedSession);
    storageService.saveAuthSession(updatedSession);

    if (role === 'sales' && targetBranch) {
      setSelectedBranchId(targetBranch.id);
      storageService.saveBranchFilter(targetBranch.id);
      openTabDirectly('sales');
    }
    showToast(`تم التبديل المباشر إلى صلاحية: ${roleName} بنجاح 🔑`, 'success');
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
    showToast('تم قفل الجلسة بنجاح والتحويل إلى وضع المبيعات الآمن 🔒', 'info');
  };

  // Direct Switch to Admin / Supervisor Access from Header
  const handleRequestSupervisor = () => {
    const adminSession: AuthUserSession = {
      ...authSession,
      role: 'admin',
      branchId: 'all',
      branchName: 'كافة الفروع والإدارات',
      token: authSession.token || `master-token-${Date.now()}`
    };
    setAuthSession(adminSession);
    storageService.saveAuthSession(adminSession);
    setCurrentUserRole('admin');
    storageService.saveUserRole('admin');
    showToast('تم التحويل المباشر إلى صلاحية المدير العام والمحاسب المالي بنجاح 🔑', 'success');
  };

  // Official RBAC Authentication Handlers
  const handleLoginSuccess = (session: AuthUserSession) => {
    setAuthSession(session);
    storageService.saveAuthSession(session);
    setCurrentUserRole(session.role);
    storageService.saveUserRole(session.role);
    if (session.role === 'sales') {
      setSelectedBranchId(session.branchId);
      storageService.saveBranchFilter(session.branchId);
      openTabDirectly('sales');
    } else if (session.role === 'admin') {
      setSelectedBranchId('all');
      storageService.saveBranchFilter('all');
    }
    showToast(`مرحباً بك: ${session.name} [${session.role === 'admin' ? 'صلاحيات كاملة' : 'كاشير فرع'}]`, 'success');
  };

  const handleLogout = () => {
    const primaryBranch = branches[0];
    const defaultSalesSession: AuthUserSession = {
      email: 'cashier@center.local',
      name: primaryBranch ? `كاشير ${primaryBranch.name}` : 'كاشير الفرع',
      role: 'sales',
      branchId: primaryBranch?.id || 'all',
      branchName: primaryBranch?.name || 'الفرع الرئيسي',
      token: `sales-session-${Date.now()}`,
      loginTime: new Date().toISOString()
    };
    setAuthSession(defaultSalesSession);
    storageService.saveAuthSession(defaultSalesSession);
    setCurrentUserRole('sales');
    storageService.saveUserRole('sales');
    setSelectedBranchId(defaultSalesSession.branchId);
    storageService.saveBranchFilter(defaultSalesSession.branchId);
    openTabDirectly('sales');
    showToast('تم تسجيل الخروج وتأمين الجلسة على وضع الكاشير الخاص بالفرع', 'info');
  };

  // Branch Filter Change
  const handleBranchFilterChange = (branchId: string) => {
    // If cashier is logged in, keep locked to their branch
    if (currentUserRole === 'sales' || authSession.role === 'sales') {
      const targetId = authSession.branchId || branches[0]?.id || 'all';
      setSelectedBranchId(targetId);
      storageService.saveBranchFilter(targetId);
      return;
    }
    setSelectedBranchId(branchId);
    storageService.saveBranchFilter(branchId);
  };

  // Multi-currency Till & Bank balance adjuster helper
  const applyAccountDeltaYER = <T extends {
    currentBalanceYER: number;
    currency?: 'YER' | 'SAR' | 'USD';
    currentBalanceInCurrency?: number;
    currencyBalances?: Partial<Record<'YER' | 'SAR' | 'USD', number>>;
  }>(
    account: T,
    deltaYER: number,
    clampZero = false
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

    return {
      ...account,
      currentBalanceYER: nextYER,
      currentBalanceInCurrency: nextInCur,
      ...(nextCurrencyBalances ? { currencyBalances: nextCurrencyBalances } : {})
    };
  };

  // Invoices Handlers with Automatic Till & Bank Balance Accuracy
  const handleAddInvoice = (newInv: InvoiceRecord) => {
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
            updatedBankItem = applyAccountDeltaYER(b, newInv.paidYER);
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
      const newVoucher: ReceiptVoucher = {
        id: `rec-${Date.now()}`,
        voucherNumber: `RCV-2026-${Math.floor(100 + Math.random() * 900)}`,
        date: new Date().toISOString().slice(0, 10),
        type: 'قبض',
        partyName: newInv.customerName,
        amountYER: newInv.paidYER,
        category: newInv.isAudiologyOrder ? 'مبيعات سماعات' : 'مبيعات نظارات',
        referenceInvoiceId: newInv.invoiceNumber,
        branchName: newInv.branchName,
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
  };

  const handleAddReceipt = (newVoucher: ReceiptVoucher) => {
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
        const nextBank = applyAccountDeltaYER(matchedBank, multiplier * newVoucher.amountYER, true);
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
        const newExp: ExpenseItem = {
          id: `exp-vch-${Date.now()}`,
          date: newVoucher.date || new Date().toISOString().slice(0, 10),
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
          nextBank = applyAccountDeltaYER(b, payAmt);
          return nextBank;
        }
        return b;
      });
      setBankAccounts(updatedBanks);
      storageService.saveBankAccounts(updatedBanks);
      if (nextBank) syncTypedDoc('bankAccounts', nextBank).catch(() => {});
    }

    // 3. Issue formal Receipt Voucher explicitly citing the original invoice number
    const newVoucher: ReceiptVoucher = {
      id: `rcv-${Date.now()}`,
      voucherNumber: `RCV-2026-${Math.floor(100 + Math.random() * 900)}`,
      date: new Date().toISOString().slice(0, 10),
      type: 'قبض',
      partyName: target.customerName,
      amountYER: payAmt,
      category: target.isAudiologyOrder ? 'مبيعات سماعات' : 'مبيعات نظارات',
      referenceInvoiceId: target.invoiceNumber, // Explicit original invoice reference
      branchName: target.branchName,
      channelDestination: channelType === 'صندوق_كاش'
        ? (cashTills.find((t) => t.id === tillId)?.name || 'صندوق نقدي')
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
    const updated = [claim, ...insuranceClaims];
    setInsuranceClaims(updated);
    storageService.saveInsuranceClaims(updated);
    syncRelationalDoc('insuranceClaims', claim).catch(() => {});
    showToast(`تم تسجيل مطالبة التأمين ${claim.claimNumber} بنجاح`, 'success');
  };

  const handleUpdateInsuranceClaim = (claim: InsuranceClaimRecord) => {
    const updated = insuranceClaims.map((c) => (c.id === claim.id ? claim : c));
    setInsuranceClaims(updated);
    storageService.saveInsuranceClaims(updated);
    syncRelationalDoc('insuranceClaims', claim).catch(() => {});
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
    const updated = [...insuranceCompanies, company];
    setInsuranceCompanies(updated);
    storageService.saveInsuranceCompanies(updated);
    syncRelationalDoc('insuranceCompanies', company).catch(() => {});
    showToast(`تمت إضافة شركة التأمين (${company.name}) للدليل`, 'success');
  };

  const handleUpdateInsuranceCompany = (company: InsuranceCompanyItem) => {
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

    const updated = invoices.filter((i) => i.id !== id);
    setInvoices(updated);
    storageService.saveInvoices(updated);
    deleteCloudDoc('invoices', id).catch(() => {});

    // Record security audit alert for financial transparency & integrity (الأمانة)
    const alert = securityService.createSecurityAuditAlert(
      `حذف فاتورة مبيعات (${target.invoiceNumber})`,
      `قام المستخدم (${currentUserRole === 'admin' ? 'المدير العام/المحاسب' : currentUserRole}) بحذف الفاتورة رقم ${target.invoiceNumber} للعميل ${target.customerName} بقيمة إجمالية ${target.totalYER.toLocaleString()} ر.ي`,
      'critical',
      target.invoiceNumber
    );
    const updatedAlerts = [alert, ...auditAlerts];
    setAuditAlerts(updatedAlerts);
    storageService.saveAuditAlerts(updatedAlerts);
    syncRelationalDoc('auditAlerts', alert).catch(() => {});

    showToast(`تم حذف الفاتورة ${target.invoiceNumber} وتوثيق العملية في سجل الرقابة والتدقيق`, 'info');
  };

  const handleUpdateInvoiceStatus = (id: string, status: InvoiceRecord['status']) => {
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
  };

  // Customers Handlers
  const handleAddCustomer = (newCust: CustomerItem) => {
    const updated = [newCust, ...customers];
    setCustomers(updated);
    storageService.saveCustomers(updated);
    syncRelationalDoc('customers', newCust).catch(() => {});
  };

  // Exams Handlers
  const handleAddExam = (newExam: PatientExamRecord) => {
    const updated = [newExam, ...exams];
    setExams(updated);
    storageService.saveExams(updated);
    syncRelationalDoc('exams', newExam).catch(() => {});
  };

  // Suppliers Handlers
  const handleAddSupplier = (newSup: SupplierItem) => {
    const updated = [newSup, ...suppliers];
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
    syncRelationalDoc('suppliers', newSup).catch(() => {});
  };

  const handleUpdateSupplier = (updatedSup: SupplierItem) => {
    const updated = suppliers.map((s) => (s.id === updatedSup.id ? updatedSup : s));
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
    syncRelationalDoc('suppliers', updatedSup).catch(() => {});
    showToast(`تم تحديث بيانات المورد (${updatedSup.name}) في كافة القوائم`, 'success');
  };

  const handleDeleteSupplier = (id: string) => {
    const updated = suppliers.filter((s) => s.id !== id);
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
    deleteCloudDoc('suppliers', id).catch(() => {});
  };

  const handleRecordSupplierPayment = (id: string, amount: number) => {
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
    const updated = [invoice, ...supplyInvoices];
    setSupplyInvoices(updated);
    storageService.saveSupplyInvoices(updated);
    syncRelationalDoc('supplyInvoices', invoice).catch(() => {});
  };

  // External Rx Lab Orders Handlers
  const handleSaveLabOrder = (newOrder: ExternalLabOrder) => {
    const updated = [newOrder, ...labOrders];
    setLabOrders(updated);
    storageService.saveLabOrders(updated);
    syncRelationalDoc('labOrders', newOrder).catch(() => {});
    showToast(`تم إصدار أمر تشغيل المعمل ${newOrder.orderNumber} للعميل ${newOrder.patientName} بنجاح`, 'success');
  };

  const handleUpdateLabOrderStatus = (orderId: string, newStatus: LabOrderStatus) => {
    let updatedOrder: ExternalLabOrder | undefined;
    const updated = labOrders.map((o) => {
      if (o.id === orderId) {
        updatedOrder = { ...o, status: newStatus };
        return updatedOrder;
      }
      return o;
    });
    setLabOrders(updated);
    storageService.saveLabOrders(updated);
    if (updatedOrder) syncRelationalDoc('labOrders', updatedOrder).catch(() => {});
    showToast(`تم تحديث حالة طلبية المعمل إلى: ${newStatus}`, 'info');
  };

  // Maintenance Handlers
  const handleAddMaintenance = (newTicket: MaintenanceTicket) => {
    const updated = [newTicket, ...tickets];
    setTickets(updated);
    storageService.saveMaintenance(updated);
    syncRelationalDoc('maintenance', newTicket).catch(() => {});
  };

  const handleDeleteMaintenance = (id: string) => {
    const updated = tickets.filter((t) => t.id !== id);
    setTickets(updated);
    storageService.saveMaintenance(updated);
    deleteCloudDoc('maintenance', id).catch(() => {});
  };

  const handleUpdateMaintenanceStatus = (id: string, status: MaintenanceTicket['status']) => {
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
    const updated = [newExp, ...expenses];
    setExpenses(updated);
    storageService.saveExpenses(updated);
    syncQueueService.enqueue('expense', 'create', newExp);
    syncTypedDoc('expenses', newExp).catch(() => {});
  };

  const handleDeleteExpense = (id: string) => {
    const updated = expenses.filter((e) => e.id !== id);
    setExpenses(updated);
    storageService.saveExpenses(updated);
    syncQueueService.enqueue('expense', 'delete', { id });
    deleteCloudDoc('expenses', id).catch(() => {});
  };

  // Branches Handlers
  const handleAddBranch = (newBranch: BranchItem) => {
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
    const updated = branches.map((b) => (b.id === updatedB.id ? updatedB : b));
    setBranches(updated);
    storageService.saveBranches(updated);
    syncQueueService.enqueue('branch', 'update', updatedB);
    syncTypedDoc('branches', updatedB).catch(() => {});
  };

  const handleDeleteBranch = (id: string) => {
    const target = branches.find((b) => b.id === id);
    const updated = branches.filter((b) => b.id !== id);
    setBranches(updated);
    storageService.saveBranches(updated);
    syncQueueService.enqueue('branch', 'delete', { id });
    deleteCloudDoc('branches', id).catch(() => {});
    if (selectedBranchId === id) {
      setSelectedBranchId('all');
      storageService.saveBranchFilter('all');
    }
    showToast(`تم حذف الفرع (${target?.name || ''}) وتحديث جميع القوائم المنسدلة فوراً`, 'info');
  };

  // Cash Tills Handlers
  const handleAddCashTill = (newTill: CashTillItem) => {
    const updated = [...cashTills, newTill];
    setCashTills(updated);
    storageService.saveCashTills(updated);
    syncTypedDoc('cashTills', newTill).catch(() => {});
    showToast(`تمت إضافة الصندوق (${newTill.name}) وتحديث القوائم المنسدلة`, 'success');
  };

  const handleUpdateCashTill = (updatedT: CashTillItem) => {
    const updated = cashTills.map((t) => (t.id === updatedT.id ? updatedT : t));
    setCashTills(updated);
    storageService.saveCashTills(updated);
    syncTypedDoc('cashTills', updatedT).catch(() => {});
    showToast(`تم تحديث بيانات الصندوق (${updatedT.name}) بنجاح`, 'success');
  };

  const handleDeleteCashTill = (id: string) => {
    const target = cashTills.find((t) => t.id === id);
    const updated = cashTills.filter((t) => t.id !== id);
    setCashTills(updated);
    storageService.saveCashTills(updated);
    deleteCloudDoc('cashTills', id).catch(() => {});
    showToast(`تم حذف الصندوق (${target?.name || ''}) وإزالته من القوائم المنسدلة`, 'info');
  };

  // Bank Accounts Handlers
  const handleAddBankAccount = (newAcc: BankAccountItem) => {
    const updated = [...bankAccounts, newAcc];
    setBankAccounts(updated);
    storageService.saveBankAccounts(updated);
    syncTypedDoc('bankAccounts', newAcc).catch(() => {});
    showToast(`تمت إضافة الحساب المصرفي (${newAcc.bankName}) بنجاح`, 'success');
  };

  const handleUpdateBankAccount = (updatedAcc: BankAccountItem) => {
    const updated = bankAccounts.map((a) => (a.id === updatedAcc.id ? updatedAcc : a));
    setBankAccounts(updated);
    storageService.saveBankAccounts(updated);
    syncTypedDoc('bankAccounts', updatedAcc).catch(() => {});
    showToast(`تم تحديث بيانات الحساب المصرفي (${updatedAcc.bankName}) بنجاح`, 'success');
  };

  const handleDeleteBankAccount = (id: string) => {
    const target = bankAccounts.find((b) => b.id === id);
    const updated = bankAccounts.filter((b) => b.id !== id);
    setBankAccounts(updated);
    storageService.saveBankAccounts(updated);
    deleteCloudDoc('bankAccounts', id).catch(() => {});
    showToast(`تم حذف الحساب المصرفي (${target?.bankName || ''}) وإزالته من القوائم المنسدلة`, 'info');
  };

  // Products Handlers (لإدارة وتعديل وحذف الأصناف في القوائم المنسدلة)
  const handleAddProduct = (newProd: ProductItem) => {
    const updated = [...products, newProd];
    setProducts(updated);
    storageService.saveProducts(updated);
    syncRelationalDoc('products', newProd).catch(() => {});
    showToast(`تمت إضافة الصنف (${newProd.name}) إلى قائمة الأصناف بنجاح`, 'success');
  };

  const handleUpdateProduct = (updatedProd: ProductItem) => {
    const updated = products.map((p) => (p.id === updatedProd.id ? updatedProd : p));
    setProducts(updated);
    storageService.saveProducts(updated);
    syncRelationalDoc('products', updatedProd).catch(() => {});
    showToast(`تم تحديث بيانات الصنف (${updatedProd.name}) في كافة القوائم`, 'success');
  };

  const handleDeleteProduct = (id: string) => {
    const target = products.find((p) => p.id === id);
    const updated = products.filter((p) => p.id !== id);
    setProducts(updated);
    storageService.saveProducts(updated);
    deleteCloudDoc('products', id).catch(() => {});
    showToast(`تم حذف الصنف (${target?.name || ''}) وإزالته من القوائم المنسدلة`, 'info');
  };

  // Customer Groups Handlers
  const handleAddCustomerGroup = (newGrp: CustomerGroupItem) => {
    const updated = [...customerGroups, newGrp];
    setCustomerGroups(updated);
    storageService.saveCustomerGroups(updated);
    syncRelationalDoc('customerGroups', newGrp).catch(() => {});
    showToast(`تمت إضافة تصنيف العملاء (${newGrp.name}) وتحديث القوائم المنسدلة فوراً`, 'success');
  };

  const handleUpdateCustomerGroup = (updatedGrp: CustomerGroupItem) => {
    const updated = customerGroups.map((g) => (g.id === updatedGrp.id ? updatedGrp : g));
    setCustomerGroups(updated);
    storageService.saveCustomerGroups(updated);
    syncRelationalDoc('customerGroups', updatedGrp).catch(() => {});
    showToast(`تم تحديث تصنيف العملاء (${updatedGrp.name}) في جميع شاشات النظام`, 'success');
  };

  const handleDeleteCustomerGroup = (id: string) => {
    const target = customerGroups.find((g) => g.id === id);
    const updated = customerGroups.filter((g) => g.id !== id);
    setCustomerGroups(updated);
    storageService.saveCustomerGroups(updated);
    deleteCloudDoc('customerGroups', id).catch(() => {});
    showToast(`تم حذف تصنيف العملاء (${target?.name || ''}) وإزالته من كافة القوائم المنسدلة`, 'info');
  };

  // Expense Categories Handlers (ديناميكية ومرنة بالكامل)
  const handleAddExpenseCategory = (cat: ExpenseCategoryItem) => {
    const updated = [...expenseCategories, cat];
    setExpenseCategories(updated);
    storageService.saveExpenseCategories(updated);
    syncRelationalDoc('expenseCategories', cat).catch(() => {});
    showToast(`تمت إضافة تصنيف المصروفات (${cat.name}) وتحديث القوائم المنسدلة فوراً`, 'success');
  };

  const handleUpdateExpenseCategory = (updatedCat: ExpenseCategoryItem) => {
    const updated = expenseCategories.map((c) => (c.id === updatedCat.id ? updatedCat : c));
    setExpenseCategories(updated);
    storageService.saveExpenseCategories(updated);
    syncRelationalDoc('expenseCategories', updatedCat).catch(() => {});
    showToast(`تم تحديث تصنيف المصروفات (${updatedCat.name}) بنجاح`, 'success');
  };

  const handleDeleteExpenseCategory = (id: string) => {
    const target = expenseCategories.find((c) => c.id === id);
    const updated = expenseCategories.filter((c) => c.id !== id);
    setExpenseCategories(updated);
    storageService.saveExpenseCategories(updated);
    deleteCloudDoc('expenseCategories', id).catch(() => {});
    showToast(`تم حذف تصنيف المصروفات (${target?.name || ''}) وإزالته من القوائم`, 'info');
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
    showToast(`تم بنجاح تطهير وإعادة ضبط كافة القوائم المنسدلة وفق هوية ${centerInfo.name}`, 'success');
  };

  // Optical Catalog & Local Thermal Printer Settings Handlers
  const handleUpdateOpticalCatalog = (nextCatalog: OpticalCatalogSettings) => {
    setOpticalCatalog(nextCatalog);
    storageService.saveOpticalCatalog(nextCatalog);
    syncWorkspaceSettingsToFirestore(centerInfo, activeCurrency, currencies, nextCatalog, printerSettings).catch(() => {});
    showToast('تم تحديث قوائم الأصناف والأنواع والألوان في كافة شاشات المبيعات فوراً', 'success');
  };

  const handleUpdatePrinterSettings = (nextPrinter: ThermalPrinterConfig) => {
    setPrinterSettings(nextPrinter);
    storageService.savePrinterSettings(nextPrinter);
    syncWorkspaceSettingsToFirestore(centerInfo, activeCurrency, currencies, opticalCatalog, nextPrinter).catch(() => {});
    showToast('تم حفظ إعدادات طابعة الكاشير الحرارية محلياً للعمل أوفلاين بدون إنترنت', 'success');
  };

  // Staff Handlers
  const handleAddStaff = (newStaff: StaffMember) => {
    const updated = [...staff, newStaff];
    setStaff(updated);
    storageService.saveStaff(updated);
    syncRelationalDoc('staff', newStaff).catch(() => {});
  };

  const handleUpdateStaff = (updatedStaff: StaffMember) => {
    const updated = staff.map((s) => (s.id === updatedStaff.id ? updatedStaff : s));
    setStaff(updated);
    storageService.saveStaff(updated);
    syncRelationalDoc('staff', updatedStaff).catch(() => {});
  };

  const handleDeleteStaff = (id: string) => {
    const target = staff.find((s) => s.id === id);
    const updated = staff.filter((s) => s.id !== id);
    setStaff(updated);
    storageService.saveStaff(updated);
    deleteCloudDoc('staff', id).catch(() => {});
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

  // Bank Deposits Handlers
  const handleAddBankDeposit = (dep: BankDepositConfirmation) => {
    const updated = [dep, ...bankDeposits];
    setBankDeposits(updated);
    storageService.saveBankDeposits(updated);
    syncRelationalDoc('bankDeposits', dep).catch(() => {});
  };

  const handleConfirmDeposit = (id: string) => {
    const target = bankDeposits.find((d) => d.id === id);
    if (!target) return;

    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    let updatedDepItem: BankDepositConfirmation | undefined;
    const updatedDeposits = bankDeposits.map((d) => {
      if (d.id === id) {
        updatedDepItem = {
          ...d,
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

    // Resolve associated unconfirmed bank transfer alert if exists
    const updatedAlerts = auditAlerts.map((a) =>
      a.referenceId === target.referenceNumber ? { ...a, isResolved: true } : a
    );
    setAuditAlerts(updatedAlerts);
    storageService.saveAuditAlerts(updatedAlerts);
    updatedAlerts
      .filter((a) => a.referenceId === target.referenceNumber)
      .forEach((a) => syncRelationalDoc('auditAlerts', a).catch(() => {}));

    showToast(`تم تأكيد ومطابقة الإيداع المصرفي بمبلغ ${target.amountYER.toLocaleString()} ر.ي`, 'success');
  };

  // Audit Alerts Handlers
  const handleResolveAlert = (id: string) => {
    let resolvedAlert: AuditAlert | undefined;
    const updated = auditAlerts.map((a) => {
      if (a.id === id) {
        resolvedAlert = { ...a, isResolved: true };
        return resolvedAlert;
      }
      return a;
    });
    setAuditAlerts(updated);
    storageService.saveAuditAlerts(updated);
    if (resolvedAlert) syncRelationalDoc('auditAlerts', resolvedAlert).catch(() => {});
    showToast('تمت تسوية التنبيه الرقابي بنجاح', 'info');
  };

  const handleTriggerAuditAlert = (alert: AuditAlert) => {
    const updated = [alert, ...auditAlerts];
    setAuditAlerts(updated);
    storageService.saveAuditAlerts(updated);
    syncRelationalDoc('auditAlerts', alert).catch(() => {});
  };

  const handleRegisterTillVariance = (tillName: string, expected: number, actual: number, note: string) => {
    const diff = actual - expected;
    const alert: AuditAlert = {
      id: `alert-${Date.now()}`,
      type: 'till_variance',
      title: `فارق صندوق نقدي: ${tillName}`,
      description: `تم رصد ${diff < 0 ? 'عجز' : 'فائض'} في جرد الصندوق بمقدار ${Math.abs(diff).toLocaleString()} ر.ي (الرصيد الدفتري: ${expected.toLocaleString()} ر.ي - الفعلي: ${actual.toLocaleString()} ر.ي). ${note}`,
      severity: diff < 0 ? 'critical' : 'warning',
      date: new Date().toISOString().slice(0, 10),
      isResolved: false
    };
    handleTriggerAuditAlert(alert);
  };

  const handleUpdateCenterInfo = (info: CenterInfo) => {
    setCenterInfo(info);
    storageService.saveCenterInfo(info);
    syncWorkspaceSettingsToFirestore(info, activeCurrency, currencies, opticalCatalog, printerSettings).catch(() => {});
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
    setCurrentUserRole('admin');
    setSelectedBranchId('all');
    showToast('تمت استعادة إعدادات وبيانات المركز الافتراضية بنجاح', 'info');
  };

  // Dynamic Primary Action (no duplicate Supplier/Branch Add triggers outside Settings)
  const getPrimaryActionConfig = () => {
    switch (currentTab) {
      case 'dashboard':
      case 'sales':
        return {
          label: 'فاتورة جديدة',
          handler: () => setCurrentTab('sales')
        };
      case 'customers':
        return {
          label: 'عميل جديد',
          handler: () => setCurrentTab('customers')
        };
      case 'expenses':
        return {
          label: 'صيانة / مصروف',
          handler: () => setCurrentTab('expenses')
        };
      case 'staff':
        return {
          label: 'سلفة / مسحوب',
          handler: () => setCurrentTab('staff')
        };
      default:
        return undefined;
    }
  };

  // Horizontal Swipe Navigation across the 5 core tabs (matching exact Header order)
  const CORE_SWIPE_TABS: AppNavTab[] = ['sales', 'expenses', 'suppliers', 'dashboard', 'settings'];
  const touchSwipeRef = useRef<{ x: number; y: number; time: number; blocked: boolean } | null>(null);

  const handleViewportTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1) return;
    const anyModalOpen =
      showAuditModal ||
      showCurrencyModal ||
      showReceiptModal ||
      !!selectedReceiptInvoice ||
      showPWAInstallModal ||
      showGoogleSheetsModal ||
      showLabOrdersModal ||
      showAuthModal ||
      showEndOfDayModal ||
      showStaffChatModal ||
      showDailyExportHubModal;

    const target = e.target as HTMLElement | null;
    const isInteractiveZone = Boolean(
      target?.closest('.horizontal-scroll-bar, .overflow-x-auto, input, textarea, select, [data-no-swipe="true"]')
    );

    touchSwipeRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now(),
      blocked: anyModalOpen || isInteractiveZone
    };
  };

  const handleViewportTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchSwipeRef.current;
    touchSwipeRef.current = null;
    if (!start || start.blocked || e.changedTouches.length === 0) return;

    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    const elapsed = Date.now() - start.time;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    const isResponsiveFlick = elapsed < 360 && absDx >= 32 && absDx > absDy * 1.1;
    const isClearSwipe = absDx >= 45 && absDx > absDy * 1.25;
    if (!isResponsiveFlick && !isClearSwipe) return;

    const idx = CORE_SWIPE_TABS.indexOf(currentTab);
    if (idx === -1) return;

    // In RTL: right-to-left (dx < 0) advances to next tab; left-to-right (dx > 0) returns to previous tab
    const nextIdx = dx < 0 ? idx + 1 : idx - 1;
    if (nextIdx >= 0 && nextIdx < CORE_SWIPE_TABS.length) {
      openTab(CORE_SWIPE_TABS[nextIdx]);
    }
  };

  const handleViewportTouchCancel = () => {
    touchSwipeRef.current = null;
  };

  const primaryAction = getPrimaryActionConfig();

  // Compute live active alerts count across the whole system
  const todayStr = new Date().toISOString().slice(0, 10);
  const overdueDebtCount = invoices.filter(
    (i) => i.remainingYER > 0 && i.paymentTerm !== 'نقداً' && i.dueDate && i.dueDate <= todayStr
  ).length;
  const unconfirmedDepositsCount = bankDeposits.filter((d) => d.status === 'بانتظار التأكيد').length;
  const unresolvedAlertsCount = auditAlerts.filter((a) => !a.isResolved).length;
  const overdueLabOrdersCount = labOrders.filter(
    (o) => o.status !== 'تم التسليم للعميل' && o.expectedDeliveryDate < todayStr
  ).length;
  const dueTodayLabOrdersCount = labOrders.filter(
    (o) => o.status !== 'تم التسليم للعميل' && o.expectedDeliveryDate === todayStr
  ).length;
  const pendingClaimsCount = insuranceClaims.filter(
    (c) => c.claimStatus === 'جديدة - بانتظار الرفع'
  ).length;
  const totalActiveAlertsCount =
    overdueDebtCount +
    unconfirmedDepositsCount +
    unresolvedAlertsCount +
    overdueLabOrdersCount +
    dueTodayLabOrdersCount +
    pendingClaimsCount;
  const closedTabs = ALL_SYSTEM_TABS.filter((t) => !openTabs.some((ot) => ot.id === t.id));

  return (
    <div className="min-h-full bg-slate-950 text-slate-100 flex flex-row w-full font-sans antialiased text-right touch-pan-y" dir="rtl">
      {/* 1. Collapsible Responsive Sidebar */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        currentUserRole={currentUserRole}
        onChangeUserRole={handleRoleChange}
        center={centerInfo}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileDrawerOpen}
        onCloseMobile={() => setIsMobileDrawerOpen(false)}
        alertsCount={totalActiveAlertsCount}
        onOpenAuditModal={() => setShowAuditModal(true)}
        authSession={authSession}
        onOpenAuthModal={() => setShowAuthModal(true)}
      />

      {/* 2. Main Viewport Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-clip h-auto">
        {/* Top Header Bar */}
        <AppHeader
          currentTab={currentTab}
          center={centerInfo}
          branches={branches}
          selectedBranchId={selectedBranchId}
          onSelectBranch={handleBranchFilterChange}
          currentUserRole={currentUserRole}
          isOnline={isOnline}
          isInstallable={isInstallable}
          isInstalled={isInstalled}
          cloudSyncState={cloudSyncState}
          onOpenPWAInstall={() => setShowPWAInstallModal(true)}
          onOpenMobileMenu={() => setIsMobileDrawerOpen(true)}
          onPrimaryAction={primaryAction?.handler}
          primaryActionLabel={primaryAction?.label}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="بحث في الفواتير والعملاء والمرضى..."
          alertsCount={totalActiveAlertsCount}
          onOpenAuditModal={() => setShowAuditModal(true)}
          activeCurrency={activeCurrency}
          onOpenCurrencyModal={() => setShowCurrencyModal(true)}
          pendingSyncCount={pendingSyncCount}
          onOpenGoogleSheetsModal={() => setShowGoogleSheetsModal(true)}
          onOpenDailyExportHub={() => setShowDailyExportHubModal(true)}
          labOrdersOverdueCount={overdueLabOrdersCount}
          onOpenLabOrdersModal={() => setShowLabOrdersModal(true)}
          onQuickLock={handleQuickLockSession}
          onRequestSupervisor={handleRequestSupervisor}
          authSession={authSession}
          onOpenAuthModal={() => setShowAuthModal(true)}
          onOpenEndOfDayModal={() => setShowEndOfDayModal(true)}
          onOpenStaffChat={() => setShowStaffChatModal(true)}
          staffChatCount={staffChatMessages.length}
          onSelectTab={(tab) => openTab(tab)}
          isReceiptModalOpen={showReceiptModal}
          onOpenBankVoucher={() => {
            setReceiptModalInitialVoucher(null);
            setReceiptModalInitialType('صرف');
            setReceiptModalInitialChannel('bank');
            setShowReceiptModal(true);
          }}
        />

        {/* View Content Viewport with Clean Bottom Padding and Responsive Horizontal Swipe Navigation */}
        <main
          onTouchStart={handleViewportTouchStart}
          onTouchEnd={handleViewportTouchEnd}
          onTouchCancel={handleViewportTouchCancel}
          className="flex-1 p-3 sm:p-6 max-w-7xl mx-auto w-full space-y-4 pb-24 touch-pan-y"
          style={{ paddingBottom: '96px', touchAction: 'pan-y pinch-zoom' }}
        >
          {currentUserRole === 'sales' && (
            <div className="bg-slate-900/95 border border-amber-500/25 rounded-2xl px-3 py-2 shadow-md flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                <span>👤</span>
                <span>وضع كاشير الفرع ({authSession.branchName}) — مقتصر على المبيعات وسندات القبض</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowReceiptModal(true)}
                  className="px-2.5 py-1 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/30 font-bold cursor-pointer active:scale-95"
                >
                  💵 سند قبض للفرع
                </button>
                <button
                  type="button"
                  onClick={() => setShowEndOfDayModal(true)}
                  className="px-2.5 py-1 rounded-xl bg-amber-600/25 hover:bg-amber-600/40 text-amber-200 border border-amber-500/30 font-bold cursor-pointer active:scale-95"
                >
                  🌙 إغلاق الدوام
                </button>
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="px-2.5 py-1 rounded-xl bg-sky-600/25 hover:bg-sky-600/40 text-sky-200 border border-sky-500/30 font-bold cursor-pointer active:scale-95"
                >
                  🔐 تبديل الحساب
                </button>
              </div>
            </div>
          )}

          {/* Compact Centralized Notifications Strip (مختصر، وتنظيمها الكامل في لوحة التحكم) */}
          {totalActiveAlertsCount > 0 && currentTab !== 'dashboard' && (
            <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl px-3 py-2 shadow-lg flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => openTab('dashboard')}
                className="flex items-center gap-2 text-amber-200 font-bold hover:text-white transition cursor-pointer active:scale-95"
              >
                <span className="animate-pulse">🔔</span>
                <span>لديك {totalActiveAlertsCount} إشعارات منظمة في لوحة التحكم</span>
                <span className="text-[11px] text-sky-300 underline">عرض وتنظيم الإشعارات 📊</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAuditModal(true)}
                className="py-1 px-3 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-white rounded-xl font-bold whitespace-nowrap flex items-center gap-1 transition cursor-pointer active:scale-95 shadow text-xs"
              >
                <span>مركز المتابعة والتسوية ←</span>
              </button>
            </div>
          )}

          {/* Active Content Container */}
          <div id={`content-${currentTab}`} className="tab-content w-full">

          {currentTab === 'dashboard' && (
            <DashboardView
              center={centerInfo}
              invoices={invoices}
              expenses={expenses}
              receipts={receipts}
              exams={exams}
              tickets={tickets}
              cashTills={cashTills}
              bankAccounts={bankAccounts}
              branches={branches}
              customerGroups={customerGroups}
              staff={staff}
              labOrders={labOrders}
              insuranceClaims={insuranceClaims}
              auditAlerts={auditAlerts}
              bankDeposits={bankDeposits}
              advances={advances}
              selectedBranchId={selectedBranchId}
              onNavigateTab={setCurrentTab}
              onOpenNewInvoice={() => setCurrentTab('sales')}
              onOpenNewCustomer={() => setCurrentTab('customers')}
              onOpenAuditModal={() => setShowAuditModal(true)}
              onOpenEndOfDayModal={() => setShowEndOfDayModal(true)}
              onOpenStaffChat={() => setShowStaffChatModal(true)}
              onOpenLabOrdersModal={() => setShowLabOrdersModal(true)}
              onOpenDailyExportHub={() => setShowDailyExportHubModal(true)}
              onResolveAlert={handleResolveAlert}
              onConfirmDeposit={handleConfirmDeposit}
              onShowToast={showToast}
              currentUserRole={currentUserRole}
            />
          )}

          {currentTab === 'sales' && (
            <SalesInvoicesView
              invoices={invoices}
              expenses={expenses}
              products={products}
              branches={branches}
              cashTills={cashTills}
              bankAccounts={bankAccounts}
              customerGroups={customerGroups}
              staff={staff}
              selectedBranchId={selectedBranchId}
              center={centerInfo}
              currentUserRole={currentUserRole}
              currencyConfigs={currencies}
              activeCurrency={activeCurrency}
              onAddInvoice={handleAddInvoice}
              onDeleteInvoice={handleDeleteInvoice}
              onUpdateInvoiceStatus={handleUpdateInvoiceStatus}
              onOpenReceipt={(inv) => setSelectedReceiptInvoice(inv)}
              onAddBranch={handleAddBranch}
              onUpdateBranch={handleUpdateBranch}
              onDeleteBranch={handleDeleteBranch}
              onAddCashTill={handleAddCashTill}
              onUpdateCashTill={handleUpdateCashTill}
              onDeleteCashTill={handleDeleteCashTill}
              onAddBankAccount={handleAddBankAccount}
              onUpdateBankAccount={handleUpdateBankAccount}
              onDeleteBankAccount={handleDeleteBankAccount}
              onAddCustomerGroup={handleAddCustomerGroup}
              onUpdateCustomerGroup={handleUpdateCustomerGroup}
              onDeleteCustomerGroup={handleDeleteCustomerGroup}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              onAddBankDeposit={handleAddBankDeposit}
              onShowToast={showToast}
              insuranceCompanies={insuranceCompanies}
              onAddInsuranceClaim={handleAddInsuranceClaim}
              onPayInstallment={handlePayInvoiceInstallment}
              onOpenEndOfDayModal={() => setShowEndOfDayModal(true)}
              onOpenReceiptModal={() => setShowReceiptModal(true)}
              opticalCatalog={opticalCatalog}
              onNavigateToSettings={() => openTab('settings')}
            />
          )}

          {currentTab === 'insurance' && (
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
              currentUserRole={currentUserRole}
              selectedBranchId={selectedBranchId}
              onNavigateToSettings={() => openTab('settings')}
            />
          )}

          {currentTab === 'customers' && (
            <CustomersView
              customers={customers}
              exams={exams}
              invoices={invoices}
              products={products}
              branches={branches}
              cashTills={cashTills}
              bankAccounts={bankAccounts}
              customerGroups={customerGroups}
              selectedBranchId={selectedBranchId}
              center={centerInfo}
              currentUserRole={currentUserRole}
              receipts={receipts}
              onAddCustomer={handleAddCustomer}
              onAddExam={handleAddExam}
              onAddInvoice={handleAddInvoice}
              onPayInvoiceInstallment={handlePayInvoiceInstallment}
              onOpenReceipt={(inv) => setSelectedReceiptInvoice(inv)}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'suppliers' && (
            <SuppliersView
              suppliers={suppliers}
              supplyInvoices={supplyInvoices}
              labOrders={labOrders}
              customers={customers}
              exams={exams}
              cashTills={cashTills}
              bankAccounts={bankAccounts}
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddSupplier={handleAddSupplier}
              onDeleteSupplier={handleDeleteSupplier}
              onRecordSupplierPayment={handleRecordSupplierPayment}
              onAddSupplyInvoice={handleAddSupplyInvoice}
              onSaveLabOrder={handleSaveLabOrder}
              onUpdateLabOrderStatus={handleUpdateLabOrderStatus}
              onOpenNewLabOrder={() => setShowLabOrdersModal(true)}
              onShowToast={showToast}
              onNavigateToSettings={() => openTab('settings')}
              activeBranchName={selectedBranchId !== 'all' ? branches.find((b) => b.id === selectedBranchId)?.name : undefined}
            />
          )}

          {currentTab === 'expenses' && (
            <ExpensesWorkshopView
              tickets={tickets}
              expenses={expenses}
              invoices={invoices}
              expenseCategories={expenseCategories}
              branches={branches}
              cashTills={cashTills}
              bankAccounts={bankAccounts}
              selectedBranchId={selectedBranchId}
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddTicket={handleAddMaintenance}
              onDeleteTicket={handleDeleteMaintenance}
              onUpdateTicketStatus={handleUpdateMaintenanceStatus}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              onShowToast={showToast}
              onNavigateToSettings={() => openTab('settings')}
            />
          )}

          {currentTab === 'branches' && (
            <BranchesBanksView
              branches={branches}
              cashTills={cashTills}
              bankAccounts={bankAccounts}
              bankDeposits={bankDeposits}
              customerGroups={customerGroups}
              expenseCategories={expenseCategories}
              currencies={currencies}
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddBranch={handleAddBranch}
              onUpdateBranch={handleUpdateBranch}
              onDeleteBranch={handleDeleteBranch}
              onAddCashTill={handleAddCashTill}
              onUpdateCashTill={handleUpdateCashTill}
              onDeleteCashTill={handleDeleteCashTill}
              onAddBankAccount={handleAddBankAccount}
              onUpdateBankAccount={handleUpdateBankAccount}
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
            />
          )}

          {currentTab === 'staff' && (
            <StaffAttendanceAdvancesView
              staff={staff}
              attendance={attendance}
              advances={advances}
              branches={branches}
              cashTills={cashTills}
              center={centerInfo}
              currentUserRole={currentUserRole}
              invoices={invoices}
              onAddStaff={handleAddStaff}
              onUpdateStaff={handleUpdateStaff}
              onUpdateAttendance={handleUpdateAttendance}
              onAddAttendance={handleAddAttendance}
              onAddAdvance={handleAddAdvance}
              onDeductAdvanceInstallment={handleDeductAdvanceInstallment}
              onSettleAdvanceFull={handleSettleAdvanceFull}
              onTriggerAuditAlert={handleTriggerAuditAlert}
              onShowToast={showToast}
              onNavigateToSettings={() => openTab('settings')}
            />
          )}

            {currentTab === 'settings' && (
              <SettingsRolesView
                center={centerInfo}
                currentUserRole={currentUserRole}
                onChangeUserRole={handleRoleChange}
                onUpdateCenterInfo={handleUpdateCenterInfo}
                onResetDefaults={handleResetDefaults}
                onShowToast={showToast}
                branches={branches}
                cashTills={cashTills}
                bankAccounts={bankAccounts}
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
                printerSettings={printerSettings}
                onUpdatePrinterSettings={handleUpdatePrinterSettings}
                onOpenAttendanceView={() => openTabDirectly('staff')}
                insuranceCompanies={insuranceCompanies}
                onAddInsuranceCompany={handleAddInsuranceCompany}
                onUpdateInsuranceCompany={handleUpdateInsuranceCompany}
                onDeleteInsuranceCompany={handleDeleteInsuranceCompany}
              />
            )}
          </div>
        </main>
      </div>

      {/* Smart Control & Audit Center Modal */}
      <AuditControlCenterModal
        isOpen={showAuditModal}
        onClose={() => setShowAuditModal(false)}
        alerts={auditAlerts}
        invoices={invoices}
        staff={staff}
        advances={advances}
        bankDeposits={bankDeposits}
        cashTills={cashTills}
        labOrders={labOrders}
        insuranceClaims={insuranceClaims}
        center={centerInfo}
        currentUserRole={currentUserRole}
        onResolveAlert={handleResolveAlert}
        onConfirmDeposit={handleConfirmDeposit}
        onUpdateLabOrderStatus={handleUpdateLabOrderStatus}
        onShowToast={showToast}
      />

      {/* Global Modals: Thermal Receipt & PWA Install */}
      <ThermalReceiptModal
        isOpen={!!selectedReceiptInvoice}
        invoice={selectedReceiptInvoice}
        center={centerInfo}
        printerConfig={printerSettings}
        onClose={() => setSelectedReceiptInvoice(null)}
      />

      <PWAInstallModal
        isOpen={showPWAInstallModal}
        onClose={() => setShowPWAInstallModal(false)}
        onInstall={installApp}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
      />

      {/* Multi-Currency & Exchange Rates Manager Modal */}
      <CurrencyManagerModal
        isOpen={showCurrencyModal}
        onClose={() => setShowCurrencyModal(false)}
        currencyConfigs={currencies}
        activeCurrency={activeCurrency}
        onUpdateCurrencies={(newConfigs) => {
          setCurrencies(newConfigs);
          storageService.saveCurrencySettings(newConfigs);
          syncWorkspaceSettingsToFirestore(centerInfo, activeCurrency, newConfigs, opticalCatalog, printerSettings).catch(() => {});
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

      {/* Receipt & Payment Vouchers (سند قبض / سند صرف مصنف) Modal */}
      <ReceiptVoucherModal
        isOpen={showReceiptModal}
        onClose={() => {
          setShowReceiptModal(false);
          setReceiptModalInitialVoucher(null);
          setReceiptModalInitialType(undefined);
          setReceiptModalInitialChannel(undefined);
        }}
        receipts={receipts}
        invoices={invoices}
        branches={branches}
        cashTills={cashTills}
        bankAccounts={bankAccounts}
        currencyConfigs={currencies}
        activeCurrency={activeCurrency}
        center={centerInfo}
        initialVoucher={receiptModalInitialVoucher}
        currentUserRole={currentUserRole}
        lockedBranchId={selectedBranchId}
        expenseCategories={expenseCategories}
        suppliers={suppliers}
        staff={staff}
        initialVoucherType={receiptModalInitialType}
        initialChannelType={receiptModalInitialChannel}
        onAddReceipt={handleAddReceipt}
        onNavigateToSettings={() => {
          setShowReceiptModal(false);
          setReceiptModalInitialVoucher(null);
          setReceiptModalInitialType(undefined);
          setReceiptModalInitialChannel(undefined);
          openTab('settings');
        }}
        onShowToast={showToast}
      />

      {/* Central Google Sheets & Offline-First Sync Queue Modal */}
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

      {/* External Rx Lab Lens Orders Modal */}
      <ExternalLabOrdersModal
        isOpen={showLabOrdersModal}
        onClose={() => setShowLabOrdersModal(false)}
        orders={labOrders}
        onSaveOrder={handleSaveLabOrder}
        onUpdateStatus={handleUpdateLabOrderStatus}
        exams={exams}
        customers={customers}
        centerInfo={centerInfo}
        activeBranchName={selectedBranchId !== 'all' ? branches.find((b) => b.id === selectedBranchId)?.name || centerInfo.shortName : centerInfo.shortName}
      />

      {/* Official RBAC Authentication Modal */}
      <AuthLoginModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        currentSession={authSession}
        branches={branches}
        center={centerInfo}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
        onShowToast={showToast}
      />

      {/* End-of-Day Reconciliation & Sync Modal */}
      <EndOfDayReportModal
        isOpen={showEndOfDayModal}
        onClose={() => setShowEndOfDayModal(false)}
        currentSession={authSession}
        invoices={invoices}
        receipts={receipts}
        expenses={expenses}
        supplyInvoices={supplyInvoices}
        branches={branches}
        onShowToast={showToast}
      />

      {/* Internal Staff Chat & Interactive Bot Modal */}
      <StaffChatBotModal
        isOpen={showStaffChatModal}
        onClose={() => setShowStaffChatModal(false)}
        center={centerInfo}
        messages={staffChatMessages}
        onAddMessage={handleAddStaffChatMessage}
        onAddReply={handleAddStaffChatReply}
        authSession={authSession}
        branches={branches}
        selectedBranchId={selectedBranchId}
        invoices={invoices}
        expenses={expenses}
        cashTills={cashTills}
        bankAccounts={bankAccounts}
        products={products}
        opticalCatalog={opticalCatalog}
        labOrders={labOrders}
        tickets={tickets}
        onShowToast={showToast}
      />

      {/* 1-Click Daily Branch Export Hub (Excel + Google Sheets + WhatsApp + Cloud Sync) */}
      <DailyExportHubModal
        isOpen={showDailyExportHubModal}
        onClose={() => setShowDailyExportHubModal(false)}
        center={centerInfo}
        branches={branches}
        selectedBranchId={selectedBranchId}
        currentUserRole={currentUserRole}
        invoices={invoices}
        receipts={receipts}
        expenses={expenses}
        supplyInvoices={supplyInvoices}
        advances={advances}
        attendance={attendance}
        cashTills={cashTills}
        bankAccounts={bankAccounts}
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

      {/* Offline Banner (وضع العمل بدون إنترنت PWA - بعيداً عن أزرار الكاميرا والتحكم) */}
      {!isOnline && (
        <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-950/95 border border-amber-500/40 text-amber-200 text-[11px] font-bold shadow-lg backdrop-blur-md">
          <span>📴</span>
          <span>وضع عدم الاتصال — حفظ محلي</span>
        </div>
      )}

      {/* Toast Notification Banner */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
