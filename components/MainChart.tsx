'use client';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Outfit } from 'next/font/google';

const sans = Outfit({ subsets: ['latin'] });

const data = [
  { name: '2013', value: 3500 },
  { name: '2014', value: 2500 },
  { name: '2015', value: 1000 },
  { name: '2016', value: 123001 },
  { name: '2017', value: 4500 },
  { name: '2019', value: 5000 },
  { name: '2020', value: 6000 },
];

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string | number }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#25503D] text-white px-3.5 py-2.5 rounded-xl shadow-lg">
      <p className="text-xs text-[#C5D1B5]">Tahun {label}</p>
      <p className="text-lg font-semibold">${payload[0].value.toLocaleString('en-US')}</p>
    </div>
  );
};

export default function MainChart() {
  return (
    <div className={`${sans.className} bg-white p-4 md:p-5 rounded-2xl border border-[#E6EBE3] flex flex-col gap-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-[#16291D]">Profile Growth</h3>
          <p className="text-xs text-[#6B7A6E]">Overall Information</p>
        </div>
        <div className="flex gap-1 bg-[#F4F7F2] p-1 rounded-xl text-sm">
          <button disabled title="Data bulanan belum tersedia" className="px-3 py-1.5 rounded-lg text-[#6B7A6E] opacity-50 cursor-not-allowed">Months</button>
          <button className="px-3 py-1.5 rounded-lg bg-white text-[#16291D] font-medium shadow-sm">Years</button>
        </div>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: 12, bottom: 0 }}>
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#6B7A6E' }} dy={8} />
            <YAxis hide />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#4C8458', strokeWidth: 1, strokeDasharray: '3 3' }} />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#25503D"
              strokeWidth={3}
              fill="#DFF0DD"
              fillOpacity={0.7}
              activeDot={{ r: 6, fill: '#25503D', stroke: '#fff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}