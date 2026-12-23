export type Category = 'Semua' | 'Serum' | 'Moisturizer' | 'Cleanser' | 'Sunscreen' | 'Toner' | 'Masker' | 'Lipstik' | 'Foundation' | 'Blush On' | 'Eyeshadow' | 'Mascara' | 'Concealer';

export interface Product {
  id: string;
  name: string;
  category: Exclude<Category, 'Semua'>;
  price: number;
  stock: number;
  sales: number;
  rating: number;
  bpom: string;
  imageUrl: string;
  launchDate: string; 
}

export const PHOTOS: Record<Exclude<Category, 'Semua'>, string[]> = {
  Serum: ['https://images.unsplash.com/photo-1617897903246-719242758050?w=400&q=80','https://images.unsplash.com/photo-1570194065650-d99fb4bedf0a?w=400&q=80','https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=400&q=80'],
  Moisturizer: ['https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=400&q=80','https://images.unsplash.com/photo-1643185539104-3622eb1f8f78?w=400&q=80','https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=400&q=80'],
  Cleanser: ['https://images.unsplash.com/photo-1601049676869-702ea24cfd58?w=400&q=80','https://images.unsplash.com/photo-1618304558086-0cead4bf4d2d?w=400&q=80','https://images.unsplash.com/photo-1588514912908-1c1b84a2b73f?w=400&q=80'],
  Sunscreen: ['https://images.unsplash.com/photo-1627384113972-b3650d8f22a7?w=400&q=80','https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=400&q=80','https://images.unsplash.com/photo-1532413992378-f169ac26fff0?w=400&q=80'],
  Toner: ['https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?w=400&q=80','https://images.unsplash.com/photo-1643185540087-93ea63883ffe?w=400&q=80','https://images.unsplash.com/photo-1509909756405-be0199881695?w=400&q=80'],
  Masker: ['https://images.unsplash.com/photo-1596755389378-c31d21fd1273?w=400&q=80','https://images.unsplash.com/photo-1519415510236-718bdfcd89c8?w=400&q=80','https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&q=80'],
  Lipstik: ['https://images.unsplash.com/photo-1586495777744-4e6232bf2f8d?w=400&q=80','https://images.unsplash.com/photo-1625093019816-79f9aeacdf6b?w=400&q=80','https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=400&q=80'],
  Foundation: ['https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=400&q=80','https://images.unsplash.com/photo-1631730486784-74757cdf8b34?w=400&q=80','https://images.unsplash.com/photo-1583241475880-083f84372725?w=400&q=80'],
  'Blush On': ['https://images.unsplash.com/photo-1619451683048-2e8028b65682?w=400&q=80','https://images.unsplash.com/photo-1631729371254-42c2892f0e6e?w=400&q=80','https://images.unsplash.com/photo-1541643600914-78b084683702?w=400&q=80'],
  Eyeshadow: ['https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=400&q=80','https://images.unsplash.com/photo-1583241800698-e8ab01830a52?w=400&q=80','https://images.unsplash.com/photo-1596704017254-9b121068fb31?w=400&q=80'],
  Mascara: ['https://images.unsplash.com/photo-1631729371254-42c2892f0e6e?w=400&q=80','https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=400&q=80','https://images.unsplash.com/photo-1541643600914-78b084683702?w=400&q=80'],
  Concealer: ['https://images.unsplash.com/photo-1583241800698-e8ab01830a52?w=400&q=80','https://images.unsplash.com/photo-1631730486784-74757cdf8b34?w=400&q=80','https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=400&q=80'],
};

export function photoFor(cat: Exclude<Category,'Semua'>, idx: number) {
  const arr = PHOTOS[cat];
  return arr[idx % arr.length];
}