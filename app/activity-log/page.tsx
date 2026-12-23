'use client';
import { useState, useMemo } from 'react';
import Navbar from '../../components/Navbar';
import AiChat from '../../components/AiChat';
import {
  Search, Filter, Download, Activity, 
  PlusCircle, Edit3, Trash2, ShieldAlert, 
  Clock, Database, User, ChevronLeft, ChevronRight, X, ChevronDown,
  LogIn
} from 'lucide-react';

// ─── Types & Constants ────────────────────────────────────────────────────────

type ActionType = 'CREATE' | 'UPDATE' | 'DELETE' | 'ALERT' | 'AUTH';
type ModuleType = 'Semua' | 'Produk' | 'Pesanan' | 'Marketing' | 'Sistem' | 'Keamanan';

interface ActivityLog {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: ActionType;
  module: Exclude<ModuleType, 'Semua'>;
  description: string;
  ipAddress: string;
}

// ─── Dummy Data (Simulasi Log Database) ───────────────────────────────────────
const mockLogs: ActivityLog[] = [
  { id: 'LOG-8910', timestamp: '2026-06-17T08:25:10', user: 'Rahma Sarita', role: 'Super Admin', action: 'UPDATE', module: 'Produk', description: 'Memperbarui stok "Luminous Serum Extract" (+50 unit)', ipAddress: '192.168.1.45' },
  { id: 'LOG-8909', timestamp: '2026-06-17T08:12:05', user: 'Rahma Sarita', role: 'Super Admin', action: 'CREATE', module: 'Produk', description: 'Menambahkan produk baru "Matte Velvet Lipstik"', ipAddress: '192.168.1.45' },
  { id: 'LOG-8908', timestamp: '2026-06-16T22:45:00', user: 'System AI', role: 'Bot', action: 'ALERT', module: 'Keamanan', description: 'Menahan pesanan #VZ-265082 (Indikasi Fraud - IP Moscow)', ipAddress: 'Auto-resolved' },
  { id: 'LOG-8907', timestamp: '2026-06-16T15:30:22', user: 'Budi (Gudang)', role: 'Staff', action: 'UPDATE', module: 'Pesanan', description: 'Mengubah status pesanan #VZ-265081 menjadi "Dikirim"', ipAddress: '114.122.10.5' },
  { id: 'LOG-8906', timestamp: '2026-06-16T14:10:00', user: 'Rahma Sarita', role: 'Super Admin', action: 'DELETE', module: 'Marketing', description: 'Menghapus kupon kedaluwarsa "LIPQUEEN"', ipAddress: '192.168.1.45' },
  { id: 'LOG-8905', timestamp: '2026-06-16T09:05:11', user: 'System Auto', role: 'System', action: 'CREATE', module: 'Sistem', description: 'Backup database harian berhasil dijalankan', ipAddress: 'Localhost' },
  { id: 'LOG-8904', timestamp: '2026-06-15T18:20:00', user: 'Rahma Sarita', role: 'Super Admin', action: 'AUTH', module: 'Sistem', description: 'Login berhasil ke Dasbor Admin', ipAddress: '192.168.1.45' },
  { id: 'LOG-8903', timestamp: '2026-06-15T10:15:33', user: 'Siska (Marketing)', role: 'Admin', action: 'CREATE', module: 'Marketing', description: 'Membuat kupon baru "GLOWSALE25" (Diskon 25%)', ipAddress: '114.122.10.12' },
  { id: 'LOG-8902', timestamp: '2026-06-14T23:59:59', user: 'System AI', role: 'Bot', action: 'UPDATE', module: 'Produk', description: 'Penyesuaian status stok otomatis (3 produk menjadi "Menipis")', ipAddress: 'Auto-resolved' },
  { id: 'LOG-8901', timestamp: '2026-06-14T11:22:15', user: 'Rahma Sarita', role: 'Super Admin', action: 'DELETE', module: 'Produk', description: 'Menghapus produk "Old Formula Cleanser" dari katalog', ipAddress: '192.168.1.45' },
  { id: 'LOG-8900', timestamp: '2026-06-14T08:00:00', user: 'Anonim', role: 'Guest', action: 'ALERT', module: 'Keamanan', description: 'Gagal login 5x berturut-turut pada akun Admin', ipAddress: '103.45.22.11' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDateTime(isoString: string) {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).format(date);
}

const ACTION_STYLES: Record<ActionType, { icon: React.ReactNode, color: string, bg: string, label: string }> = {
  CREATE: { icon: <PlusCircle size={14} />, color: 'text-emerald-600', bg: 'bg-emerald-100', label: 'Tambah' },
  UPDATE: { icon: <Edit3 size={14} />, color: 'text-blue-600', bg: 'bg-blue-100', label: 'Edit' },
  DELETE: { icon: <Trash2 size={14} />, color: 'text-rose-600', bg: 'bg-rose-100', label: 'Hapus' },
  ALERT:  { icon: <ShieldAlert size={14} />, color: 'text-amber-600', bg: 'bg-amber-100', label: 'Peringatan' },
  AUTH:   { icon: <LogIn size={14} />, color: 'text-purple-600', bg: 'bg-purple-100', label: 'Otentikasi' },
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ActivityLogPage() {
  const [logs] = useState<ActivityLog[]>(mockLogs);
  const [search, setSearch] = useState('');
  const [filterModule, setFilterModule] = useState<ModuleType>('Semua');
  const [filterAction, setFilterAction] = useState<ActionType | 'Semua'>('Semua');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Filter Logic
  const filteredLogs = useMemo(() => {
    let result = [...logs];
    
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(l => 
        l.description.toLowerCase().includes(q) || 
        l.user.toLowerCase().includes(q) || 
        l.id.toLowerCase().includes(q)
      );
    }
    
    if (filterModule !== 'Semua') {
      result = result.filter(l => l.module === filterModule);
    }

    if (filterAction !== 'Semua') {
      result = result.filter(l => l.action === filterAction);
    }

    return result;
  }, [logs, search, filterModule, filterAction]);

  // Pagination Logic
  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedLogs = filteredLogs.slice((safePage - 1) * pageSize, safePage * pageSize);

  // Stats
  const todayLogsCount = logs.filter(l => l.timestamp.includes('2026-06-17')).length;
  const alertCount = logs.filter(l => l.action === 'ALERT').length;

  return (
    <div className="flex flex-col grow min-h-screen relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #F8FAFC 0%, #EEF2FF 50%, #F5F3FF 100%)' }}>

      {/* Decorative Background */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-slate-300/30 blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full bg-indigo-300/20 blur-[120px]" />
      </div>

      <div className="relative z-10 flex flex-col grow pb-24">
        <Navbar />
        
        <main className="p-6 flex flex-col gap-5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold text-indigo-500 uppercase tracking-widest mb-1 flex items-center gap-1"><Activity size={10}/> System Audit Trail</p>
              <h1 className="text-xl font-bold text-slate-800">Log Aktivitas</h1>
              <p className="text-xs text-slate-500 mt-0.5">Pantau semua perubahan data, otentikasi, dan peringatan keamanan sistem.</p>
            </div>
            <button className="cursor-pointer flex items-center gap-2 text-sm font-semibold text-indigo-600 bg-white px-4 py-2.5 rounded-xl border border-indigo-100 hover:bg-indigo-50 transition-colors shadow-sm">
              <Download size={16}/> Export CSV
            </button>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard title="Total Log (Hari Ini)" value={String(todayLogsCount)} icon={<Activity size={18}/>} color="indigo" />
            <MetricCard title="Peringatan Keamanan" value={String(alertCount)} icon={<ShieldAlert size={18}/>} color="rose" alert={alertCount > 0} />
            <MetricCard title="Modul Teraktif" value="Produk" icon={<Database size={18}/>} color="teal" />
            <MetricCard title="Pengguna Aktif" value="3" icon={<User size={18}/>} color="purple" />
          </div>

          {/* Main Log Table Container */}
          <div className="rounded-2xl border border-white/60 p-5 bg-white/60 backdrop-blur-xl shadow-sm">
            
            {/* Filters Toolbar */}
            <div className="flex flex-wrap gap-3 items-center justify-between mb-6">
              
              {/* Search Bar */}
              <div className="relative w-72">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                <input 
                  type="text" 
                  value={search} 
                  onChange={e => { setSearch(e.target.value); setPage(1); }} 
                  placeholder="Cari aktivitas, pengguna, atau ID..." 
                  className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-slate-200 bg-white/80 text-slate-700 focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400 transition-all" 
                />
                {search && <button onClick={()=>{setSearch(''); setPage(1);}} className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500"><X size={13}/></button>}
              </div>

              {/* Select Filters */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <select 
                    value={filterModule} 
                    onChange={e => { setFilterModule(e.target.value as ModuleType); setPage(1); }}
                    className="cursor-pointer appearance-none pl-4 pr-9 py-2 border border-slate-200 bg-white/80 rounded-xl text-sm font-semibold text-slate-600 focus:outline-none focus:border-indigo-400"
                  >
                    <option value="Semua">Semua Modul</option>
                    <option value="Produk">Produk</option>
                    <option value="Pesanan">Pesanan</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Keamanan">Keamanan</option>
                    <option value="Sistem">Sistem</option>
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>

                <div className="relative">
                  <select 
                    value={filterAction} 
                    onChange={e => { setFilterAction(e.target.value as any); setPage(1); }}
                    className="cursor-pointer appearance-none pl-4 pr-9 py-2 border border-slate-200 bg-white/80 rounded-xl text-sm font-semibold text-slate-600 focus:outline-none focus:border-indigo-400"
                  >
                    <option value="Semua">Semua Aksi</option>
                    <option value="CREATE">Tambah Data</option>
                    <option value="UPDATE">Edit Data</option>
                    <option value="DELETE">Hapus Data</option>
                    <option value="ALERT">Peringatan</option>
                    <option value="AUTH">Otentikasi</option>
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] text-slate-500 uppercase tracking-wider">
                    <th className="pb-3 px-2 font-bold">Waktu & ID</th>
                    <th className="pb-3 px-2 font-bold">Aktivitas</th>
                    <th className="pb-3 px-2 font-bold">Deskripsi</th>
                    <th className="pb-3 px-2 font-bold">Pengguna</th>
                    <th className="pb-3 px-2 font-bold text-right">IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">
                        <Activity size={32} className="mx-auto mb-3 opacity-30" />
                        <p className="font-medium text-sm">Tidak ada log aktivitas yang sesuai.</p>
                      </td>
                    </tr>
                  ) : (
                    paginatedLogs.map((log) => {
                      const style = ACTION_STYLES[log.action];
                      return (
                        <tr key={log.id} className="border-b border-slate-100 hover:bg-white/50 transition-colors">
                          
                          {/* Waktu & ID */}
                          <td className="py-3 px-2 align-top">
                            <div className="flex items-center gap-1.5 text-[#2D1B69] font-bold">
                              <Clock size={12} className="text-slate-400" />
                              <span className="text-xs">{formatDateTime(log.timestamp).split(' ')[1]}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                              {formatDateTime(log.timestamp).split(' ')[0]} · {log.id}
                            </div>
                          </td>

                          {/* Action Badge & Module */}
                          <td className="py-3 px-2 align-top">
                            <div className="flex flex-col gap-1.5 items-start">
                              <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${style.bg} ${style.color}`}>
                                {style.icon} {style.label}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                                Modul: {log.module}
                              </span>
                            </div>
                          </td>

                          {/* Description */}
                          <td className="py-3 px-2 align-top max-w-md">
                            <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                              {log.description}
                            </p>
                          </td>

                          {/* User Info */}
                          <td className="py-3 px-2 align-top">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-[10px]">
                                {log.user.charAt(0)}
                              </div>
                              <div>
                                <p className="text-xs font-bold text-slate-800 leading-tight">{log.user}</p>
                                <p className="text-[10px] font-medium text-slate-500">{log.role}</p>
                              </div>
                            </div>
                          </td>

                          {/* IP Address */}
                          <td className="py-3 px-2 align-top text-right">
                            <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">
                              {log.ipAddress}
                            </span>
                          </td>

                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filteredLogs.length > 0 && (
              <div className="flex justify-between items-center mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500">
                <p>Menampilkan {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredLogs.length)} dari {filteredLogs.length} aktivitas</p>
                <div className="flex gap-1">
                  <button onClick={() => setPage(safePage - 1)} disabled={safePage === 1} className="cursor-pointer px-2 py-1 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">
                    <ChevronLeft size={14} />
                  </button>
                  <span className="px-3 py-1 font-bold text-slate-700">Hal {safePage} / {totalPages}</span>
                  <button onClick={() => setPage(safePage + 1)} disabled={safePage === totalPages} className="cursor-pointer px-2 py-1 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
            
          </div>
        </main>
      </div>

      <div className="fixed bottom-6 right-6 z-[9999]"><AiChat /></div>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

interface MetricCardProps { title: string; value: string; icon: React.ReactNode; color: 'indigo' | 'teal' | 'rose' | 'purple'; alert?: boolean; }

function MetricCard({ title, value, icon, color, alert }: MetricCardProps) {
  const c = {
    indigo: { bg: 'bg-indigo-100', text: 'text-indigo-600' },
    teal:   { bg: 'bg-teal-100', text: 'text-teal-600' },
    rose:   { bg: 'bg-rose-100', text: 'text-rose-600' },
    purple: { bg: 'bg-purple-100', text: 'text-purple-600' },
  }[color];

  return (
    <div className={`rounded-2xl bg-white/80 p-4 border flex items-center gap-4 ${alert ? 'border-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.1)]' : 'border-white'}`}>
      <div className={`w-10 h-10 ${c.bg} ${c.text} rounded-xl flex items-center justify-center`}>
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{title}</p>
        <p className={`text-lg font-black ${alert && Number(value) > 0 ? 'text-rose-600' : 'text-slate-800'}`}>{value}</p>
      </div>
    </div>
  );
}