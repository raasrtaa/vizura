import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase'; 

interface ProductRow {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  sales: number;
  rating: number;
  bpom: string;
  image_url: string;
  launch_date: string;
}

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('id', { ascending: false });

    if (error) throw error;

    
    const formattedData = (data as ProductRow[] | null)?.map((item) => ({
      id: String(item.id),
      name: String(item.name),
      category: String(item.category),
      price: Number(item.price),
      stock: Number(item.stock),
      sales: Number(item.sales),
      rating: Number(item.rating),
      bpom: String(item.bpom),
      imageUrl: String(item.image_url), 
      launchDate: String(item.launch_date)
    })) || [];

    return NextResponse.json(formattedData);
  } catch (error: unknown) { 
    const errorMessage = error instanceof Error ? error.message : 'Terjadi kesalahan sistem';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { error } = await supabase.from('products').upsert({
      id: String(body.id),
      name: String(body.name),
      category: String(body.category),
      price: Number(body.price),
      stock: Number(body.stock),
      sales: Number(body.sales),
      rating: Number(body.rating),
      bpom: String(body.bpom),
      image_url: String(body.imageUrl),
      launch_date: String(body.launchDate)
    });

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: unknown) { 
    const errorMessage = error instanceof Error ? error.message : 'Terjadi kesalahan sistem';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const { error } = await supabase.from('products').delete().eq('id', id || '');

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: unknown) { 
    const errorMessage = error instanceof Error ? error.message : 'Terjadi kesalahan sistem';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}