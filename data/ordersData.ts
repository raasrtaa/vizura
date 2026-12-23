export interface OrderData {
  id: string;
  date: string;
  customer: string;
  location: string;
  items: number;
  total: string;
  status: 'Selesai' | 'Dikirim' | 'Diproses' | 'Dibatalkan' | 'Ditahan';
  fraudRisk: 'Low' | 'Medium' | 'High';
  alert?: string;
}

export const generateMLDataset = (): OrderData[] => {
  if (typeof window !== 'undefined') {
    const savedOrders = localStorage.getItem('vizura_orders_v3');
    if (savedOrders) {
      return JSON.parse(savedOrders);
    }
  }

  const dataset: OrderData[] = [];
  const locations = ['Jakarta, ID', 'Surabaya, ID', 'Bandung, ID', 'Medan, ID', 'Bali, ID', 'Makassar, ID', 'Yogyakarta, ID', 'Semarang, ID', 'Batam, ID'];
  const names = ['Budi Santoso', 'Siti Aminah', 'Agus Pratama', 'Diana Putri', 'Reza Rahadian', 'Sarah Wijaya', 'Amanda Lee', 'Jessica Mila', 'John Doe', 'Anonim', 'Ayu Ting Ting', 'Raisa', 'Isyana'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  for (let i = 1; i <= 150; i++) {
    const year = 2024 + (i % 3);
    const monthIdx = i % 12;
    const day = String((i % 28) + 1).padStart(2, '0');
    const hour = String((i * 7) % 24).padStart(2, '0');
    const min = String((i * 13) % 60).padStart(2, '0');

    let status: OrderData['status'] = 'Selesai';
    let fraudRisk: OrderData['fraudRisk'] = 'Low';
    let alertStr = undefined;
    
    let items = Math.floor(20 + ((i * 11) % 150));
    const basePrice = 125000 + ((i * 15000) % 100000); 
    let totalValue = items * basePrice; 
    
    let location = locations[i % locations.length];
    let customer = names[i % names.length];

    if (i % 45 === 0) {
      status = 'Ditahan';
      fraudRisk = 'High';
      items = 350;
      totalValue = items * 150000;
      location = 'Moscow, RU';
      customer = 'Anonim';
      alertStr = 'IP Address RU. Pembelian massal mencurigakan kategori skincare.';
    } else if (i === 12) {
      status = 'Ditahan';
      fraudRisk = 'High';
      alertStr = 'Kecepatan transaksi tidak wajar. 5x percobaan kartu kredit gagal dalam 10 menit.';
    } else if (i % 18 === 0) {
      status = 'Dibatalkan';
    } else if (i % 14 === 0) {
      status = 'Diproses';
    } else if (i % 22 === 0) {
      status = 'Dikirim';
    }

    const totalFmt = `Rp ${totalValue.toLocaleString('id-ID')}`;

    dataset.push({
      id: `#VZ-${String(year).substring(2)}${String(5000 + i)}`,
      date: `${day} ${months[monthIdx]} ${year}, ${hour}:${min}`,
      customer,
      location,
      items,
      total: totalFmt,
      status,
      fraudRisk,
      alert: alertStr
    });
  }

  const finalData = dataset.reverse();

  if (typeof window !== 'undefined') {
    localStorage.setItem('vizura_orders_v3', JSON.stringify(finalData));
  }

  return finalData;
};