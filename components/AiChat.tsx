'use client';
import { useState, useRef, useEffect } from 'react';
import { Outfit } from 'next/font/google';
import { MessageSquareText, Send, X, Bot, User, Maximize2, Minimize2, Loader2, GripHorizontal, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Order, formatRp, toAmount, yearOf, isSale, totalOf, fetchOrders } from '../data/orderUtils';

const sans = Outfit({ subsets: ['latin'] });
const iconBtn = 'cursor-pointer p-1.5 rounded-lg text-[#C5D1B5] hover:bg-white/10 hover:text-white';

interface Message { role: 'bot' | 'user'; text: string; }

interface ProductItem { name: string; category?: string; sales: number; stock: number; price: number; }
interface Trx { type: 'in' | 'out'; amount: number; status: string; raw_year: string | number; }
interface ChatData { orders: Order[]; products: ProductItem[]; trx: Trx[]; }

const num = (n: number) => Number(n).toLocaleString('id-ID');
// Sama dengan aturan di halaman Inventory Insights
const minStock = (p: ProductItem) => Math.max(30, Math.floor(Number(p.sales) * 0.05));

function buildReply(text: string, { orders, products, trx }: ChatData): string {
  const q = text.toLowerCase();
  const year = q.match(/20\d\d/)?.[0];
  const period = year ? `tahun ${year}` : 'semua tahun';
  const list = year ? orders.filter(o => yearOf(o.date) === year) : orders;
  const noProducts = 'Data produk belum tersedia.';
  const lines = (items: ProductItem[], info: (p: ProductItem) => string) => items.map(p => `• **${p.name}**: ${info(p)}`).join('\n');
  const bySales = () => [...products].sort((a, b) => Number(b.sales) - Number(a.sales));
  const sold = (p: ProductItem) => `${num(p.sales)} terjual, stok ${num(p.stock)}`;

  const product = products.find(p => q.includes(p.name.toLowerCase()));
  if (product) {
    return `**${product.name}** (${product.category ?? '-'})\n• Terjual: **${num(product.sales)} unit**\n• Stok: **${num(product.stock)} unit**${Number(product.stock) <= minStock(product) ? ' (menipis)' : ''}\n• Estimasi omset: **${formatRp(product.price * product.sales)}**`;
  }
  if (/prediksi|forecast|proyeksi/.test(q)) return 'Fitur prediksi belum tersedia karena belum ada model peramalan yang tersambung.';

  // Urutan penting: maksud yang spesifik dicek sebelum kata umum seperti "penjualan"
  if (/stok|stock|habis|restock|kosong/.test(q)) {
    if (!products.length) return noProducts;
    const low = products.filter(p => Number(p.stock) <= minStock(p)).sort((a, b) => a.stock - b.stock);
    if (!low.length) return 'Semua stok masih di atas batas minimum.';
    return `Ada **${low.length}** produk dengan stok menipis atau habis. Yang paling mendesak:\n${lines(low.slice(0, 5), p => `sisa ${num(p.stock)} (min. ${minStock(p)})`)}`;
  }
  if (/rendah|kurang laku|tidak laku|ga ?k? laku|sedikit|terbawah|terendah|sepi/.test(q)) {
    return products.length ? `Produk dengan penjualan terendah:\n${lines(bySales().slice(-5).reverse(), sold)}` : noProducts;
  }
  if (/laris|paling laku|tertinggi|terbanyak|\btop\b|produk.*terjual/.test(q)) {
    return products.length ? `Produk terlaris:\n${lines(bySales().slice(0, 5), sold)}` : noProducts;
  }
  if (/pemasukan|pengeluaran|biaya|saldo|laba|untung|\bkas\b/.test(q)) {
    const sum = (type: string) => trx.filter(t => t.type === type && t.status === 'Berhasil' && (!year || String(t.raw_year) === year)).reduce((s, t) => s + Number(t.amount), 0);
    return `Buku kas ${period}:\n• Pemasukan: **${formatRp(sum('in'))}**\n• Pengeluaran: **${formatRp(sum('out'))}**\n• Saldo: **${formatRp(sum('in') - sum('out'))}**`;
  }
  if (/fraud|anomali|ditahan|mencurigakan/.test(q)) {
    const held = list.filter(o => o.status === 'Ditahan');
    return held.length
      ? `Ada **${held.length}** pesanan ditahan (${period}):\n${held.slice(0, 5).map(o => `• **${o.id}**: ${formatRp(toAmount(o.total))}`).join('\n')}`
      : `Tidak ada pesanan ditahan (${period}).`;
  }
  if (/pendapatan|penjualan|omset|omzet/.test(q)) {
    const sales = list.filter(isSale);
    return `Nilai penjualan ${period}: **${formatRp(totalOf(sales))}** dari **${num(sales.length)}** pesanan (di luar yang batal dan ditahan).`;
  }
  if (/transaksi|order|pesanan/.test(q)) {
    const count = (status: string) => list.filter(o => o.status === status).length;
    return `Total pesanan ${period}: **${num(list.length)}**\n• Selesai: ${count('Selesai')}\n• Dikirim: ${count('Dikirim')}\n• Diproses: ${count('Diproses')}\n• Dibatalkan: ${count('Dibatalkan')}\n• Ditahan: ${count('Ditahan')}`;
  }
  return 'Maaf, saya belum paham. Saya bisa menjawab soal stok, produk terlaris atau kurang laku, penjualan, pesanan, buku kas, pesanan ditahan, atau satu nama produk. Contoh: "penjualan 2025".';
}

