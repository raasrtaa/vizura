'use client';
import { useState, useMemo, useRef, useEffect } from 'react';
import { Bell, Search, Package, ShoppingCart, ArrowRight, X } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Outfit } from 'next/font/google';
import { Product } from '../data/productsData';
import { Order, fetchOrders } from '../data/orderUtils';

const sans = Outfit({ subsets: ['latin'] });
const shell = 'h-16 bg-white border-b border-[#E6EBE3] sticky top-0 z-50';

export default function Navbar() {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [query, setQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    setTimeout(() => {
      setIsMounted(true);
    }, 0);

    async function fetchSearchData() {
      try {
        const res = await fetch('/api/products', { cache: 'no-store' });
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json();
          if (Array.isArray(data)) setProducts(data);
        }
      } catch (err) {
        console.error(err);
      }
    }
    fetchSearchData();
    fetchOrders().then(setOrders).catch(console.error);
  }, []);

  const searchResults = useMemo(() => {
    if (!query.trim()) return { products: [], orders: [] };
    const q = query.toLowerCase();
    return {
      products: products
        .filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
        .slice(0, 3),
      orders: orders
        .filter(o => o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q))
        .slice(0, 3),
    };
  }, [query, products, orders]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavigate = (path: string) => {
    setIsDropdownOpen(false);
    setQuery('');
    router.push(path);
  };

  if (!isMounted) return <header className={shell} />;

  const hasResults = searchResults.products.length > 0 || searchResults.orders.length > 0;

  return (
    <header className={`${sans.className} ${shell} flex items-center justify-between pl-16 pr-4 lg:px-6`}>
      <div className="relative flex-1 max-w-xl" ref={searchContainerRef}>
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6F9955] pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIsDropdownOpen(true); }}
          onFocus={() => { if (query.trim()) setIsDropdownOpen(true); }}
          placeholder="Cari transaksi, produk, ID pesanan..."
          aria-label="Cari"
          className="block w-full pl-10 pr-10 py-2 border border-[#E6EBE3] rounded-xl bg-white text-sm text-[#16291D] placeholder-[#8A978C] focus:outline-none focus:ring-2 focus:ring-[#7BA05A]"
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setIsDropdownOpen(false); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A978C] hover:text-[#25503D] cursor-pointer"
            aria-label="Hapus pencarian"
          >
            <X size={16} />
          </button>
        )}

        {isDropdownOpen && query.trim() !== '' && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-[#E6EBE3] rounded-2xl shadow-xl max-h-[80vh] overflow-y-auto p-2">
            {!hasResults ? (
              <div className="p-5 text-center">
                <p className="text-sm font-medium text-[#16291D]">Tidak ada hasil ditemukan</p>
                <p className="text-xs text-[#6B7A6E] mt-1">Coba gunakan kata kunci lain</p>
              </div>
            ) : (
              <>
                {searchResults.products.length > 0 && (
                  <div>
                    <p className="px-3 py-1.5 text-xs font-medium text-[#8A978C]">Inventaris produk</p>
                    {searchResults.products.map(product => (
                      <ResultRow
                        key={product.id}
                        icon={<Package size={18} />}
                        title={product.name}
                        meta={product.category}
                        status={`Sisa ${product.stock} stok`}
                        warn={product.stock < 20}
                        onClick={() => handleNavigate('/products')}
                      />
                    ))}
                  </div>
                )}
                {searchResults.orders.length > 0 && (
                  <div>
                    <p className="px-3 py-1.5 text-xs font-medium text-[#8A978C]">Transaksi pesanan</p>
                    {searchResults.orders.map(order => (
                      <ResultRow
                        key={order.id}
                        icon={<ShoppingCart size={18} />}
                        title={`${order.id}, ${order.customer}`}
                        meta={order.total}
                        status={order.status}
                        onClick={() => handleNavigate('/orders')}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 md:gap-5 ml-3">
        <div className="relative cursor-pointer p-2 rounded-xl border border-[#E6EBE3] hover:bg-[#EEF4EA]">
          <Bell size={18} className="text-[#25503D]" />
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#B93838] text-[9px] text-white font-semibold">4</span>
        </div>
        <div className="flex items-center gap-2.5 bg-[#EEF4EA] rounded-full p-1 sm:pr-4">
          <div className="w-9 h-9 rounded-full overflow-hidden bg-[#C3DCA2] relative shrink-0">
            <Image src="/profil.jpg" fill sizes="36px" className="object-cover" alt="Profile" />
          </div>
          <div className="hidden sm:block leading-tight">
            <p className="text-[11px] text-[#6B7A6E]">Administrator</p>
            <p className="text-sm font-medium text-[#16291D]">Admin</p>
          </div>
        </div>
      </div>
    </header>
  );
}

function ResultRow({ icon, title, meta, status, warn, onClick }: {
  icon: React.ReactNode; title: string; meta: React.ReactNode; status: React.ReactNode; warn?: boolean; onClick: () => void;
}) {
  return (
    <div onClick={onClick} className="flex items-center justify-between p-2.5 hover:bg-[#EEF4EA] rounded-xl cursor-pointer group">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-[#DFF0DD] text-[#25503D] rounded-xl flex items-center justify-center shrink-0">{icon}</div>
        <div>
          <p className="text-sm font-medium text-[#16291D] line-clamp-1">{title}</p>
          <div className="flex items-center gap-3 mt-0.5 text-xs">
            <span className="text-[#6B7A6E]">{meta}</span>
            <span className={warn ? 'text-[#B93838]' : 'text-[#4C8458]'}>{status}</span>
          </div>
        </div>
      </div>
      <ArrowRight size={14} className="text-[#6F9955] opacity-0 group-hover:opacity-100 shrink-0" />
    </div>
  );
}