import React, { useState, useMemo, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  DollarSign, 
  TrendingUp, 
  AlertCircle, 
  PieChart, 
  BarChart as BarChartIcon,
  Search,
  X,
  Download,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Printer,
  Plane,
  Building2,
  Calendar,
  Image as ImageIcon,
  ShieldCheck,
  Ship,
  Users,
  Filter,
  ChevronDown,
  LayoutDashboard
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart as RePieChart, 
  Pie, 
  Cell 
} from 'recharts';

// --- Styles for Print & Branding ---
const BRAND_DARK = "bg-slate-900"; 
const BRAND_ACCENT = "text-blue-500";

const PrintStyles = () => (
  <style>{`
    @media print {
      @page { size: landscape; margin: 0; }
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white; font-family: sans-serif; }
      .no-print { display: none !important; }
      .print-only { display: block !important; }
      .print-break-inside { break-inside: avoid; }
      .app-container { min-height: 0; background: white; }
      
      /* Reset layout for print */
      main { padding: 0 !important; max-width: 100%; margin: 0; width: 100%; }
      
      /* New Premium Print Header */
      .print-header-bg {
        background-color: #0f172a !important; /* Slate 900 */
        color: white !important;
        padding: 40px;
        margin-bottom: 30px;
      }
      
      .print-header-text { color: white !important; }
      .print-subtext { color: #94a3b8 !important; } /* Slate 400 */
      
      /* Content Padding for Print */
      .print-content {
        padding: 0 40px 40px 40px;
      }

      /* Watermark */
      .print-watermark {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) rotate(-45deg);
        font-size: 120px;
        color: rgba(0,0,0,0.03);
        font-weight: bold;
        pointer-events: none;
        z-index: 0;
        white-space: nowrap;
      }

      /* Footer */
      .print-footer {
        position: fixed;
        bottom: 20px;
        left: 40px;
        right: 40px;
        border-top: 2px solid #e2e8f0;
        padding-top: 15px;
        font-size: 11px;
        color: #64748b;
        display: flex;
        justify-content: space-between;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
    }
    .print-only { display: none; }
    .print-watermark { display: none; }
    .print-footer { display: none; }
  `}</style>
);

// --- Utility Functions ---

const parseCSVLine = (text) => {
  const re_value = /(?!\s*$)\s*(?:'([^']*)'|"([^"]*)"|([^,'"\s\\]*(?:\s+[^,'"\s\\]+)*))\s*(?:,|$)/g;
  const a = [];
  text.replace(re_value, (m0, m1, m2, m3) => {
    if (m1 !== undefined) a.push(m1.replace(/\\'/g, "'"));
    else if (m2 !== undefined) a.push(m2.replace(/\\"/g, '"'));
    else if (m3 !== undefined) a.push(m3);
    return '';
  });
  if (/,\s*$/.test(text)) a.push('');
  return a;
};

const parseCSV = (content) => {
  const lines = content.split(/\r\n|\n/).filter(line => line.trim() !== '');
  if (lines.length < 2) return [];

  let headerIndex = 0;
  for (let i = 0; i < Math.min(lines.length, 10); i++) {
    if (lines[i].toLowerCase().includes('file no') && lines[i].toLowerCase().includes('profit')) {
      headerIndex = i;
      break;
    }
  }

  const headers = parseCSVLine(lines[headerIndex]).map(h => h.trim().toUpperCase());
  const data = [];

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const row = parseCSVLine(lines[i]);
    if (row.length === headers.length) {
      const obj = {};
      headers.forEach((h, index) => {
        obj[h] = row[index];
      });
      data.push(obj);
    }
  }
  return data;
};

const formatCurrency = (value) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(value);
};

// Flexible Date Parser
// Handles: MM.DD.YY, MM/DD/YY, YYYY-MM-DD
const parseDate = (dateStr) => {
  if (!dateStr) return null;
  const cleanStr = dateStr.trim();
  if (!cleanStr) return null;

  // Try ISO YYYY-MM-DD (e.g. 2026-01-22)
  let match = cleanStr.match(/^(\d{4})[-\.](\d{1,2})[-\.](\d{1,2})/);
  if (match) {
    return new Date(parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]));
  }

  // Try MM.DD.YY or MM/DD/YY or MM-DD-YY (e.g. 01.30.26 or 1.30.26)
  match = cleanStr.match(/^(\d{1,2})[-\.\/](\d{1,2})[-\.\/](\d{2,4})/);
  if (match) {
    let year = parseInt(match[3]);
    // Handle 2 digit year (assume 2000s)
    if (year < 100) year += 2000; 
    return new Date(year, parseInt(match[1]) - 1, parseInt(match[2]));
  }

  return null;
};

// Executive palette: Deep Navy, Emerald, Amber, Royal Blue
const COLORS = ['#0f172a', '#059669', '#d97706', '#dc2626', '#4f46e5', '#db2777'];

