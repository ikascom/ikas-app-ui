import AnalyticsExample from "./analytics"
import AppHomeExample from "./app-home"
import AuditLogsExample from "./audit-logs"
import AutomationRuleExample from "./automation-rule"
import BillingExample from "./billing"
import CampaignEditorExample from "./campaign-editor"
import CampaignsExample from "./campaigns"
import CampaignAppExample from "./campaign-app"
import DashboardExample from "./dashboard"
import EInvoiceAppExample from "./einvoice-app"
import MarketplaceHealthExample from "./marketplace-health"
import OrderActionExample from "./order-action"
import OrdersExample from "./orders"
import PixelAppExample from "./pixel-app"
import PackingStationExample from "./packing-station"
import SettingsExample from "./settings"
import SyncDetailExample from "./sync-detail"
import TranslationDeskExample from "./translation-desk"
import WidgetAppExample from "./widget-app"

export const examples = {
  "app-home": {
    title: "Uygulama ana sayfası",
    description: "Kurulumdan hemen sonraki ana sayfa: Launchpad adımları, sıfırdaki metrikler, ilk kullanım boş durumu ve yardım kartı.",
    Component: AppHomeExample,
  },
  "widget-app": {
    title: "Destek butonu",
    description: "Script ile çalışan bir storefront uygulaması: Launchpad adımları, mağaza başına script kur/güncelle/kaldır, aç-kapa modüller, canlı buton önizlemesi ve tıklama grafiği.",
    Component: WidgetAppExample,
  },
  "marketplace-health": {
    title: "Pazaryeri entegrasyonu",
    description: "Pazaryeri entegrasyonunun eşitleme sağlığı: halka metre ve sparkline'lı metrikler, yeniden denenebilen hata tablosu, eşitleme etkinliği grafiği ve aç/kapa eşitleme ayarları.",
    Component: MarketplaceHealthExample,
  },
  "einvoice-app": {
    title: "E-fatura",
    description: "Fatura uygulaması, PageNav ile üç bölüm: kontör metresi ve ayın devam ettiği aylık fatura grafiği, durum filtreli ve toplu yeniden gönderimli fatura tablosu, opt-in fatura ayarları.",
    Component: EInvoiceAppExample,
  },
  "audit-logs": {
    title: "Denetim kayıtları",
    description: "Ücretsiz planda kilitli liste: FeatureGate kayıt tablosunu bulanıklaştırır, Dışa aktar butonunu kilitler. Plan seçiciyle Pro'ya geçince kilit açılır.",
    Component: AuditLogsExample,
  },
  billing: {
    title: "Plan ve faturalandırma",
    description: "Mevcut plan ve kullanım metreleri, aylık/yıllık geçişte animasyonlu fiyatlar, oranlı fark özetli plan değiştirme onayı, fatura geçmişi ve iki adımlı iptal.",
    Component: BillingExample,
  },
  "order-action": {
    title: "Sipariş aksiyonu",
    description: "Sipariş detayından iframe içinde açılan kompakt kargo etiketi ekranı: firma seçimi, koli sayısı, kapıda ödeme opt-in'i ve takip numaralı başarı durumu.",
    Component: OrderActionExample,
  },
  "pixel-app": {
    title: "Pazarlama pikseli",
    description: "Olay başına aç/kapa ayarları, sunucu tarafı ve KVKK opt-in alanları, olay hacmi grafiği ve canlı olay akışıyla bir pazarlama pikseli uygulaması.",
    Component: PixelAppExample,
  },
  orders: { title: "Sipariş listesi", description: "Sekmeler, arama, toplu işlemler ve uyarı banner'ı ile Page + RecordTable.", Component: OrdersExample },
  "sync-detail": {
    title: "Eşitleme detayı",
    description: "Bir ürünün pazaryeri eşitlemesi: kanal başına durum, yeniden denenebilen hata kaydı, eşitleme akışı ve IK kimlikleri.",
    Component: SyncDetailExample,
  },
  settings: {
    title: "Ayarlar",
    description: "Numaralı SettingsGroup'lar, yapışkan bölüm menüsü, ayar satırları ve değişiklik olunca beliren UnsavedBar.",
    Component: SettingsExample,
  },
  campaigns: {
    title: "Kampanyalar",
    description: "Bir kampanya uygulamasının liste sayfası: istatistik kartları, günlük grafik ve huni sütunlu kampanya tablosu. Ana aksiyon color=\"lime\".",
    Component: CampaignsExample,
  },
  "campaign-app": {
    title: "Kampanya uygulaması",
    description: "Baştan sona bir popup uygulaması: canlı küçük önizlemeli liste, hazır tasarım galerisi, CampaignStudio, yayın öncesi kontrol ve zamanlama, geri alınabilen arşiv, onaylı silme ve bölümlü ayarlar.",
    Component: CampaignAppExample,
  },
  "packing-station": {
    title: "Paketleme istasyonu",
    description: "Barkod okuyucuyla paketleme: her yerden dinleyen alan, büyük sayaçlar, yanlış ve fazla ürüne sözlü ve renkli uyarı, geri alma ve ürünler tamamlanmadan kapanmayan paket.",
    Component: PackingStationExample,
  },
  "translation-desk": {
    title: "Çeviri masası",
    description: "Kaynak metin ve çeviri yan yana: boş metinleri ilerleme çubuğuyla çevirme, çevrilemeyeni yeniden deneme, kaynağı değişen metinde kelime farkı ve UnsavedBar ile kaydetme.",
    Component: TranslationDeskExample,
  },
  "campaign-editor": {
    title: "Kampanya editörü",
    description: "Form bölümleri, doğrulama banner'ı ve canlı widget önizlemesi. Metni, fiyatı, konumu ve buton stilini değiştirip önizlemeyi izleyin.",
    Component: CampaignEditorExample,
  },
  analytics: {
    title: "Satış analitiği",
    description: "Grafikler bir arada: dönem seçimiyle yenilenen metrikler, karşılaştırmalı gelir alanı, dönüşüm hunisi, cihaz dağılımı, trafik kaynakları ve sparkline'lı kategori tablosu.",
    Component: AnalyticsExample,
  },
  "automation-rule": {
    title: "Otomasyon kuralı",
    description: "Hareket bileşenleri bir arada: Collapse ile açılan tetikleyici editörü, VE/VEYA SegmentedControl, animasyonla eklenip kalkan koşullar, NumberStepper, ActionBar ve iki adımlı silme.",
    Component: AutomationRuleExample,
  },
  dashboard: { title: "Panel", description: "İstatistik kartları, kompakt bir kayıt tablosu ve kanal dağılımı.", Component: DashboardExample },
} as const

export type ExampleSlug = keyof typeof examples
