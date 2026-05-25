import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendEmail } from '@/lib/mailer';
import { isAdmin } from '@/lib/auth';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Validasi Akses Admin
    const hasAdminAccess = await isAdmin();
    if (!hasAdminAccess) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = await params;
    const orderId = resolvedParams.id;
    if (!orderId) {
      return NextResponse.json({ error: 'Missing order ID' }, { status: 400 });
    }

    // 2. Fetch Order Data
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('id, user_id, status, reference_id, product_name, payment_method, amount')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (order.status !== 'settled') {
      return NextResponse.json({ error: 'Order is not settled yet' }, { status: 400 });
    }

    // Ambil email dari profiles table
    const { data: userProfile, error: userError } = await supabaseAdmin
      .from('profiles')
      .select('email')
      .eq('id', order.user_id)
      .single();
    const customerEmail = userProfile?.email;

    // Ambil data customer untuk nama
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('full_name')
      .eq('id', order.user_id)
      .single();

    const customerName = profile?.full_name || 'Pelanggan';

    if (!customerEmail) {
      console.error("[Resend] Fetch user error:", userError);
      return NextResponse.json({ error: 'Customer email not found', details: userError }, { status: 400 });
    }

    // 3. Fetch Inventory Data
    const { data: inventoryItem } = await supabaseAdmin
      .from('inventory')
      .select('content_data')
      .eq('order_id', order.id)
      .single();

    if (!inventoryItem) {
      return NextResponse.json({ error: 'Fulfillment data not found (stok belum dialokasikan)' }, { status: 400 });
    }

    // 4. Ambil konfigurasi toko untuk email template & info
    const { data: storeConfig } = await supabaseAdmin
      .from('store_configs')
      .select('name, theme_color, brand_emoji, email_template')
      .eq('id', 1)
      .single();

    const senderEmail = process.env.SMTP_USER || 'noreply@myuchielle.com';
    const storeName = storeConfig?.name || 'Myuchielle';
    const themeColor = storeConfig?.theme_color || '#F472B6';
    const brandEmoji = storeConfig?.brand_emoji || '✨';

    let emailHtml = storeConfig?.email_template || '';

      if (!emailHtml) {
        emailHtml = `
<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eaeaea; border-radius: 8px; overflow: hidden;">
  <div style="background-color: {theme_color}; padding: 20px; text-align: center;">
    <h2 style="color: white; margin: 0;">Terima Kasih atas Pesanan Anda! {brand_emoji}</h2>
  </div>
  <div style="padding: 24px;">
    <p>Halo <strong>{customer_name}</strong>,</p>
    <p>Pembayaran Anda untuk Order ID <strong>{order_id}</strong> telah berhasil kami verifikasi.</p>

    <div style="background-color: #f9f9f9; padding: 16px; border-radius: 6px; margin: 20px 0;">
      <h3 style="margin-top: 0; margin-bottom: 12px; font-size: 16px; color: #333;">Rincian Pesanan</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="padding: 4px 0; color: #666; width: 40%;">Nomor Referensi</td>
          <td style="padding: 4px 0; font-weight: bold; color: #333;">{order_id}</td>
        </tr>
        <tr>
          <td style="padding: 4px 0; color: #666;">Nama Produk</td>
          <td style="padding: 4px 0; font-weight: bold; color: #333;">{product_name}</td>
        </tr>
        <tr>
          <td style="padding: 4px 0; color: #666;">Metode Pembayaran</td>
          <td style="padding: 4px 0; font-weight: bold; color: #333;">{payment_method}</td>
        </tr>
        <tr>
          <td style="padding: 4px 0; color: #666;">Total Pembayaran</td>
          <td style="padding: 4px 0; font-weight: bold; color: #333;">Rp{amount}</td>
        </tr>
      </table>
    </div>

    <p>Berikut adalah detail produk pesanan Anda:</p>
    <div style="background-color: #f9f9f9; padding: 16px; border-radius: 6px; margin: 20px 0;">
      <h3 style="margin-top: 0;">Detail Akun / Lisensi:</h3>
      <pre style="background: #2d3748; color: #f7fafc; padding: 12px; border-radius: 4px; overflow-x: auto;"><code>{content_data}</code></pre>
    </div>
    <p>Jika ada pertanyaan lebih lanjut, jangan ragu untuk menghubungi kami.</p>
    <p>Salam hangat,<br><strong>{store_name}</strong></p>
  </div>
</div>`;
      }

      const formattedAmount = order.amount ? order.amount.toLocaleString('id-ID') : '0';
      const formattedPaymentMethod = order.payment_method ? order.payment_method.toUpperCase().replace('_', ' ') : '-';
      const productName = order.product_name || 'Produk';

      emailHtml = emailHtml
        .replace(/{theme_color}/g, themeColor)
        .replace(/{brand_emoji}/g, brandEmoji)
        .replace(/{customer_name}/g, customerName)
        .replace(/{order_id}/g, order.reference_id || String(order.id))
        .replace(/{product_name}/g, productName)
        .replace(/{payment_method}/g, formattedPaymentMethod)
        .replace(/{amount}/g, formattedAmount)
        .replace(/{content_data}/g, inventoryItem.content_data)
        .replace(/{store_name}/g, storeName);

    try {
      await sendEmail({
        from: `"${storeName}" <${senderEmail}>`,
        to: customerEmail,
        subject: `[Kirim Ulang] Pesanan Berhasil - ${order.reference_id || order.id}`,
        html: emailHtml,
      });
    } catch (err) {
      console.error('Failed to re-send fulfillment email', err);
      return NextResponse.json({ error: 'Gagal mengirim email' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Email has been successfully resent.' }, { status: 200 });

  } catch (error: any) {
    console.error('Manual resend email failed:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
