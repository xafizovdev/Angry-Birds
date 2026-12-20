# Angry Birds

**[O‘yinni ochish](https://xafizovdev.github.io/Angry-Birds/)** · [Play in your browser](https://xafizovdev.github.io/Angry-Birds/)

Angry Birds is a browser game with eight levels and five birds. Enable the camera, pinch your thumb and index finger, pull back and release. Pinch again during flight to activate the bird’s ability. Mouse and touch controls work without camera access.

## Tez boshlash

O‘yinni Chrome yoki Edge’da oching. **Kamerani yoqish** tugmasini bosing va brauzerda kamera uchun ruxsat bering. Model birinchi marta yuklanayotganda bir oz kuting. Kamera kadrlari brauzerning o‘zida qayta ishlanadi. O‘yin tasvirni yozib olmaydi va serverga yubormaydi. Mikrofon kerak emas.

## Qo‘l bilan otish

1. Bitta kaftingizni yorug‘ joyda kameraga qarating. Barcha barmoqlar va bilak ko‘rinsin. Tasvir ko‘zgudagidek aks etadi.
2. “Qo‘l aniqlandi” yozuvi chiqqanda bosh va ko‘rsatkich barmoqlaringiz uchini birlashtiring. Qushni ushlash uchun qo‘lingizni aynan uning ustiga olib borishingiz shart emas. O‘rtadan boshlaganingizda chapga tortish uchun joy ko‘proq bo‘ladi.
3. Qisgan holda chapga va sal pastga torting. Oq nuqtalar taxminiy yo‘lni ko‘rsatadi. Birinchi urinishda 80–90% kuch bilan yuqoridagi nishonga qarating.
4. Qo‘lingizni oldinga siltamasdan barmoqlarni keng oching. Oxirgi barqaror yo‘nalish bo‘yicha qush otiladi. Agar qush joyiga qaytsa, keyingi safar chapga ko‘proq torting.
5. Qush havoda bo‘lganida yana qising. Har bir otishda bitta maxsus harakat bor. Ko‘k qush birinchi minoraga yetmasidan oldin barmoqlarni yana qising.
6. Natija yoki bosqichlar oynasida ko‘rsatkich barmog‘ingizni tugmaga olib borib, tugma ajralib ko‘ringanda barmoqlarni qising.

| Qush | Harakat |
| --- | --- |
| Ko‘k | Uchta alohida qushga bo‘linadi. Shishaga kuchli zarba beradi. |
| Qizil | Oldidagi blok va nishonlarni zarba to‘lqini bilan suradi. Minora yaqinida ishlating. |
| Sariq | Oldinga tezlashadi, yog‘ochga kuchliroq uriladi. |
| Qora | Havoda portlatish mumkin. Aks holda kuchli zarbada portlaydi. |
| Oq | Pastga sho‘ng‘iydi va zarbada atrofdagi bloklarni sochadi. |

## Boshqaruv

- Sichqoncha yoki sensorli ekran bilan qushni torting va qo‘yib yuboring. Parvozda o‘yin maydoniga yana bir marta bosing.
- Space — parvozda qobiliyatni ishlatadi. Kamera orqali tortib turganda otishga ham yordam beradi.
- C — kamerani yoqish va o‘chirish. P — pauza. M — ovoz. F — to‘liq ekran.
- R — joriy bosqichni boshidan boshlash. Esc — tortishni bekor qilish yoki bosqichlar oynasi.
- D — qo‘l, barmoqlar oralig‘i, tortish masofasi va otish holatini tekshirish.
- Yuqori chapdagi bosqich nomi orqali xaritani oching. Har bir g‘alaba keyingi bosqichni ochadi. Qolgan har bir qush 500 ball beradi.

## Kamera bo‘yicha yordam

Kamera tasviri chiqib, qo‘l aniqlanmasa, kaftni yoriting, orqadagi kuchli chiroqni kamaytiring va bilakni ham kadrga kiriting. D oynasida pinch qiymati kaft o‘lchamiga nisbatan hisoblanadi. Qiymat 0.39 dan kichik bo‘lganda ushlash, 0.61 ga yetganda ochish qayd etiladi. Har biri ketma-ket ikkita yangi kadrda tasdiqlanadi. Qo‘l 0.48 soniyadan ko‘proq yo‘qolsa otish bekor bo‘ladi va qush saqlanadi. Kamera band bo‘lsa boshqa video ilovalarni yoping. WebGL yoqilgan brauzer ishlating.

## GitHub Pages

Har safar `main` tarmog‘iga o‘zgarish yuklanganda GitHub Actions testlarni ishga tushiradi. Testlar va yig‘ish muvaffaqiyatli tugagach, `dist` papkasidagi saytni GitHub Pages orqali e’lon qiladi. MediaPipe modeli, WebAssembly fayllari va shriftlar sayt bilan birga yuklanadi.

## Kod bilan ishlash

Node.js 24 bilan sinovdan o‘tkazilgan. Manba kodini o‘zgartirish uchun shu papkada ishlating.

```sh
npm ci
npm run dev
```

Terminal ko‘rsatgan mahalliy manzilni oching. Manba kodidagi index.html Vite uchun mo‘ljallangan. Oflayn faylni qayta yaratish uchun quyidagilarni bajaring.

```sh
npm test
npm run portable
```

npm ci paketlardan MediaPipe fayllarini public/mediapipe ichiga ko‘chiradi. npm run build odatdagi veb-server uchun dist papkasini tayyorlaydi. Vite klassik hands.js skriptini JavaScript moduliga birlashtirmaydi. U dist/mediapipe ichida alohida saqlanadi. npm run portable shu fayllarni ham Qanot.html ichiga joylaydi.

- src/physics.js — Matter.js, jismni uyg‘otish, 120 Hz fizika qadami, zarba, qushlar va parvoz yo‘li.
- src/tracking.js va src/camera.js — kamera, 21 nuqta, filtrlash, ushlash va qo‘yib yuborish.
- src/main.js — boshqaruvlar, menyu, natija va effektlar.
- src/art.js va src/levels.js — Canvas chizmalari va sakkiz bosqich.
- src/*.test.js — boshqaruv, filtr, modeldan olingan nuqtalarga mos sun’iy namuna, uzoq kutib otish va barcha bosqichlarni tugatish sinovlari.

Dastlabki arxivdagi MIT litsenziyasi saqlandi. MediaPipe Hands Apache 2.0, Matter.js MIT, Nunito va Lilita One shriftlari OFL litsenziyasida tarqatiladi. Matnlar licenses papkasida.
