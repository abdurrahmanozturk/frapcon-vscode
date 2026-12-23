TITLE="FRAPCON Grafik Programı: Kullanıcı Rehberi"; CONTENTS="İçindekiler"
LEAD="Bu rehber programı ilk kez kullanacaklar içindir. FRAPCON sonuçlarını açmayı, doğru grafiği seçmeyi, koşuları karşılaştırmayı ve sonuçları rapora aktarmayı adım adım anlatır. Örneklerin hepsinde FRAPCON'un MOX örneği (MOXexample) kullanılmıştır."
h1("Program ne işe yarar?")
p("FRAPCON, bir nükleer yakıt çubuğunun kararlı haldeki davranışını hesaplar ve sonuçları <b>.plot</b> uzantılı bir metin dosyasına yazar. Bu program o dosyayı okur ve grafiğe çevirir. Hesap yapmaz, dosyayı değiştirmez; yalnızca FRAPCON'un yazdığı sayıları gösterir.")
h2("Çizilecek dosya nasıl oluşur?")
p("FRAPCON'un .plot dosyası üretmesi için girdi dosyasında iki şey bulunmalıdır:")
code("FILE66='ornek.plot',&nbsp;&nbsp;&nbsp;(dosyanın adı)<br/>nplot = 1,&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;($frpcon bölümünde)")
h1("Kurulum ve açılış")
p("Program, ücretsiz bir VS Code eklentisidir ve grafikleri VS Code'un içinde bir sekmede açar. Python ya da ayrı bir program (.exe) gerekmez.")
h2("Yol A: Mağazadan kurulum")
steps(["VS Code'u aç ve <b>Ctrl+Shift+X</b> ile Extensions panelini getir.","Arama kutusuna <b>FRAPCON Plotter</b> yaz. Yayıncısı <b>Barış Kekeçoğlu</b> olanı seç ve <b>Install</b> düğmesine bas. VS Code yayıncıya güvenip güvenmediğini sorarsa onayla."])
h2("Yol B: Sana verilen .vsix dosyasından kurulum")
steps(["VS Code'da <b>Ctrl+Shift+P</b> tuşlarına bas, <b>Extensions: Install from VSIX...</b> yaz ve Enter'a bas.","<b>frapcon-plotter-1.1.1.vsix</b> dosyasını seç. Eski sürüm varsa üzerine kurulur. Bitince VS Code'u kapatıp aç."])
h2("Grafiği açma")
steps(["Bir <b>.plot</b> dosyası aç ve <b>Ctrl+Shift+B</b> tuşlarına bas. Sağ üstteki grafik simgesi de aynı işi yapar.","FRAPCON girdi dosyasında (.inp) <b>Ctrl+Alt+G</b> kullan. Doğru .plot dosyası FILE66 satırından bulunur.","Grafiği ayrı pencerede istersen sekmesine sağ tıkla ve <b>Move into New Window</b> de."])
p("Birden çok koşuyu birlikte açmak için sol taraftaki dosya listesinde .plot dosyalarını <b>Ctrl</b> ile seç, sağ tıkla ve <b>Open plot</b> (Türkçe VS Code'da <b>Grafiği aç</b>) de. Eklentinin mağaza sayfası: <a href='https://marketplace.visualstudio.com/items?itemName=bariskekecoglu.frapcon-plotter' color='#1c5cab'><u>marketplace.visualstudio.com</u></a>")
box("<b>Lisans:</b> Programı ücretsiz kullanabilir, grafiklerini tezde, makalede ve işte yayımlayabilirsin. Programın değiştirilmesine izin verilmez.")
h1("İlk grafiğin: beş adım")
steps([f"VS Code'da .plot dosyanı aç ve <b>Ctrl+Shift+B</b> tuşlarına bas. Grafik sekmesindeki {b('open')} düğmesiyle sonradan başka bir dosyaya geçebilirsin.",
"<b>Grafik</b> kutusunu <b>"+T["modes"][1]+"</b> yap.",f"<b>Y</b> kutusundan {name('Fuel Centerline Temperature')} seç. Her çizgi, çubuğun farklı bir yüksekliğidir.",
"İmleci bir çizginin üzerine getir. Açılan kutuda düğüm, gün ve değer yazar.",f"<b>PNG</b>, <b>PDF</b> ya da <b>SVG</b> düğmesiyle resmi, {b('csv')} ile sayıları kaydet."])
h1("Ekranı tanıyalım",140)
fig("main","Şekil 1. Grafik sekmesi. Numaralar aşağıdaki tabloda açıklanmıştır. MOX örneğinde güç çubuk boyunca neredeyse eşit olduğu için düğüm çizgileri üst üste biner.",156*mm)
table(["No","Bölüm","Ne yapar?"],[["1","Dosya düğmeleri","Dosya açma, yenileme, karşılaştırma, kaydetme (CSV, GIF, PNG, PDF, SVG), özet tablosu"],["2","Birim ve dil","Birim sistemini ve arayüz dilini değiştirir. Dil seçimi hatırlanır."],["3","Grafik, Y, X","Grafik türünü ve çizilecek büyüklükleri seçer. X yalnız ilk grafik türünde değişir."],["4","Seçenekler","Logaritmik eksen, güç çizgisi, fark, limit çizgisi ve <b>Görünümü sıfırla</b>"],["5","Zaman","Zaman adımını seçer ya da oynatır. Zamana bağlı çizilen grafiklerde kapalıdır."],["6","Grafik alanı","İmleçle değer okunur, fareyle yakınlaştırılır ya da döndürülür."],["7","Açıklama","Sol tık düğümü gizler ya da gösterir, sağ tık yalnız o düğümü bırakır."]],[.07,.23,.70])
p("Soluk görünen bir düğme bozuk değildir; o grafik türünde kullanılmaz.")
h2("Fareyle yakınlaştırma",48)
table(["Hareket","Sonuç"],[["Sürükle","Seçtiğin dikdörtgene yakınlaştırır. 3B yüzeyde grafiği döndürür."],["Shift + sürükle","Grafiği kaydırır."],["Tekerlek","İmlecin olduğu yere yakınlaştırır ya da uzaklaştırır."],["Çift tık","İlk görünüme döner. <b>Görünümü sıfırla</b> düğmesi de aynı işi yapar."]],[.30,.70])
h1("Hangi grafiği seçmeliyim?")
rows=[("Çubuğun bütününe ait tek değerli büyüklükler: yanma, plenum basıncı, fisyon gazı salımı.","Zamanla genel gidişi görmek için."),("Bir büyüklüğün her yükseklikte zamanla değişimi.","En kritik yüksekliği ve günü bulmak için."),("Seçili günde çubuk boyunca dağılım.","Güç ya da sıcaklığın yüksekliğe göre şeklini görmek için."),("Seçili günde yüzeyden merkeze sıcaklık.","Yakıt, boşluk ve zarftaki sıcaklık düşüşünü görmek için."),("Bütün çubuğun sıcaklığı, üç boyutlu.","Genel şekli göstermek için. Fareyle döndürülür."),("Aynı veri, renkli harita olarak.","Bütün çubukta değer okumak için. İmleç çalışır.")]
def kinds():
    cells=[[img(f"kind{m}",54*mm),Paragraph(f"<b>{T['modes'][m]}</b><br/>{a}<br/><font color='#1c5cab'>{c}</font>",C)] for m,(a,c) in enumerate(rows)]
    add(Table([cells[k]+cells[k+1] for k in(0,2,4)],colWidths=[57*mm,30*mm]*2,style=[("VALIGN",(0,0),(-1,-1),"TOP"),("LEFTPADDING",(0,0),(-1,-1),2),("RIGHTPADDING",(0,0),(-1,-1),4),("BOTTOMPADDING",(0,0),(-1,-1),9)]))