const SAMPLE_CSV = `Shipment Stats w/Invoice Date,,,,,,,,,,,
FILE NO,DIVISION,CUSTOMER NAME,SHIPPER NAME,PORT OF LOAD NAME,PORT OF DCHG NAME,ETD,ETA DATE,DATE INVOICED,REVENUE,EXPENSE,PROFIT
521002800,52,DEWITT MOVE WORLDWIDE,DEWITT MOVE WORLDWIDE,WASHINGTON - DULLES INTER,COTONOU BENIN,2026-01-22,2026-01-31,,0,82.87,-82.87
521002814-01,52,RINCON TECHNOLOGY,RINCON TECHNOLOGY,LOS ANGELES INT'L AIRPORT,MONTREAL,01.05.26,01.05.26,01.15.26,1402.5,755.01,647.49
521002820,52,ATLANTIC INTERNATIONAL,AJIT KISANRAO DESHMUKH,SEATTLE,MUMBAI,01.07.26,01.11.26,01.12.26,1663.72,1112.19,551.53
521002821,52,HILLDRUP,HILLDRUP,ATLANTA,SYDNEY,01.08.26,01.11.26,01.20.26,2837.1,2600.00,237.10
521002846,52,SUDDATH GOVERNMENT SERVICES,SUDDATH GOVERNMENT SERVICES,MIAMI,FRANKFURT,01.24.26,01.25.26,01.29.26,753.8,521.05,232.75
521002847,52,ATLANTIC INTERNATIONAL,ATLANTIC INTERNATIONAL,LOGAN AIRPORT,SINGAPORE,01.26.26,01.30.26,,0,30,-30
521002848,52,ATLANTIC INTERNATIONAL,ATLANTIC INTERNATIONAL,"DALLAS-FORT WORTH, TX",DUBAI,01.28.26,02.01.26,,0,0,0
521002849-01,52,AKAMAI INTERNATIONAL BV,AKAMAI TECHNOLOGIES,CHICAGO O'HARE,MONTEVIDEO,01.27.26,02.01.26,,0,150.00,-150.00
521002850,52,AKAMAI INTERNATIONAL BV,AKAMAI TECHNOLOGIES,"JFK AIRPORT, NEW YORK",BANGKOK,01.29.26,02.01.26,,0,0,0`;

// --- Components ---

const EditableLogo = ({ src, onUpload, className = "", label = "OL USA", icon = "plane", light = false }) => {
    const inputRef = useRef(null);

    return (
        <div 
            onClick={() => inputRef.current?.click()}
            className={`cursor-pointer group relative flex items-center justify-center ${className}`}
            title={`Click to upload ${label} logo`}
        >
            <input 
                type="file" 
                ref={inputRef} 
                className="hidden" 
                accept="image/*"
                onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                        const reader = new FileReader();
                        reader.onload = (ev) => onUpload(ev.target.result);
                        reader.readAsDataURL(file);
                    }
                }}
            />
            {src ? (
                <img src={src} alt={`${label} Logo`} className="h-full w-auto object-contain" />
            ) : (
                <div className={`flex items-center gap-3 ${light ? 'text-white' : 'text-slate-900'} opacity-90 hover:opacity-100 transition-opacity`}>
                    <div className={`p-2 rounded-lg shadow-sm ${light ? 'bg-white/10' : 'bg-slate-100 text-slate-700'}`}>
                        {icon === 'plane' ? 
                            <Plane className="w-5 h-5 transform -rotate-45" /> :
                            <Ship className="w-5 h-5" />
                        }
                    </div>
                    <div className="flex flex-col leading-none">
                        <span className="font-bold text-sm tracking-tight uppercase">{label}</span>
                        <span className={`text-[9px] uppercase font-semibold mt-0.5 ${light ? 'text-blue-300' : 'text-blue-600'}`}>Add Logo</span>
                    </div>
                </div>
            )}
        </div>
    );
};

