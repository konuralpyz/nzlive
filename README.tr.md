# NotZ için NZLive skill'i

Kendi mini uygulamalarını yap, notlarının içinde aç.

[NotZ](https://usenotz.com); iPhone, iPad ve web için bir not uygulaması. NZLive ile bir not kartı küçük bir web sayfası açabilir: gezi planı, tarif, antrenman günlüğü. Bu skill, yapay zekâ asistanına bu sayfaları hazırlamayı, kontrol etmeyi ve NotZ'un kabul edeceği bir ZIP yapmayı öğretir. Kod bilmen gerekmez.

![Altı örnek uygulama: gezi rotası, tarif kartı, okuma rafı, bütçe defteri, güç programı ve salon defteri](docs/examples.webp)

[English](README.md)

## Kurulum

**Claude uygulaması.** [Son sürümden](https://github.com/konuralpyz/nzlive-skill/releases/latest) `nzlive.skill` dosyasını indir ve ayarlardaki Skills bölümüne yükle.

**Claude Code.**

```
/plugin marketplace add konuralpyz/nzlive-skill
/plugin install nzlive@nzlive
```

**Codex, Cursor ve diğerleri.**

```bash
npx skills add konuralpyz/nzlive-skill
```

İstersen `skills/nzlive` klasörünü asistanının skill dizinine kendin de kopyalayabilirsin.

## Kullanım

Asistanına ne istediğini yaz:

> Lizbon hafta sonumuz için bir NZLive sayfası yap, ikimizin de işaretleyebileceği bir valiz listesi olsun.

Sana bir ZIP dosyası verir. NotZ'da bir klasör aç, yeni not düğmesinin yanındaki NZLive düğmesine dokun ve dosyayı seç. Sayfan o klasörde bir karta dönüşür. Sayfa eklemek için NotZ+ Pro gerekir.

## Örnek uygulamalar

Skill'in içinde altı bitmiş uygulama var. Asistanın bunları başlangıç noktası olarak kullanır, sen de olduğu gibi NotZ'a ekleyebilirsin. Hepsi yaptıklarını kaydeder ve çevrimdışı çalışır.

| Uygulama | Ne yapar | İndir |
|---|---|---|
| Gezi rotası | Fotoğraflı duraklar, ipuçları, gezildi işareti | [Türkçe](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/gezi-rotasi.zip), [İngilizce](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/trip-route.zip) |
| Tarif kartı | Kişi sayısına göre ölçü, adım fotoğrafları, zamanlayıcı | [Türkçe](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/mercimek-corbasi.zip), [İngilizce](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/red-lentil-soup.zip) |
| Okuma rafı | Kapaklı raf ve her kitap için ilerleme | [Türkçe](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/okuma-rafi.zip), [İngilizce](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/reading-shelf.zip) |
| Bütçe defteri | Ay sonuna kalan, kategori kategori | [Türkçe](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/butce-defteri.zip), [İngilizce](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/budget-book.zip) |
| Güç programı | Setler, kilolar ve dinlenme sayacı | [Türkçe](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/guc-programi.zip), [İngilizce](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/strength-plan.zip) |
| Salon defteri | Hareketlerin yapılışı ve son kilon | [Türkçe](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/salon-defteri.zip), [İngilizce](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/gym-notebook.zip) |

## Kodu kendin yazıyorsan

Kaydetme kodu hazır olan küçük bir sayfayla başla: [`assets/starter`](skills/nzlive/assets/starter). Temel kurallar:

- Tek ZIP; en fazla 2 MiB, açılmış hâli 3 MiB ve 64 dosya. `index.html` en üstte durur.
- Görseller, stiller ve kodlar ZIP'in içindedir. Sayfa internete çıkamaz.
- `localStorage`'a her öğe için ayrı anahtarla kaydet. Böylece paylaşılan sayfayı iki kişi birlikte kullanabilir.
- Tek dosyada düz JavaScript yaz. `eval`, kendi dosyaların arasında import ve `alert` çalışmaz.
- Üstte 60, altta 110 piksel boş bırak.

Rehberin tamamı [SKILL.md](skills/nzlive/SKILL.md) dosyasında, NotZ'un gösterebileceği bütün mesajlar [runtime.md](skills/nzlive/references/runtime.md) dosyasında (İngilizce).

Bir klasörü Node 18+ veya Python 3 ile kontrol edip paketle. İkisi için de ek kurulum gerekmez:

```bash
node skills/nzlive/scripts/nzlive-tool.mjs pack ./sayfam sayfam.zip
python skills/nzlive/scripts/check_nzlive.py ./sayfam --zip sayfam.zip
```

## Lisans

Kod ve metinler [MIT lisanslı](LICENSE). Yazı tipleri, fotoğraflar ve NotZ adı için geçerli koşullar [NOTICE.md](NOTICE.md) dosyasında.
