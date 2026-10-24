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
import { AuditControlCenterModal } from './components/modals/AuditControlCenterModal';
import { CurrencyManagerModal } from './components/modals/CurrencyManagerModal';
import { ReceiptVoucherModal } from './components/modals/ReceiptVoucherModal';
import { ThermalReceiptModal } from './components/ThermalReceiptModal';
import { PWAInstallModal } from './components/PWAInstallModal';
import { GoogleSheetsSyncModal } from './components/modals/GoogleSheetsSyncModal';
import { storageService } from './services/storageService';
import { syncQueueService } from './services/syncQueueService';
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
  ExpenseCategoryItem
} from './types';

export type TabKey = AppNavTab | 'receipt';

export interface DynamicTabItem {
  id: TabKey;
  label: string;
  isPinned?: boolean;
}

export const ALL_SYSTEM_TABS: DynamicTabItem[] = [
  { id: 'sales', label: 'المبيعات', isPinned: true },
  { id: 'dashboard', label: '📊 التقارير', isPinned: true },
  { id: 'branches', label: '⚙️ لوحة التحكم', isPinned: true },
  { id: 'receipt', label: 'سند قبض', isPinned: false },
  { id: 'suppliers', label: 'المشتريات', isPinned: false },
  { id: 'expenses', label: 'المصروفات والسُلف', isPinned: false },
  { id: 'staff', label: 'الموظفون', isPinned: false },
  { id: 'customers', label: 'العملاء والفحوصات', isPinned: false },
  { id: 'settings', label: 'الإعدادات والصلاحيات', isPinned: false }
];