// Header shown only on the PDF Printout
const PrintHeader = ({ stats, fileName, companyLogo, clientLogo, dateRange, clientFilter }) => (
    <div className="print-only w-full mb-8">
        <div className="print-header-bg flex justify-between items-center shadow-sm">
            <div className="flex items-center gap-10 h-24">
                 {/* Main Company Logo (OL USA) */}
                 <div className="h-20 flex items-center">
                    {companyLogo ? (
                        <img src={companyLogo} alt="OL USA Logo" className="h-full w-auto max-w-[250px] object-contain brightness-0 invert" />
                    ) : (
                        <EditableLogo src={null} className="h-full" label="OL USA" light={true} /> 
                    )}
                 </div>

                 {/* Divider */}
                 <div className="h-14 w-[1px] bg-white/20"></div>
                 
                 {/* Secondary Logo (IdealX) */}
                 <div className="h-16 flex items-center">
                    {clientLogo ? (
                        <img src={clientLogo} alt="IdealX Logo" className="h-full w-auto max-w-[200px] object-contain brightness-0 invert" />
                    ) : (
                        <EditableLogo src={null} className="h-full" label="IdealX" icon="ship" light={true} /> 
                    )}
                 </div>
            </div>
            
            <div className="text-right">
                <h2 className="text-3xl font-extrabold tracking-tight print-header-text">PROFIT ANALYSIS</h2>
                <div className="flex flex-col items-end gap-1 mt-2">
                     <div className="flex flex-col items-end gap-1">
                        {dateRange.start && dateRange.end ? (
                            <span className="text-sm font-medium print-subtext">
                                Period: {dateRange.start} — {dateRange.end}
                            </span>
                        ) : (
                            <span className="text-sm font-medium print-subtext">Full History</span>
                        )}
                        {clientFilter !== 'All' && (
                            <span className="text-sm font-bold text-blue-200 bg-blue-900/30 px-2 py-0.5 rounded">
                                Client: {clientFilter}
                            </span>
                        )}
                     </div>
                </div>
            </div>
        </div>
        
        {/* Print Summary Strip (Now in content area) */}
        <div className="print-content">
            <div className="flex gap-6 mb-8 bg-white p-0 break-inside-avoid">
                <div className="flex-1 bg-slate-50 p-6 rounded-lg border border-slate-200">
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-2">Net Profit</p>
                    <p className="text-3xl font-bold text-slate-900">{formatCurrency(stats.totalInvoicedProfit)}</p>
                </div>
                <div className="flex-1 bg-slate-50 p-6 rounded-lg border border-slate-200">
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-2">Margin</p>
                    <p className="text-3xl font-bold text-blue-600">{stats.profitMargin.toFixed(1)}%</p>
                </div>
                <div className="flex-1 bg-slate-50 p-6 rounded-lg border border-slate-200">
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-2">Revenue</p>
                    <p className="text-3xl font-bold text-slate-700">{formatCurrency(stats.totalInvoicedRevenue)}</p>
                </div>
                 <div className="flex-1 bg-slate-50 p-6 rounded-lg border border-slate-200">
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-2">Pending Files</p>
                    <p className="text-3xl font-bold text-amber-600">{stats.unbilledCount}</p>
                </div>
            </div>
        </div>
    </div>
);

// Footer shown only on PDF Printout
const PrintFooter = () => (
    <div className="print-footer">
        <span>Confidential Data • Internal Use Only</span>
        <span>Generated by OL USA & IdealX Analytics</span>
    </div>
);

// Watermark
const PrintWatermark = () => (
    <div className="print-watermark">CONFIDENTIAL</div>
);

// Helper for sorting headers
const SortableHeader = ({ label, sortKey, align = 'left', sortConfig, onSort }) => (
    <th 
      className={`px-6 py-4 bg-slate-50 border-b-2 border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors group select-none ${align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'}`}
      onClick={() => onSort(sortKey)}
    >
      <div className={`flex items-center gap-2 ${align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : 'justify-start'}`}>
          <span className="font-bold text-xs text-slate-600 uppercase tracking-wider group-hover:text-blue-700 transition-colors">{label}</span>
          <span className="text-slate-400 group-hover:text-blue-600">
              {sortConfig.key === sortKey ? (
                  sortConfig.direction === 'asc' ? <ArrowUp size={12} strokeWidth={3} /> : <ArrowDown size={12} strokeWidth={3} />
              ) : (
                  <ArrowUpDown size={12} className="opacity-0 group-hover:opacity-50" />
              )}
          </span>
      </div>
    </th>
);

