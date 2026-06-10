import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Search, 
  School, 
  Monitor, 
  Users, 
  Loader2, 
  AlertCircle,
  Database
} from 'lucide-react';

// Fungsi bantuan untuk membaca dan memproses CSV
const parseCSV = (text) => {
  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let insideQuotes = false;
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];
    
    if (char === '"' && insideQuotes && nextChar === '"') {
      currentCell += '"';
      i++;
    } else if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === ',' && !insideQuotes) {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (char === '\n' && !insideQuotes) {
      currentRow.push(currentCell.trim());
      if (currentRow.length > 1 || currentRow[0] !== '') rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else if (char !== '\r') {
      currentCell += char;
    }
  }
  if (currentCell || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.length > 1 || currentRow[0] !== '') rows.push(currentRow);
  }
  return rows;
};

export default function App() {
  const [data, setData] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // State untuk Filter
  const [filters, setFilters] = useState({
    "NAMA SEKOLAH": "",
    "PDT": "",
    "PDP1": "",
    "PDP 1": "", // Dimasukkan sebagai sandaran jika terdapat variasi nama column
    "PDP 2": "",
    "PDP 3": "", // Ditambah untuk kesinambungan
    "PDP 4": "",
    "PERANTI GURU 1": "",
    "PERANTI GURU 2": ""
  });

  const sheetUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vS4vesGhl7Ux-ZRi9ZJaUsJP7c20Rgmc64_BEO3IJzK2sSOMKM50iSuBVeasyDwwC4svWL1rfg7f4GG/pub?output=csv";

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await fetch(sheetUrl);
        if (!response.ok) throw new Error("Gagal mengambil data dari Google Sheet");
        
        const csvText = await response.text();
        const parsedData = parseCSV(csvText);
        
        if (parsedData.length > 0) {
          // Normalisasi headers (buang spaces berlebihan)
          const rawHeaders = parsedData[0].map(h => h.trim());
          setHeaders(rawHeaders);
          
          // Map data kepada format objek
          const rowData = parsedData.slice(1).map(row => {
            const obj = {};
            rawHeaders.forEach((header, index) => {
              obj[header] = row[index] || "";
            });
            return obj;
          });
          
          setData(rowData);
        }
        setLoading(false);
      } catch (err) {
        setError(err.message);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Pengendali perubahan filter
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  // Logik tapisan data (Filter Logic)
  const filteredData = useMemo(() => {
    return data.filter(row => {
      return Object.entries(filters).every(([key, value]) => {
        if (!value) return true; // Abaikan jika filter kosong
        
        // Semak jika column wujud dalam data
        const rowValue = row[key];
        if (rowValue === undefined) return true; // Abaikan jika header tak wujud

        if (key === "NAMA SEKOLAH") {
          // Carian teks untuk nama sekolah (case-insensitive)
          return rowValue.toLowerCase().includes(value.toLowerCase());
        }
        
        // Exact match untuk dropdown (PDT, PDP, PERANTI GURU)
        return rowValue === value;
      });
    });
  }, [data, filters]);

  // Ekstrak nilai unik untuk dropdown filters
  const uniqueValues = useMemo(() => {
    const values = {};
    Object.keys(filters).forEach(key => {
      if (key !== "NAMA SEKOLAH") {
        const uniqueSet = new Set(data.map(item => item[key]).filter(Boolean));
        values[key] = Array.from(uniqueSet).sort();
      }
    });
    return values;
  }, [data, filters]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-800">
        <Loader2 className="w-12 h-12 animate-spin text-blue-600 mb-4" />
        <h2 className="text-xl font-semibold">Memuatkan Data Dashboard...</h2>
        <p className="text-sm text-slate-500">Menyambung ke pangkalan data Google Sheet</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center border-t-4 border-red-500">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Ralat Sambungan</h2>
          <p className="text-slate-600 mb-6">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Cuba Semula
          </button>
        </div>
      </div>
    );
  }

  // Senarai kolum filter dropdown yang relevan mengikut header sedia ada
  const dropdownFilters = ["PDT", "PDP1", "PDP 2", "PDP 4", "PERANTI GURU 1", "PERANTI GURU 2"].filter(key => headers.includes(key));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
              <LayoutDashboard className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">LATIHAN DIGITAL PERANTI SEWAAN</h1>
              <p className="text-sm text-slate-500 font-medium">Dashboard Analitik Pendidikan Profesional</p>
            </div>
          </div>
        </header>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
            <div className="p-4 bg-emerald-100 text-emerald-600 rounded-full">
              <School className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Jumlah Sekolah Tersenarai</p>
              <p className="text-3xl font-bold text-slate-800">{filteredData.length}</p>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
            <div className="p-4 bg-purple-100 text-purple-600 rounded-full">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Jumlah Keseluruhan Rekod (Asal)</p>
              <p className="text-3xl font-bold text-slate-800">{data.length}</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
            <div className="p-4 bg-amber-100 text-amber-600 rounded-full">
              <Monitor className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Jumlah Tapisan Aktif</p>
              <p className="text-3xl font-bold text-slate-800">
                {Object.values(filters).filter(v => v !== "").length}
              </p>
            </div>
          </div>
        </div>

        {/* Filter Section */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Search className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-slate-800">Panel Tapisan Data (Filter)</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Filter: NAMA SEKOLAH */}
            <div className="flex flex-col">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Carian Nama Sekolah</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Taip nama sekolah..."
                  value={filters["NAMA SEKOLAH"]}
                  onChange={(e) => handleFilterChange("NAMA SEKOLAH", e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            {/* Dropdown Filters */}
            {dropdownFilters.map(key => (
              <div key={key} className="flex flex-col">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{key}</label>
                <select
                  value={filters[key]}
                  onChange={(e) => handleFilterChange(key, e.target.value)}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm appearance-none cursor-pointer"
                >
                  <option value="">Semua {key}</option>
                  {uniqueValues[key]?.map(val => (
                    <option key={val} value={val}>{val}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          
          {/* Butang Reset Filter */}
          <div className="flex justify-end pt-2">
            <button 
              onClick={() => {
                const reset = {};
                Object.keys(filters).forEach(k => reset[k] = "");
                setFilters(reset);
              }}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors"
            >
              Reset Semua Tapisan
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              Jadual Data Sekolah & Penyelaras ICT
            </h2>
            <span className="text-sm font-medium bg-blue-100 text-blue-700 py-1 px-3 rounded-full">
              Memaparkan {filteredData.length} baris
            </span>
          </div>
          
          <div className="overflow-x-auto">
            <div className="max-h-[600px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-sm whitespace-nowrap">
                <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                  <tr>
                    {headers.map((header, index) => (
                      <th key={index} className="px-6 py-4 font-semibold text-slate-600 border-b border-slate-200">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredData.length > 0 ? (
                    filteredData.map((row, rowIndex) => (
                      <tr key={rowIndex} className="hover:bg-blue-50/50 transition-colors">
                        {headers.map((header, colIndex) => (
                          <td key={colIndex} className="px-6 py-3 text-slate-700">
                            {row[header] || "-"}
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={headers.length} className="px-6 py-12 text-center text-slate-500">
                        Tiada data yang sepadan dengan tapisan carian anda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}