kinds()
box("<b>Düğüm nedir?</b> FRAPCON çubuğu parçalara böler. <b>Eksenel düğüm</b> yüksekliktir; 1 numara en alttadır. <b>Radyal düğüm</b> yüzeyden merkeze doğrudur: 1 oksit yüzeyi, 2 zarf dış yüzeyi, 3 zarf iç yüzeyi, 4 yakıt yüzeyi, son numara yakıtın en iç düğümü. Yatay eksen düğüm numarasıdır, uzunluk değildir.")
h2("Merak ettiğin soruya göre büyüklük",70)
n=name
table(["Soru","Bakılacak büyüklük"],[["Yakıt ne kadar ısınıyor?",f"{n('Fuel Centerline Temperature')}"],["Boşluk ne zaman kapanıyor?",f"{n('Structural Radial Gap')} sıfıra iner, {n('Gap Interface Pressure')} artmaya başlar"],["Isı yakıttan zarfa ne kadar iyi geçiyor?",f"{n('Gap Conductance')}"],["İç basınç neden artıyor?",f"{n('Plenum Pressure')} ile {n('Fission Gas Release')}"],["Zarf ne kadar zorlanıyor?",f"{n('Cladding Hoop Stress')} ve {n('Cladding Hoop Strain')}. Eksi gerilme basma demektir."],["Korozyon ne durumda?",f"<b>Oksit kalınlığı</b> ve <b>hidrojen derişimi</b>. Adın başında zarf alaşımı yazar."]],[.40,.60])
h1("Yorumlamayı kolaylaştıran seçenekler",130)
fig("power","Şekil 2. Yakıt merkez sıcaklığı; güç çizgisi (gri), limit çizgisi (kırmızı) ve imleç kutusu açık.",150*mm)
steps([f"{b('power')}: Gücü sağ eksende gri çizgiyle gösterir. Sıcaklık sıçramasının güç değişiminden gelip gelmediğini hemen görürsün. X ekseni zaman olan grafiklerde çalışır. Açıklamada tek düğüm bırakırsan o düğümün gücü çizilir.",
f"{b('limit')}: Bir sayı yazıp <b>Enter</b>'a bas; kesikli kırmızı çizgi çıkar. Silmek için kutuyu boşaltıp Enter'a bas. Her büyüklüğün limiti ayrıdır ve birimle birlikte çevrilir.",
f"{b('log')}: Değeri çok geniş aralıkta değişen büyüklükler için logaritmik eksen. Veride sıfır ya da eksi değer varsa sıfırın çevresi doğrusal bırakılır.",
f"<b>Birim</b>: {', '.join(T['systems'])}. Yalnız gösterim değişir, dosya değişmez."],"•")
warn("Program hazır bir tasarım limiti vermez. Limit değerini kendi dersinin, tasarımının ya da kurumunun ölçütünden al.")
h1("Koşuları karşılaştırma")
steps(["Önce ana koşunu aç. Farklar bu koşuya göre alınır.",f"{b('compare')} ile ikinci dosyayı seç. İstersen daha fazlasını ekle.",f"Eğriler çok yakınsa {b('delta')} kutusunu işaretle. Grafik artık \"öteki koşu eksi ana koşu\" değerini gösterir.",f"Bitince {b('uncompare')} düğmesine bas."])
h2("Doğru yorumlamak için")
steps(["Zaman adımları farklıysa profil grafiklerinde öteki koşunun <b>en yakın günü</b> çizilir ve o gün imleç kutusunda yazar.","Fark modunda öteki koşu, ana koşunun günlerine ara değer hesabıyla taşınır. Gücün hızla değiştiği günlerdeki ani sivri uçlar bundan kaynaklanabilir; fiziksel fark sayma.","Ortak zaman aralığının dışında çizgi çizilmez.","Düğüm sayıları farklı koşularda düğüm düğüm fark alınmaz. Üst üste çizimde de aynı numara aynı yükseklik olmayabilir.","3B yüzey ve ısı haritası yalnız ana koşuyu gösterir."],"•")
fig("delta","Şekil 3. Fark modu: dolum gazı basıncı 300 psia olan MOX koşusu eksi 382 psia olan özgün örnek. Sıfır, o gün iki koşunun aynı değeri verdiği anlamına gelir.",140*mm)
h1("Özet tablosu ve kaydetme")
p(f"{b('summary')} düğmesi önemli büyüklüklerin en yüksek ya da son değerini, oluştuğu gün ve eksenel düğümle birlikte listeler. {T['absmax']} satırlarında işaret korunur: −12970 psia, basma yönünde en büyük gerilmedir.")
fig("summary","Şekil 4. Özet tablosu. Karşılaştırma açıksa her koşu ayrı satırlarda yer alır.",140*mm)
table(["İstediğin","Nasıl?"],[["Rapora resim","<b>PNG</b>, <b>PDF</b> ya da <b>SVG</b> düğmesi. Ekrandaki görünüm kaydedilir. PDF ve SVG büyütülünce bozulmaz."],["Grafiğin sayıları",f"{b('csv')}. Yalnız görünen çizgiler kaydedilir."],["Özet tablosu","Özet tablosunda CSV kaydet ya da <b>Ctrl+C</b>. Fareyle metin seçersen Ctrl+C yalnız onu kopyalar."],["Sunuma hareketli görüntü",f"{b('gif')}. Profil, 3B ve ısı haritasında çalışır. Hızı <b>Hız (ms)</b> kutusu belirler. Aynı düğme işlemi iptal eder."]],[.30,.70])
box("<b>CSV biçimi dile bağlıdır.</b> Türkçe arayüz <b>;</b> ayraç ve ondalık virgül kullanır (Türkçe Excel). İngilizce arayüz <b>,</b> ayraç ve ondalık nokta kullanır (İngilizce Excel, Python, MATLAB). Grafik CSV'sinin ilk satırı başlıktır; Python'da <font name='M'>skiprows=1</font> ile atlanır.")
h1("Kısayollar")
table(["Tuş","İşlev"],[["<b>F5</b>","Dosyayı yeniden okur. FRAPCON'u tekrar çalıştırdıktan sonra kullan; seçimlerin korunur."],["<b>Sol / Sağ ok</b>","Önceki ya da sonraki zaman adımı"],["<b>Boşluk</b>","Oynat ya da durdur"],["<b>Enter</b>","Yazılan limiti uygular"],["<b>Ctrl+C</b>","Özet tablosu açıkken tabloyu kopyalar"]],[.25,.75])
p("Ok ve boşluk tuşları yalnız zaman adımı olan grafiklerde çalışır. Tuşlar çalışmıyorsa önce grafiğin üzerine bir kez tıkla.")
h1("Sorun giderme")
table(["Gördüğün","Nedeni ve çözümü"],[["spawn UNKNOWN ya da \"Bu uygulamanın bir kısmı engellendi\"","Eklentinin eski sürümü (1.0.3) kurulu. O sürüm imzasız bir .exe kullanır ve Windows'un Akıllı Uygulama Denetimi onu engeller. 1.1.0 ya da daha yeni sürümü kur; Windows korumasını kapatman gerekmez."],["Bu bir FRAPCON .plot dosyası değil","Yanlış dosya seçildi ya da girdide <b>nplot = 1</b> yok. Girdiyi düzeltip FRAPCON'u yeniden çalıştır."],["Dosya yok","Girdi dosyası seçildi ama FRAPCON onunla henüz çalıştırılmadı."],["Eksik zaman adımı atlandı","FRAPCON yarıda durmuş ya da hâlâ yazıyor. Çalışma bitince <b>F5</b>'e bas. Yine çıkıyorsa .out dosyasının sonundaki hata iletisine bak."],["Dosya yazılamadı","Aynı CSV Excel'de açık olabilir. Excel'de kapatıp yeniden dene."],["Fark alınamadı","Koşuların düğüm sayısı farklı ya da seçilen büyüklük ikisinde birden yok."],["Excel bütün satırı tek sütunda gösteriyor","CSV öteki dilin biçiminde kaydedilmiş. Arayüz dilini değiştirip yeniden kaydet."],["Bir eğri görünmüyor","Açıklamada gizlenmiş olabilir. Soluk yazıya sol tıkla."]],[.36,.64])
