'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Outfit } from 'next/font/google';
import {
  LayoutDashboard, ShoppingBag, Receipt,
  TrendingUp, Users, PackageSearch,
  LayoutGrid, Tag,
  ShieldCheck, Settings,
  ChevronLeft, ChevronRight, X, Menu,
} from 'lucide-react';

const sans = Outfit({ subsets: ['latin'] });

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  isOpen: boolean;
  active?: boolean;
  onClick?: () => void;
}

interface NavGroup {
  label: string;
  items: { href: string; icon: React.ReactNode; label: string }[];
}

interface NavContentProps {
  drawerMode?: boolean;
  isOpen: boolean;
  pathname: string;
  setMobileOpen: (val: boolean) => void;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Main menu',
    items: [
      { href: '/',             icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
      { href: '/orders',       icon: <ShoppingBag size={18} />,     label: 'Order Management' },
      { href: '/transactions', icon: <Receipt size={18} />,         label: 'Transactions' },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { href: '/sales',     icon: <TrendingUp size={18} />,    label: 'Sales Analytics' },
      { href: '/segments',  icon: <Users size={18} />,         label: 'Customer Segments' },
      { href: '/inventory', icon: <PackageSearch size={18} />, label: 'Inventory Insights' },
    ],
  },
  {
    label: 'Catalog & promo',
    items: [
      { href: '/products',  icon: <LayoutGrid size={18} />, label: 'Products & Categories' },
      { href: '/marketing', icon: <Tag size={18} />,        label: 'Coupon & Marketing' },
    ],
  },
  {
    label: 'Admin settings',
    items: [
      { href: '/roles',    icon: <ShieldCheck size={18} />, label: 'Manage Roles' },
      { href: '/settings', icon: <Settings size={18} />,    label: 'Store Settings' },
    ],
  },
];

function NavContent({ drawerMode = false, isOpen, pathname, setMobileOpen }: NavContentProps) {
  const showLabels = drawerMode || isOpen;
  return (
    <div className="flex flex-col h-full overflow-y-auto overflow-x-hidden pt-2 pb-8 px-3 scrollbar-hide">
      <div className="flex items-center justify-center mb-4 min-h-16">
        <Image
          src={showLabels ? '/logo.svg' : '/huruf.svg'}
          alt="Vizura Logo"
          width={showLabels ? 128 : 36}
          height={showLabels ? 48 : 36}
          className={`object-contain transition-all duration-300 ${showLabels ? 'w-28' : 'w-9'}`}
          priority
        />
      </div>

      <div className="flex flex-col gap-5">
        {NAV_GROUPS.map(group => (
          <div key={group.label}>
            {showLabels && (
              <p className="text-xs font-medium text-[#8A978C] mb-2 px-3">{group.label}</p>
            )}
            <nav className="flex flex-col gap-1">
              {group.items.map(item => (
                <Link key={item.href} href={item.href}>
                  <NavItem
                    icon={item.icon}
                    label={item.label}
                    isOpen={showLabels}
                    active={pathname === item.href}
                    onClick={drawerMode ? () => setMobileOpen(false) : undefined}
                  />
                </Link>
              ))}
            </nav>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Sidebar() {
  const [isOpen, setIsOpen]         = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname                    = usePathname();
  const prevPathname = useRef(pathname);

  useEffect(() => {
    if (prevPathname.current !== pathname) {
      prevPathname.current = pathname;
      setMobileOpen(false);
    }
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3.5 left-4 z-[60] w-9 h-9 bg-white border border-[#E6EBE3] rounded-xl flex items-center justify-center text-[#25503D] cursor-pointer"
        aria-label="Buka menu"
      >
        <Menu size={18} />
      </button>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[60] bg-[#0F2318]/40 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`${sans.className} lg:hidden fixed top-0 left-0 z-[70] h-full w-72 bg-white shadow-2xl flex flex-col transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Navigasi utama"
      >
        <button
          onClick={() => setMobileOpen(false)}
          className="absolute top-4 right-4 w-8 h-8 bg-[#DFF0DD] text-[#25503D] rounded-full flex items-center justify-center cursor-pointer"
          aria-label="Tutup menu"
        >
          <X size={16} />
        </button>
        <NavContent drawerMode isOpen={isOpen} pathname={pathname} setMobileOpen={setMobileOpen} />
      </aside>

      <aside
        className={`${sans.className} hidden lg:flex flex-col ${
          isOpen ? 'w-64' : 'w-20'
        } transition-all duration-300 bg-white border-r border-[#E6EBE3] h-screen shrink-0 sticky top-0 z-[60]`}
        aria-label="Navigasi utama"
      >
        <button
          onClick={() => setIsOpen(v => !v)}
          className="absolute -right-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-white border border-[#E6EBE3] flex items-center justify-center rounded-full cursor-pointer hover:bg-[#DFF0DD] z-50 text-[#25503D] transition-colors"
          aria-label={isOpen ? 'Tutup sidebar' : 'Buka sidebar'}
        >
          {isOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
        <NavContent isOpen={isOpen} pathname={pathname} setMobileOpen={setMobileOpen} />
      </aside>
    </>
  );
}

function NavItem({ icon, label, isOpen, active = false, onClick }: NavItemProps) {
  return (
    <div
      onClick={onClick}
      title={!isOpen ? label : undefined}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
        active
          ? 'bg-[#25503D] text-white font-medium'
          : 'text-[#56665A] hover:bg-[#EEF4EA] hover:text-[#16291D]'
      }`}
    >
      <span className={`shrink-0 ${active ? 'text-[#C3DCA2]' : 'text-[#6F9955]'}`}>{icon}</span>
      {isOpen && <span className="text-sm whitespace-nowrap">{label}</span>}
    </div>
  );
}