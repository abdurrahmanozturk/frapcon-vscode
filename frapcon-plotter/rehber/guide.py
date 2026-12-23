# Rehberi üretir: önce node resimler.js, sonra python guide.py tr <çıktı.pdf> (ya da en). reportlab gerekir.
import sys,os; sys.dont_write_bytecode=True; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"..",".."))
import aplotter as A
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor as H, white
from reportlab.lib.styles import ParagraphStyle as PS
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import BaseDocTemplate,PageTemplate,Frame,Paragraph,Spacer,Image,Table,TableStyle,KeepTogether,PageBreak,CondPageBreak
from reportlab.platypus.tableofcontents import TableOfContents
L,OUT=sys.argv[1],sys.argv[2]; G=os.path.dirname(os.path.abspath(__file__))+"/resim"; tr=L=="tr"; T=A.TEXT[L]
F="C:/Windows/Fonts/"
for n,f in(("U","segoeui.ttf"),("UB","segoeuib.ttf"),("UI","segoeuii.ttf"),("M","consola.ttf")): pdfmetrics.registerFont(TTFont(n,F+f))
pdfmetrics.registerFontFamily("U",normal="U",bold="UB",italic="UI",boldItalic="UB")
INK,BLUE,SOFT,LINE,GREY=H("#1f2933"),H("#1c5cab"),H("#eef4fb"),H("#cfd8e3"),H("#5f6b7a"); W=174*mm
P=PS("p",fontName="U",fontSize=10,leading=14.5,textColor=INK,spaceAfter=6)
H1=PS("h1",P,fontName="UB",fontSize=17,leading=22,textColor=BLUE,spaceBefore=4,spaceAfter=8,keepWithNext=1)
H2=PS("h2",P,fontName="UB",fontSize=11.5,leading=16,spaceBefore=8,spaceAfter=3,keepWithNext=1)
C=PS("c",P,fontSize=9.2,leading=12.6,spaceAfter=0); CH=PS("ch",C,fontName="UB",textColor=white); CAP=PS("cap",P,fontName="UI",fontSize=8.6,leading=11.5,textColor=GREY,spaceBefore=3,spaceAfter=10)
CODE=PS("code",P,fontName="M",fontSize=9,leading=13,spaceAfter=0)
b=lambda k:"<b>"+T.get(k,k).rstrip(".:").strip()+"</b>"
name=lambda raw:"<b>"+A.NAMES[raw][tr]+"</b>"
st=[]; add=st.append; sec=[0]
def h1(s,need=45):
    sec[0]+=1; add(CondPageBreak(need*mm)); add(Paragraph(f"{sec[0]}. {s}",H1))
def h2(s,need=0): add(CondPageBreak(need*mm)); add(Paragraph(s,H2))
def p(*s): [add(Paragraph(i,P)) for i in s]
def steps(items,mark=None):
    add(Table([[Paragraph(f"<b><font color='#1c5cab'>{mark or i}</font></b>",P),Paragraph(s,PS('s',P,spaceAfter=0))] for i,s in enumerate(items,1)],colWidths=[7*mm,W-7*mm],style=[("VALIGN",(0,0),(-1,-1),"TOP"),("LEFTPADDING",(0,0),(-1,-1),0),("TOPPADDING",(0,0),(-1,-1),1.5),("BOTTOMPADDING",(0,0),(-1,-1),1.5)])); add(Spacer(1,5))
def box(s,style=P,color="#1c5cab",fill=SOFT):
    add(Table([[Paragraph(s,PS("b",style,spaceAfter=0))]],colWidths=[W],style=[("BACKGROUND",(0,0),(-1,-1),fill),("LINEBEFORE",(0,0),(0,-1),3,H(color)),("LEFTPADDING",(0,0),(-1,-1),10),("TOPPADDING",(0,0),(-1,-1),6),("BOTTOMPADDING",(0,0),(-1,-1),7)])); add(Spacer(1,8))
warn=lambda s:box(s,color="#c43c5e",fill=H("#fdf0f3")); code=lambda s:box(s,CODE,"#5f6b7a",H("#f3f5f7"))
def table(head,rows,widths):
    add(KeepTogether(Table([[Paragraph(c,CH) for c in head]]+[[Paragraph(c,C) for c in r] for r in rows],colWidths=[w*W for w in widths],repeatRows=1,style=[("BACKGROUND",(0,0),(-1,0),BLUE),("VALIGN",(0,0),(-1,-1),"TOP"),("LINEBELOW",(0,1),(-1,-1),.5,LINE),("ROWBACKGROUNDS",(0,1),(-1,-1),[white,H("#f7f9fc")]),("TOPPADDING",(0,0),(-1,-1),4),("BOTTOMPADDING",(0,0),(-1,-1),5)]))); add(Spacer(1,9))
def img(n,w=W):
    x,y=ImageReader(f"{G}/{n}_{L}.png").getSize(); return Image(f"{G}/{n}_{L}.png",w,w*y/x)
def fig(n,cap,w=W):
    t=Table([[img(n,w)]],colWidths=[w],style=[("BOX",(0,0),(-1,-1),.7,LINE)]+[(k,(0,0),(-1,-1),0) for k in("LEFTPADDING","RIGHTPADDING","TOPPADDING","BOTTOMPADDING")]); add(KeepTogether([t,Paragraph(cap,CAP)]))
exec(open(os.path.dirname(os.path.abspath(__file__))+f"/text_{L}.py",encoding="utf-8").read())
class Doc(BaseDocTemplate):
    def afterFlowable(self,f):
        if isinstance(f,Paragraph) and f.style is H1:
            k=f"s{self.page}{len(f.getPlainText())}"; self.canv.bookmarkPage(k); self.canv.addOutlineEntry(f.getPlainText(),k); self.notify("TOCEntry",(0,f.getPlainText(),self.page,k))
def foot(c,d):
    c.saveState(); c.setStrokeColor(LINE); c.line(18*mm,14*mm,192*mm,14*mm); c.setFont("U",8); c.setFillColor(GREY); c.drawString(18*mm,9.5*mm,TITLE); c.drawRightString(192*mm,9.5*mm,str(d.page)); c.restoreState()
toc=TableOfContents(); toc.levelStyles=[PS("t",P,leading=15,spaceAfter=0)]
cover=[Paragraph("FRAPCON-3.4a",PS("k",P,fontName="UB",textColor=GREY,spaceAfter=2)),Paragraph(TITLE,PS("T",P,fontName="UB",fontSize=22,leading=29,textColor=BLUE,spaceAfter=6)),Paragraph(LEAD,PS("l",P,fontSize=11.5,leading=17,spaceAfter=10)),img("heat",156*mm),Spacer(1,10),Paragraph(CONTENTS,H2),toc,PageBreak()]
d=Doc(OUT,pagesize=A4,leftMargin=18*mm,rightMargin=18*mm,topMargin=16*mm,bottomMargin=19*mm,title=TITLE,lang="tr-TR" if tr else "en-US")
d.addPageTemplates(PageTemplate(frames=[Frame(18*mm,19*mm,W,A4[1]-35*mm,0,0,0,0)],onPage=foot)); d.multiBuild(cover+st); print(OUT,d.page)
