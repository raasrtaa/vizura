'use client';
import { useState, useMemo, useEffect } from 'react';
import { Outfit } from 'next/font/google';
import Navbar from '../../components/Navbar';
import {
  Search, Filter, ShieldAlert, Package,
  CheckCircle2, Clock, MoreHorizontal,
  MapPin, ShieldCheck, X, ReceiptText, Truck,
  ChevronDown, ChevronLeft, ChevronRight, ArrowUpDown
} from 'lucide-react';

const sans = Outfit({ subsets: ['latin'] });
const card = 'bg-white rounded-2xl border border-[#E6EBE3]';
const ctrl = 'cursor-pointer flex items-center gap-2 text-sm font-medium text-[#25503D] bg-white border border-[#E6EBE3] px-3.5 py-2 rounded-xl hover:bg-[#EEF4EA]';
const menu = 'absolute right-0 top-11 z-30 bg-white border border-[#E6EBE3] rounded-xl shadow-xl py-1.5 w-48 max-h-60 overflow-y-auto';
const option = (on: boolean) => `cursor-pointer w-full text-left px-4 py-2 text-sm hover:bg-[#EEF4EA] ${on ? 'bg-[#DFF0DD] text-[#25503D] font-medium' : 'text-[#16291D]'}`;

// "15 Jun 2026, 14:00" -> angka yang bisa diurutkan
const MONTHS: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, Mei: 4, Jun: 5, Jul: 6, Agu: 7, Agt: 7, Sep: 8, Okt: 9, Nov: 10, Des: 11 };
const toTime = (value: string) => {
  const [day, month, year, hour = '0', minute = '0'] = String(value).split(/[\s,:]+/);
  return new Date(Number(year), MONTHS[month] ?? 0, Number(day), Number(hour), Number(minute)).getTime() || 0;
};

export interface OrderData {
  id: string;
  customer: string;
  location: string;
  items: number;
  total: string;
  status: 'Diproses' | 'Dikirim' | 'Selesai' | 'Dibatalkan' | 'Ditahan';
  date: string;
  fraudRisk: 'Low' | 'Medium' | 'High';
  alert?: string;
}

function ActionToast({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="fixed top-6 right-6 z-[90] bg-white border border-[#C5D1B5] shadow-xl rounded-2xl px-4 py-3 flex items-center gap-3 max-w-sm">
      <ShieldCheck size={22} className="text-[#4C8458] shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#16291D]">Aksi berhasil</p>
        <p className="text-xs text-[#6B7A6E]">{message}</p>
      </div>
      <button onClick={onClose} aria-label="Tutup" className="cursor-pointer text-[#6B7A6E] p-1 shrink-0"><X size={16} /></button>
    </div>
  );
}

