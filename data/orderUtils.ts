export interface Order {
  id: string; customer: string; location: string; items: number; total: string | number;
  status: string; date: string; fraud_risk?: string; alert?: string | null;
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const formatRp = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`;
export const toAmount = (v: string | number) => typeof v === 'number' ? v : Number(v.split(',')[0].replace(/\D/g, ''));
export const yearOf = (date: string) => date.split(/[\s,]+/)[2];
export const monthOf = (date: string) => date.split(' ')[1];
// "15 Jun 2026, 14:00" atau "16 Jun 2026"
export const toTime = (date: string) => {
  const [day, month, year] = date.split(/[\s,]+/);
  return new Date(Number(year), Math.max(0, MONTHS.indexOf(month)), Number(day)).getTime() || 0;
};
// Pesanan batal dan ditahan tidak dihitung sebagai penjualan
export const isSale = (o: Order) => o.status !== 'Dibatalkan' && o.status !== 'Ditahan';
export const totalOf = (orders: Order[]) => orders.reduce((s, o) => s + toAmount(o.total), 0);

export async function fetchOrders(): Promise<Order[]> {
  const res = await fetch('/api/orders', { cache: 'no-store' });
  const data = res.ok ? await res.json() : null;
  if (!Array.isArray(data)) throw new Error('Gagal memuat pesanan');
  return data;
}