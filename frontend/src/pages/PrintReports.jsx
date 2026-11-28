import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Printer, 
  Search, 
  Filter, 
  Calendar, 
  RotateCcw, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  FileText, 
  Layers, 
  Eye, 
  EyeOff, 
  Download, 
  Building2, 
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight
} from 'lucide-react';

const PrintReports = () => {
  const { user } = useAuth();
  const location = useLocation();

  // Mode: 'received' (Incoming) vs 'issued' (Served by Us / Outgoing)
  const [chequeType, setChequeType] = useState('received');

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    if (searchParams.get('type') === 'issued') {
      setChequeType('issued');
    }
  }, [location.search]);

  const [receivedCheques, setReceivedCheques] = useState([]);
  const [issuedCheques, setIssuedCheques] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Quick Preset Bar selection: 'future' | 'deposited' | 'pending' | 'overdue' | 'all'
  const [quickPreset, setQuickPreset] = useState('future');

  // Filter Bar state
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [selectedBank, setSelectedBank] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [dateField, setDateField] = useState('deposit_date'); // 'deposit_date' | 'received_date' | 'due_date' | 'issue_date'
  const [datePreset, setDatePreset] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');

  // Print & Display options
  const [printPreviewMode, setPrintPreviewMode] = useState(false);
  const [printFormat, setPrintFormat] = useState('standard'); // 'standard' (A4/Letter) | 'pos' (80mm Thermal Receipt)
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('asc');

  // Helpers for Local Date Calculations
  const getTodayStr = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayStr = useMemo(() => getTodayStr(), []);

  // Fetch all cheques data
  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` };
      const [chequesRes, issuedRes, suppliersRes, banksRes] = await Promise.all([
        fetch('http://localhost:5000/api/cheques', { headers }),
        fetch('http://localhost:5000/api/issued-cheques', { headers }),
        fetch('http://localhost:5000/api/suppliers', { headers }),
        fetch('http://localhost:5000/api/banks', { headers })
      ]);

      const [chequesData, issuedData, suppliersData, banksData] = await Promise.all([
        chequesRes.json(),
        issuedRes.json(),
        suppliersRes.json(),
        banksRes.json()
      ]);

      setReceivedCheques(Array.isArray(chequesData) ? chequesData : []);
      setIssuedCheques(Array.isArray(issuedData) ? issuedData : []);
      setSuppliers(Array.isArray(suppliersData) ? suppliersData : []);
      setBanks(Array.isArray(banksData) ? banksData : []);
    } catch (error) {
      console.error('Error fetching data for print reports:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // When switching chequeType (Received vs Issued), adjust defaults
  const handleChequeTypeChange = (type) => {
    setChequeType(type);
    setQuickPreset('future');
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
    setSelectedStatus('');
    setSelectedSupplier('');
    setSelectedBank('');
    setSelectedLocation('');
    setSelectedCategory('');
    setMinAmount('');
    setMaxAmount('');
    setSearchQuery('');
    if (type === 'issued') {
      setDateField('due_date');
    } else {
      setDateField('deposit_date');
    }
  };

  // Handle Quick Category Selection
  const applyQuickPreset = (preset) => {
    setQuickPreset(preset);
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
    setSelectedStatus('');
    setSelectedSupplier('');
    setSelectedBank('');
    setSelectedLocation('');
    setSelectedCategory('');
    setMinAmount('');
    setMaxAmount('');
    setSearchQuery('');
  };

  // Handle Date Preset Selection
  const handleDatePresetChange = (preset) => {
    setDatePreset(preset);
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const formatDate = (dateObj) => {
      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const day = String(dateObj.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      const today = formatDate(now);
      setStartDate(today);
      setEndDate(today);
    } else if (preset === 'tomorrow') {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = formatDate(tomorrow);
      setStartDate(tomorrowStr);
      setEndDate(tomorrowStr);
    } else if (preset === 'this_week') {
      const startOfWeek = new Date(now);
      const day = startOfWeek.getDay();
      const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
      startOfWeek.setDate(diff);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      setStartDate(formatDate(startOfWeek));
      setEndDate(formatDate(endOfWeek));
    } else if (preset === 'next_7') {
      const next7 = new Date(now);
      next7.setDate(next7.getDate() + 7);
      setStartDate(formatDate(now));
      setEndDate(formatDate(next7));
    } else if (preset === 'next_30') {
      const next30 = new Date(now);
      next30.setDate(next30.getDate() + 30);
      setStartDate(formatDate(now));
      setEndDate(formatDate(next30));
    } else if (preset === 'this_month') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setStartDate(formatDate(startOfMonth));
      setEndDate(formatDate(endOfMonth));
    }
  };

  // Reset filters
  const handleResetFilters = () => {
    setQuickPreset('future');
    setSelectedSupplier('');
    setSelectedBank('');
    setSelectedStatus('');
    setSelectedLocation('');
    setSelectedCategory('');
    setDateField(chequeType === 'issued' ? 'due_date' : 'deposit_date');
    setDatePreset('all');
    setStartDate('');
    setEndDate('');
    setSearchQuery('');
    setMinAmount('');
    setMaxAmount('');
    setSortBy('date');
    setSortOrder('asc');
  };

  // Active dataset based on mode
  const rawList = chequeType === 'issued' ? issuedCheques : receivedCheques;

  // Filtered Cheques Calculation
  const filteredCheques = useMemo(() => {
    return rawList.filter(cheque => {
      // 1. Quick Category Logic
      if (chequeType === 'received') {
        if (quickPreset === 'future') {
          const isNotDeposited = cheque.status !== 'Deposited' && cheque.status !== 'Returned';
          const isFuture = cheque.deposit_date ? cheque.deposit_date >= todayStr : true;
          if (!isNotDeposited || !isFuture) return false;
        } else if (quickPreset === 'deposited') {
          if (cheque.status !== 'Deposited') return false;
        } else if (quickPreset === 'pending') {
          if (cheque.status !== 'Pending') return false;
        } else if (quickPreset === 'overdue') {
          const isPending = cheque.status === 'Pending' || cheque.status === 'Received';
          const isPast = cheque.deposit_date && cheque.deposit_date < todayStr;
          if (!isPending || !isPast) return false;
        }
      } else {
        // Issued Cheques (Served by Us)
        if (quickPreset === 'future') {
          const isNotCleared = cheque.status !== 'Cleared' && cheque.status !== 'Cancelled';
          const isFuture = cheque.due_date ? cheque.due_date >= todayStr : true;
          if (!isNotCleared || !isFuture) return false;
        } else if (quickPreset === 'deposited') {
          // Cleared debits
          if (cheque.status !== 'Cleared') return false;
        } else if (quickPreset === 'pending') {
          if (cheque.status !== 'Issued' && cheque.status !== 'Pending') return false;
        } else if (quickPreset === 'overdue') {
          const isNotCleared = cheque.status !== 'Cleared' && cheque.status !== 'Cancelled';
          const isPast = cheque.due_date && cheque.due_date < todayStr;
          if (!isNotCleared || !isPast) return false;
        }
      }

      // 2. Specific Status filter
      if (selectedStatus && cheque.status !== selectedStatus) return false;

      // 3. Supplier filter
      if (selectedSupplier && String(cheque.supplier_id) !== String(selectedSupplier)) return false;

      // 4. Bank filter
      if (selectedBank && String(cheque.bank_id) !== String(selectedBank)) return false;

      // 5. Location filter (Received only)
      if (chequeType === 'received' && selectedLocation && cheque.location !== selectedLocation) return false;

      // 6. Category filter (Issued only)
      if (chequeType === 'issued' && selectedCategory && cheque.category !== selectedCategory) return false;

      // 7. Date Range filter
      const targetDate = cheque[dateField];
      if (startDate && (!targetDate || targetDate < startDate)) return false;
      if (endDate && (!targetDate || targetDate > endDate)) return false;

      // 8. Amount range
      const amt = Number(cheque.amount || 0);
      if (minAmount && amt < Number(minAmount)) return false;
      if (maxAmount && amt > Number(maxAmount)) return false;

      // 9. Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const numMatch = (cheque.cheque_number || '').toLowerCase().includes(query);
        const suppMatch = (cheque.supplier_name || '').toLowerCase().includes(query);
        const payeeMatch = (cheque.payee_name || '').toLowerCase().includes(query);
        const bankMatch = (cheque.bank_name || '').toLowerCase().includes(query);
        const descMatch = (cheque.description || '').toLowerCase().includes(query);
        if (!numMatch && !suppMatch && !payeeMatch && !bankMatch && !descMatch) {
          return false;
        }
      }

      return true;
    });
  }, [
    rawList,
    chequeType,
    quickPreset,
    selectedStatus,
    selectedSupplier,
    selectedBank,
    selectedLocation,
    selectedCategory,
    dateField,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    searchQuery,
    todayStr
  ]);

  // Sorted Cheques
  const sortedCheques = useMemo(() => {
    return [...filteredCheques].sort((a, b) => {
      let key = sortBy;
      if (key === 'date') {
        key = chequeType === 'issued' ? 'due_date' : 'deposit_date';
      }

      let valA = a[key];
      let valB = b[key];

      if (key === 'amount') {
        valA = Number(valA || 0);
        valB = Number(valB || 0);
      } else if (key === 'due_date' || key === 'deposit_date' || key === 'issue_date' || key === 'received_date') {
        valA = valA ? new Date(valA).getTime() : 0;
        valB = valB ? new Date(valB).getTime() : 0;
      } else {
        valA = String(valA || '').toLowerCase();
        valB = String(valB || '').toLowerCase();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredCheques, sortBy, sortOrder, chequeType]);

  // Sum Stats
  const sumStats = useMemo(() => {
    const totalCount = sortedCheques.length;
    const totalAmount = sortedCheques.reduce((sum, c) => sum + Number(c.amount || 0), 0);
    const avgAmount = totalCount > 0 ? totalAmount / totalCount : 0;

    let clearedCount = 0;
    let clearedAmount = 0;
    let pendingCount = 0;
    let pendingAmount = 0;

    sortedCheques.forEach(c => {
      const amt = Number(c.amount || 0);
      if (chequeType === 'received') {
        if (c.status === 'Deposited') {
          clearedCount += 1;
          clearedAmount += amt;
        } else {
          pendingCount += 1;
          pendingAmount += amt;
        }
      } else {
        if (c.status === 'Cleared') {
          clearedCount += 1;
          clearedAmount += amt;
        } else {
          pendingCount += 1;
          pendingAmount += amt;
        }
      }
    });

    return {
      totalCount,
      totalAmount,
      avgAmount,
      clearedCount,
      clearedAmount,
      pendingCount,
      pendingAmount
    };
  }, [sortedCheques, chequeType]);

  // Top Bar Badges for Active Type
  const topBarStats = useMemo(() => {
    let futureCount = 0;
    let futureSum = 0;
    let clearedCount = 0;
    let clearedSum = 0;
    let pendingCount = 0;
    let pendingSum = 0;
    let overdueCount = 0;
    let overdueSum = 0;
    let allCount = rawList.length;
    let allSum = 0;

    rawList.forEach(c => {
      const amt = Number(c.amount || 0);
      allSum += amt;

      if (chequeType === 'received') {
        if (c.status === 'Deposited') {
          clearedCount += 1;
          clearedSum += amt;
        }
        if (c.status === 'Pending') {
          pendingCount += 1;
          pendingSum += amt;
        }
        const isNotDeposited = c.status !== 'Deposited' && c.status !== 'Returned';
        if (isNotDeposited && (c.deposit_date ? c.deposit_date >= todayStr : true)) {
          futureCount += 1;
          futureSum += amt;
        }
        if ((c.status === 'Pending' || c.status === 'Received') && c.deposit_date && c.deposit_date < todayStr) {
          overdueCount += 1;
          overdueSum += amt;
        }
      } else {
        // Issued
        if (c.status === 'Cleared') {
          clearedCount += 1;
          clearedSum += amt;
        }
        if (c.status === 'Issued' || c.status === 'Pending') {
          pendingCount += 1;
          pendingSum += amt;
        }
        const isNotCleared = c.status !== 'Cleared' && c.status !== 'Cancelled';
        if (isNotCleared && (c.due_date ? c.due_date >= todayStr : true)) {
          futureCount += 1;
          futureSum += amt;
        }
        if (isNotCleared && c.due_date && c.due_date < todayStr) {
          overdueCount += 1;
          overdueSum += amt;
        }
      }
    });

    return {
      future: { count: futureCount, sum: futureSum },
      cleared: { count: clearedCount, sum: clearedSum },
      pending: { count: pendingCount, sum: pendingSum },
      overdue: { count: overdueCount, sum: overdueSum },
      all: { count: allCount, sum: allSum }
    };
  }, [rawList, chequeType, todayStr]);

  const formatLKR = (val) => {
    return Number(val || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  // Report Title
  const reportTitle = useMemo(() => {
    if (chequeType === 'issued') {
      if (quickPreset === 'future') return 'COMPANY ISSUED CHEQUES REPORT (UPCOMING MATURITIES)';
      if (quickPreset === 'deposited') return 'COMPANY ISSUED CHEQUES REPORT (CLEARED DEBITS)';
      if (quickPreset === 'pending') return 'COMPANY ISSUED CHEQUES REPORT (PENDING PRESENTATION)';
      if (quickPreset === 'overdue') return 'COMPANY ISSUED CHEQUES REPORT (OVERDUE UNCLEARED)';
      return 'COMPANY ISSUED CHEQUES REPORT (SERVED BY US)';
    } else {
      if (quickPreset === 'future') return 'FUTURE CHEQUES REPORT (POST-DATED & UPCOMING)';
      if (quickPreset === 'deposited') return 'ALREADY DEPOSITED CHEQUES REPORT';
      if (quickPreset === 'pending') return 'PENDING CHEQUES REPORT';
      if (quickPreset === 'overdue') return 'OVERDUE UNCLEARED CHEQUES REPORT';
      return 'COMPREHENSIVE RECEIVED CHEQUES REPORT';
    }
  }, [chequeType, quickPreset]);

  // Filter description for header
  const filterDescription = useMemo(() => {
    const parts = [];
    parts.push(`Cheque Flow: ${chequeType === 'issued' ? 'Issued by Our Company (Served by Us)' : 'Received by Us (Incoming)'}`);

    if (quickPreset === 'future') parts.push(chequeType === 'issued' ? 'Upcoming Maturities' : 'Future Cheques');
    else if (quickPreset === 'deposited') parts.push(chequeType === 'issued' ? 'Cleared Debits' : 'Already Deposited');
    else if (quickPreset === 'pending') parts.push('Pending Status');
    else if (quickPreset === 'overdue') parts.push('Overdue Cheques');
    else parts.push('All Cheques');

    if (selectedSupplier) {
      const s = suppliers.find(sup => String(sup.id) === String(selectedSupplier));
      parts.push(`Supplier: ${s ? s.supplier_name : selectedSupplier}`);
    }

    if (selectedBank) {
      const b = banks.find(bnk => String(bnk.id) === String(selectedBank));
      parts.push(`Bank: ${b ? b.bank_name : selectedBank}`);
    }

    if (selectedStatus) parts.push(`Status: ${selectedStatus}`);
    if (selectedCategory) parts.push(`Category: ${selectedCategory}`);

    if (startDate && endDate) {
      parts.push(`Date Range (${dateField}): ${startDate} to ${endDate}`);
    } else if (startDate) {
      parts.push(`From Date: ${startDate}`);
    } else if (endDate) {
      parts.push(`Up to Date: ${endDate}`);
    }

    return parts.join(' | ');
  }, [chequeType, quickPreset, selectedSupplier, selectedBank, selectedStatus, selectedCategory, startDate, endDate, dateField, suppliers, banks]);

  const handlePrint = () => {
    window.print();
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handlePrint();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className={`print-reports-container ${printPreviewMode ? 'preview-mode-active' : ''}`}>
      
      {/* ── Top Action & Mode Bar (Hidden in print) ── */}
      <div className="no-print" style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        flexWrap: 'wrap', 
        gap: '16px',
        marginBottom: '20px' 
      }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: 0, fontSize: '1.75rem' }}>
            <Printer size={28} color="var(--accent-primary)" />
            Cheque Printing & Official Reports
          </h1>
          <p className="subtitle" style={{ margin: '4px 0 0', fontSize: '0.9rem' }}>
            Print reports for both incoming customer cheques and outgoing cheques served by our company.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Format Selector: Standard A4 or POS 80mm */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            padding: '4px 8px',
            gap: '8px'
          }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Format:</span>
            <button
              onClick={() => setPrintFormat('standard')}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '0.8rem',
                fontWeight: '600',
                background: printFormat === 'standard' ? 'var(--accent-primary)' : 'transparent',
                color: '#fff',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              Standard A4
            </button>
            <button
              onClick={() => setPrintFormat('pos')}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '0.8rem',
                fontWeight: '600',
                background: printFormat === 'pos' ? 'var(--accent-primary)' : 'transparent',
                color: '#fff',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              POS 80mm Slip
            </button>
          </div>

          {/* Toggle Preview Button */}
          <button
            onClick={() => setPrintPreviewMode(!printPreviewMode)}
            style={{
              padding: '9px 16px',
              borderRadius: '8px',
              background: printPreviewMode ? 'rgba(59, 130, 246, 0.2)' : 'var(--bg-secondary)',
              border: `1px solid ${printPreviewMode ? 'var(--accent-primary)' : 'var(--border-color)'}`,
              color: printPreviewMode ? 'var(--accent-primary)' : '#fff',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              fontWeight: '500',
              fontSize: '0.9rem'
            }}
          >
            {printPreviewMode ? <EyeOff size={18} /> : <Eye size={18} />}
            {printPreviewMode ? 'Exit Preview' : 'Paper Preview'}
          </button>

          {/* Master Print Button */}
          <button
            onClick={handlePrint}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              color: '#fff',
              border: 'none',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '1rem'
            }}
          >
            <Printer size={20} />
            <span>Print Report (Ctrl+P)</span>
          </button>
        </div>
      </div>

      {/* ── Cheque Flow Mode Switcher: Received vs Issued (Served by Us) ── */}
      <div className="no-print" style={{ 
        display: 'inline-flex', 
        padding: '5px', 
        background: 'rgba(255, 255, 255, 0.05)', 
        borderRadius: '12px', 
        marginBottom: '20px', 
        border: '1px solid var(--border-color)',
        gap: '6px'
      }}>
        <button
          onClick={() => handleChequeTypeChange('received')}
          style={{
            padding: '10px 24px',
            borderRadius: '9px',
            background: chequeType === 'received' ? 'var(--accent-primary)' : 'transparent',
            color: '#fff',
            fontWeight: '700',
            fontSize: '0.95rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            border: 'none',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          <ArrowDownLeft size={18} />
          📥 Cheques Received (Incoming)
        </button>
        <button
          onClick={() => handleChequeTypeChange('issued')}
          style={{
            padding: '10px 24px',
            borderRadius: '9px',
            background: chequeType === 'issued' ? 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)' : 'transparent',
            color: '#fff',
            fontWeight: '700',
            fontSize: '0.95rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            border: 'none',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          <ArrowUpRight size={18} />
          📤 Cheques Served by Us (Our Company)
        </button>
      </div>

      {/* ── Level 1: Quick Category Select Bars (1-Click for Non-IT Users) ── */}
      <div className="no-print" style={{ marginBottom: '24px' }}>
        <div style={{ 
          fontSize: '0.85rem', 
          fontWeight: '600', 
          color: 'var(--text-secondary)', 
          textTransform: 'uppercase', 
          letterSpacing: '0.05em', 
          marginBottom: '10px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px'
        }}>
          <Layers size={16} />
          1. Quick Select Report Category:
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '14px'
        }}>
          {/* Card 1: Future / Upcoming */}
          <div
            onClick={() => applyQuickPreset('future')}
            style={{
              padding: '16px',
              borderRadius: '12px',
              cursor: 'pointer',
              background: quickPreset === 'future' ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.25) 0%, rgba(59, 130, 246, 0.1) 100%)' : 'var(--bg-secondary)',
              border: quickPreset === 'future' ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)',
              boxShadow: quickPreset === 'future' ? '0 4px 16px rgba(59, 130, 246, 0.25)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: '700', fontSize: '1rem', color: quickPreset === 'future' ? '#fff' : 'var(--text-primary)' }}>
                {chequeType === 'issued' ? '🔮 Upcoming Due' : '📅 Future Cheques'}
              </span>
              <span style={{ background: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', fontSize: '0.75rem', fontWeight: '700', padding: '2px 8px', borderRadius: '12px' }}>
                {topBarStats.future.count} cheques
              </span>
            </div>
            <div style={{ marginTop: '8px', fontSize: '1.15rem', fontWeight: '800', color: '#60a5fa' }}>
              LKR {formatLKR(topBarStats.future.sum)}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {chequeType === 'issued' ? 'Company liability to be debited' : 'Post-dated & pending deposit'}
            </div>
          </div>

          {/* Card 2: Already Deposited / Cleared */}
          <div
            onClick={() => applyQuickPreset('deposited')}
            style={{
              padding: '16px',
              borderRadius: '12px',
              cursor: 'pointer',
              background: quickPreset === 'deposited' ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.25) 0%, rgba(16, 185, 129, 0.1) 100%)' : 'var(--bg-secondary)',
              border: quickPreset === 'deposited' ? '2px solid var(--accent-success)' : '1px solid var(--border-color)',
              boxShadow: quickPreset === 'deposited' ? '0 4px 16px rgba(16, 185, 129, 0.25)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: '700', fontSize: '1rem', color: quickPreset === 'deposited' ? '#fff' : 'var(--text-primary)' }}>
                {chequeType === 'issued' ? '🏦 Cleared Debits' : '🏦 Already Deposited'}
              </span>
              <span style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', fontSize: '0.75rem', fontWeight: '700', padding: '2px 8px', borderRadius: '12px' }}>
                {topBarStats.cleared.count} cheques
              </span>
            </div>
            <div style={{ marginTop: '8px', fontSize: '1.15rem', fontWeight: '800', color: '#34d399' }}>
              LKR {formatLKR(topBarStats.cleared.sum)}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              {chequeType === 'issued' ? 'Successfully debited from bank' : 'Cleared bank deposits'}
            </div>
          </div>

          {/* Card 3: Pending Cheques */}
          <div
            onClick={() => applyQuickPreset('pending')}
            style={{
              padding: '16px',
              borderRadius: '12px',
              cursor: 'pointer',
              background: quickPreset === 'pending' ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, rgba(245, 158, 11, 0.1) 100%)' : 'var(--bg-secondary)',
              border: quickPreset === 'pending' ? '2px solid var(--accent-warning)' : '1px solid var(--border-color)',
              boxShadow: quickPreset === 'pending' ? '0 4px 16px rgba(245, 158, 11, 0.25)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: '700', fontSize: '1rem', color: quickPreset === 'pending' ? '#fff' : 'var(--text-primary)' }}>
                ⏳ Pending Status
              </span>
              <span style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', fontSize: '0.75rem', fontWeight: '700', padding: '2px 8px', borderRadius: '12px' }}>
                {topBarStats.pending.count} cheques
              </span>
            </div>
            <div style={{ marginTop: '8px', fontSize: '1.15rem', fontWeight: '800', color: '#fbbf24' }}>
              LKR {formatLKR(topBarStats.pending.sum)}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Awaiting banking clearance
            </div>
          </div>

          {/* Card 4: Overdue */}
          <div
            onClick={() => applyQuickPreset('overdue')}
            style={{
              padding: '16px',
              borderRadius: '12px',
              cursor: 'pointer',
              background: quickPreset === 'overdue' ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.25) 0%, rgba(239, 68, 68, 0.1) 100%)' : 'var(--bg-secondary)',
              border: quickPreset === 'overdue' ? '2px solid var(--accent-danger)' : '1px solid var(--border-color)',
              boxShadow: quickPreset === 'overdue' ? '0 4px 16px rgba(239, 68, 68, 0.25)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: '700', fontSize: '1rem', color: quickPreset === 'overdue' ? '#fff' : 'var(--text-primary)' }}>
                ⚠️ Past Due Date
              </span>
              <span style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#f87171', fontSize: '0.75rem', fontWeight: '700', padding: '2px 8px', borderRadius: '12px' }}>
                {topBarStats.overdue.count} cheques
              </span>
            </div>
            <div style={{ marginTop: '8px', fontSize: '1.15rem', fontWeight: '800', color: '#f87171' }}>
              LKR {formatLKR(topBarStats.overdue.sum)}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Past intended maturity date
            </div>
          </div>

          {/* Card 5: All Cheques */}
          <div
            onClick={() => applyQuickPreset('all')}
            style={{
              padding: '16px',
              borderRadius: '12px',
              cursor: 'pointer',
              background: quickPreset === 'all' ? 'linear-gradient(135deg, rgba(168, 85, 247, 0.25) 0%, rgba(168, 85, 247, 0.1) 100%)' : 'var(--bg-secondary)',
              border: quickPreset === 'all' ? '2px solid #a855f7' : '1px solid var(--border-color)',
              boxShadow: quickPreset === 'all' ? '0 4px 16px rgba(168, 85, 247, 0.25)' : 'none',
              transition: 'all 0.2s'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: '700', fontSize: '1rem', color: quickPreset === 'all' ? '#fff' : 'var(--text-primary)' }}>
                📋 All Cheques
              </span>
              <span style={{ background: 'rgba(168, 85, 247, 0.2)', color: '#c084fc', fontSize: '0.75rem', fontWeight: '700', padding: '2px 8px', borderRadius: '12px' }}>
                {topBarStats.all.count} total
              </span>
            </div>
            <div style={{ marginTop: '8px', fontSize: '1.15rem', fontWeight: '800', color: '#c084fc' }}>
              LKR {formatLKR(topBarStats.all.sum)}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Complete ledger view
            </div>
          </div>
        </div>
      </div>

      {/* ── Level 2: Detailed Select Bars & Filters ── */}
      <div className="glass-panel no-print" style={{ padding: '20px', marginBottom: '24px' }}>
        {/* Date presets */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Calendar size={15} />
            <span>2. Quick Date Presets:</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {[
              { id: 'all', label: 'All Dates' },
              { id: 'today', label: 'Today' },
              { id: 'tomorrow', label: 'Tomorrow' },
              { id: 'this_week', label: 'This Week' },
              { id: 'next_7', label: 'Next 7 Days' },
              { id: 'next_30', label: 'Next 30 Days' },
              { id: 'this_month', label: 'This Month' },
            ].map(dp => (
              <button
                key={dp.id}
                onClick={() => handleDatePresetChange(dp.id)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '18px',
                  fontSize: '0.8rem',
                  fontWeight: datePreset === dp.id ? '700' : '500',
                  background: datePreset === dp.id ? 'var(--accent-primary)' : 'rgba(255, 255, 255, 0.05)',
                  color: datePreset === dp.id ? '#fff' : 'var(--text-secondary)',
                  border: `1px solid ${datePreset === dp.id ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                  cursor: 'pointer'
                }}
              >
                {dp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dropdowns Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px', alignItems: 'end' }}>
          {/* Bank */}
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
              {chequeType === 'issued' ? 'Drawn Company Bank' : 'Bank'}
            </label>
            <select
              value={selectedBank}
              onChange={(e) => setSelectedBank(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none' }}
            >
              <option value="" style={{ color: '#000' }}>All Banks</option>
              {banks.map(b => (
                <option key={b.id} value={b.id} style={{ color: '#000' }}>{b.bank_name}</option>
              ))}
            </select>
          </div>

          {/* Supplier */}
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>Supplier / Payee</label>
            <select
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none' }}
            >
              <option value="" style={{ color: '#000' }}>All Suppliers</option>
              {suppliers.map(s => (
                <option key={s.id} value={s.id} style={{ color: '#000' }}>{s.supplier_name}</option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none' }}
            >
              <option value="" style={{ color: '#000' }}>All Statuses</option>
              {chequeType === 'issued' ? (
                <>
                  <option value="Issued" style={{ color: '#000' }}>Issued (Awaiting Clearance)</option>
                  <option value="Cleared" style={{ color: '#000' }}>Cleared (Debited)</option>
                  <option value="Pending" style={{ color: '#000' }}>Pending</option>
                  <option value="Cancelled" style={{ color: '#000' }}>Cancelled</option>
                  <option value="Bounced" style={{ color: '#000' }}>Bounced</option>
                </>
              ) : (
                <>
                  <option value="Pending" style={{ color: '#000' }}>Pending</option>
                  <option value="Deposited" style={{ color: '#000' }}>Deposited</option>
                  <option value="Received" style={{ color: '#000' }}>Received</option>
                  <option value="Transferred" style={{ color: '#000' }}>Transferred</option>
                  <option value="Returned" style={{ color: '#000' }}>Returned</option>
                </>
              )}
            </select>
          </div>

          {/* Location (for Received) or Category (for Issued) */}
          {chequeType === 'received' ? (
            <div>
              <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>Safe Location</label>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none' }}
              >
                <option value="" style={{ color: '#000' }}>All Locations</option>
                <option value="Office Safe" style={{ color: '#000' }}>Office Safe</option>
                <option value="Cash Counter" style={{ color: '#000' }}>Cash Counter</option>
                <option value="Director Room" style={{ color: '#000' }}>Director Room</option>
                <option value="Vehicle" style={{ color: '#000' }}>Vehicle</option>
                <option value="Home" style={{ color: '#000' }}>Home</option>
                <option value="Bank" style={{ color: '#000' }}>Bank</option>
              </select>
            </div>
          ) : (
            <div>
              <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>Expense Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none' }}
              >
                <option value="" style={{ color: '#000' }}>All Categories</option>
                <option value="Supplier Payment" style={{ color: '#000' }}>Supplier Payment</option>
                <option value="Rent" style={{ color: '#000' }}>Rent</option>
                <option value="Utilities" style={{ color: '#000' }}>Utilities</option>
                <option value="Salaries" style={{ color: '#000' }}>Salaries</option>
                <option value="Maintenance" style={{ color: '#000' }}>Maintenance</option>
                <option value="General" style={{ color: '#000' }}>General</option>
              </select>
            </div>
          )}

          {/* From Date */}
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setDatePreset('custom'); }}
              style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none' }}
            />
          </div>

          {/* To Date */}
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>To Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setDatePreset('custom'); }}
              style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff', outline: 'none' }}
            />
          </div>

          {/* Search */}
          <div>
            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>Keyword Search</label>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0 8px' }}>
              <Search size={15} color="var(--text-secondary)" />
              <input
                type="text"
                placeholder="Cheque #, payee, bank..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '8px 6px', background: 'transparent', border: 'none', color: '#fff', outline: 'none', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          {/* Reset */}
          <div>
            <button
              onClick={handleResetFilters}
              style={{
                width: '100%',
                padding: '8px 12px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: '600'
              }}
            >
              <RotateCcw size={14} />
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* ── Level 3: Real-Time Sum Statistics Bar ── */}
      <div className="no-print" style={{
        background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.95) 100%)',
        border: '1px solid rgba(59, 130, 246, 0.3)',
        borderRadius: '12px',
        padding: '18px 24px',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
          <span style={{ fontWeight: '700', fontSize: '0.95rem', color: '#fff', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            📊 {chequeType === 'issued' ? 'Company Issued Outflows Summary:' : 'Received Inflows Summary:'}
          </span>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Showing <strong>{sumStats.totalCount}</strong> cheques matching selection
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
          <div style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '8px', padding: '12px 16px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase' }}>
              TOTAL {chequeType === 'issued' ? 'ISSUED' : 'VOLUME'} VALUE
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#60a5fa', margin: '4px 0' }}>LKR {formatLKR(sumStats.totalAmount)}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Across {sumStats.totalCount} cheques</div>
          </div>

          <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '8px', padding: '12px 16px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#fcd34d', textTransform: 'uppercase' }}>
              {chequeType === 'issued' ? 'UPCOMING TO BE CLEARED' : 'PENDING VALUE'}
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#fbbf24', margin: '4px 0' }}>LKR {formatLKR(sumStats.pendingAmount)}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{sumStats.pendingCount} cheques pending debit/credit</div>
          </div>

          <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '8px', padding: '12px 16px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#6ee7b7', textTransform: 'uppercase' }}>
              {chequeType === 'issued' ? 'ALREADY CLEARED VALUE' : 'DEPOSITED VALUE'}
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#34d399', margin: '4px 0' }}>LKR {formatLKR(sumStats.clearedAmount)}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{sumStats.clearedCount} cheques cleared</div>
          </div>

          <div style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '8px', padding: '12px 16px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>AVERAGE CHEQUE VALUE</div>
            <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#fff', margin: '4px 0' }}>LKR {formatLKR(sumStats.avgAmount)}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Per cheque average</div>
          </div>
        </div>
      </div>

      {/* ── Printable Report Area ── */}
      <div className={`printable-report-area ${printFormat === 'pos' ? 'pos-slip-layout' : 'standard-a4-layout'}`}>
        
        {/* Printable Official Header */}
        <div className="print-header-block">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000', paddingBottom: '12px', marginBottom: '16px' }}>
            <div>
              <h1 style={{ fontSize: printFormat === 'pos' ? '18px' : '24px', fontWeight: '900', margin: 0, color: '#000', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                SCMTS - CHEQUE MANAGEMENT SYSTEM
              </h1>
              <h2 style={{ fontSize: printFormat === 'pos' ? '14px' : '18px', fontWeight: '700', margin: '4px 0 0', color: '#222' }}>
                {reportTitle}
              </h2>
            </div>
            {printFormat !== 'pos' && (
              <div style={{ textAlign: 'right', fontSize: '11px', color: '#444' }}>
                <div><strong>Generated Date:</strong> {new Date().toLocaleDateString('en-GB')} {new Date().toLocaleTimeString()}</div>
                <div><strong>Generated By:</strong> {user?.username || 'Authorized User'}</div>
                <div><strong>Cheque Flow:</strong> {chequeType === 'issued' ? 'Company Issued (Outgoing)' : 'Received (Incoming)'}</div>
              </div>
            )}
          </div>

          {/* Active Filter Criteria Summary */}
          <div style={{ 
            background: '#f8fafc', 
            border: '1px solid #cbd5e1', 
            borderRadius: '4px', 
            padding: '8px 12px', 
            marginBottom: '16px',
            fontSize: printFormat === 'pos' ? '10px' : '12px',
            color: '#1e293b'
          }}>
            <strong>Report Filter Parameters:</strong> {filterDescription}
          </div>

          {/* Printable Executive Sum Box */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: printFormat === 'pos' ? '1fr 1fr' : 'repeat(3, 1fr)', 
            gap: '10px', 
            marginBottom: '16px' 
          }}>
            <div style={{ border: '1px solid #000', padding: '8px', textAlign: 'center', background: '#f1f5f9' }}>
              <div style={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}>TOTAL CHEQUES</div>
              <div style={{ fontSize: '18px', fontWeight: '900', color: '#000' }}>{sumStats.totalCount}</div>
            </div>
            <div style={{ border: '1px solid #000', padding: '8px', textAlign: 'center', background: '#f1f5f9' }}>
              <div style={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}>TOTAL SUM (LKR)</div>
              <div style={{ fontSize: '18px', fontWeight: '900', color: '#000' }}>LKR {formatLKR(sumStats.totalAmount)}</div>
            </div>
            {printFormat !== 'pos' && (
              <div style={{ border: '1px solid #000', padding: '8px', textAlign: 'center', background: '#f1f5f9' }}>
                <div style={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  {chequeType === 'issued' ? 'CLEARED / UPCOMING DUE' : 'DEPOSITED / PENDING'}
                </div>
                <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#000', marginTop: '4px' }}>
                  Clr: LKR {formatLKR(sumStats.clearedAmount)} | Due: LKR {formatLKR(sumStats.pendingAmount)}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Table: Clean, High Contrast for Crisp Paper Output ── */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
            Loading cheques report data...
          </div>
        ) : sortedCheques.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '40px', 
            border: '1px dashed var(--border-color)', 
            borderRadius: '12px',
            color: 'var(--text-secondary)'
          }}>
            <FileText size={36} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
            <h3 style={{ margin: '0 0 6px', color: '#fff' }}>No Cheques Found Matching Filters</h3>
            <p style={{ margin: 0, fontSize: '0.85rem' }}>
              Try choosing another quick category (e.g. All Cheques) or click "Reset Filters".
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="report-data-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: printFormat === 'pos' ? '10px' : '12px' }}>
              <thead>
                <tr style={{ background: '#f1f5f9', color: '#000', borderBottom: '2px solid #000' }}>
                  <th style={{ padding: '8px 6px', textAlign: 'center', width: '35px' }}>#</th>
                  <th style={{ padding: '8px 6px', textAlign: 'left' }}>Cheque No.</th>
                  <th style={{ padding: '8px 6px', textAlign: 'left' }}>
                    {chequeType === 'issued' ? 'Drawn Bank' : 'Bank'}
                  </th>
                  <th style={{ padding: '8px 6px', textAlign: 'left' }}>
                    {chequeType === 'issued' ? 'Payee / Recipient' : 'Supplier'}
                  </th>
                  <th style={{ padding: '8px 6px', textAlign: 'center' }}>
                    {chequeType === 'issued' ? 'Due Date (Maturity)' : 'Deposit Date'}
                  </th>
                  {printFormat !== 'pos' && (
                    <th style={{ padding: '8px 6px', textAlign: 'center' }}>
                      {chequeType === 'issued' ? 'Issue Date' : 'Received Date'}
                    </th>
                  )}
                  <th style={{ padding: '8px 6px', textAlign: 'center' }}>Status</th>
                  {printFormat !== 'pos' && (
                    <th style={{ padding: '8px 6px', textAlign: 'left' }}>
                      {chequeType === 'issued' ? 'Category' : 'Location'}
                    </th>
                  )}
                  <th style={{ padding: '8px 6px', textAlign: 'right', fontWeight: '900' }}>Amount (LKR)</th>
                </tr>
              </thead>
              <tbody>
                {sortedCheques.map((c, idx) => {
                  const isCleared = c.status === 'Deposited' || c.status === 'Cleared';
                  const dateToCheck = chequeType === 'issued' ? c.due_date : c.deposit_date;
                  const isOverdue = !isCleared && dateToCheck && dateToCheck < todayStr;

                  return (
                    <tr 
                      key={c.id} 
                      style={{ 
                        borderBottom: '1px solid #cbd5e1',
                        background: idx % 2 === 1 ? '#f8fafc' : '#ffffff',
                        color: '#000'
                      }}
                    >
                      <td style={{ padding: '8px 6px', textAlign: 'center', color: '#555' }}>
                        {idx + 1}
                      </td>
                      <td style={{ padding: '8px 6px', fontWeight: '700' }}>
                        {c.cheque_number}
                      </td>
                      <td style={{ padding: '8px 6px' }}>
                        {c.bank_name || 'N/A'}
                      </td>
                      <td style={{ padding: '8px 6px', fontWeight: '500' }}>
                        {chequeType === 'issued' ? (c.payee_name || c.supplier_name || 'N/A') : (c.supplier_name || 'N/A')}
                      </td>
                      <td style={{ padding: '8px 6px', textAlign: 'center', fontWeight: '600' }}>
                        {chequeType === 'issued' ? (c.due_date || 'N/A') : (c.deposit_date || 'N/A')}
                      </td>
                      {printFormat !== 'pos' && (
                        <td style={{ padding: '8px 6px', textAlign: 'center', color: '#555' }}>
                          {chequeType === 'issued' ? (c.issue_date || 'N/A') : (c.received_date || 'N/A')}
                        </td>
                      )}
                      <td style={{ padding: '8px 6px', textAlign: 'center' }}>
                        <span className="status-print-badge" style={{
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontSize: '10px',
                          fontWeight: '700',
                          border: '1px solid #000',
                          display: 'inline-block',
                          background: isCleared ? '#dcfce7' : isOverdue ? '#fee2e2' : '#fef3c7',
                          color: '#000'
                        }}>
                          {c.status}
                        </span>
                      </td>
                      {printFormat !== 'pos' && (
                        <td style={{ padding: '8px 6px', color: '#555' }}>
                          {chequeType === 'issued' ? (c.category || 'General') : (c.location || 'Safe')}
                        </td>
                      )}
                      <td style={{ padding: '8px 6px', textAlign: 'right', fontWeight: '800' }}>
                        {formatLKR(c.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                {/* Grand Total Summary Row */}
                <tr style={{ 
                  borderTop: '2px solid #000', 
                  borderBottom: '4px double #000', 
                  background: '#f1f5f9',
                  fontWeight: '900',
                  color: '#000'
                }}>
                  <td colSpan={printFormat === 'pos' ? 4 : 5} style={{ padding: '10px 6px', textAlign: 'right', textTransform: 'uppercase' }}>
                    GRAND TOTAL ({sumStats.totalCount} CHEQUES):
                  </td>
                  <td style={{ padding: '10px 6px', textAlign: 'center' }}>
                    -
                  </td>
                  {printFormat !== 'pos' && (
                    <td colSpan={2} style={{ padding: '10px 6px' }}></td>
                  )}
                  <td style={{ padding: '10px 6px', textAlign: 'right', fontSize: '14px', fontWeight: '900' }}>
                    LKR {formatLKR(sumStats.totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* ── Official Accounting Sign-Off Section (Printed at bottom) ── */}
        <div className="print-footer-block" style={{ marginTop: '36px', paddingTop: '16px', borderTop: '1px solid #cbd5e1' }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: printFormat === 'pos' ? '1fr' : 'repeat(3, 1fr)',
            gap: printFormat === 'pos' ? '16px' : '32px',
            marginTop: '20px'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ borderBottom: '1px solid #000', height: '36px', marginBottom: '6px' }}></div>
              <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#000' }}>Prepared By (Accounts)</div>
              <div style={{ fontSize: '10px', color: '#666' }}>Date: __________________</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ borderBottom: '1px solid #000', height: '36px', marginBottom: '6px' }}></div>
              <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#000' }}>Checked & Verified By</div>
              <div style={{ fontSize: '10px', color: '#666' }}>Date: __________________</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ borderBottom: '1px solid #000', height: '36px', marginBottom: '6px' }}></div>
              <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#000' }}>Authorized / Managing Director</div>
              <div style={{ fontSize: '10px', color: '#666' }}>Date: __________________</div>
            </div>
          </div>

          <div style={{ 
            marginTop: '24px', 
            textAlign: 'center', 
            fontSize: '10px', 
            color: '#666',
            borderTop: '1px dotted #ccc',
            paddingTop: '8px'
          }}>
            SCMTS Cheque Maintain System &bull; Confidential Business Financial Record &bull; Generated: {new Date().toLocaleString()}
          </div>
        </div>

      </div>

    </div>
  );
};

export default PrintReports;
