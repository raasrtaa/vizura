'use client';
import { useState, useEffect } from 'react';
import { Outfit } from 'next/font/google';
import Navbar from '../../components/Navbar';
import { ShieldCheck, Plus, Shield, UserCheck, Trash2, Edit3, CheckCircle2 } from 'lucide-react';

const sans = Outfit({ subsets: ['latin'] });
const card = 'bg-white rounded-2xl border border-[#E6EBE3]';

const initialRoles = [
  { id: 1, name: 'Super Admin', access: 'Semua Fitur', members: 1 },
  { id: 2, name: 'Admin Keuangan', access: 'Transaksi, Analitik', members: 3 },
  { id: 3, name: 'Admin Gudang', access: 'Stok, Produk, Pesanan', members: 5 },
  { id: 4, name: 'Customer Service', access: 'Pesanan, Pelanggan', members: 8 },
];

type Role = (typeof initialRoles)[number];

export default function ManageRolesPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [roles, setRoles] = useState(initialRoles);
  const [toast, setToast] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);

  useEffect(() => {
    setTimeout(() => setIsMounted(true), 0);
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    setRoles(prev => prev.filter(r => r.id !== deleteTarget.id));
    showToast(`Role ${deleteTarget.name} dihapus dari tampilan`);
    setDeleteTarget(null);
  }

  if (!isMounted) return null;

  return (
    <div className={`${sans.className} flex flex-col grow bg-[#EEF1EC] min-h-screen min-w-0 pb-16`}>
      <Navbar />
      <main className="m-3 md:m-6 p-3 md:p-5 rounded-3xl bg-white flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-semibold text-[#16291D]">Kelola role</h1>
            <p className="text-sm text-[#6B7A6E]">{roles.length} role, {roles.reduce((a, r) => a + r.members, 0)} pengguna aktif</p>
          </div>
          <button onClick={() => setShowAdd(true)} className="cursor-pointer flex items-center gap-2 bg-[#25503D] text-white text-sm font-medium rounded-xl px-4 py-2.5 hover:bg-[#1D4231]">
            <Plus size={16} /> Tambah role
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {roles.map(role => (
            <div key={role.id} className={`${card} p-4 flex flex-col gap-3 hover:border-[#7BA05A] transition-colors`}>
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-lg bg-[#DFF0DD] text-[#25503D] flex items-center justify-center"><Shield size={18} /></div>
                <div className="flex gap-1">
                  <button onClick={() => showToast('Pengaturan role belum tersedia')} aria-label={`Edit ${role.name}`} className="cursor-pointer p-1.5 rounded-lg border border-[#E6EBE3] text-[#25503D] hover:bg-[#DFF0DD]"><Edit3 size={14} /></button>
                  {role.name !== 'Super Admin' && (
                    <button onClick={() => setDeleteTarget(role)} aria-label={`Hapus ${role.name}`} className="cursor-pointer p-1.5 rounded-lg border border-[#E6EBE3] text-[#B93838] hover:bg-[#FBE9E9]"><Trash2 size={14} /></button>
                  )}
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-[#16291D]">{role.name}</h3>
                <p className="text-sm text-[#6B7A6E]">Akses: {role.access}</p>
              </div>
              <p className="mt-auto pt-3 border-t border-[#E6EBE3] flex items-center gap-2 text-sm text-[#16291D]">
                <UserCheck size={15} className="text-[#4C8458]" /> {role.members} pengguna aktif
              </p>
            </div>
          ))}
        </div>
      </main>

      {(showAdd || deleteTarget) && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#0F2318]/40 backdrop-blur-sm" onClick={() => { setShowAdd(false); setDeleteTarget(null); }}>
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 text-center shadow-2xl" onClick={e => e.stopPropagation()}>
            <ShieldCheck size={28} className="mx-auto mb-3 text-[#25503D]" />
            <h3 className="text-lg font-semibold text-[#16291D] mb-1">{deleteTarget ? 'Hapus role?' : 'Tambah role'}</h3>
            <p className="text-sm text-[#6B7A6E] mb-5">
              {deleteTarget
                ? `${deleteTarget.name} memiliki ${deleteTarget.members} pengguna aktif.`
                : 'Fitur penambahan role masih dalam pengembangan.'}
            </p>
            <div className="flex gap-3">
              <button onClick={() => { setShowAdd(false); setDeleteTarget(null); }} className="cursor-pointer flex-1 py-2.5 rounded-xl border border-[#E6EBE3] text-sm font-medium text-[#6B7A6E]">{deleteTarget ? 'Batal' : 'Tutup'}</button>
              {deleteTarget && <button onClick={handleDelete} className="cursor-pointer flex-1 py-2.5 rounded-xl bg-[#B93838] text-white text-sm font-medium">Hapus role</button>}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed top-4 left-4 right-4 sm:left-auto sm:right-6 z-[90] flex items-center gap-2 bg-[#25503D] text-white text-sm px-4 py-3 rounded-xl shadow-xl">
          <CheckCircle2 size={16} className="shrink-0" /> {toast}
        </div>
      )}
    </div>
  );
}