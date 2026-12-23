'use client';
import { useState, useMemo, useEffect } from 'react';
import { Outfit } from 'next/font/google';
import Navbar from '../../components/Navbar';
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts';
import {
  Search, ArrowDownLeft, ArrowDownRight, ArrowUpRight,
  Wallet, Receipt, TrendingUp, ChevronLeft, ChevronRight,
  Calendar, X, DownloadCloud, Download
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const sans = Outfit({ subsets: ['latin'] });
const card = 'bg-white rounded-2xl border border-[#E6EBE3]';
const pager = 'cursor-pointer min-w-7 h-7 flex items-center justify-center rounded-lg border border-[#E6EBE3] disabled:opacity-40';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
// "15 Jun 2026, 14:00" -> angka yang bisa diurutkan
const toTime = (value: string) => {
  const [day, month, year, hour = '0', minute = '0'] = value.split(/[\s,:]+/);
  return new Date(Number(year), Math.max(0, MONTHS.indexOf(month)), Number(day), Number(hour), Number(minute)).getTime() || 0;
};
const sumBy = (list: FinancialTransaction[], type: 'in' | 'out') =>
  list.filter(t => t.type === type && t.status === 'Berhasil').reduce((sum, t) => sum + t.amount, 0);
// Perubahan terhadap tahun sebelumnya; kosong jika tidak ada pembanding
const change = (now: number, before: number) =>
  before > 0 ? `${now >= before ? '+' : ''}${((now - before) / before * 100).toFixed(1)}%` : undefined;

interface FinancialTransaction {
  id: string;
  date: string;
  category: string;
  desc: string;
  type: 'in' | 'out';
  amount: number;
  status: 'Berhasil' | 'Pending' | 'Gagal';
  rawYear: string;
}

const formatRp = (angka: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);

export default function TransactionsPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedDateFilter, setSelectedDateFilter] = useState('Semua Waktu');
  const [selectedInvoice, setSelectedInvoice] = useState<FinancialTransaction | null>(null);
  const [allTransactions, setAllTransactions] = useState<FinancialTransaction[]>([]);

  useEffect(() => {
    setTimeout(() => setIsMounted(true), 0);
    async function fetchData() {
      try {
        const { data: trxData, error: trxError } = await supabase.from('transactions').select('*');
        if (trxError) throw trxError;

        if (trxData) {
          setAllTransactions(trxData.map((t: Record<string, string | number>) => ({
            id: String(t.id),
            date: String(t.date),
            category: String(t.category),
            desc: String(t.description),
            type: t.type as 'in' | 'out',
            amount: Number(t.amount),
            status: t.status as 'Berhasil' | 'Pending' | 'Gagal',
            rawYear: String(t.raw_year)
          })).sort((a, b) => toTime(b.date) - toTime(a.date)));
        }
      } catch (err) {
        console.error(err);
      }
    }
    fetchData();
  }, []);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return allTransactions.filter(trx => {
      const matchesTab = activeTab === 'Semua' || trx.type === (activeTab === 'Pemasukan' ? 'in' : 'out');
      const matchesSearch = [trx.id, trx.desc, trx.category].some(v => v.toLowerCase().includes(q));
      const matchesYear = selectedDateFilter === 'Semua Waktu' || trx.rawYear === selectedDateFilter;
      return matchesTab && matchesSearch && matchesYear;
    });
  }, [allTransactions, activeTab, searchQuery, selectedDateFilter]);

  // Ringkasan dan grafik hanya mengikuti filter tahun, tidak terpengaruh tab atau pencarian
  const years = useMemo(() => Array.from(new Set(allTransactions.map(t => t.rawYear))).sort(), [allTransactions]);
  const periodTransactions = useMemo(
    () => allTransactions.filter(t => selectedDateFilter === 'Semua Waktu' || t.rawYear === selectedDateFilter),
    [allTransactions, selectedDateFilter]
  );

  const summaryMetrics = useMemo(() => {
    const income = sumBy(periodTransactions, 'in');
    const expense = sumBy(periodTransactions, 'out');
    const balance = income - expense;
    const margin = income > 0 ? (balance / income) * 100 : 0;

    const previous = allTransactions.filter(t => Number(t.rawYear) === Number(selectedDateFilter) - 1);
    const prevIncome = sumBy(previous, 'in');
    const prevExpense = sumBy(previous, 'out');
    return {
      balance, income, expense, margin: parseFloat(margin.toFixed(1)),
      incomeTrend: change(income, prevIncome),
      expenseTrend: change(expense, prevExpense),
      balanceTrend: change(balance, prevIncome - prevExpense),
    };
  }, [allTransactions, periodTransactions, selectedDateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedTransactions = filteredTransactions.slice(startIndex, startIndex + itemsPerPage);

  // Per bulan untuk satu tahun, per tahun untuk "Semua Waktu"
  const dynamicCashflowChart = useMemo(() => {
    const allTime = selectedDateFilter === 'Semua Waktu';
    return (allTime ? years : MONTHS).map(name => {
      const list = periodTransactions.filter(t => allTime ? t.rawYear === name : t.date.split(' ')[1] === name);
      return { name, in: sumBy(list, 'in'), out: sumBy(list, 'out') };
    });
  }, [periodTransactions, years, selectedDateFilter]);

  const dynamicExpensePie = useMemo(() => {
    const sumOf = (category: string) => periodTransactions
      .filter(t => t.type === 'out' && t.status === 'Berhasil' && t.category === category)
      .reduce((sum, t) => sum + t.amount, 0);
    const mkt = sumOf('Marketing & Iklan');
    const plat = sumOf('Biaya Platform');
    const shp = sumOf('Pengiriman');
    const totalExp = mkt + plat + shp || 1;
    return [
      { name: 'Marketing & Iklan', value: Math.round((mkt / totalExp) * 100), color: '#25503D' },
      { name: 'Biaya Platform', value: Math.round((plat / totalExp) * 100), color: '#7BA05A' },
      { name: 'Biaya Pengiriman', value: Math.round((shp / totalExp) * 100), color: '#C3DCA2' },
    ].filter(item => item.value > 0);
  }, [periodTransactions]);

  const handleDownloadPDF = () => {
    if (!selectedInvoice) return;
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    const rows = [
      ['ID Referensi', selectedInvoice.id],
      ['Tanggal Transaksi', selectedInvoice.date],
      ['Kategori Transaksi', selectedInvoice.category],
      ['Keterangan Tambahan', selectedInvoice.desc],
      ['Status Pembayaran', selectedInvoice.status],
    ].map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('');
    doc.open();
    doc.write(`<html><head><title>Invoice_${selectedInvoice.id}</title><style>
      body { font-family: Helvetica, Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; color: #16291D; }
      .center { text-align: center; }
      .logo { font-size: 28px; font-weight: 900; color: #25503D; }
      .box { background: #EEF4EA; border-radius: 16px; padding: 30px; margin: 30px 0; }
      .amount { font-size: 36px; font-weight: 900; margin: 8px 0 0; }
      table { width: 100%; border-collapse: collapse; font-size: 14px; }
      th, td { padding: 16px; text-align: left; border-bottom: 1px solid #E6EBE3; }
      th { width: 35%; color: #6B7A6E; font-weight: 600; }
      .footer { margin-top: 60px; font-size: 11px; color: #999; line-height: 1.6; }
    </style></head><body>
      <div class="center"><div class="logo">VIZURA</div><div>Tanda Terima Transaksi Resmi</div></div>
      <div class="box center"><div>Total Transaksi</div><p class="amount">${selectedInvoice.type === 'in' ? '+' : '-'}${formatRp(selectedInvoice.amount)}</p></div>
      <table>${rows}</table>
      <div class="footer center">Dicetak secara otomatis dari Sistem Vizura Business Intelligence pada ${new Date().toLocaleString('id-ID')}<br>Dokumen ini sah dikeluarkan oleh komputer tanpa tanda tangan basah.</div>
    </body></html>`);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus(); iframe.contentWindow?.print();
      setTimeout(() => { document.body.removeChild(iframe); }, 1000);
    }, 250);
  };

  const handleExportCSV = () => {
    const headers = ['ID Transaksi', 'Tanggal', 'Kategori', 'Deskripsi', 'Tipe', 'Jumlah (Rp)', 'Status'];
    const rows = filteredTransactions.map(t => [
      t.id, `"${t.date}"`, t.category, `"${t.desc}"`, t.type === 'in' ? 'Pemasukan' : 'Pengeluaran', t.amount, t.status
    ]);
    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'Laporan_Keuangan_Vizura.csv');
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  if (!isMounted) return null;

  return (
    <div className={`${sans.className} flex flex-col grow bg-[#EEF1EC] min-h-screen min-w-0`}>
      <div className="flex flex-col pb-16">
        <Navbar />

        <main className="m-3 md:m-6 p-3 md:p-5 rounded-3xl bg-white flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl md:text-2xl font-semibold text-[#16291D]">Buku kas & keuangan</h1>
              <p className="text-sm text-[#6B7A6E]">Analisis arus kas masuk dan pengeluaran operasional</p>
            </div>
            <div className="flex gap-2">
              <div className="relative">
                <button onClick={() => setIsFilterOpen(!isFilterOpen)} className="cursor-pointer flex items-center gap-2 text-sm font-medium text-[#25503D] border border-[#E6EBE3] px-3.5 py-2 rounded-xl hover:bg-[#EEF4EA]">
                  <Calendar size={15} /> {selectedDateFilter === 'Semua Waktu' ? 'Filter tahun' : `Tahun ${selectedDateFilter}`}
                </button>
                {isFilterOpen && (
                  <div className="absolute left-0 sm:left-auto sm:right-0 top-11 w-44 bg-white border border-[#E6EBE3] shadow-xl rounded-xl py-1.5 z-20">
                    {['Semua Waktu', ...years].map(filter => (
                      <button
                        key={filter}
                        onClick={() => { setSelectedDateFilter(filter); setIsFilterOpen(false); setCurrentPage(1); }}
                        className={`cursor-pointer w-full text-left px-4 py-2 text-sm hover:bg-[#EEF4EA] ${selectedDateFilter === filter ? 'bg-[#DFF0DD] text-[#25503D] font-medium' : 'text-[#16291D]'}`}
                      >
                        {filter === 'Semua Waktu' ? 'Semua tahun' : `Tahun ${filter}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button onClick={handleExportCSV} className="cursor-pointer flex items-center gap-2 text-sm font-medium text-white bg-[#25503D] px-3.5 py-2 rounded-xl hover:bg-[#1D4231]">
                <Download size={15} /> Export CSV
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <StatCard title="Saldo saat ini" value={formatRp(summaryMetrics.balance)} icon={<Wallet size={16} />} trend={summaryMetrics.balanceTrend} />
            <StatCard title="Total pemasukan" value={formatRp(summaryMetrics.income)} icon={<ArrowDownLeft size={16} />} trend={summaryMetrics.incomeTrend} />
            <StatCard title="Total pengeluaran" value={formatRp(summaryMetrics.expense)} icon={<ArrowUpRight size={16} />} trend={summaryMetrics.expenseTrend} lowerIsBetter />
            <StatCard title="Margin keuntungan" value={`${summaryMetrics.margin}%`} icon={<TrendingUp size={16} />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`${card} lg:col-span-8 p-4 flex flex-col gap-3 min-w-0`}>
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6F9955]" />
                <input
                  type="text"
                  placeholder="Cari transaksi..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="w-full pl-10 pr-10 py-2.5 border border-[#E6EBE3] rounded-xl text-sm text-[#16291D] focus:outline-none focus:ring-2 focus:ring-[#7BA05A]"
                />
                {searchQuery && (
                  <button onClick={() => { setSearchQuery(''); setCurrentPage(1); }} aria-label="Hapus pencarian" className="cursor-pointer absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7A6E]"><X size={15} /></button>
                )}
              </div>

              <div className="flex gap-1 bg-[#F4F7F2] p-1 rounded-xl overflow-x-auto shrink-0 sm:self-start">
                {[['Semua', 'Semua arus kas'], ['Pemasukan', 'Pemasukan'], ['Pengeluaran', 'Pengeluaran']].map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => { setActiveTab(key); setCurrentPage(1); }}
                    className={`cursor-pointer shrink-0 px-4 py-1.5 rounded-lg text-sm ${activeTab === key ? 'bg-white text-[#16291D] font-medium shadow-sm' : 'text-[#6B7A6E]'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto grow rounded-xl border border-[#E6EBE3]">
                <table className="w-full min-w-[640px] text-sm text-left">
                  <thead className="bg-[#F4F7F2]">
                    <tr className="text-[#6B7A6E] text-xs">
                      {['Transaksi', 'Kategori', 'Jumlah', 'Status', 'Aksi'].map(h => (
                        <th key={h} className={`py-3 px-3 font-medium ${h === 'Jumlah' ? 'text-right' : ''}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTransactions.length > 0 ? paginatedTransactions.map(trx => (
                      <tr key={trx.id} className="border-t border-[#E6EBE3] hover:bg-[#F4F7F2]">
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center ${trx.type === 'in' ? 'bg-[#DFF0DD] text-[#25503D]' : 'bg-[#FBE9E9] text-[#B93838]'}`}>
                              {trx.type === 'in' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                            </div>
                            <div>
                              <p className="font-medium text-[#16291D] truncate max-w-52" title={trx.desc}>{trx.desc}</p>
                              <p className="text-xs text-[#6B7A6E]">{trx.id}, {trx.date}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="whitespace-nowrap text-xs text-[#586636] bg-[#EEF4EA] px-2.5 py-1 rounded-lg">{trx.category}</span>
                        </td>
                        <td className={`py-3 px-3 text-right font-semibold whitespace-nowrap tabular-nums ${trx.type === 'in' ? 'text-[#4C8458]' : 'text-[#16291D]'}`}>
                          {trx.type === 'in' ? '+' : '-'}{formatRp(trx.amount)}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`text-xs font-medium px-2.5 py-1 rounded-lg ${trx.status === 'Berhasil' ? 'bg-[#DFF0DD] text-[#25503D]' : trx.status === 'Pending' ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>{trx.status}</span>
                        </td>
                        <td className="py-3 px-3">
                          <button onClick={() => setSelectedInvoice(trx)} aria-label={`Invoice ${trx.id}`} className="cursor-pointer p-2 border border-[#E6EBE3] text-[#25503D] hover:bg-[#25503D] hover:text-white rounded-lg"><Receipt size={15} /></button>
                        </td>
                      </tr>
                    )) : (
                      <tr><td colSpan={5} className="py-10 text-center text-[#6B7A6E]">Tidak ada data keuangan.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              {filteredTransactions.length > 0 && (
                <div className="flex flex-wrap gap-2 items-center justify-between text-xs text-[#6B7A6E]">
                  <p>Menampilkan {startIndex + 1}–{Math.min(startIndex + itemsPerPage, filteredTransactions.length)} dari {filteredTransactions.length}</p>
                  <div className="flex gap-1 items-center">
                    <button onClick={() => setCurrentPage(Math.max(1, safePage - 1))} disabled={safePage === 1} aria-label="Sebelumnya" className={pager}><ChevronLeft size={14} /></button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(n => n === 1 || n === totalPages || Math.abs(n - safePage) <= 1)
                      .map((n, i, arr) => (
                        <div key={n} className="flex items-center">
                          {i > 0 && arr[i - 1] !== n - 1 && <span className="px-1">...</span>}
                          <button onClick={() => setCurrentPage(n)} className={`${pager} ${safePage === n ? 'bg-[#25503D] text-white' : ''}`}>{n}</button>
                        </div>
                      ))}
                    <button onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))} disabled={safePage === totalPages} aria-label="Berikutnya" className={pager}><ChevronRight size={14} /></button>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 flex flex-col gap-4 min-w-0">
              <div className={`${card} p-5`}>
                <h3 className="font-semibold text-[#16291D]">Tren arus kas</h3>
                <p className="text-xs text-[#6B7A6E] mb-3">{selectedDateFilter === 'Semua Waktu' ? 'Per tahun' : `Per bulan, ${selectedDateFilter}`}</p>
                <div className="flex gap-4 text-xs text-[#6B7A6E] mb-3">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#25503D]" /> Masuk</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#A6C582]" /> Keluar</span>
                </div>
                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%" minWidth={1}>
                    <BarChart data={dynamicCashflowChart} barGap={1}>
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#6B7A6E' }} />
                      <Tooltip cursor={{ fill: '#F4F7F2' }} contentStyle={{ borderRadius: 12, border: '1px solid #E6EBE3', fontSize: 11 }} formatter={((value: unknown) => [formatRp(Number(value)), '']) as unknown as never} />
                      <Bar dataKey="in" fill="#25503D" radius={[4, 4, 0, 0] as unknown as never} maxBarSize={10} name="Pemasukan" />
                      <Bar dataKey="out" fill="#A6C582" radius={[4, 4, 0, 0] as unknown as never} maxBarSize={10} name="Pengeluaran" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className={`${card} p-5`}>
                <h3 className="font-semibold text-[#16291D]">Komposisi biaya</h3>
                <p className="text-xs text-[#6B7A6E]">Analisis mutasi</p>
                <div className="relative h-40 my-2">
                  <ResponsiveContainer width="100%" height="100%" minWidth={1}>
                    <PieChart>
                      <Pie data={dynamicExpensePie} innerRadius={48} outerRadius={68} paddingAngle={3} dataKey="value" stroke="none">
                        {dynamicExpensePie.map(entry => <Cell key={entry.name} fill={entry.color} />)}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E6EBE3', fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-xs text-[#6B7A6E]">Margin</span>
                    <span className="text-base font-semibold text-[#25503D]">{summaryMetrics.margin}%</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {dynamicExpensePie.map(item => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-[#16291D]"><span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span>
                      <span className="text-[#6B7A6E]">{item.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {selectedInvoice && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="absolute inset-0 bg-[#0F2318]/40 backdrop-blur-sm cursor-pointer" onClick={() => setSelectedInvoice(null)} />
          <div className="bg-white w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl relative p-5 md:p-6 flex flex-col gap-4">
            <div className="flex justify-between items-start">
              <div className="w-11 h-11 bg-[#DFF0DD] rounded-xl flex items-center justify-center text-[#25503D]"><Receipt size={20} /></div>
              <button onClick={() => setSelectedInvoice(null)} aria-label="Tutup" className="cursor-pointer p-2 bg-[#EEF4EA] text-[#25503D] rounded-full"><X size={18} /></button>
            </div>
            <div className="text-center">
              <p className="text-xs text-[#6B7A6E]">Total transaksi</p>
              <p className="text-3xl font-semibold text-[#16291D]">{selectedInvoice.type === 'in' ? '+' : '-'}{formatRp(selectedInvoice.amount)}</p>
            </div>
            <div className="bg-[#F4F7F2] rounded-2xl p-4 flex flex-col gap-3 text-xs">
              {[['ID referensi', selectedInvoice.id], ['Tanggal', selectedInvoice.date], ['Kategori', selectedInvoice.category]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <span className="text-[#6B7A6E]">{k}</span>
                  <span className="font-medium text-[#16291D] text-right">{v}</span>
                </div>
              ))}
              <div className="border-t border-[#E6EBE3] pt-3">
                <p className="text-[#6B7A6E]">Keterangan</p>
                <p className="font-medium text-[#16291D]">{selectedInvoice.desc}</p>
              </div>
            </div>
            <button onClick={handleDownloadPDF} className="cursor-pointer w-full flex items-center justify-center gap-2 bg-[#25503D] text-white font-medium py-3 rounded-xl hover:bg-[#1D4231]">
              <DownloadCloud size={16} /> Cetak & unduh PDF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, trend, lowerIsBetter }: { title: string; value: string; icon: React.ReactNode; trend?: string; lowerIsBetter?: boolean }) {
  const isUp = trend?.startsWith('+') ?? false;
  const isGood = isUp !== !!lowerIsBetter;
  return (
    <div className={`${card} p-4`}>
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 shrink-0 rounded-lg bg-[#DFF0DD] text-[#25503D] flex items-center justify-center">{icon}</div>
        <p className="text-sm font-medium text-[#6B7A6E]">{title}</p>
      </div>
      <p className="text-xl md:text-2xl font-semibold text-[#16291D] tabular-nums break-words mt-2 mb-1.5">{value}</p>
      {trend && (
        <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-lg ${isGood ? 'bg-[#DFF0DD] text-[#25503D]' : 'bg-[#FBE9E9] text-[#B93838]'}`}>
          {isUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />} {trend} dari tahun lalu
        </span>
      )}
    </div>
  );
}