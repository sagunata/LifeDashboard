# LifeDashboard

LifeDashboard, günlük görevlerini, alışkanlıklarını, hedeflerini ve bütçeni aynı yerden yönetebileceğin Türkçe bir React uygulamasıdır. Ana panel bugünkü işleri ve odak süresini gösterir. Haftalık ve aylık istatistiklerle bu kayıtların zaman içindeki değişimini inceleyebilirsin.

[Uygulamayı aç](https://sagunata-lifedashboard.cloudy-tune-2887.chatgpt.site)

![LifeDashboard genel bakış ekranı](docs/genel-bakis.png)

## Bilgisayarda çalıştırma

Node.js 22.12.0 veya üzerini ve npm'i kur. Terminali `package.json` dosyasının bulunduğu proje klasöründe aç ve şu komutları çalıştır.

```sh
npm ci
npm run dev
```

`npm ci`, kilit dosyasındaki sürümleri indirir. Geliştirme sunucusu başladığında terminalde görünen yerel adresi tarayıcında aç.

| Komut | İşlevi |
| --- | --- |
| `npm test` | Node.js test çalıştırıcısıyla `tests/*.test.js` dosyalarını çalıştırır. |
| `npm run build` | Yayına hazır HTML, CSS, JavaScript, görseller ve yazı tiplerini `dist/` klasörüne üretir. |
| `npm run preview` | Son üretim derlemesini yerel bir sunucuda açar. Önce `npm run build` çalıştır. |

## İlk kullanım

İlk açılışta örnek kayıtlar görünür. Bugünkü beş görevden ikisi tamamlanmıştır. Bir görevi daha işaretlediğinde görev sayacının üçe çıktığını ve aktivite grafiğinin güncellendiğini görebilirsin. Kendi kayıtlarınla başlamak için yan menüden **Alan ayarları** bölümünü aç, **Boş panelle başla** seçeneğini kullan ve onayla. Bu işlem mevcut kayıtları siler. Üst menüden ilk görevini veya gelir kaydını ekleyebilirsin.

Veriler, kullandığın tarayıcının o siteye ait LocalStorage alanında tutulur. Yerel adres ile canlı adres ayrı kayıtlara sahiptir. Tarayıcıdaki site verilerini temizlemek o adresteki kayıtları siler.

## Ekranlar

| Ekran | Yapabileceklerin |
| --- | --- |
| Görevler | Tarih ve öncelik vererek görev oluştur, tamamlananları işaretle, tarih veya duruma göre filtrele. |
| Alışkanlıklar | Bir alışkanlık ekle, uyguladığın günleri haftalık takvimde işaretle ve geçmiş haftalara dön. |
| Hedefler | Ölçü birimini, hedef değeri ve isteğe bağlı bitiş tarihini belirle. Güncel değeri değiştirerek ilerlemeni izle. |
| Finans | Gelir ve giderleri tutar, tarih ve kategoriyle kaydet. Aylık toplamları, bakiyeyi ve işlem geçmişini incele. |
| Pomodoro | 25 dakikalık odak, 5 dakikalık kısa mola veya 15 dakikalık uzun mola seç. Sayacı duraklatıp sürdürebilirsin. Tamamlanan odak süresi geçmişe eklenir. |
| İstatistikler | Hafta veya ay seç, önceki dönemlerle görev, alışkanlık ve odak sayılarını karşılaştır. Aynı dönemin gelir ve giderlerini incele. |

## Teknolojiler ve veri modeli

Arayüz React 19, JavaScript ve CSS ile geliştirildi. Vite 7 geliştirme sunucusunu ve üretim derlemesini sağlar. DM Sans ve Bricolage Grotesque yazı tipleri Fontsource paketlerinden derlemeye dahil edilir.

`src/Records.jsx` dört kayıt türünün listelerini ve formlarını, `src/Insights.jsx` sayacı, grafikleri ve dönem karşılaştırmalarını içerir. `src/model.js` kayıt biçimini, yerel tarih hesaplarını ve LocalStorage erişimini bir arada tanımlar.

| Kayıt | Tutulan bilgiler |
| --- | --- |
| Görev | Başlık, planlanan gün, öncelik, tamamlanma durumu |
| Alışkanlık | Ad, simge, başlangıç günü, işaretlenen günler |
| Hedef | Ad, güncel değer, hedef değer, birim, bitiş tarihi |
| Finans işlemi | Açıklama, gelir veya gider türü, tutar, kategori, tarih |
| Odak oturumu | Tamamlandığı gün ve dakika cinsinden süre |
| Sayaç | Seçili mod, toplam ve kalan saniye, çalışıyorsa bitiş zamanı |

Kayıtlar `lifedashboard.v1` anahtarında sürüm bilgisiyle saklanır. Hafta pazartesi başlar. Bir alışkanlığın tamamlanma oranı hesaplanırken yalnızca oluşturulduğu tarihten bugüne kadarki ilgili günler sayılır. Gelir ve giderler kuruş cinsinden toplanır, ardından Türk lirası olarak gösterilir.

## Yapay zekâ ile geliştirme ve doğrulama

Geliştirmede OpenAI Codex kullanıldı. Planlama sırasında altı özelliğin ekranları ve ortak veri modeli belirlendi. Uygulama aşamasında React bileşenleri, kayıt formları, CSS düzeni ve örnek veriler üretildi. Doğrulama aşamasında tarih sınırları, yerel kaydın bozulması ve finans hesapları gibi durumlar için beklenen sonuçlar yazıldı ve testlerle karşılaştırıldı. Kurulum ve kullanım belgesi proje dosyalarına göre hazırlandı.

`tests/model.test.js` içindeki yedi test, yerel tarih ve artık yıl hesaplarını, hafta ve ay sınırlarını, örnek kayıtların tutarlılığını, alışkanlıkların geçerli günlerini, süre ve para toplamlarını, kayıtların yeniden yüklenmesini ve depolama hatalarını kapsar. Bu testler Node.js ortamında çalışır.
