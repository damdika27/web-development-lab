# Веб зохиомжийн лабораторийн ажлууд

## Ажиллуулах

ZIP файлыг задлаад `Web-Labs` хавтсанд терминал нээнэ. Лаб 07–12-ыг нэг дор үзэхэд Python 3 ашиглана.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Хөтчөөр <http://127.0.0.1:8000/> хаягийг нээнэ. Лаб 07, 08-ын бэлэн CSS багцад бий. Лаб 07-ын газрын зураг интернэт шаарддаг. Лаб 08-ын Bootstrap CDN холболт тасарвал багц дахь Bootstrap CSS ачаална.

Лаб 14-т PHP 8.1 буюу түүнээс шинэ хувилбар шаардлагатай. Тусдаа терминалд мөн `Web-Labs` хавтаснаас:

```powershell
php -S 127.0.0.1:8014 lab14/router.php
```

<http://127.0.0.1:8014/lab14/> хаягаар орно. Хэрэв PHP XAMPP дээр байгаа бол `php`-ийн оронд `C:\xampp\php\php.exe` гэж ажиллуулна.

| Лаб | Үндсэн файл |
|---|---|
| 07 · Sass / SCSS | `lab07/index.html`, өмнөх хувилбар `lab07/before/index.html` |
| 08 · Bootstrap / Tailwind | `lab08/bootstrap.html`, `lab08/tailwind.html`, `lab08/ХЭМЖИЛТ.md` |
| 09 · JavaScript | `lab09/index.html`, `lab09/js/algorithms.js`, `lab09/js/validators.js` |
| 10 · Функц, массив, объект | `lab10/index.html`, `lab10/ТАЙЛАН.md` |
| 11 · DOM ба Event | `lab11/index.html`, `lab11/ШАЛГАЛТ.md` |
| 12 · Асинхрон JavaScript | `lab12/index.html`, `lab12/ХЭМЖИЛТ.md` |
| 14 · PHP ба HTML form | `lab14/router.php`, `lab14/submit.php`, `lab14/README.md` |

Лаб 07-ийн өмнөх ба дараах харагдацыг 390, 700, 1200 пиксел өргөнд, гэрэлтэй болон харанхуй горимд харьцуулсан. Тоглуулагчийн хөтчөөс хамаарах товчлууруудыг зурган харьцуулалтад далдалж, байрлал, хүрээ, медиа файлыг тусад нь шалгасан.

## CSS-ийг эх кодоос дахин үүсгэх

Node.js ба npm ашиглана. `lab07` эсвэл `lab08` хавтас дотроос:

```powershell
npm install
npm run build
```

## Автомат тест

`Web-Labs` хавтаснаас:

```powershell
npm test
php lab14/tests/unit.php
node lab14/tests/http.mjs
```

JavaScript тестэд Node.js 22 буюу түүнээс шинэ хувилбар ашиглана. PHP-ийн HTTP тест хоёр түр серверийг тусдаа порт дээр асааж, туршилтын өгөгдлийг түр хавтсанд хадгална.