const DEFAULT_OPEN_TABS: DynamicTabItem[] = [
  { id: 'sales', label: 'المبيعات', isPinned: true },
  { id: 'dashboard', label: '📊 التقارير', isPinned: true },
  { id: 'branches', label: '⚙️ لوحة التحكم', isPinned: true },
  { id: 'receipt', label: 'سند قبض', isPinned: false },
  { id: 'suppliers', label: 'المشتريات', isPinned: false },
  { id: 'expenses', label: 'المصروفات والسُلف', isPinned: false },
  { id: 'staff', label: 'الموظفون', isPinned: false }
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
    showToast(`تم حفظ وتحديث أسعار الصرف واعتماد (${newActiveCode}) كعملة نشطة بنجاح`, 'success');
  };

  const { isInstallable, isInstalled, isOnline, installApp } = usePWAInstall();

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
  }, []);

  useEffect(() => {
    const handleOnlineEvent = () => {
      showToast('تمت استعادة الاتصال بالإنترنت - طابور المزامنة جاهز للتسجيل في جدول Google', 'info');
    };
    window.addEventListener('online', handleOnlineEvent);
    return () => window.removeEventListener('online', handleOnlineEvent);
  }, []);

  // Close Tab Mechanism:
  // زر إغلاق مرئي ✕، التحول التلقائي للتبويب النشط المجاور، مع تثبيت التبويبات الأساسية ومنع إغلاقها
  const closeTab = (tabId: TabKey | string) => {
    const tabToClose = openTabs.find((t) => t.id === tabId);
    if (!tabToClose) return;

    // منع إغلاق التبويبات الأساسية المثبتة
    if (tabToClose.isPinned) {
      showToast(`تبويب (${tabToClose.label}) أساسي ومثبت في النظام لا يمكن إغلاقه`, 'info');
      return;
    }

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

  // Open or switch to a tab
  const openTab = (tabId: TabKey) => {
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

  // User Role Switcher
  const handleRoleChange = (role: UserRole) => {
    setCurrentUserRole(role);
    storageService.saveUserRole(role);
  };

  // Branch Filter Change
  const handleBranchFilterChange = (branchId: string) => {
    setSelectedBranchId(branchId);
    storageService.saveBranchFilter(branchId);
  };

  // Invoices Handlers
  const handleAddInvoice = (newInv: InvoiceRecord) => {
    const updated = [newInv, ...invoices];
    setInvoices(updated);
    storageService.saveInvoices(updated);
    syncQueueService.enqueue('invoice', 'create', newInv);

    // Update staff earned commissions if assigned to this invoice
    if (newInv.salesStaffId && newInv.commissionAmountYER && newInv.commissionAmountYER > 0) {
      const updatedStaff = staff.map((s) => {
        if (s.id === newInv.salesStaffId) {
          return {
            ...s,
            totalCommissionsEarnedYER: (s.totalCommissionsEarnedYER || 0) + (newInv.commissionAmountYER || 0)
          };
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
        receivedBy: 'أمين الصندوق - المبرزي',
        notes: `دفعة عن فاتورة ${newInv.invoiceNumber}`
      };
      const updatedVouchers = [newVoucher, ...receipts];
      setReceipts(updatedVouchers);
      storageService.saveReceipts(updatedVouchers);
      syncQueueService.enqueue('receipt', 'create', newVoucher);
    }
  };

  const handleAddReceipt = (newVoucher: ReceiptVoucher) => {
    const updated = [newVoucher, ...receipts];
    setReceipts(updated);
    storageService.saveReceipts(updated);
    syncQueueService.enqueue('receipt', 'create', newVoucher);
  };

  const handleDeleteInvoice = (id: string) => {
    const updated = invoices.filter((i) => i.id !== id);
    setInvoices(updated);
    storageService.saveInvoices(updated);
  };

  const handleUpdateInvoiceStatus = (id: string, status: InvoiceRecord['status']) => {
    const updated = invoices.map((inv) => (inv.id === id ? { ...inv, status } : inv));
    setInvoices(updated);
    storageService.saveInvoices(updated);
  };

  // Customers Handlers
  const handleAddCustomer = (newCust: CustomerItem) => {
    const updated = [newCust, ...customers];
    setCustomers(updated);
    storageService.saveCustomers(updated);
  };

  // Exams Handlers
  const handleAddExam = (newExam: PatientExamRecord) => {
    const updated = [newExam, ...exams];
    setExams(updated);
    storageService.saveExams(updated);
  };

  // Suppliers Handlers
  const handleAddSupplier = (newSup: SupplierItem) => {
    const updated = [newSup, ...suppliers];
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
  };

  const handleDeleteSupplier = (id: string) => {
    const updated = suppliers.filter((s) => s.id !== id);
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
  };

  const handleRecordSupplierPayment = (id: string, amount: number) => {
    const updated = suppliers.map((s) => {
      if (s.id === id) {
        return {
          ...s,
          balanceDueYER: Math.max(0, s.balanceDueYER - amount)
        };
      }
      return s;
    });
    setSuppliers(updated);
    storageService.saveSuppliers(updated);
  };

  // Maintenance Handlers
  const handleAddMaintenance = (newTicket: MaintenanceTicket) => {
    const updated = [newTicket, ...tickets];
    setTickets(updated);
    storageService.saveMaintenance(updated);
  };

  const handleDeleteMaintenance = (id: string) => {
    const updated = tickets.filter((t) => t.id !== id);
    setTickets(updated);
    storageService.saveMaintenance(updated);
  };

  const handleUpdateMaintenanceStatus = (id: string, status: MaintenanceTicket['status']) => {
    const updated = tickets.map((t) => (t.id === id ? { ...t, status } : t));
    setTickets(updated);
    storageService.saveMaintenance(updated);
  };

  // Expenses Handlers
  const handleAddExpense = (newExp: ExpenseItem) => {
    const updated = [newExp, ...expenses];
    setExpenses(updated);
    storageService.saveExpenses(updated);
    syncQueueService.enqueue('expense', 'create', newExp);
  };

  const handleDeleteExpense = (id: string) => {
    const updated = expenses.filter((e) => e.id !== id);
    setExpenses(updated);
    storageService.saveExpenses(updated);
    syncQueueService.enqueue('expense', 'delete', { id });
  };

  // Branches Handlers
  const handleAddBranch = (newBranch: BranchItem) => {
    const updated = [...branches, newBranch];
    setBranches(updated);
    storageService.saveBranches(updated);
    syncQueueService.enqueue('branch', 'create', newBranch);
  };

  const handleUpdateBranch = (updatedB: BranchItem) => {
    const updated = branches.map((b) => (b.id === updatedB.id ? updatedB : b));
    setBranches(updated);
    storageService.saveBranches(updated);
    syncQueueService.enqueue('branch', 'update', updatedB);
  };

  const handleDeleteBranch = (id: string) => {
    const target = branches.find((b) => b.id === id);
    const updated = branches.filter((b) => b.id !== id);
    setBranches(updated);
    storageService.saveBranches(updated);
    syncQueueService.enqueue('branch', 'delete', { id });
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
  };

  const handleUpdateCashTill = (updatedT: CashTillItem) => {
    const updated = cashTills.map((t) => (t.id === updatedT.id ? updatedT : t));
    setCashTills(updated);
    storageService.saveCashTills(updated);
  };

  // Bank Accounts Handlers
  const handleAddBankAccount = (newAcc: BankAccountItem) => {
    const updated = [...bankAccounts, newAcc];
    setBankAccounts(updated);
    storageService.saveBankAccounts(updated);
  };

  const handleUpdateBankAccount = (updatedAcc: BankAccountItem) => {
    const updated = bankAccounts.map((a) => (a.id === updatedAcc.id ? updatedAcc : a));
    setBankAccounts(updated);
    storageService.saveBankAccounts(updated);
  };

  // Customer Groups Handlers
  const handleAddCustomerGroup = (newGrp: CustomerGroupItem) => {
    const updated = [...customerGroups, newGrp];
    setCustomerGroups(updated);
    storageService.saveCustomerGroups(updated);
    showToast(`تمت إضافة تصنيف العملاء (${newGrp.name}) وتحديث القوائم المنسدلة فوراً`, 'success');
  };

  const handleUpdateCustomerGroup = (updatedGrp: CustomerGroupItem) => {
    const updated = customerGroups.map((g) => (g.id === updatedGrp.id ? updatedGrp : g));
    setCustomerGroups(updated);
    storageService.saveCustomerGroups(updated);
    showToast(`تم تحديث تصنيف العملاء (${updatedGrp.name}) في جميع شاشات النظام`, 'success');
  };

  const handleDeleteCustomerGroup = (id: string) => {
    const target = customerGroups.find((g) => g.id === id);
    const updated = customerGroups.filter((g) => g.id !== id);
    setCustomerGroups(updated);
    storageService.saveCustomerGroups(updated);
    showToast(`تم حذف تصنيف العملاء (${target?.name || ''}) وإزالته من كافة القوائم المنسدلة`, 'info');
  };

  // Expense Categories Handlers (ديناميكية ومرنة بالكامل)
  const handleAddExpenseCategory = (cat: ExpenseCategoryItem) => {
    const updated = [...expenseCategories, cat];
    setExpenseCategories(updated);
    storageService.saveExpenseCategories(updated);
    showToast(`تمت إضافة تصنيف المصروفات (${cat.name}) وتحديث القوائم المنسدلة فوراً`, 'success');
  };

  const handleUpdateExpenseCategory = (updatedCat: ExpenseCategoryItem) => {
    const updated = expenseCategories.map((c) => (c.id === updatedCat.id ? updatedCat : c));
    setExpenseCategories(updated);
    storageService.saveExpenseCategories(updated);
    showToast(`تم تحديث تصنيف المصروفات (${updatedCat.name}) بنجاح`, 'success');
  };

  const handleDeleteExpenseCategory = (id: string) => {
    const target = expenseCategories.find((c) => c.id === id);
    const updated = expenseCategories.filter((c) => c.id !== id);
    setExpenseCategories(updated);
    storageService.saveExpenseCategories(updated);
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
    showToast('تم بنجاح تطهير وإعادة ضبط كافة القوائم المنسدلة وفق هوية المبرزي للبصريات والسمعيات', 'success');
  };

  // Staff Handlers
  const handleAddStaff = (newStaff: StaffMember) => {
    const updated = [...staff, newStaff];
    setStaff(updated);
    storageService.saveStaff(updated);
  };

  const handleUpdateStaff = (updatedStaff: StaffMember) => {
    const updated = staff.map((s) => (s.id === updatedStaff.id ? updatedStaff : s));
    setStaff(updated);
    storageService.saveStaff(updated);
  };

  // Attendance Handlers
  const handleUpdateAttendance = (rec: StaffAttendanceRecord) => {
    const updated = attendance.map((a) => (a.id === rec.id ? rec : a));
    setAttendance(updated);
    storageService.saveAttendance(updated);
  };

  const handleAddAttendance = (rec: StaffAttendanceRecord) => {
    const updated = [rec, ...attendance];
    setAttendance(updated);
    storageService.saveAttendance(updated);
  };

  // Advances & Personal Drawings Handlers
  const handleAddAdvance = (newAdv: StaffAdvanceRecord) => {
    const updatedAdvances = [newAdv, ...advances];
    setAdvances(updatedAdvances);
    storageService.saveAdvances(updatedAdvances);

    // Automatically update staff advance balance
    const updatedStaff = staff.map((s) => {
      if (s.id === newAdv.staffId) {
        return {
          ...s,
          currentAdvanceBalanceYER: (s.currentAdvanceBalanceYER || 0) + newAdv.amountYER
        };
      }
      return s;
    });
    setStaff(updatedStaff);
    storageService.saveStaff(updatedStaff);

    // Deduct cash from the chosen branch cash till
    const updatedTills = cashTills.map((till) => {
      if (till.id === newAdv.paidFromCashTillId) {
        return {
          ...till,
          currentBalanceYER: Math.max(0, till.currentBalanceYER - newAdv.amountYER)
        };
      }
      return till;
    });
    setCashTills(updatedTills);
    storageService.saveCashTills(updatedTills);
  };

  const handleDeductAdvanceInstallment = (advanceId: string) => {
    const targetAdv = advances.find((a) => a.id === advanceId);
    if (!targetAdv) return;

    const remaining = Math.max(0, targetAdv.amountYER - targetAdv.totalDeductedYER);
    const deduction = Math.min(remaining, targetAdv.monthlyDeductionYER);

    const updatedAdvances = advances.map((a) => {
      if (a.id === advanceId) {
        const newTotalDeducted = a.totalDeductedYER + deduction;
        const isDone = newTotalDeducted >= a.amountYER;
        return {
          ...a,
          totalDeductedYER: newTotalDeducted,
          repaymentStatus: isDone ? ('مخصوم بالكامل' as const) : ('قيد الخصم' as const)
        };
      }
      return a;
    });
    setAdvances(updatedAdvances);
    storageService.saveAdvances(updatedAdvances);

    // Decrease staff advance balance
    const updatedStaff = staff.map((s) => {
      if (s.id === targetAdv.staffId) {
        return {
          ...s,
          currentAdvanceBalanceYER: Math.max(0, (s.currentAdvanceBalanceYER || 0) - deduction)
        };
      }
      return s;
    });
    setStaff(updatedStaff);
    storageService.saveStaff(updatedStaff);

    showToast(`تم خصم قسط ${deduction.toLocaleString()} ر.ي من حساب ${targetAdv.staffName} بنجاح`, 'success');
  };

  const handleSettleAdvanceFull = (advanceId: string) => {
    const targetAdv = advances.find((a) => a.id === advanceId);
    if (!targetAdv) return;

    const remaining = Math.max(0, targetAdv.amountYER - targetAdv.totalDeductedYER);

    const updatedAdvances = advances.map((a) => {
      if (a.id === advanceId) {
        return {
          ...a,
          totalDeductedYER: a.amountYER,
          repaymentStatus: 'مسدد نقداً' as const
        };
      }
      return a;
    });
    setAdvances(updatedAdvances);
    storageService.saveAdvances(updatedAdvances);

    // Clear staff advance balance
    const updatedStaff = staff.map((s) => {
      if (s.id === targetAdv.staffId) {
        return {
          ...s,
          currentAdvanceBalanceYER: Math.max(0, (s.currentAdvanceBalanceYER || 0) - remaining)
        };
      }
      return s;
    });
    setStaff(updatedStaff);
    storageService.saveStaff(updatedStaff);

    showToast(`تم سداد سلفة ${targetAdv.staffName} بالكامل نقداً`, 'success');
  };

  // Bank Deposits Handlers
  const handleAddBankDeposit = (dep: BankDepositConfirmation) => {
    const updated = [dep, ...bankDeposits];
    setBankDeposits(updated);
    storageService.saveBankDeposits(updated);
  };

  const handleConfirmDeposit = (id: string) => {
    const target = bankDeposits.find((d) => d.id === id);
    if (!target) return;

    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const updatedDeposits = bankDeposits.map((d) =>
      d.id === id
        ? {
            ...d,
            status: 'مؤكد ومطابق' as const,
            confirmedBy: 'محسن السقاف (المحاسب المالي)',
            confirmedAt: now
          }
        : d
    );
    setBankDeposits(updatedDeposits);
    storageService.saveBankDeposits(updatedDeposits);

    // Increase target bank account balance
    const updatedAccounts = bankAccounts.map((acc) => {
      if (acc.id === target.bankAccountId) {
        return {
          ...acc,
          currentBalanceYER: acc.currentBalanceYER + target.amountYER
        };
      }
      return acc;
    });
    setBankAccounts(updatedAccounts);
    storageService.saveBankAccounts(updatedAccounts);

    // Resolve associated unconfirmed bank transfer alert if exists
    const updatedAlerts = auditAlerts.map((a) =>
      a.referenceId === target.referenceNumber ? { ...a, isResolved: true } : a
    );
    setAuditAlerts(updatedAlerts);
    storageService.saveAuditAlerts(updatedAlerts);

    showToast(`تم تأكيد ومطابقة الإيداع المصرفي بمبلغ ${target.amountYER.toLocaleString()} ر.ي`, 'success');
  };

  // Audit Alerts Handlers
  const handleResolveAlert = (id: string) => {
    const updated = auditAlerts.map((a) => (a.id === id ? { ...a, isResolved: true } : a));
    setAuditAlerts(updated);
    storageService.saveAuditAlerts(updated);
    showToast('تمت تسوية التنبيه الرقابي بنجاح', 'info');
  };

  const handleTriggerAuditAlert = (alert: AuditAlert) => {
    const updated = [alert, ...auditAlerts];
    setAuditAlerts(updated);
    storageService.saveAuditAlerts(updated);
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
    setCurrentUserRole('admin');
    setSelectedBranchId('all');
    showToast('تمت استعادة إعدادات وبيانات المركز الافتراضية بنجاح', 'info');
  };

  // Dynamic Primary Action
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
      case 'suppliers':
        return {
          label: 'مورد جديد',
          handler: () => setCurrentTab('suppliers')
        };
      case 'expenses':
        return {
          label: 'صيانة / مصروف',
          handler: () => setCurrentTab('expenses')
        };
      case 'branches':
        return {
          label: 'إضافة فرع',
          handler: () => setCurrentTab('branches')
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

  const primaryAction = getPrimaryActionConfig();

  // Compute live active alerts count across the whole system
  const todayStr = new Date().toISOString().slice(0, 10);
  const overdueDebtCount = invoices.filter(
    (i) => i.remainingYER > 0 && i.paymentTerm !== 'نقداً' && i.dueDate && i.dueDate <= todayStr
  ).length;
  const unconfirmedDepositsCount = bankDeposits.filter((d) => d.status === 'بانتظار التأكيد').length;
  const unresolvedAlertsCount = auditAlerts.filter((a) => !a.isResolved).length;
  const totalActiveAlertsCount = overdueDebtCount + unconfirmedDepositsCount + unresolvedAlertsCount;
  const closedTabs = ALL_SYSTEM_TABS.filter((t) => !openTabs.some((ot) => ot.id === t.id));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-row w-full font-sans antialiased text-right" dir="rtl">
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
      />

      {/* 2. Main Viewport Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden min-h-screen">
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
        />

        {/* View Content Viewport */}
        <main className="flex-1 p-3 sm:p-6 max-w-7xl mx-auto w-full space-y-4 pb-20 sm:pb-8">
          {/* Quick Nav Tabs Bar - Interactive Dynamic Closable Tabs */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-1.5 flex items-center justify-between gap-1.5 shadow-lg">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-1 min-w-0 py-0.5">
              {openTabs.map((tab) => {
                const isActive = tab.id === 'receipt' ? showReceiptModal : (currentTab === tab.id && !showReceiptModal);
                return (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}`}
                    type="button"
                    onClick={() => openTab(tab.id)}
                    className={`tab-item group relative flex items-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition text-center whitespace-nowrap cursor-pointer select-none border ${
                      isActive
                        ? 'bg-sky-600 text-white border-sky-400 shadow-md shadow-sky-600/30'
                        : 'bg-slate-950/70 text-slate-300 hover:text-white hover:bg-slate-800 border-slate-800/80'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.isPinned && (
                      <span
                        className="text-sky-300/70 p-0.5"
                        title="تبويب أساسي مثبت لا يمكن إغلاقه"
                      >
                        <Pin className="w-3 h-3 rotate-45 inline-block" />
                      </span>
                    )}
                    {tab.id === 'receipt' && (
                      <span className="text-[10px] bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.2 rounded-full font-mono">
                        {receipts.length}
                      </span>
                    )}
                    {!tab.isPinned && (
                      <span
                        role="button"
                        tabIndex={0}
                        title={`إغلاق تبويب ${tab.label}`}
                        aria-label={`إغلاق تبويب ${tab.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          closeTab(tab.id);
                        }}
                        className="p-1 rounded-md hover:bg-rose-500/30 hover:text-rose-200 text-slate-400 opacity-80 group-hover:opacity-100 transition-all flex items-center justify-center cursor-pointer ml-0.5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}

              {openTabs.length === 0 && (
                <div className="text-xs text-slate-400 px-3 py-1.5 flex items-center gap-2">
                  <span>كافة التبويبات مغلقة</span>
                  <button
                    type="button"
                    onClick={restoreAllTabs}
                    className="text-sky-400 hover:underline font-bold cursor-pointer"
                  >
                    استعادة التبويبات
                  </button>
                </div>
              )}
            </div>

            {/* Add Tab & Tabs Management Dropdown */}
            <div className="relative shrink-0" ref={addTabDropdownRef}>
              <button
                type="button"
                onClick={() => setShowAddTabDropdown(!showAddTabDropdown)}
                title="إدارة وإضافة التبويبات"
                className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition flex items-center justify-center cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
              </button>

              {showAddTabDropdown && (
                <div className="absolute left-0 mt-2 w-56 bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl p-2 z-50 text-right text-xs divide-y divide-slate-800">
                  <div className="pb-2">
                    <span className="text-[11px] font-bold text-slate-400 block px-2 mb-1.5">
                      التبويبات المتاحة ({closedTabs.length}):
                    </span>
                    {closedTabs.length > 0 ? (
                      <div className="space-y-1 max-h-48 overflow-y-auto">
                        {closedTabs.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => openTab(t.id)}
                            className="w-full text-right px-2.5 py-1.5 rounded-lg text-slate-200 hover:bg-sky-600/20 hover:text-sky-300 transition flex items-center justify-between cursor-pointer"
                          >
                            <span>{t.label}</span>
                            <Plus className="w-3.5 h-3.5 text-sky-400" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 px-2 py-1">جميع التبويبات مفتوحة حالياً</p>
                    )}
                  </div>

                  <div className="pt-2 space-y-1">
                    <button
                      type="button"
                      onClick={restoreAllTabs}
                      className="w-full text-right px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                      <span>استعادة التبويبات الافتراضية</span>
                    </button>
                    {openTabs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => closeOtherTabs(currentTab)}
                        className="w-full text-right px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition flex items-center gap-2 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5 text-sky-400" />
                        <span>إغلاق التبويبات الأخرى</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Placeholders for inactive open tabs so document.getElementById(`content-${tab.id}`) always resolves for all open tabs */}
          {openTabs
            .filter((t) => t.id !== currentTab)
            .map((t) => (
              <div key={`content-holder-${t.id}`} id={`content-${t.id}`} className="tab-content hidden" />
            ))}

          {/* Empty state when all tabs are closed */}
          {openTabs.length === 0 && (
            <div className="p-8 text-center bg-slate-900/60 border border-dashed border-slate-800 rounded-2xl my-6">
              <LayoutGrid className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-300 mb-1">كافة التبويبات مغلقة</h3>
              <p className="text-xs text-slate-500 mb-4">يمكنك استعادة التبويبات الافتراضية أو فتح قسم المبيعات للمتابعة</p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={restoreAllTabs}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-lg shadow-sky-600/20 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>استعادة التبويبات</span>
                </button>
                <button
                  type="button"
                  onClick={() => openTab('sales')}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  فتح المبيعات
                </button>
              </div>
            </div>
          )}

          {/* Active Content Container */}
          <div id={`content-${currentTab}`} className="tab-content w-full">

          {currentTab === 'dashboard' && (
            <DashboardView
              invoices={invoices}
              exams={exams}
              tickets={tickets}
              cashTills={cashTills}
              bankAccounts={bankAccounts}
              branches={branches}
              customerGroups={customerGroups}
              auditAlerts={auditAlerts}
              bankDeposits={bankDeposits}
              advances={advances}
              selectedBranchId={selectedBranchId}
              onNavigateTab={setCurrentTab}
              onOpenNewInvoice={() => setCurrentTab('sales')}
              onOpenNewCustomer={() => setCurrentTab('customers')}
              onOpenAuditModal={() => setShowAuditModal(true)}
              currentUserRole={currentUserRole}
            />
          )}

          {currentTab === 'sales' && (
            <SalesInvoicesView
              invoices={invoices}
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
              onAddCashTill={handleAddCashTill}
              onAddBankAccount={handleAddBankAccount}
              onAddCustomerGroup={handleAddCustomerGroup}
              onAddBankDeposit={handleAddBankDeposit}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'customers' && (
            <CustomersView
              customers={customers}
              exams={exams}
              invoices={invoices}
              branches={branches}
              customerGroups={customerGroups}
              selectedBranchId={selectedBranchId}
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddCustomer={handleAddCustomer}
              onAddExam={handleAddExam}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'suppliers' && (
            <SuppliersView
              suppliers={suppliers}
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddSupplier={handleAddSupplier}
              onDeleteSupplier={handleDeleteSupplier}
              onRecordSupplierPayment={handleRecordSupplierPayment}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'expenses' && (
            <ExpensesWorkshopView
              tickets={tickets}
              expenses={expenses}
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
              center={centerInfo}
              currentUserRole={currentUserRole}
              onAddBranch={handleAddBranch}
              onUpdateBranch={handleUpdateBranch}
              onDeleteBranch={handleDeleteBranch}
              onAddCashTill={handleAddCashTill}
              onUpdateCashTill={handleUpdateCashTill}
              onAddBankAccount={handleAddBankAccount}
              onUpdateBankAccount={handleUpdateBankAccount}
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
              onAddStaff={handleAddStaff}
              onUpdateStaff={handleUpdateStaff}
              onUpdateAttendance={handleUpdateAttendance}
              onAddAttendance={handleAddAttendance}
              onAddAdvance={handleAddAdvance}
              onDeductAdvanceInstallment={handleDeductAdvanceInstallment}
              onSettleAdvanceFull={handleSettleAdvanceFull}
              onTriggerAuditAlert={handleTriggerAuditAlert}
              onShowToast={showToast}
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
        center={centerInfo}
        currentUserRole={currentUserRole}
        onResolveAlert={handleResolveAlert}
        onConfirmDeposit={handleConfirmDeposit}
        onShowToast={showToast}
      />

      {/* Global Modals: Thermal Receipt & PWA Install */}
      <ThermalReceiptModal
        isOpen={!!selectedReceiptInvoice}
        invoice={selectedReceiptInvoice}
        center={centerInfo}
        onClose={() => setSelectedReceiptInvoice(null)}
      />

      <PWAInstallModal
        isOpen={showPWAInstallModal}
        onClose={() => setShowPWAInstallModal(false)}
        onInstall={installApp}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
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
          showToast('تم تحديث أسعار الصرف بنجاح', 'success');
        }}
        onSelectActiveCurrency={(code) => {
          setActiveCurrency(code);
          storageService.saveActiveCurrency(code);
          showToast(`تم تعيين العملة النشطة إلى (${code}) بنجاح`, 'success');
        }}
        onShowToast={showToast}
      />

      {/* Receipt Vouchers (سند قبض) Modal */}
      <ReceiptVoucherModal
        isOpen={showReceiptModal}
        onClose={() => setShowReceiptModal(false)}
        receipts={receipts}
        branches={branches}
        cashTills={cashTills}
        bankAccounts={bankAccounts}
        currencyConfigs={currencies}
        activeCurrency={activeCurrency}
        center={centerInfo}
        onAddReceipt={handleAddReceipt}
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

      {/* Toast Notification Banner */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
