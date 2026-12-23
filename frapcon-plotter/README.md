# FRAPCON Plotter

Plots the `.plot` results of FRAPCON-3.4a directly inside VS Code. No Python and no separate program (.exe) is needed, so Windows Smart App Control does not block it.

**[English](#english) | [Türkçe](#türkçe)**

> **User guide / Kullanıcı rehberi (PDF):** press **Ctrl+Shift+P** and run **FRAPCON: Open user guide (PDF)** / **FRAPCON: Kullanıcı rehberini aç (PDF)**. The illustrated 7-page guides are included in the extension.

## English

### Quick start

1. Add `nplot = 1` to the `$frpcon` block of your input and run FRAPCON. It writes the `.plot` file named in the `FILE66` line.
2. Open the `.plot` file in VS Code and press **Ctrl+Shift+B**, or click the graph icon at the top right.
3. Choose the plot type and the quantity. Move the mouse over a curve to read values.

| To do this | Use |
|---|---|
| Plot the open `.plot` file | **Ctrl+Shift+B** or **Ctrl+Alt+G** |
| Plot the result of an input file (`.inp`) | **Ctrl+Alt+G** |
| Compare runs | Select several `.plot` files in the Explorer, right-click, **Open plot** |
| Any other file name | Command Palette: **FRAPCON: Open plot** |
| Use a separate window | Right-click the plot tab, **Move into New Window** |

### Which plot?

| Plot | Shows |
|---|---|
| General variables (X-Y) | Rod-level quantities: burnup, plenum pressure, fission gas release |
| Axial nodes vs. time | One quantity at every elevation as a function of time |
| Axial profile | Distribution along the rod on the selected day |
| Radial temperature profile | Temperature from cladding surface to fuel center |
| 3D temperature surface | Overall temperature shape |
| Temperature heat map | The same data as a color map, readable with the mouse |

### More features

- Run overlay and difference (Δ), power curve on a second axis, limit line, logarithmic axis
- SI (K or °C) and US customary units
- Summary table of peak values with day and axial node
- Export to CSV, GIF, PNG, PDF and SVG
- English and Turkish interface

### Keys and mouse in the plot

**F5** reload, **Left / Right** time step, **Space** play or stop. **Drag** to zoom (rotate in 3D), **Shift + drag** to pan, **wheel** to zoom, **double-click** to reset.

### Problems?

- **"This is not a FRAPCON .plot file":** `nplot = 1` is missing from the input, or the wrong file was selected.
- **"Incomplete time steps skipped":** FRAPCON stopped early or is still writing. Press **F5** when it finishes.

## Türkçe

### Hızlı başlangıç

1. Girdinin `$frpcon` bölümüne `nplot = 1` ekle ve FRAPCON'u çalıştır. `FILE66` satırında adı yazan `.plot` dosyası oluşur.
2. `.plot` dosyasını VS Code'da aç ve **Ctrl+Shift+B** tuşlarına bas ya da sağ üstteki grafik simgesine tıkla.
3. Grafik türünü ve büyüklüğü seç. Değer okumak için imleci çizginin üzerine getir.

| Yapmak istediğin | Nasıl |
|---|---|
| Açık `.plot` dosyasını çizmek | **Ctrl+Shift+B** ya da **Ctrl+Alt+G** |
| Girdi dosyasının (`.inp`) sonucunu çizmek | **Ctrl+Alt+G** |
| Koşuları karşılaştırmak | Gezgin'de birden çok `.plot` seç, sağ tıkla, **Open plot / Grafiği aç** |
| Adı farklı bir dosya | Komut Paleti: **FRAPCON: Open plot / Grafiği aç** |
| Ayrı pencerede kullanmak | Grafik sekmesine sağ tıkla, **Move into New Window** |

### Hangi grafik?

| Grafik | Gösterdiği |
|---|---|
| Genel değişken (X-Y) | Çubuğun bütününe ait değerler: yanma, plenum basıncı, fisyon gazı salımı |
| Eksenel düğümler - zaman | Bir büyüklüğün her yükseklikte zamanla değişimi |
| Eksenel profil | Seçili günde çubuk boyunca dağılım |
| Radyal sıcaklık profili | Zarf yüzeyinden yakıt merkezine sıcaklık |
| 3B sıcaklık yüzeyi | Sıcaklığın genel şekli |
| Sıcaklık ısı haritası | Aynı veri renkli harita olarak, imleçle okunur |

### Diğer özellikler

- Koşuları üst üste çizme ve fark (Δ), ikinci eksende güç çizgisi, limit çizgisi, logaritmik eksen
- SI (K ya da °C) ve İngiliz birimleri
- En yüksek değerleri gün ve eksenel düğümle veren özet tablosu
- CSV, GIF, PNG, PDF ve SVG olarak kaydetme
- Türkçe ve İngilizce arayüz

### Grafikteki tuşlar ve fare

**F5** yeniler, **sol / sağ ok** zaman adımını değiştirir, **boşluk** oynatır ya da durdurur. **Sürükle** yakınlaştırır (3B'de döndürür), **Shift + sürükle** kaydırır, **tekerlek** yakınlaştırır, **çift tık** sıfırlar.

### Sorun mu var?

- **"Bu bir FRAPCON .plot dosyası değil":** Girdide `nplot = 1` yok ya da yanlış dosya seçildi.
- **"Eksik zaman adımı atlandı":** FRAPCON yarıda durmuş ya da hâlâ yazıyor. Bitince **F5**'e bas.

## License / Lisans

Free to use, including for academic and commercial work. Modification is not permitted. See the LICENSE file.

Ücretsiz kullanılabilir. Değiştirilmesine izin verilmez. Ayrıntılar LICENSE dosyasındadır.

## Notes / Notlar

This is an independent tool. It is not affiliated with or endorsed by the developers of FRAPCON, and it does not contain FRAPCON.

Bu bağımsız bir araçtır; FRAPCON'u geliştirenlerle bağlantısı yoktur ve FRAPCON'u içermez.