export default function OrderManagementPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [activeTab, setActiveTab] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('Semua');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [sortOrder, setSortOrder] = useState<'Terbaru' | 'Terlama'>('Terbaru');
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [selectedOrder, setSelectedOrder] = useState<OrderData | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
    async function fetchOrders() {
      try {
        const res = await fetch('/api/orders', { cache: 'no-store' });
        if (res.ok) {
          const rawData = await res.json();
          // Mapping snake_case ke camelCase
          setOrders(rawData.map((o: any) => ({
            id: o.id,
            customer: o.customer,
            location: o.location,
            items: o.items,
            total: o.total,
            status: o.status,
            date: o.date,
            fraudRisk: o.fraud_risk,
            alert: o.alert
          })));
        }
      } catch (err) {
        console.error('Gagal menarik data orders', err);
      }
    }
    fetchOrders();
  }, []);

  const uniqueLocations = useMemo(
    () => ['Semua', ...Array.from(new Set(orders.map(o => o.location)))],
    [orders]
  );

  const heldOrders = orders.filter(o => o.fraudRisk === 'High' && o.status === 'Ditahan');
  const fraudAlertOrder = heldOrders[0];

  const filteredOrders = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const result = orders.filter(order => {
      const matchesTab = activeTab === 'Semua'
        || order.status === (activeTab === 'Ditahan (AI)' ? 'Ditahan' : activeTab);
      const matchesSearch = order.id.toLowerCase().includes(q) || order.customer.toLowerCase().includes(q);
      const matchesLocation = selectedLocation === 'Semua' || order.location === selectedLocation;
      return matchesTab && matchesSearch && matchesLocation;
    });
    return result.sort((a, b) => sortOrder === 'Terbaru' ? toTime(b.date) - toTime(a.date) : toTime(a.date) - toTime(b.date));
  }, [orders, activeTab, searchQuery, selectedLocation, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedOrders = filteredOrders.slice((safePage - 1) * pageSize, safePage * pageSize);
  const goPage = (n: number) => setPage(Math.max(1, Math.min(n, totalPages)));

  const handleRejectFraud = (idToReject: string) => {
    // Hanya mengubah tampilan. Tambahkan PUT/PATCH ke Supabase untuk menyimpan status.
    setOrders(prev => prev.map(o =>
      o.id === idToReject ? { ...o, status: 'Dibatalkan', fraudRisk: 'Low' } : o
    ));
    setActiveTab('Semua');
    setPage(1);
    setToast(`Pesanan ${idToReject} berhasil ditolak & dibatalkan.`);
    setTimeout(() => setToast(null), 4000);
  };

  if (!isMounted) return null;

  return (
    <div className={`${sans.className} flex flex-col grow bg-[#EEF1EC] min-h-screen min-w-0`}>
      <div className="flex flex-col pb-16">
        <Navbar />

        <main className="m-3 md:m-6 p-3 md:p-5 rounded-3xl bg-white flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl md:text-2xl font-semibold text-[#16291D]">Manajemen pesanan</h1>
              <p className="text-sm text-[#6B7A6E]">Kelola transaksi, pengiriman, dan investigasi anomali</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <button onClick={() => { setShowSortDropdown(!showSortDropdown); setShowFilterDropdown(false); }} className={ctrl}>
                  <ArrowUpDown size={15} /> Urutkan: {sortOrder} <ChevronDown size={14} />
                </button>
                {showSortDropdown && (
                  <div className={menu}>
                    {(['Terbaru', 'Terlama'] as const).map(opt => (
                      <button key={opt} onClick={() => { setSortOrder(opt); setPage(1); setShowSortDropdown(false); }} className={option(sortOrder === opt)}>{opt}</button>
                    ))}
                  </div>
                )}
              </div>
              <div className="relative">
                <button onClick={() => { setShowFilterDropdown(!showFilterDropdown); setShowSortDropdown(false); }} className={ctrl}>
                  <Filter size={15} /> Wilayah: {selectedLocation.split(',')[0]} <ChevronDown size={14} />
                </button>
                {showFilterDropdown && (
                  <div className={menu}>
                    {uniqueLocations.map(loc => (
                      <button key={loc} onClick={() => { setSelectedLocation(loc); setPage(1); setShowFilterDropdown(false); }} className={option(selectedLocation === loc)}>{loc}</button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard title="Total pesanan" value={orders.length} icon={<Package size={16} />} />
            <StatCard title="Sedang diproses" value={orders.filter(o => o.status === 'Diproses').length} icon={<Clock size={16} />} />
            <StatCard title="Berhasil terkirim" value={orders.filter(o => o.status === 'Selesai').length} icon={<CheckCircle2 size={16} />} />
            <StatCard title="Investigasi fraud" value={heldOrders.length} icon={<ShieldAlert size={16} />} alert={heldOrders.length > 0} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`${card} lg:col-span-8 p-4 flex flex-col gap-3 lg:h-[650px] min-w-0`}>
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6F9955]" />
                <input
                  type="text"
                  placeholder="Cari Order ID atau nama pelanggan..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                  className="w-full pl-10 pr-4 py-2.5 border border-[#E6EBE3] rounded-xl text-sm text-[#16291D] focus:outline-none focus:ring-2 focus:ring-[#7BA05A]"
                />
              </div>

              <div className="flex gap-1 bg-[#F4F7F2] p-1 rounded-xl overflow-x-auto shrink-0 sm:self-start">
                {['Semua', 'Diproses', 'Dikirim', 'Ditahan (AI)'].map(label => (
                  <button
                    key={label}
                    onClick={() => { setActiveTab(label); setPage(1); }}
                    className={`cursor-pointer shrink-0 px-4 py-1.5 rounded-lg text-sm ${activeTab === label ? 'bg-white text-[#16291D] font-medium shadow-sm' : 'text-[#6B7A6E]'}`}
                  >
                    {label}
                    {label === 'Ditahan (AI)' && heldOrders.length > 0 && <span className="inline-block ml-1.5 w-2 h-2 bg-[#B93838] rounded-full" />}
                  </button>
                ))}
              </div>

              <div className="overflow-auto grow rounded-xl border border-[#E6EBE3]">
                <table className="w-full min-w-[600px] text-sm text-left">
                  <thead className="sticky top-0 bg-[#F4F7F2] z-10">
                    <tr className="text-[#6B7A6E] text-xs">
                      {['Order ID', 'Pelanggan', 'Total & item', 'Status', 'Aksi'].map(h => (
                        <th key={h} className="py-3 px-4 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedOrders.length > 0 ? paginatedOrders.map(order => (
                      <tr key={order.id} className={`border-t border-[#E6EBE3] hover:bg-[#F4F7F2] ${order.fraudRisk === 'High' ? 'bg-[#FDF3F3]' : ''}`}>
                        <td className="py-3 px-4">
                          <p className={`font-semibold ${order.fraudRisk === 'High' ? 'text-[#B93838]' : 'text-[#25503D]'}`}>{order.id}</p>
                          <p className="text-xs text-[#6B7A6E]">{order.date}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#16291D]">{order.customer}</p>
                          <p className="text-xs text-[#6B7A6E] flex items-center gap-1"><MapPin size={11} /> {order.location}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#16291D] tabular-nums">{order.total}</p>
                          <p className="text-xs text-[#6B7A6E]">{order.items} barang</p>
                        </td>
                        <td className="py-3 px-4"><StatusBadge status={order.status} /></td>
                        <td className="py-3 px-4">
                          <button onClick={() => setSelectedOrder(order)} aria-label={`Detail ${order.id}`} className="cursor-pointer p-2 border border-[#E6EBE3] text-[#25503D] hover:bg-[#25503D] hover:text-white rounded-lg">
                            <MoreHorizontal size={16} />
                          </button>
                        </td>
                      </tr>
                    )) : (
                      <tr><td colSpan={5} className="py-12 text-center text-[#6B7A6E]">Tidak ada pesanan yang ditemukan.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              {filteredOrders.length > 0 && (
                <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-[#6B7A6E]">
                  <p>Menampilkan {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredOrders.length)} dari {filteredOrders.length} transaksi</p>
                  <div className="flex gap-1 items-center">
                    <button onClick={() => goPage(safePage - 1)} disabled={safePage === 1} aria-label="Sebelumnya" className="cursor-pointer p-1.5 border border-[#E6EBE3] rounded-lg disabled:opacity-40"><ChevronLeft size={14} /></button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(n => n === 1 || n === totalPages || Math.abs(n - safePage) <= 1)
                      .map(n => (
                        <button key={n} onClick={() => goPage(n)} className={`cursor-pointer w-7 h-7 rounded-lg ${safePage === n ? 'bg-[#25503D] text-white' : 'hover:bg-[#EEF4EA]'}`}>{n}</button>
                      ))}
                    <button onClick={() => goPage(safePage + 1)} disabled={safePage === totalPages} aria-label="Berikutnya" className="cursor-pointer p-1.5 border border-[#E6EBE3] rounded-lg disabled:opacity-40"><ChevronRight size={14} /></button>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 flex flex-col gap-4 lg:h-[650px]">
              {fraudAlertOrder ? (
                <div className="bg-[#25503D] rounded-2xl p-5 text-white shrink-0">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="bg-[#B93838] p-2 rounded-lg"><ShieldAlert size={18} /></div>
                    <div>
                      <h3 className="font-semibold">Aksi diperlukan</h3>
                      <p className="text-xs text-[#C5D1B5]">Deteksi fraud AI</p>
                    </div>
                  </div>
                  <p className="text-sm font-medium">Order {fraudAlertOrder.id}</p>
                  <p className="text-xs text-[#DFF0DD] leading-relaxed mt-1 mb-4">{fraudAlertOrder.alert || 'Anomali terdeteksi.'}</p>
                  <div className="flex gap-2">
                    <button onClick={() => handleRejectFraud(fraudAlertOrder.id)} className="cursor-pointer flex-1 bg-white text-[#B93838] text-sm font-medium py-2 rounded-xl">Tolak transaksi</button>
                    <button onClick={() => setSelectedOrder(fraudAlertOrder)} className="cursor-pointer flex-1 border border-white/40 text-sm font-medium py-2 rounded-xl hover:bg-white/10">Tinjau</button>
                  </div>
                </div>
              ) : (
                <div className="bg-[#DFF0DD] rounded-2xl p-5 text-center text-[#25503D] shrink-0">
                  <ShieldCheck size={32} className="mx-auto mb-2" />
                  <h3 className="font-semibold">Sistem aman</h3>
                  <p className="text-xs">Tidak ada anomali terdeteksi saat ini.</p>
                </div>
              )}

              <div className={`${card} p-5 grow overflow-y-auto`}>
                <h3 className="font-semibold text-[#16291D] mb-4">Log aktivitas AI</h3>
                <div className="flex flex-col gap-4">
                  {fraudAlertOrder ? (
                    <LogItem time="Baru saja" icon={<ShieldAlert size={14} />} danger text={`Menahan transaksi ${fraudAlertOrder.id} (skor risiko: 94/100)`} />
                  ) : (
                    <LogItem time="Baru saja" icon={<ShieldCheck size={14} />} text="Sistem mendisinfeksi potensi ancaman keamanan." />
                  )}
                  <LogItem time="10 menit lalu" icon={<ShieldCheck size={14} />} text="Memverifikasi otomatis 45 pembayaran." />
                  <LogItem time="1 jam lalu" icon={<Package size={14} />} text="Meneruskan 12 pesanan ke vendor logistik." />
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#0F2318]/40 backdrop-blur-sm cursor-pointer" onClick={() => setSelectedOrder(null)} />
          <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl relative p-5 md:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-[#16291D]">Detail pesanan</h2>
                <p className="text-sm text-[#4C8458]">{selectedOrder.id}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)} aria-label="Tutup" className="cursor-pointer p-2 bg-[#EEF4EA] text-[#25503D] rounded-full"><X size={18} /></button>
            </div>
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedOrder.status} />
              <p className="text-xs text-[#6B7A6E]">{selectedOrder.date}</p>
            </div>
            {selectedOrder.fraudRisk === 'High' && (
              <div className="bg-[#FDF3F3] p-4 rounded-2xl flex gap-3 text-[#B93838]">
                <ShieldAlert size={20} className="shrink-0" />
                <div>
                  <p className="text-sm font-semibold">Peringatan keamanan</p>
                  <p className="text-xs">{selectedOrder.alert}</p>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className={`${card} p-4`}>
                <p className="flex items-center gap-2 text-xs text-[#4C8458] mb-2"><ReceiptText size={15} /> Penagihan</p>
                <p className="text-sm font-medium text-[#16291D]">{selectedOrder.customer}</p>
                <p className="text-xs text-[#6B7A6E]">BCA Virtual Account<br />Telah dibayar</p>
              </div>
              <div className={`${card} p-4`}>
                <p className="flex items-center gap-2 text-xs text-[#4C8458] mb-2"><Truck size={15} /> Pengiriman</p>
                <p className="text-sm font-medium text-[#16291D]">{selectedOrder.location}</p>
                <p className="text-xs text-[#6B7A6E]">JNE Express (Reguler)<br />Resi: belum tersedia</p>
              </div>
            </div>
            <div className="border-t border-[#E6EBE3] pt-4 flex items-center justify-between gap-3">
              <p className="text-xs text-[#6B7A6E]">Total pembayaran<br />{selectedOrder.items} barang (termasuk ongkir)</p>
              <p className="text-2xl md:text-3xl font-semibold text-[#16291D]">{selectedOrder.total}</p>
            </div>
            <div className="flex gap-3">
              {selectedOrder.fraudRisk === 'High' && selectedOrder.status === 'Ditahan' && (
                <button onClick={() => { handleRejectFraud(selectedOrder.id); setSelectedOrder(null); }} className="cursor-pointer flex-1 bg-[#B93838] text-white font-medium py-3 rounded-xl">Tolak pesanan</button>
              )}
              <button onClick={() => setSelectedOrder(null)} className="cursor-pointer flex-1 bg-[#25503D] text-white font-medium py-3 rounded-xl">Tutup detail</button>
            </div>
          </div>
        </div>
      )}

      {toast && <ActionToast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

function StatCard({ title, value, icon, alert }: { title: string; value: number; icon: React.ReactNode; alert?: boolean }) {
  return (
    <div className={`${card} p-4`}>
      <div className="flex items-center gap-2">
        <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${alert ? 'bg-[#FBE9E9] text-[#B93838]' : 'bg-[#DFF0DD] text-[#25503D]'}`}>{icon}</div>
        <p className="text-sm font-medium text-[#6B7A6E]">{title}</p>
      </div>
      <p className="text-3xl font-semibold text-[#16291D] tabular-nums mt-2">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Selesai: 'bg-[#DFF0DD] text-[#25503D]',
    Dikirim: 'bg-[#E6ECD0] text-[#586636]',
    Diproses: 'bg-[#C3DCA2] text-[#25503D]',
    Ditahan: 'bg-[#FBE9E9] text-[#B93838]',
  };
  return <span className={`text-xs font-medium px-3 py-1 rounded-lg ${styles[status] ?? 'bg-gray-100 text-gray-600'}`}>{status}</span>;
}

function LogItem({ time, icon, text, danger }: { time: string; icon: React.ReactNode; text: string; danger?: boolean }) {
  return (
    <div className="flex gap-3">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${danger ? 'bg-[#FBE9E9] text-[#B93838]' : 'bg-[#DFF0DD] text-[#25503D]'}`}>{icon}</div>
      <div>
        <p className="text-sm text-[#16291D]">{text}</p>
        <p className="text-xs text-[#6B7A6E]">{time}</p>
      </div>
    </div>
  );
}