const initialGreeting: Message = {
  role: 'bot',
  text: 'Halo Admin! Saya AI Vizura. Tanyakan tentang produk, penjualan, stok, atau anomali data.'
};

export default function AiChat() {
  const [isMounted, setIsMounted] = useState(false);
  const [isWideScreen, setIsWideScreen] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isFull, setIsFull] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([initialGreeting]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<ChatData>({ orders: [], products: [], trx: [] });
  const [dataStatus, setDataStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  // Dimuat ulang tiap chat dibuka agar sama dengan data di halaman
  useEffect(() => {
    if (!isOpen) return;
    setTimeout(() => setDataStatus('loading'), 0);
    Promise.all([
      fetchOrders(),
      fetch('/api/products', { cache: 'no-store' }).then(r => r.json()),
      supabase.from('transactions').select('*'),
    ]).then(([orders, products, t]) => {
      if (!Array.isArray(products) || t.error) throw new Error('Gagal memuat data');
      setData({ orders, products, trx: t.data as Trx[] });
      setDataStatus('ready');
    }).catch(() => setDataStatus('error'));
  }, [isOpen]);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleResize = () => setIsWideScreen(window.innerWidth >= 640);
    const timer = window.setTimeout(() => { setIsMounted(true); handleResize(); }, 0);
    window.addEventListener('resize', handleResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    const move = (e: MouseEvent) => setPosition({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
    const up = () => setIsDragging(false);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
  }, [isDragging]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, isOpen]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isFull || !isWideScreen) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
  };

  const handleClearChat = () => {
    if (window.confirm('Hapus seluruh riwayat percakapan?')) setMessages([initialGreeting]);
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading || dataStatus === 'loading') return;
    setMessages(prev => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 600));
    const reply = dataStatus === 'ready' ? buildReply(text, data) : 'Data belum berhasil dimuat. Tutup lalu buka lagi chat ini.';
    setMessages(prev => [...prev, { role: 'bot', text: reply }]);
    setLoading(false);
  };

  const renderText = (text: string) => text.split('\n').map((line, idx) => (
    <span key={idx} className="block mb-1">
      {line.split('**').map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part))}
    </span>
  ));

  if (!isMounted) return null;

  return (
    <div className={sans.className}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Buka AI Vizura"
        className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-[9999] cursor-pointer bg-[#25503D] text-white p-4 rounded-full shadow-lg hover:bg-[#1D4231] hover:scale-105 transition-all"
      >
        <MessageSquareText size={22} />
      </button>

      {isOpen && (
        <div
          className={`fixed z-[10000] bg-white border border-[#E6EBE3] shadow-2xl flex flex-col overflow-hidden ${isFull
            ? 'inset-0'
            : 'bottom-24 right-4 left-4 sm:left-auto sm:right-8 sm:w-[420px] h-[70vh] sm:h-[600px] rounded-3xl'}`}
          style={!isFull && isWideScreen ? { transform: `translate(${position.x}px, ${position.y}px)` } : undefined}
        >
          <div
            onMouseDown={handleMouseDown}
            title={!isFull && isWideScreen ? 'Tahan dan geser untuk memindahkan' : ''}
            className={`flex justify-between items-center px-4 py-3 bg-[#0F2318] text-white ${isFull ? '' : 'sm:cursor-grab sm:active:cursor-grabbing'}`}
          >
            <div className="flex items-center gap-3">
              {!isFull && <GripHorizontal size={16} className="text-[#7BA05A] hidden sm:block" />}
              <div>
                <p className="text-sm font-semibold">AI Vizura Analyst</p>
                <p className="text-xs text-[#C5D1B5]">{dataStatus === 'ready' ? `${data.products.length} produk, ${data.orders.length} pesanan` : dataStatus === 'error' ? 'Data gagal dimuat' : 'Memuat data...'}</p>
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={handleClearChat} aria-label="Bersihkan chat" className={iconBtn}><Trash2 size={15} /></button>
              <button onClick={() => { setIsFull(!isFull); setPosition({ x: 0, y: 0 }); }} aria-label="Ubah ukuran" className={`${iconBtn} hidden sm:block`}>
                {isFull ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
              <button onClick={() => setIsOpen(false)} aria-label="Tutup" className={iconBtn}><X size={15} /></button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex items-end gap-2 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${m.role === 'bot' ? 'bg-[#DFF0DD] text-[#25503D]' : 'bg-[#25503D] text-white'}`}>
                  {m.role === 'bot' ? <Bot size={15} /> : <User size={15} />}
                </div>
                <div className={`text-sm px-3.5 py-2.5 rounded-2xl max-w-[85%] leading-relaxed ${m.role === 'bot' ? 'bg-[#F4F7F2] text-[#16291D] rounded-bl-sm' : 'bg-[#25503D] text-white rounded-br-sm'}`}>
                  {renderText(m.text)}
                </div>
              </div>
            ))}
            {loading && (
              <p className="flex items-center gap-2 text-xs text-[#6B7A6E] px-10"><Loader2 size={13} className="animate-spin" /> Menghitung data...</p>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="p-3 border-t border-[#E6EBE3] flex gap-2">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Tanyakan metrik..."
              aria-label="Pesan"
              className="flex-1 min-w-0 px-3.5 py-2.5 border border-[#E6EBE3] rounded-xl text-sm text-[#16291D] focus:outline-none focus:ring-2 focus:ring-[#7BA05A]"
            />
            <button onClick={handleSend} aria-label="Kirim" className="cursor-pointer shrink-0 bg-[#25503D] text-white p-3 rounded-xl hover:bg-[#1D4231]"><Send size={16} /></button>
          </div>
        </div>
      )}
    </div>
  );
}