export default function App() {
  const [rawData, setRawData] = useState([]);
  const [fileName, setFileName] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  
  // Date and Client Filters
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [clientFilter, setClientFilter] = useState('All');
  
  // Branding State
  const [companyLogo, setCompanyLogo] = useState(null); // OL USA
  const [clientLogo, setClientLogo] = useState(null); // IdealX
  
  const fileInputRef = useRef(null);

  const processedData = useMemo(() => {
    if (!rawData.length) return { invoiced: [], unbilled: [], stats: { totalInvoicedProfit: 0, profitMargin: 0, totalInvoicedRevenue: 0, pieData: [], unbilledCount: 0 }, clients: [] };

    let invoiced = [];
    let unbilled = [];
    
    // Set to store unique clients
    const clientsSet = new Set();

    rawData.forEach(row => {
      const revenue = parseFloat(String(row['REVENUE']).replace(/[^0-9.-]+/g, "")) || 0;
      let expense = parseFloat(String(row['EXPENSE']).replace(/[^0-9.-]+/g, "")) || 0;
      let profit = parseFloat(String(row['PROFIT']).replace(/[^0-9.-]+/g, "")) || 0;
      
      const invoiceDateStr = row['DATE INVOICED'];
      const etdStr = row['ETD'];
      const customerName = row['CUSTOMER NAME'] || 'Unknown';
      
      // Parse dates strictly
      const parsedInvoiceDate = parseDate(invoiceDateStr);
      const parsedETD = parseDate(etdStr);
      
      // Strict rule: Invoice Date MUST exist and be valid to be considered "Invoiced"
      const hasInvoiceDate = !!parsedInvoiceDate;

      // Collect Client Names
      if (customerName) clientsSet.add(customerName);

      // Determine effective date for filtering (ISO String for comparison)
      const effectiveDate = parsedInvoiceDate || parsedETD;
      const effectiveDateStr = effectiveDate ? effectiveDate.toISOString().split('T')[0] : '';

      // 1. Filter by Client (if active)
      if (clientFilter !== 'All' && customerName !== clientFilter) return;

      // 2. Filter by Date Range (if active)
      if (dateRange.start && (!effectiveDateStr || effectiveDateStr < dateRange.start)) return;
      if (dateRange.end && (!effectiveDateStr || effectiveDateStr > dateRange.end)) return;

      if (hasInvoiceDate) {
        invoiced.push({
          ...row,
          _revenue: revenue,
          _expense: expense,
          _profit: profit,
          _status: 'Invoiced'
        });
      } else {
        // UNBILLED LOGIC:
        // Strictly zero out ALL values for unbilled items.
        const originalRevenue = revenue;
        const originalExpense = expense;
        const originalProfit = profit;

        unbilled.push({
          ...row,
          _revenue: 0, // Force to 0
          _expense: 0, // Force to 0
          _profit: 0,  // Force to 0
          _status: 'Unbilled',
          _originalRevenue: originalRevenue,
          _originalExpense: originalExpense,
          _originalProfit: originalProfit
        });
      }
    });

    const totalInvoicedProfit = invoiced.reduce((sum, item) => sum + item._profit, 0);
    const totalInvoicedRevenue = invoiced.reduce((sum, item) => sum + item._revenue, 0);
    const totalInvoicedExpense = invoiced.reduce((sum, item) => sum + item._expense, 0);
    const profitMargin = totalInvoicedRevenue ? (totalInvoicedProfit / totalInvoicedRevenue) * 100 : 0;
    
    const customerProfits = {};
    invoiced.forEach(item => {
        const cust = item['CUSTOMER NAME'] || 'Unknown';
        if (!customerProfits[cust]) customerProfits[cust] = 0;
        customerProfits[cust] += item._profit;
    });
    
    const pieData = Object.keys(customerProfits)
        .map(key => ({ name: key, value: customerProfits[key] }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5);
        
    // Convert clients set to sorted array
    const clients = Array.from(clientsSet).sort();

    return {
      invoiced,
      unbilled,
      stats: {
        totalInvoicedProfit,
        totalInvoicedRevenue,
        totalInvoicedExpense,
        profitMargin,
        pieData,
        unbilledCount: unbilled.length
      },
      clients
    };
  }, [rawData, dateRange, clientFilter]);

  const processFile = (file) => {
    setErrorMsg('');
    if (file) {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
          setErrorMsg(`Please save "${file.name}" as a CSV file first.`);
          return;
      }

      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
            const text = e.target.result;
            const data = parseCSV(text);
            if (data.length === 0) {
                setErrorMsg("Could not parse data. Please ensure the file is a valid CSV.");
                return;
            }
            setRawData(data);
            setActiveTab('dashboard');
            setDateRange({ start: '', end: '' });
            setClientFilter('All');
        } catch (err) {
            setErrorMsg("Error parsing file.");
        }
      };
      reader.readAsText(file);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) processFile(e.dataTransfer.files[0]);
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const loadSampleData = () => {
    setErrorMsg('');
    setFileName("Sample Data - Shipment Stats.csv");
    const data = parseCSV(SAMPLE_CSV);
    setRawData(data);
    setActiveTab('dashboard');
    setDateRange({ start: '', end: '' });
    setClientFilter('All');
  };

  // Quick Date Helpers
  const setFilterYTD = () => {
      const today = new Date();
      const year = today.getFullYear();
      setDateRange({ 
          start: `${year}-01-01`, 
          end: today.toISOString().split('T')[0] 
      });
  };

  const setFilterMonth = () => {
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const lastDay = new Date(year, today.getMonth() + 1, 0).getDate();
      setDateRange({ 
          start: `${year}-${month}-01`, 
          end: `${year}-${month}-${lastDay}` 
      });
  };

  const clearFilters = () => {
      setDateRange({ start: '', end: '' });
      setClientFilter('All');
  };

  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
    setSortConfig({ key, direction });
  };

  const getFilteredList = (list) => {
    let result = [...list];
    if (searchTerm) {
        const lower = searchTerm.toLowerCase();
        result = result.filter(item => 
            Object.values(item).some(val => String(val).toLowerCase().includes(lower))
        );
    }
    if (sortConfig.key) {
        result.sort((a, b) => {
            const valA = sortConfig.key.startsWith('_') ? a[sortConfig.key] : a[sortConfig.key] || '';
            const valB = sortConfig.key.startsWith('_') ? b[sortConfig.key] : b[sortConfig.key] || '';
            if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
            if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
    }
    return result;
  };

  const handleDownloadCSV = () => {
    const exportData = [...processedData.invoiced, ...processedData.unbilled];
    if (exportData.length === 0) return;

    const csvHeaders = ['File No', 'Status', 'Customer Name', 'Shipper Name', 'Port of Load', 'Port of Discharge', 'ETD', 'Invoice Date', 'Revenue', 'Expense', 'Profit'];
    const csvRows = exportData.map(row => {
        return [
            `"${row['FILE NO'] || ''}"`,
            `"${row._status}"`,
            `"${row['CUSTOMER NAME'] || ''}"`,
            `"${row['SHIPPER NAME'] || ''}"`,
            `"${row['PORT OF LOAD NAME'] || ''}"`,
            `"${row['PORT OF DCHG NAME'] || ''}"`,
            `"${row['ETD'] || ''}"`,
            `"${row['DATE INVOICED'] || ''}"`,
            row._revenue.toFixed(2),
            row._expense.toFixed(2),
            row._profit.toFixed(2)
        ].join(',');
    });

    const clientPart = clientFilter === 'All' ? 'All_Clients' : clientFilter.replace(/[^a-z0-9]/gi, '_');
    const periodPart = dateRange.start ? `${dateRange.start}_to_${dateRange.end}` : 'Full_History';
    const filename = `Profit_Report_${clientPart}_${periodPart}.csv`;

    const csvString = [csvHeaders.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans relative app-container" onDragEnter={handleDrag}>
      <PrintStyles />
      <PrintWatermark />
      <PrintFooter />

      {/* Drag Overlay */}
      {dragActive && (
        <div 
            className="fixed inset-0 z-50 bg-slate-900/20 backdrop-blur-sm border-4 border-blue-500 border-dashed m-4 rounded-xl flex items-center justify-center pointer-events-none no-print"
            onDragEnter={handleDrag} 
            onDragLeave={handleDrag} 
            onDragOver={handleDrag} 
            onDrop={handleDrop}
        >
            <div className="bg-white p-12 rounded-xl shadow-2xl flex flex-col items-center animate-bounce-slow border-2 border-blue-100">
                <Upload className="w-20 h-20 text-blue-600 mb-6" />
                <h2 className="text-3xl font-bold text-slate-800">Release to Upload</h2>
                <p className="text-slate-500 mt-2">Your report is ready to process</p>
            </div>
        </div>
      )}

      {/* Main App Header (Hidden on Print) */}
      <header className={`${BRAND_DARK} shadow-lg relative z-20 no-print`}>
        <div className="max-w-[1600px] mx-auto px-6 h-20 flex justify-between items-center">
            <div className="flex items-center gap-8">
                {/* Logos Lockup */}
                <div className="flex items-center gap-6">
                    {/* OL USA Logo */}
                    <div className="h-10 w-auto flex items-center">
                        <EditableLogo 
                            src={companyLogo} 
                            onUpload={setCompanyLogo} 
                            className="h-full"
                            label="OL USA"
                            light={true}
                        />
                    </div>

                    {/* Divider */}
                    <div className="h-8 w-[1px] bg-white/20"></div>

                    {/* IdealX Logo */}
                    <div className="h-10 w-auto flex items-center">
                        <EditableLogo 
                            src={clientLogo}
                            onUpload={setClientLogo}
                            className="h-full"
                            label="IdealX"
                            icon="ship"
                            light={true}
                        />
                    </div>
                </div>
            </div>
            
            <div className="flex items-center gap-4">
                 {!rawData.length && (
                    <button 
                        onClick={loadSampleData}
                        className="text-sm font-medium text-slate-300 hover:text-white transition-colors"
                    >
                        Load Demo Data
                    </button>
                 )}
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/50 hover:shadow-blue-900/30 transform hover:-translate-y-0.5 active:translate-y-0"
                >
                    <Upload size={18} />
                    <span>Upload Report</span>
                </button>
                <input 
                    ref={fileInputRef}
                    type="file" 
                    accept=".csv,.txt" 
                    onChange={handleFileInput} 
                    className="hidden" 
                />
            </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-[1600px] mx-auto p-6 relative z-10 print-content" onDragOver={handleDrag} onDrop={handleDrop}>
        
        {/* Print Only Header */}
        <PrintHeader 
            stats={processedData.stats} 
            fileName={fileName} 
            companyLogo={companyLogo}
            clientLogo={clientLogo}
            dateRange={dateRange}
            clientFilter={clientFilter}
        />

        {errorMsg && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between text-red-700 animate-fade-in no-print shadow-sm">
                <div className="flex items-center gap-3">
                    <AlertCircle size={20} />
                    <span className="font-medium">{errorMsg}</span>
                </div>
                <button onClick={() => setErrorMsg('')} className="p-1 hover:bg-red-100 rounded-full">
                    <X size={16} />
                </button>
            </div>
        )}

        {!rawData.length ? (
            <div className={`flex flex-col items-center justify-center h-[500px] bg-white rounded-2xl shadow-sm border-2 mt-8 text-center p-8 transition-all duration-300 no-print ${dragActive ? 'border-blue-500 bg-blue-50/50' : 'border-slate-200 border-dashed'}`}>
                <div className={`p-8 rounded-full mb-8 transition-colors ${dragActive ? 'bg-blue-100' : 'bg-slate-50'}`}>
                    {dragActive ? <Upload className="w-16 h-16 text-blue-600" /> : <FileText className="w-16 h-16 text-slate-300" />}
                </div>
                <h3 className="text-2xl font-bold text-slate-800 mb-3">
                    {dragActive ? "Drop file to upload" : "Upload Shipment Stats"}
                </h3>
                <p className="text-slate-500 max-w-md mb-10 text-lg">
                    Drag and drop your IES export (CSV) here to analyze profitability.
                </p>
                <div className="flex gap-4">
                    <button onClick={loadSampleData} className="px-8 py-3 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 shadow-sm transition-all hover:shadow-md">
                        Try Demo Data
                    </button>
                    <button 
                        onClick={() => fileInputRef.current?.click()} 
                        className="px-8 py-3 rounded-xl font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all hover:shadow-blue-300 hover:-translate-y-0.5"
                    >
                        Select File
                    </button>
                </div>
            </div>
        ) : (
            <>
                {/* Control Bar (Hidden on Print) */}
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-8 flex flex-col xl:flex-row xl:items-center justify-between gap-6 no-print">
                    
                    {/* Navigation Tabs */}
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                        {['dashboard', 'invoiced', 'unbilled'].map(tab => (
                            <button 
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-6 py-2.5 font-bold text-sm flex items-center gap-2 rounded-md transition-all whitespace-nowrap capitalize ${
                                    activeTab === tab 
                                    ? 'bg-white text-slate-900 shadow-sm' 
                                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                                }`}
                            >
                                {tab === 'dashboard' && <LayoutDashboard size={16} />}
                                {tab === 'invoiced' && <DollarSign size={16} />}
                                {tab === 'unbilled' && <AlertCircle size={16} />}
                                {tab}
                                {tab !== 'dashboard' && (
                                    <span className={`text-xs px-2 py-0.5 rounded-full ${activeTab === tab ? 'bg-slate-100 text-slate-900' : 'bg-slate-200 text-slate-600'}`}>
                                        {tab === 'invoiced' ? processedData.invoiced.length : processedData.unbilled.length}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                    
                    {/* Filters & Actions */}
                    <div className="flex flex-col xl:flex-row items-center gap-4 w-full xl:w-auto">
                        
                        {/* Filters Group */}
                        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto p-2 bg-slate-50 border border-slate-200 rounded-lg">
                            
                            {/* Client Filter */}
                            <div className="relative">
                                <Users size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                <select 
                                    value={clientFilter} 
                                    onChange={(e) => setClientFilter(e.target.value)}
                                    className="appearance-none bg-white border border-slate-200 text-slate-700 text-sm font-semibold rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-48 pl-9 p-2.5 pr-8 cursor-pointer shadow-sm"
                                >
                                    <option value="All">All Clients</option>
                                    {processedData.clients.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
                                    <ChevronDown size={14} />
                                </div>
                            </div>

                            {/* Date Filter */}
                            <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">From</span>
                                    <input 
                                        type="date" 
                                        value={dateRange.start}
                                        onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                                        className="bg-white border border-slate-200 text-sm font-medium rounded-md p-2 w-32 text-slate-700 focus:ring-2 focus:ring-blue-500 shadow-sm"
                                    />
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">To</span>
                                    <input 
                                        type="date" 
                                        value={dateRange.end}
                                        onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                                        className="bg-white border border-slate-200 text-sm font-medium rounded-md p-2 w-32 text-slate-700 focus:ring-2 focus:ring-blue-500 shadow-sm"
                                    />
                                </div>
                            </div>

                            {/* Quick Presets */}
                            <div className="flex bg-white border border-slate-200 rounded-md p-1 shadow-sm">
                                <button onClick={setFilterMonth} className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded transition-all">Month</button>
                                <button onClick={setFilterYTD} className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded transition-all">YTD</button>
                                <button onClick={clearFilters} className="px-2 py-1.5 text-xs font-bold text-red-500 hover:bg-red-50 rounded transition-all" title="Clear All">
                                    <X size={14} />
                                </button>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-3 w-full xl:w-auto">
                            <button 
                                onClick={handleDownloadCSV}
                                className="flex-1 xl:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-sm hover:shadow-md"
                            >
                                <Download size={16} />
                                <span className="hidden sm:inline">Export CSV</span>
                            </button>
                            <button 
                                onClick={handlePrint}
                                className="flex-1 xl:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all bg-slate-900 hover:bg-slate-800 text-white shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                            >
                                <Printer size={16} />
                                <span className="hidden sm:inline">Print Report</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Dashboard View */}
                {activeTab === 'dashboard' && (
                    <div className="animate-fade-in print-break-inside">
                        {/* KPI Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8 no-print">
                            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <DollarSign size={64} className="text-emerald-600" />
                                </div>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Net Profit</p>
                                <div className="flex items-baseline gap-2 relative z-10">
                                    <h3 className="text-3xl font-extrabold text-slate-900">{formatCurrency(processedData.stats.totalInvoicedProfit)}</h3>
                                </div>
                                <div className="h-1 w-full bg-slate-100 mt-4 rounded-full overflow-hidden">
                                    <div className="h-full bg-emerald-500 w-3/4"></div>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <TrendingUp size={64} className="text-blue-600" />
                                </div>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Profit Margin</p>
                                <div className="flex items-baseline gap-2 relative z-10">
                                    <h3 className="text-3xl font-extrabold text-blue-600">{processedData.stats.profitMargin.toFixed(1)}%</h3>
                                </div>
                                <div className="h-1 w-full bg-slate-100 mt-4 rounded-full overflow-hidden">
                                    <div className="h-full bg-blue-500 w-1/2"></div>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <AlertCircle size={64} className="text-amber-600" />
                                </div>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Pending Files</p>
                                <div className="flex items-baseline gap-2 relative z-10">
                                    <h3 className="text-3xl font-extrabold text-amber-600">{processedData.unbilled.length}</h3>
                                    <span className="text-sm font-semibold text-slate-400">Unbilled</span>
                                </div>
                                <div className="h-1 w-full bg-slate-100 mt-4 rounded-full overflow-hidden">
                                    <div className="h-full bg-amber-500 w-1/4"></div>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <BarChartIcon size={64} className="text-slate-600" />
                                </div>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Total Revenue</p>
                                <div className="flex items-baseline gap-2 relative z-10">
                                    <h3 className="text-3xl font-extrabold text-slate-800">{formatCurrency(processedData.stats.totalInvoicedRevenue)}</h3>
                                </div>
                                <div className="h-1 w-full bg-slate-100 mt-4 rounded-full overflow-hidden">
                                    <div className="h-full bg-slate-500 w-full"></div>
                                </div>
                            </div>
                        </div>

                        {/* Charts Row */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8 print-break-inside">
                            <div className="lg:col-span-2 bg-white p-8 rounded-xl shadow-sm border border-slate-200 print-break-inside">
                                <div className="flex justify-between items-center mb-8">
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-900">Financial Overview</h3>
                                        <p className="text-sm text-slate-500">Revenue vs Expenses (Invoiced)</p>
                                    </div>
                                </div>
                                <div className="h-80 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={[
                                                { name: 'Revenue', amount: processedData.stats.totalInvoicedRevenue, color: '#3B82F6' },
                                                { name: 'Expenses', amount: processedData.stats.totalInvoicedExpense, color: '#EF4444' },
                                                { name: 'Profit', amount: processedData.stats.totalInvoicedProfit, color: '#10B981' },
                                            ]}
                                            layout="vertical"
                                            margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#E5E7EB" />
                                            <XAxis type="number" tickFormatter={(val) => `$${val/1000}k`} stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} fontWeight={600} />
                                            <YAxis dataKey="name" type="category" width={80} stroke="#475569" fontSize={12} fontWeight={600} tickLine={false} axisLine={false} />
                                            <Tooltip 
                                                cursor={{fill: '#F8FAFC'}}
                                                formatter={(value) => formatCurrency(value)} 
                                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', padding: '12px 16px' }} 
                                            />
                                            <Bar dataKey="amount" radius={[0, 6, 6, 0]} barSize={40}>
                                                {
                                                    [0,1,2].map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={['#3B82F6', '#EF4444', '#10B981'][index]} />
                                                    ))
                                                }
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 print-break-inside flex flex-col">
                                <div className="flex justify-between items-center mb-6">
                                    <h3 className="text-lg font-bold text-slate-900">Top Customers</h3>
                                    <span className="text-xs text-slate-500 font-bold bg-slate-100 px-2 py-1 rounded">PROFIT</span>
                                </div>
                                <div className="h-64 w-full relative flex-grow">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <RePieChart>
                                            <Pie
                                                data={processedData.stats.pieData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={80}
                                                paddingAngle={4}
                                                dataKey="value"
                                                cornerRadius={6}
                                                stroke="none"
                                            >
                                                {processedData.stats.pieData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }} />
                                        </RePieChart>
                                    </ResponsiveContainer>
                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                        <div className="text-center">
                                            <span className="block text-3xl font-extrabold text-slate-900">{processedData.stats.pieData.length}</span>
                                            <span className="text-xs text-slate-400 uppercase tracking-wider font-bold">Clients</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="mt-4 space-y-3">
                                    {processedData.stats.pieData.map((entry, index) => (
                                        <div key={index} className="flex items-center justify-between text-xs group cursor-default p-1 hover:bg-slate-50 rounded transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className="w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-sm" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                                                <span className="text-slate-600 font-bold truncate max-w-[140px]" title={entry.name}>{entry.name}</span>
                                            </div>
                                            <span className="font-bold text-slate-900">{formatCurrency(entry.value)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* List Views (Shared for Invoiced/Unbilled) */}
                {(activeTab === 'invoiced' || activeTab === 'unbilled') && (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-fade-in print-break-inside">
                        {/* Toolbar */}
                        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/50 no-print">
                             <div className="relative w-full sm:w-96">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                <input 
                                    type="text" 
                                    placeholder={`Search ${activeTab === 'invoiced' ? 'Invoices' : 'Unbilled'}...`}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-11 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm"
                                />
                             </div>
                             
                             {activeTab === 'unbilled' && (
                                <div className="flex items-center gap-2 text-xs font-bold text-amber-700 bg-amber-50 px-4 py-2 rounded-lg border border-amber-200/60">
                                    <AlertCircle size={14} />
                                    <span>Zeroed Expenses applied to unbilled items</span>
                                </div>
                             )}
                        </div>
                        
                        {/* Print Only Title for List Views */}
                        <div className="print-only p-4 border-b border-slate-200">
                             <h3 className="text-xl font-bold text-slate-900 uppercase tracking-wider">{activeTab} Report</h3>
                        </div>

                        {/* Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                                    <tr>
                                        <SortableHeader label="File No" sortKey="FILE NO" sortConfig={sortConfig} onSort={requestSort} />
                                        <SortableHeader label="Customer" sortKey="CUSTOMER NAME" sortConfig={sortConfig} onSort={requestSort} />
                                        <SortableHeader label="Route" sortKey="PORT OF LOAD NAME" sortConfig={sortConfig} onSort={requestSort} />
                                        <SortableHeader label="ETD" sortKey="ETD" sortConfig={sortConfig} onSort={requestSort} />
                                        {activeTab === 'invoiced' && <SortableHeader label="Inv Date" sortKey="DATE INVOICED" sortConfig={sortConfig} onSort={requestSort} />}
                                        <SortableHeader label="Revenue" sortKey="_revenue" align="right" sortConfig={sortConfig} onSort={requestSort} />
                                        <SortableHeader label="Expense" sortKey="_expense" align="right" sortConfig={sortConfig} onSort={requestSort} />
                                        <SortableHeader label="Profit" sortKey="_profit" align="right" sortConfig={sortConfig} onSort={requestSort} />
                                        <SortableHeader label="Status" sortKey="_status" align="center" sortConfig={sortConfig} onSort={requestSort} />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {getFilteredList(activeTab === 'invoiced' ? processedData.invoiced : processedData.unbilled).length === 0 ? (
                                        <tr>
                                            <td colSpan="9" className="px-6 py-24 text-center text-slate-400">
                                                <div className="flex flex-col items-center justify-center">
                                                    <div className="bg-slate-50 p-4 rounded-full mb-3 shadow-sm">
                                                        <Search size={32} className="text-slate-300" />
                                                    </div>
                                                    <p className="font-semibold text-slate-500">No records found matching your filters.</p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        getFilteredList(activeTab === 'invoiced' ? processedData.invoiced : processedData.unbilled).map((row, idx) => (
                                            <tr key={idx} className="hover:bg-blue-50/30 transition-colors group">
                                                <td className="px-6 py-4 font-bold text-blue-600 group-hover:text-blue-700">{row['FILE NO']}</td>
                                                <td className="px-6 py-4 text-slate-700 font-medium">
                                                    <div className="truncate max-w-[200px]" title={row['CUSTOMER NAME']}>
                                                        {row['CUSTOMER NAME']}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-slate-500 text-xs font-medium">
                                                    <div className="flex flex-col">
                                                        <span className="truncate max-w-[140px] text-slate-700">{row['PORT OF LOAD NAME']}</span>
                                                        <span className="text-slate-300 text-[10px] my-0.5 font-bold">TO</span>
                                                        <span className="truncate max-w-[140px] text-slate-700">{row['PORT OF DCHG NAME']}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-slate-600 whitespace-nowrap tabular-nums">{row['ETD']}</td>
                                                {activeTab === 'invoiced' && (
                                                    <td className="px-6 py-4 text-slate-600 whitespace-nowrap tabular-nums">{row['DATE INVOICED']}</td>
                                                )}
                                                <td className="px-6 py-4 text-right text-slate-700 font-bold tabular-nums">
                                                    {formatCurrency(row._revenue)}
                                                    {row._originalRevenue && row._originalRevenue !== row._revenue && (
                                                        <span className="ml-1 text-[10px] text-slate-400 line-through decoration-slate-400 block no-print opacity-60 font-normal">
                                                            {formatCurrency(parseFloat(row._originalRevenue))}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-right text-rose-600 font-bold tabular-nums">
                                                    {formatCurrency(row._expense)}
                                                    {row._originalExpense && row._originalExpense !== row._expense && (
                                                        <span className="ml-1 text-[10px] text-slate-400 line-through decoration-slate-400 block no-print opacity-60 font-normal">
                                                            {formatCurrency(parseFloat(row._originalExpense))}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className={`px-6 py-4 text-right font-extrabold tabular-nums ${row._profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                    {formatCurrency(row._profit)}
                                                    {row._originalProfit && row._originalProfit !== row._profit && (
                                                        <span className="ml-1 text-[10px] text-slate-400 line-through decoration-slate-400 block no-print opacity-60 font-normal">
                                                            {formatCurrency(parseFloat(row._originalProfit))}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${
                                                        row._status === 'Invoiced' 
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                                        : 'bg-amber-50 text-amber-700 border-amber-200'
                                                    }`}>
                                                        {row._status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </>
        )}
      </main>
    </div>
  );
}