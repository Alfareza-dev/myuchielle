import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendEmail } from '@/lib/mailer';

export async function POST(req: Request) {
  try {
    const payload = await req.json();

    // Pastikan event adalah payment.settled
    if (payload.event !== 'payment.settled') {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    const { order_id, customer_name, customer_email, transaction_id } = payload.data || {};

    if (!order_id) {
      console.error('Webhook Error: Missing order_id in payload');
      return NextResponse.json({ received: true }, { status: 200 });
    }

    // 1. Update status orders menjadi settled
    // Menggunakan reference_id untuk mencocokkan payload order_id
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .update({ status: 'settled', louvin_transaction_id: transaction_id })
      .eq('reference_id', order_id)
      .select('id, product_id, user_id, quantity')
      .single();

    if (orderError || !order) {
      console.error('Webhook Error: Order not found or update failed', orderError);
      return NextResponse.json({ received: true }, { status: 200 });
    }

    // Hindari pengiriman email ganda jika sudah di-fulfill sebelumnya
    const { count: existingFulfillment } = await supabaseAdmin
      .from('inventory')
      .select('*', { count: 'exact', head: true })
      .eq('order_id', order.id);

    if (existingFulfillment && existingFulfillment > 0) {
      console.log(`Order ${order.id} already fulfilled.`);
      return NextResponse.json({ received: true }, { status: 200 });
    }

    // 2. Atomic Fulfillment Logic (Pencarian Stok)
    const quantityToFulfill = order.quantity || 1;
    const inventoryItems = [];

    // Loop untuk mengamankan stok sejumlah quantity
    for (let i = 0; i < quantityToFulfill; i++) {
      let securedItem = null;
      let attempts = 0;

      // Optimistic locking loop untuk mencegah race condition
      while (attempts < 5 && !securedItem) {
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
        const { data: updated, error: updateError } = await supabaseAdmin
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

        if (updated && !updateError) {
          securedItem = updated;
          break; // Berhasil mengamankan stok
        }

        attempts++;
      }

      if (securedItem) {
        inventoryItems.push(securedItem);
      } else {
        break; // Hentikan jika stok sudah kosong saat looping berjalan
      }
    }

    // 3. Ambil konfigurasi toko untuk email template & info
    const { data: storeConfig } = await supabaseAdmin
      .from('store_configs')
      .select('name, theme_color, brand_emoji, contact_whatsapp, admin_wa_number, email_template')
      .eq('id', 1)
      .single();

    const senderEmail = process.env.SMTP_USER || 'noreply@myuchielle.com';
    const storeName = storeConfig?.name || 'Myuchielle';
    const themeColor = storeConfig?.theme_color || '#F472B6';
    const brandEmoji = storeConfig?.brand_emoji || '✨';

    if (inventoryItems.length > 0) {
      // KONDISI 1: Stok Tersedia & Berhasil Dipesan
      let emailHtml = storeConfig?.email_template || '';

      // Kombinasikan konten data dari semua item yang berhasil diamankan
      let combinedContentData = inventoryItems.length > 1 
        ? inventoryItems.map((item, idx) => `--- Lisensi ${idx + 1} ---\n${item.content_data}`).join('\n\n')
        : inventoryItems[0].content_data;

      // Sisipkan info bila stok yang diamankan kurang dari yang dipesan (Partial Fulfillment)
      let partialWarning = '';
      if (inventoryItems.length < quantityToFulfill) {
        partialWarning = `<div style="background-color: #FEF2F2; color: #991B1B; padding: 12px; border-radius: 6px; margin-bottom: 20px; border: 1px solid #F87171; text-align: center;"><strong>⚠️ Peringatan:</strong> Anda memesan ${quantityToFulfill} unit, namun kami hanya dapat mengamankan ${inventoryItems.length} unit karena keterbatasan stok. Mohon hubungi Admin untuk pengembalian dana sebagian atau klaim sisa produk.</div>`;
      }

      // Fallback template jika null
      if (!emailHtml) {
        emailHtml = `
<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eaeaea; border-radius: 8px; overflow: hidden;">
  <div style="background-color: {theme_color}; padding: 20px; text-align: center;">
    <h2 style="color: white; margin: 0;">Terima Kasih atas Pesanan Anda! {brand_emoji}</h2>
  </div>
  <div style="padding: 24px;">
    <p>Halo <strong>{customer_name}</strong>,</p>
    <p>Pembayaran Anda untuk Order ID <strong>{order_id}</strong> telah berhasil kami verifikasi.</p>
    ${partialWarning}
    <p>Berikut adalah detail produk pesanan Anda:</p>
    <div style="background-color: #f9f9f9; padding: 16px; border-radius: 6px; margin: 20px 0;">
      <h3 style="margin-top: 0;">Detail Akun / Lisensi:</h3>
      <pre style="background: #2d3748; color: #f7fafc; padding: 12px; border-radius: 4px; overflow-x: auto; white-space: pre-wrap;"><code>{content_data}</code></pre>
    </div>
    <p>Jika ada pertanyaan lebih lanjut, jangan ragu untuk menghubungi kami.</p>
    <p>Salam hangat,<br><strong>{store_name}</strong></p>
  </div>
</div>
`;
      }

      // Inject data / replace placeholders
      emailHtml = emailHtml
        .replace(/{theme_color}/g, themeColor)
        .replace(/{brand_emoji}/g, brandEmoji)
        .replace(/{customer_name}/g, customer_name || 'Pelanggan')
        .replace(/{order_id}/g, order_id)
        .replace(/{content_data}/g, combinedContentData)
        .replace(/{store_name}/g, storeName);

      try {
        await sendEmail({
          from: `"${storeName}" <${senderEmail}>`,
          to: customer_email,
          subject: `[${storeName}] Pesanan Berhasil - ${order_id}`,
          html: emailHtml,
        });
        console.log(`Success sending fulfillment email to ${customer_email}`);
      } catch (err) {
        console.error('Failed to send fulfillment email', err);
      }

    } else {
      // KONDISI 2: Stok Tiba-tiba Habis / Kosong
      const waNumber = storeConfig?.contact_whatsapp || storeConfig?.admin_wa_number || '';
      const waLink = waNumber ? `https://wa.me/${waNumber}?text=Halo%20Admin,%20saya%20ingin%20klaim%20pesanan%20dengan%20ID%20Transaksi:%20${transaction_id || order_id}` : '';
      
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
      <p style="margin-top: 10px; margin-bottom: 0;">Mohon hubungi Admin via WA dengan menyertakan ID Transaksi: <strong>${transaction_id || order_id}</strong> untuk klaim produk secara manual. 💕</p>
    </div>
    ${waLink ? `<div style="text-align: center; margin-top: 20px;"><a href="${waLink}" style="display: inline-block; background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; margin-bottom: 20px;">Hubungi Admin via WhatsApp</a></div>` : ''}
    <p>Terima kasih atas pengertiannya.</p>
    <p>Salam hangat,<br><strong>{store_name}</strong></p>
  </div>
</div>`
        .replace(/{customer_name}/g, customer_name || 'Pelanggan')
        .replace(/{order_id}/g, order_id)
        .replace(/{store_name}/g, storeName);

      try {
        await sendEmail({
          from: `"${storeName}" <${senderEmail}>`,
          to: customer_email,
          subject: `[${storeName}] Info Pesanan - Stok Habis - ${order_id}`,
          html: outOfStockHtml,
        });
        console.log(`Success sending out-of-stock email to ${customer_email}`);
      } catch (err) {
        console.error('Failed to send out-of-stock email', err);
      }
    }

    // Harus selalu me-return HTTP 200 agar Louvin tidak mengirim ulang notifikasi
    return NextResponse.json({ received: true }, { status: 200 });

  } catch (error: any) {
    console.error('Webhook handler failed:', error);
    // Return HTTP 200 walaupun error untuk mencegah loop dari Louvin
    return NextResponse.json({ received: true, error: error.message }, { status: 200 });
  }
}
