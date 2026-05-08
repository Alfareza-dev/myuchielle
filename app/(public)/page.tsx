import { Header } from "@/components/public/Header";
import { SearchBar } from "@/components/public/SearchBar";
import { BannerCarousel } from "@/components/public/BannerCarousel";
import { HomeContent } from "@/components/public/HomeContent";
import { FlashSaleBanner } from "@/components/public/FlashSaleBanner";
import { PopupModal } from "@/components/public/PopupModal";
import { Footer } from "@/components/public/Footer";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();

  // Fetch all required data concurrently
  const [
    { data: storeConfigs },
    { data: banners },
    { data: categories },
    { data: flashSales },
    { data: products }
  ] = await Promise.all([
    supabase.from('store_configs').select('*').single(),
    supabase.from('banners').select('*').eq('is_active', true).order('order_index', { ascending: true }),
    supabase.from('categories').select('*').eq('is_active', true).order('order_index', { ascending: true }),
    supabase.from('flash_sales').select('*, product:products(*)').eq('is_active', true),
    supabase.from('products').select('*, category:categories(*)').eq('is_active', true).order('created_at', { ascending: false })
  ]);

  // Filter out draft products from public view and attach active flash sales
  const publicProducts = (products || []).filter((p: any) => p.status !== 'draft').map((p: any) => {
    const activeFlashSale = flashSales?.find((fs: any) => 
      fs.product_id === p.id && 
      new Date(fs.end_at) > new Date() && 
      new Date(fs.start_at) <= new Date()
    );
    if (activeFlashSale) {
      return { ...p, active_flash_sale: activeFlashSale };
    }
    return p;
  });

  // Fallback to empty defaults if data is missing
  const store_config = storeConfigs || {
    name: "Myuchielle",
    popup_title: "Welcome",
    popup_message: "Hello",
    popup_store_hours: "09:00 - 21:00",
    popup_extra_info: "Enjoy shopping",
    is_popup_active: false
  };
  return (
    <div id="home" className="w-full max-w-[480px] md:max-w-[1200px] mx-auto min-h-screen flex flex-col relative">
      <PopupModal
        title={store_config.popup_title}
        message={store_config.popup_message}
        storeHours={store_config.popup_store_hours}
        extraInfo={store_config.popup_extra_info}
      />

      {/* Header sticky — harus di luar overflow-x-hidden agar sticky bekerja */}
      <Header storeName={store_config.name} />

      <main className="flex flex-col overflow-x-hidden">
        <SearchBar />

        <BannerCarousel banners={banners || []} />

        {(flashSales && flashSales.length > 0) && (
          <FlashSaleBanner flashSales={flashSales} />
        )}

        <HomeContent categories={categories || []} products={publicProducts} />

        <Footer storeConfig={store_config} />
      </main>
    </div>
  );
}

