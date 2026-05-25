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

    let shouldSendEmail = true;
    try {
      const body = await req.json();
      if (typeof body.sendEmail === 'boolean') {
        shouldSendEmail = body.sendEmail;
      }
    } catch (e) {
      // Ignore if no body is provided
    }

    const resolvedParams = await params;
    const orderId = resolvedParams.id;
    if (!orderId) {
      return NextResponse.json({ error: 'Missing order ID' }, { status: 400 });
    }

    // 2. Fetch Order Data
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('id, product_id, user_id, amount, status, reference_id, product_name, payment_method')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (order.status === 'settled') {
      return NextResponse.json({ error: 'Order is already settled' }, { status: 400 });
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
      console.warn(`[Settle] Email not found for user ${order.user_id}. Proceeding without email notification.`);
    }

    // 3. Update Order Status
    const { error: updateError } = await supabaseAdmin
      .from('orders')
      .update({ status: 'settled' })
      .eq('id', order.id);

    if (updateError) {
      throw updateError;
    }

    // 4. Atomic Fulfillment Logic (Pencarian Stok)
    // Hindari pengiriman email ganda jika sudah di-fulfill sebelumnya
    const { count: existingFulfillment } = await supabaseAdmin
      .from('inventory')
      .select('*', { count: 'exact', head: true })
      .eq('order_id', order.id);

    let inventoryItem = null;

    if (!existingFulfillment || existingFulfillment === 0) {
      let attempts = 0;
      // Optimistic locking loop untuk mencegah race condition
      while (attempts < 5 && !inventoryItem) {
        // Ambil 1 baris stok yang tersedia (belum terjual)
        const { data: availables } = await supabaseAdmin
          .from('inventory')
          .select('id, content_data')
          .eq('product_id', order.product_id)
          .eq('is_sold', false)
          .limit(1);

        if (!availables || availables.length === 0) {
          break; // Stok kosong
        }

        const candidate = availables[0];

        // Coba kunci / ambil stok tersebut secara atomic
        const { data: updated, error: invUpdateError } = await supabaseAdmin
          .from('inventory')
          .update({
            is_sold: true,
            sold_to: order.user_id,
            sold_at: new Date().toISOString(),
            order_id: order.id
          })
          .eq('id', candidate.id)
          .eq('is_sold', false) // Condition must still be false
          .select()
          .single();

        if (updated && !invUpdateError) {
          inventoryItem = updated;
          break; // Berhasil mengamankan stok
        }

        attempts++;
      }
    } else {
      // Sudah ada fulfillment sebelumnya, ambil datanya
      const { data: existingInv } = await supabaseAdmin
        .from('inventory')
        .select('*')
        .eq('order_id', order.id)
        .limit(1)
        .single();
      inventoryItem = existingInv;
    }

    // 5. Ambil konfigurasi toko untuk email template & info
    const { data: storeConfig } = await supabaseAdmin
      .from('store_configs')
      .select('name, theme_color, brand_emoji, contact_whatsapp, admin_wa_number, email_template')
      .eq('id', 1)
      .single();

    const senderEmail = process.env.SMTP_USER || 'noreply@myuchielle.com';
    const storeName = storeConfig?.name || 'Myuchielle';
    const themeColor = storeConfig?.theme_color || '#F472B6';
    const brandEmoji = storeConfig?.brand_emoji || '✨';

    if (inventoryItem) {
      // KONDISI 1: Stok Tersedia & Berhasil Dipesan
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

      if (shouldSendEmail && customerEmail) {
        try {
          await sendEmail({
            from: `"${storeName}" <${senderEmail}>`,
            to: customerEmail,
            subject: `[${storeName}] Pesanan Berhasil - ${order.reference_id || order.id}`,
            html: emailHtml,
          });
        } catch (err) {
          console.error('Failed to send fulfillment email', err);
        }
      } else {
        console.warn('Skipping email notification because customerEmail is undefined');
      }

    } else {
      // KONDISI 2: Stok Tiba-tiba Habis / Kosong
      const waNumber = storeConfig?.contact_whatsapp || storeConfig?.admin_wa_number || '';
      const waLink = waNumber ? `https://wa.me/${waNumber}?text=Halo%20Admin,%20saya%20ingin%20klaim%20pesanan%20dengan%20ID%20Transaksi:%20${order.reference_id || order.id}` : '';
      
      const outOfStockHtml = `
<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eaeaea; border-radius: 8px; overflow: hidden;">
  <div style="background-color: #EF4444; padding: 20px; text-align: center;">
    <h2 style="color: white; margin: 0;">Status Pesanan Anda</h2>
  </div>
  <div style="padding: 24px;">
    <p>Halo <strong>{customer_name}</strong>,</p>
    <p>Pembayaran Anda untuk Order ID <strong>{order_id}</strong> telah berhasil kami terima.</p>
    <div style="background-color: #FEF2F2; color: #991B1B; padding: 16px; border-radius: 6px; margin: 20px 0; border: 1px solid #F87171;">
      <p style="margin: 0;"><strong>⚠️ Maaf, stok tiba-tiba habis karena tingginya permintaan.</strong></p>
      <p style="margin-top: 10px; margin-bottom: 0;">Mohon hubungi Admin via WA dengan menyertakan ID Transaksi: <strong>${order.reference_id || order.id}</strong> untuk klaim produk secara manual. 💕</p>
    </div>
    ${waLink ? `<div style="text-align: center; margin-top: 20px;"><a href="${waLink}" style="display: inline-block; background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; margin-bottom: 20px;">Hubungi Admin via WhatsApp</a></div>` : ''}
    <p>Terima kasih atas pengertiannya.</p>
    <p>Salam hangat,<br><strong>{store_name}</strong></p>
  </div>
</div>`
        .replace(/{customer_name}/g, customerName)
        .replace(/{order_id}/g, order.reference_id || String(order.id))
        .replace(/{store_name}/g, storeName);

      if (sendEmail && customerEmail) {
        try {
          await sendEmail({
            from: `"${storeName}" <${senderEmail}>`,
            to: customerEmail,
            subject: `[${storeName}] Info Pesanan - Stok Habis - ${order.reference_id || order.id}`,
            html: outOfStockHtml,
          });
        } catch (err) {
          console.error('Failed to send out-of-stock email', err);
        }
      } else {
        console.warn('Skipping out-of-stock email notification because customerEmail is undefined');
      }
    }

    return NextResponse.json({ success: true, message: 'Order manually settled and fulfilled.' }, { status: 200 });

  } catch (error: any) {
    console.error('Manual settle failed:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
