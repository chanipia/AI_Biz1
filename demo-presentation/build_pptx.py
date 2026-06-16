# -*- coding: utf-8 -*-
"""아이돌봄 이용자 챗봇 라이브 시연 발표자료 — 가로(16:9) PPTX 생성기."""
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn

# ---------- palette ----------
BLUE900=RGBColor(0x10,0x36,0x6b); BLUE700=RGBColor(0x1f,0x5f,0xb0); BLUE500=RGBColor(0x3f,0x87,0xe0)
BLUE100=RGBColor(0xe6,0xf1,0xfd); BLUE50=RGBColor(0xf3,0xf8,0xff)
PINK600=RGBColor(0xe8,0x5d,0x8a); PINK500=RGBColor(0xf1,0x78,0xa0); PINK100=RGBColor(0xfd,0xe6,0xef)
MINT500=RGBColor(0x27,0xb8,0xa0); MINT100=RGBColor(0xdc,0xf5,0xef)
AMBER=RGBColor(0xf2,0xa4,0x17); AMBER100=RGBColor(0xfc,0xef,0xd4); AMBERINK=RGBColor(0xb9,0x79,0x0a)
INK=RGBColor(0x14,0x21,0x3a); INKSOFT=RGBColor(0x3e,0x4a,0x66); INKMUTE=RGBColor(0x7d,0x88,0xa3)
LINE=RGBColor(0xe3,0xe9,0xf4); WHITE=RGBColor(0xff,0xff,0xff); GRAYBG=RGBColor(0xf4,0xf6,0xfa)
FONT="맑은 고딕"

prs=Presentation()
prs.slide_width=Inches(13.333); prs.slide_height=Inches(7.5)
SW,SH=prs.slide_width,prs.slide_height
BLANK=prs.slide_layouts[6]

def slide(bg=WHITE):
    s=prs.slides.add_slide(BLANK)
    r=s.shapes.add_shape(MSO_SHAPE.RECTANGLE,0,0,SW,SH)
    r.fill.solid(); r.fill.fore_color.rgb=bg; r.line.fill.background()
    r.shadow.inherit=False
    return s

def rect(s,x,y,w,h,fill=None,line=None,line_w=1.0,radius=False):
    shp_type=MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    r=s.shapes.add_shape(shp_type,Inches(x),Inches(y),Inches(w),Inches(h))
    if fill is None: r.fill.background()
    else: r.fill.solid(); r.fill.fore_color.rgb=fill
    if line is None: r.line.fill.background()
    else: r.line.color.rgb=line; r.line.width=Pt(line_w)
    r.shadow.inherit=False
    if radius:
        try: r.adjustments[0]=0.06
        except Exception: pass
    return r

def _set_runs(p, parts, size, color, bold):
    if isinstance(parts,str): parts=[(parts,{})]
    for txt,opt in parts:
        run=p.add_run(); run.text=txt
        f=run.font; f.name=opt.get('font',FONT); f.size=Pt(opt.get('size',size))
        f.bold=opt.get('bold',bold); f.color.rgb=opt.get('color',color)
        # set east-asian font
        rPr=run._r.get_or_add_rPr(); ea=rPr.makeelement(qn('a:ea'),{'typeface':opt.get('font',FONT)}); rPr.append(ea)

def text(s,x,y,w,h,parts,size=14,color=INK,bold=False,align=PP_ALIGN.LEFT,
         anchor=MSO_ANCHOR.TOP,sp_after=4,line=1.15,wrap=True):
    tb=s.shapes.add_textbox(Inches(x),Inches(y),Inches(w),Inches(h)); tf=tb.text_frame
    tf.word_wrap=wrap; tf.vertical_anchor=anchor
    tf.margin_left=0;tf.margin_right=0;tf.margin_top=0;tf.margin_bottom=0
    lines=parts if (isinstance(parts,list) and parts and isinstance(parts[0],(list,str)) and not (isinstance(parts[0],tuple))) else [parts]
    for i,ln in enumerate(lines):
        p=tf.paragraphs[0] if i==0 else tf.add_paragraph()
        p.alignment=align; p.space_after=Pt(sp_after); p.space_before=Pt(0)
        p.line_spacing=line
        _set_runs(p,ln,size,color,bold)
    return tb

def bullets(s,x,y,w,h,items,size=12.5,color=INKSOFT,gap=5,line=1.3,marker=BLUE500):
    tb=s.shapes.add_textbox(Inches(x),Inches(y),Inches(w),Inches(h)); tf=tb.text_frame
    tf.word_wrap=True; tf.margin_left=0;tf.margin_right=0;tf.margin_top=0;tf.margin_bottom=0
    for i,it in enumerate(items):
        p=tf.paragraphs[0] if i==0 else tf.add_paragraph()
        p.space_after=Pt(gap); p.line_spacing=line
        r=p.add_run(); r.text="•  "; r.font.color.rgb=marker; r.font.size=Pt(size); r.font.bold=True; r.font.name=FONT
        _set_runs(p,it,size,color,False)
    return tb

def kicker(s,x,y,text_str,fill=BLUE100,fg=BLUE700,w=2.2,h=0.42):
    k=rect(s,x,y,w,h,fill=fill,radius=True)
    tf=k.text_frame; tf.word_wrap=False; tf.margin_left=Inches(0.05);tf.margin_right=Inches(0.05)
    tf.margin_top=0;tf.margin_bottom=0; p=tf.paragraphs[0]; p.alignment=PP_ALIGN.CENTER
    _set_runs(p,text_str,12,fg,True); return k

def head(s, eyebrow, title_parts, foot_no=None):
    text(s,0.9,0.62,8,0.4,[[ ("● ",{'color':PINK500,'size':11}), (eyebrow,{'color':BLUE700,'size':12.5,'bold':True}) ]],size=12.5)
    text(s,0.9,1.02,11.5,1.0,title_parts,size=27,bold=True,line=1.12)
    rect(s,0.92,1.92,0.75,0.06,fill=BLUE500)
    if foot_no:
        footer(s,foot_no)

def footer(s,label):
    rect(s,0,7.04,SW.inches,0.46,fill=RGBColor(0xfa,0xfc,0xff))
    rect(s,0,7.04,SW.inches,0.02,fill=LINE)
    text(s,0.9,7.14,6,0.3,[[("아이돌",{'color':BLUE700,'size':11,'bold':True}),("봄",{'color':PINK600,'size':11,'bold':True}),(" · 이용자 챗봇",{'color':BLUE700,'size':11,'bold':True})]],size=11)
    text(s,7.3,7.14,5.1,0.3,label,size=11,color=INKMUTE,align=PP_ALIGN.RIGHT)

def progress(s,idx,total):
    rect(s,0,0,SW.inches*idx/total,0.07,fill=PINK500)

def card(s,x,y,w,h,fill=BLUE50,line=LINE):
    return rect(s,x,y,w,h,fill=fill,line=line,line_w=1.0,radius=True)

def icon_badge(s,x,y,emoji,bg=BLUE100,fg=BLUE700):
    b=rect(s,x,y,0.5,0.5,fill=bg,radius=True)
    text(s,x,y+0.03,0.5,0.45,emoji,size=20,align=PP_ALIGN.CENTER,anchor=MSO_ANCHOR.MIDDLE)
    return b

TOTAL=13
# ============================================================ 1 COVER
s=slide(BLUE700)
rect(s,0,0,SW.inches,SH.inches,fill=BLUE700)
# accent circles
c=s.shapes.add_shape(MSO_SHAPE.OVAL,Inches(9.7),Inches(2.0),Inches(3.2),Inches(3.2))
c.fill.solid();c.fill.fore_color.rgb=RGBColor(0x2f,0x6f,0xc0);c.line.fill.background();c.shadow.inherit=False
c2=s.shapes.add_shape(MSO_SHAPE.OVAL,Inches(10.6),Inches(2.7),Inches(1.7),Inches(1.7))
c2.fill.solid();c2.fill.fore_color.rgb=RGBColor(0x4f,0x8f,0xe0);c2.line.fill.background();c2.shadow.inherit=False
text(s,10.55,2.95,1.8,1.2,"🎙️",size=70,align=PP_ALIGN.CENTER,anchor=MSO_ANCHOR.MIDDLE)
kicker(s,0.95,1.15,"🌸  2026 아이돌봄 서비스 · 라이브 데모",fill=RGBColor(0x2f,0x6f,0xc0),fg=WHITE,w=4.7,h=0.5)
text(s,0.9,2.0,8.8,2.0,[
    [("아이돌봄 이용자 챗봇",{'color':WHITE,'size':46,'bold':True})],
    [("음성 대화",{'color':RGBColor(0xff,0xd1,0xe0),'size':46,'bold':True}),("로 신청하다",{'color':WHITE,'size':46,'bold':True})],
],size=46,bold=True,line=1.1)
text(s,0.95,4.35,8.4,1.0,[[("말 한마디로 익일 ",{'color':RGBColor(0xe6,0xf1,0xfd),'size':16}),("단기 돌봄",{'color':WHITE,'size':16,'bold':True}),("을 신청하고, 같은 내용을 ",{'color':RGBColor(0xe6,0xf1,0xfd),'size':16}),("정기 신청",{'color':WHITE,'size':16,'bold':True}),("으로 이어가는 과정을 라이브로 시연합니다.",{'color':RGBColor(0xe6,0xf1,0xfd),'size':16})]],line=1.45)
chips=["⏱️ 소요 약 4분","🎬 2막 구성 · S1–S9","🌐 idolbom.ai.kr","📅 2026. 6. 16"]
cx=0.95
for ch in chips:
    w=0.55+len(ch)*0.115
    kicker(s,cx,5.6,ch,fill=RGBColor(0x2a,0x68,0xb8),fg=WHITE,w=w,h=0.46); cx+=w+0.2
progress(s,1,TOTAL)

# ============================================================ 2 OVERVIEW
s=slide()
head(s,"OVERVIEW · 개요",[[("왜 ",{'size':27,'bold':True}),("음성 챗봇",{'color':BLUE700,'size':27,'bold':True}),("인가 — 신청의 ",{'size':27,'bold':True}),("편의성·연속성·효율",{'color':PINK600,'size':27,'bold':True})]],"02 · 개요")
cards=[(BLUE50,BLUE100,BLUE700,"🎯","목적","음성 대화만으로 ① 익일 단기 돌봄 신청, ② 동일 돌봄의 정기 전환을 보여 도입 효과를 직관적으로 전달."),
       (PINK100,WHITE,PINK600,"🗺️","시연 범위","자연어(음성) 진입 → 단기 안내·작성·제출 → 정기 안내 → 단기 기반 정기 작성 → 정기 제출까지."),
       (MINT100,WHITE,MINT500,"⏱️","소요 시간","제출 버튼은 발표자가 직접 — 자동 제출이 아닙니다.")]
x=0.9
for fill,bg,fg,emo,t,body in cards:
    card(s,x,2.25,3.75,2.7,fill=fill)
    icon_badge(s,x+0.28,2.52,emo,bg=bg,fg=fg)
    text(s,x+0.95,2.6,2.6,0.5,t,size=16,bold=True)
    if t=="소요 시간":
        text(s,x+0.28,3.25,3.2,0.6,"약 4분",size=30,bold=True,color=BLUE700)
        text(s,x+0.28,3.95,3.2,0.9,body,size=13,color=INKSOFT,line=1.4)
    else:
        text(s,x+0.28,3.3,3.25,1.5,body,size=13,color=INKSOFT,line=1.45)
    x+=3.95
card(s,0.9,5.15,11.55,0.85,fill=AMBER100,line=AMBER100)
text(s,1.2,5.32,11,0.6,[[("별도 기획:  ",{'color':AMBERINK,'size':13.5,'bold':True}),("공식 사이트 대비 Before & After 비교 영상은 ‘시연2’로 분리해 진행합니다.",{'color':INKSOFT,'size':13.5})]],anchor=MSO_ANCHOR.MIDDLE)
progress(s,2,TOTAL)

# ============================================================ 3 SETUP
s=slide()
head(s,"SETUP · 시연 설정",[[("사전 등록 데이터 & ",{'size':27,'bold':True}),("핵심 업무 규칙",{'color':BLUE700,'size':27,'bold':True})]],"03 · 시연 설정")
# table
tbl_rows=[("구분","이름","생년월일","판정"),
          ("첫째","김철수","2014.11.01","시간제·다형(B)"),
          ("둘째 ◀ 시연 대상","김영희","2017.03.04","시간제·다형(B)"),
          ("셋째","김아기","2023.06.01","종일제")]
gx,gy,gw=0.9,2.3,6.55; rowh=0.62; colw=[2.05,1.3,1.6,1.6]
cy=gy
for ri,row in enumerate(tbl_rows):
    cx=gx
    is_head=ri==0; is_focus=ri==2
    fill=BLUE700 if is_head else (PINK100 if is_focus else (BLUE50 if ri%2==0 else WHITE))
    rect(s,gx,cy,gw,rowh,fill=fill,line=LINE if not is_head else BLUE700)
    for ci,val in enumerate(row):
        col=WHITE if is_head else (PINK600 if is_focus else INKSOFT)
        bold=is_head or is_focus
        text(s,cx+0.15,cy,colw[ci]-0.2,rowh,val,size=12 if not is_head else 12.5,color=col,bold=bold,anchor=MSO_ANCHOR.MIDDLE)
        cx+=colw[ci]
    cy+=rowh
text(s,0.9,cy+0.12,6.55,0.5,[[("발화 속 ",{'color':INKMUTE,'size':12}),("“둘째”",{'color':INK,'size':12,'bold':True}),(" → 챗봇이 ",{'color':INKMUTE,'size':12}),("김영희(childId 2)",{'color':PINK600,'size':12,'bold':True}),("로 해석합니다.",{'color':INKMUTE,'size':12})]])
# rules card
card(s,7.75,2.3,4.7,3.95,fill=AMBER100,line=AMBER100)
icon_badge(s,8.0,2.55,"📌",bg=WHITE,fg=AMBERINK)
text(s,8.65,2.62,3.6,0.5,"핵심 업무 규칙",size=16,bold=True)
bullets(s,8.0,3.35,4.25,2.8,[
    [("단기는 ",{}),("오늘부터 5일 이내",{'bold':True,'color':INK}),(" 날짜만 신청 가능",{})],
    [("정기는 ",{}),("직전 단기 내용을 이어받아",{'bold':True,'color':INK}),(" 자동 작성(재입력 없음)",{})],
    [("진입 시 ",{}),("오늘 날짜 기본 선택",{'bold':True,'color':INK}),(" · 작성 후 이동 시 그 내용으로",{})],
    [("흐름 이탈 시 단기 폼 ",{}),("초기화",{'bold':True,'color':INK}),(" → 빈 폼 확보",{})],
    [("역할 경계: 챗봇은 상태만, ",{}),("제출은 이용자가 직접",{'bold':True,'color':PINK600})],
],size=12.5,marker=AMBER,gap=7,line=1.3)
progress(s,3,TOTAL)

# ============================================================ 4 FLOW OVERVIEW
s=slide()
head(s,"STORYBOARD · 흐름 개요",[[("두 개의 막으로 진행하는 ",{'size':27,'bold':True}),("4분 시나리오",{'color':BLUE700,'size':27,'bold':True})]],"04 · 흐름 개요")
def flow_card(x,fill,bg,fg,emo,title,body,tags,timestr,tcolor):
    card(s,x,2.3,5.6,3.4,fill=fill)
    icon_badge(s,x+0.3,2.58,emo,bg=bg,fg=fg)
    text(s,x+0.98,2.65,4.4,0.5,title,size=16.5,bold=True)
    text(s,x+0.3,3.35,5.0,1.0,body,size=13,color=INKSOFT,line=1.45)
    tx=x+0.3; ty=4.55
    for tg in tags:
        w=0.4+len(tg)*0.14
        if tx+w> x+5.4: tx=x+0.3; ty+=0.5
        kicker(s,tx,ty,tg,fill=bg if fill!=PINK100 else WHITE,fg=fg,w=w,h=0.36); tx+=w+0.13
    text(s,x+0.3,5.22,5.0,0.4,timestr,size=13,bold=True,color=tcolor)
flow_card(0.9,BLUE50,BLUE100,BLUE700,"🚨","1막 · 긴급 단기 신청",
    "“내일 이용하고 싶어” 자연어 한마디로 단기 진입 → 둘째·시간·알레르기까지 음성 작성 → 발표자 제출.",
    ["S1 오프닝","S2 음성진입","S3 안내·이동","S4 작성","S5 제출"],"⏱️ 0:00 → 1:50",BLUE700)
flow_card(6.85,PINK100,WHITE,PINK600,"🔁","2막 · 정기 신청 전환",
    "“매주 방금처럼” → 지난 단기 내용을 가져와 정기 신청서 자동 작성 → 발표자 제출 → 신청현황 반영.",
    ["S6 전환","S7 자동작성","S8 제출준비","S9 마무리"],"⏱️ 2:20 → 3:40",PINK600)
text(s,0.9,5.95,11.5,0.5,"※ ‘누적’ 시간은 핵심 흐름 기준 대략 시점이며, 음성 모드 UI는 백엔드 음성 방식에 따라 달라질 수 있습니다.",size=11.5,color=INKMUTE)
progress(s,4,TOTAL)

# ============================================================ divider helper
def divider(idx,actno,title,sub,timepill,bg=BLUE700,accent=False):
    s=slide(bg); rect(s,0,0,SW.inches,SH.inches,fill=bg)
    oc=PINK600 if accent else RGBColor(0x2a,0x68,0xb8)
    o=s.shapes.add_shape(MSO_SHAPE.OVAL,Inches(-1.5),Inches(-1.5),Inches(5),Inches(5))
    o.fill.solid();o.fill.fore_color.rgb=oc;o.line.fill.background();o.shadow.inherit=False
    o2=s.shapes.add_shape(MSO_SHAPE.OVAL,Inches(10),Inches(4.5),Inches(5),Inches(5))
    o2.fill.solid();o2.fill.fore_color.rgb=oc;o2.line.fill.background();o2.shadow.inherit=False
    text(s,0,2.3,SW.inches,0.5,actno,size=17,bold=True,color=RGBColor(0xcf,0xe2,0xfa),align=PP_ALIGN.CENTER)
    text(s,0,2.85,SW.inches,1.0,title,size=44,bold=True,color=WHITE,align=PP_ALIGN.CENTER)
    text(s,0,4.15,SW.inches,0.6,sub,size=16,color=RGBColor(0xe6,0xf1,0xfd),align=PP_ALIGN.CENTER)
    k=rect(s,SW.inches/2-2.0,4.95,4.0,0.55,fill=oc,radius=True)
    tf=k.text_frame;p=tf.paragraphs[0];p.alignment=PP_ALIGN.CENTER;_set_runs(p,timepill,13.5,WHITE,True)
    progress(s,idx,TOTAL)
    return s

# ============================================================ 5 ACT1 divider
divider(5,"ACT 1","긴급 단기 신청","음성 한마디로 익일 돌봄을 신청하는 가장 급박한 순간","⏱️ 0:00 — 1:50 · 장면 S1–S5")

# ============================================================ storyboard step helper
def storyboard(idx,kick_txt,kick_fill,kick_fg,rangetxt,steps,foot,bot_pink=True):
    s=slide()
    kicker(s,0.9,0.6,kick_txt,fill=kick_fill,fg=kick_fg,w=0.5+len(kick_txt)*0.16,h=0.46)
    text(s,8.5,0.66,3.9,0.4,rangetxt,size=12.5,bold=True,color=INKMUTE,align=PP_ALIGN.RIGHT)
    y=1.35
    n=len(steps)
    avail=5.55; sh=min(1.15,(avail-(n-1)*0.18)/n); gap=0.18
    for (sno,tstamp,scene,scenetag,user,bot) in steps:
        card(s,0.9,y,11.55,sh,fill=WHITE,line=LINE)
        bcol=PINK100 if bot_pink else BLUE100; bfg=PINK600 if bot_pink else BLUE700
        nb=rect(s,1.08,y+0.16,0.78,sh-0.32,fill=BLUE100 if not bot_pink else PINK100,radius=True)
        text(s,1.08,y+0.18,0.78,0.4,sno,size=15,bold=True,color=BLUE700 if not bot_pink else PINK600,align=PP_ALIGN.CENTER)
        text(s,1.08,y+sh-0.42,0.78,0.3,tstamp,size=10,bold=True,color=BLUE500 if not bot_pink else PINK500,align=PP_ALIGN.CENTER)
        text(s,2.0,y+0.13,9.5,0.32,[[(scene+"  ",{'size':12.5,'bold':True,'color':INK}),(scenetag,{'size':10.5,'color':INKMUTE})]])
        # bubbles
        bw=4.55
        rect(s,2.0,y+0.5,bw,sh-0.66,fill=BLUE100,line=RGBColor(0xcf,0xe2,0xfa),radius=True)
        text(s,2.15,y+0.56,bw-0.3,sh-0.7,[[("🎤 "+user[0]+"\n",{'size':9.5,'bold':True,'color':BLUE700})],[(user[1],{'size':10.5,'color':BLUE900})]],line=1.2)
        rect(s,6.75,y+0.5,bw+0.95,sh-0.66,fill=bcol,line=RGBColor(0xf8,0xcf,0xde) if bot_pink else RGBColor(0xcf,0xe2,0xfa),radius=True)
        text(s,6.9,y+0.56,bw+0.8,sh-0.7,[[("🤖 "+bot[0]+"\n",{'size':9.5,'bold':True,'color':bfg})],[(bot[1],{'size':10.5,'color':RGBColor(0x7a,0x2c,0x4a) if bot_pink else BLUE900})]],line=1.2)
        y+=sh+gap
    footer(s,foot)
    progress(s,idx,TOTAL)
    return s,y

# ============================================================ 6 ACT1 S1-S3
storyboard(6,"🚨 1막 · 긴급 단기 신청",BLUE100,BLUE700,"S1 → S3 · 진입",[
 ("S1","0:00","오프닝","홈 · 챗봇 위젯 노출",("내레이션","“음성만으로 급한 돌봄을 신청해 보겠습니다.”"),("화면","idolbom.ai.kr 홈, 우하단 챗봇 위젯 대기 상태.")),
 ("S2","0:15","음성 모드 진입","마이크 → 음성 오버레이",("동작","(마이크 버튼 탭)"),("화면","음성 오버레이 전환 · ‘말씀해 주세요’ 표시.")),
 ("S3","0:40","자연어 질문 → 단기 안내·이동","홈 → 단기 신청 페이지 자동 전환",("이용자","“내일 아이돌봄을 이용하고 싶은데 어떻게 해야 해?”"),("챗봇","“급하실 땐 단기 돌봄 신청을 도와드릴게요. 신청서 작성 페이지로 이동할게요.”")),
],"06 · 1막 S1–S3",bot_pink=True)

# ============================================================ 7 ACT1 S4-S5
s,_=storyboard(7,"🚨 1막 · 긴급 단기 신청",BLUE100,BLUE700,"S4 → S5 · 작성·제출",[
 ("S4","1:20","단기 신청 내역 작성","날짜·시간·아동·요청사항 하이라이트",("이용자","“둘째 아이로 내일 오전 9–12시 부탁해. 견과류 알레르기 참고해줘.”"),("챗봇","“둘째(김영희) 7/1 오전 9–12시로 작성, 알레르기 참고 추가. 필수 항목 모두 채웠어요 — 확인 후 제출 버튼을 눌러주세요.”")),
 ("S5","1:50","신청내역 → 제출","제출 버튼 발표자 직접 클릭",("이용자","“확인했어, 신청할게.” (제출 버튼 클릭)"),("챗봇","“내용 확인 후 제출 버튼을 직접 눌러주세요.” → 단기 신청 접수 완료.")),
],"07 · 1막 S4–S5",bot_pink=True)
text(s,0.9,6.5,11.5,0.4,[[("✅ HITL 안전장치 — ",{'color':MINT500,'size':12.5,'bold':True}),("챗봇은 폼을 채우기만, 최종 제출은 사람이 결정합니다.",{'color':INKSOFT,'size':12.5})]])

# ============================================================ 8 ACT2 divider
divider(8,"ACT 2","정기 신청 전환","한 번 말한 내용이 그대로 이어지는 연속성의 순간","⏱️ 2:20 — 3:40 · 장면 S6–S9",bg=PINK600,accent=True)

# ============================================================ 9 ACT2 S6-S9
storyboard(9,"🔁 2막 · 정기 신청 전환",PINK100,PINK600,"S6 → S9",[
 ("S6","2:20","정기 신청 화면으로 이동","신청현황 → 정기",("이용자","“둘째 아이를 매주 방금처럼 신청하고 싶어.”"),("챗봇","“정기 돌봄으로 도와드릴게요. 지난 단기 내용을 가져와 채울게요.”")),
 ("S7","3:00","단기 기반 정기 자동 작성","아동·요일·시간 자동 채움",("이용자","“응, 그렇게 해줘.”"),("챗봇","“김영희, 오전 9–12시 기준으로 정기 신청서를 작성했어요.” (fill → 정기 폼)")),
 ("S8","3:25","정기 제출 준비","버튼 직접 클릭",("이용자","(제출 버튼 직접 클릭)"),("챗봇","“정기 신청서를 준비했어요. 확인 후 제출하면 접수돼요.” → 접수 완료.")),
 ("S9","3:40","마무리","신청현황 반영 확인",("내레이션","“급한 단기부터 정기 전환까지, 음성 대화로 마쳤습니다.”"),("화면","신청현황에 단기·정기 결과 표시.")),
],"09 · 2막 S6–S9",bot_pink=True)

# ============================================================ 10 CHECKLIST
s=slide()
head(s,"READINESS · 기술 준비",[[("시연 직전 ",{'size':27,'bold':True}),("체크리스트",{'color':BLUE700,'size':27,'bold':True})]],"10 · 체크리스트")
checks=[("환경","idolbom.ai.kr 접속·로딩 정상, 위젯 노출 확인",True),
 ("환경","단기 라우트 /members/temp 정상 진입",True),
 ("환경","정기 라우트 /members/regular 정상 진입",True),
 ("환경","세션(MOGEF) 초기화 — 빈 폼 확보",True),
 ("연속성","정기가 단기 내용 이어받는지 사전검증 (fill 동작)",False),
 ("STT","브라우저 Web Speech API(ko-KR) · /stt 미완성 — 크롬",False),
 ("TTS","speechSynthesis 임시 · 음량·속도 사전 점검",False),
 ("음성","마이크 권한 허용 확인",True),
 ("데이터","사전 등록 아동 3명 노출 확인",True),
 ("폼","진입 시 오늘 날짜 자동 선택 동작",True),
 ("네트워크","SSE 안정 회선 · 백업 핫스팟 준비",False),
 ("디바이스","크롬 브라우저 접속 확인",True)]
colw=5.75; rowh=0.62; x0=0.9; y0=2.25
for i,(cat,body,ok) in enumerate(checks):
    col=i//6; row=i%6
    x=x0+col*(colw+0.05); y=y0+row*(rowh+0.06)
    bx=rect(s,x,y+0.05,0.42,0.42,fill=MINT500 if ok else AMBER,radius=True)
    text(s,x,y+0.07,0.42,0.38,"✓" if ok else "!",size=14,bold=True,color=WHITE,align=PP_ALIGN.CENTER)
    kicker(s,x+0.55,y+0.08,cat,fill=BLUE100,fg=BLUE700,w=0.35+len(cat)*0.16,h=0.34)
    text(s,x+0.6+(0.35+len(cat)*0.16)+0.1,y+0.06,colw-1.4-len(cat)*0.16,0.5,body,size=11.5,color=INKSOFT,line=1.15,anchor=MSO_ANCHOR.MIDDLE)
text(s,0.9,6.5,11,0.4,"🟢 정상 확인   ·   🟠 시연 전 반드시 재점검 항목",size=12,color=INKMUTE)
progress(s,10,TOTAL)

# ============================================================ 11 KEY POINTS
s=slide()
head(s,"KEY MESSAGE · 핵심 포인트",[[("심사위원이 가져갈 ",{'size':27,'bold':True}),("세 가지 메시지",{'color':BLUE700,'size':27,'bold':True})]],"11 · 핵심 포인트")
kps=[("POINT 01","💬","일상어 한마디로 시작","“내일 이용하고 싶어” 같은 자연어로 별도 메뉴 탐색 없이 바로 단기 신청에 진입."),
     ("POINT 02","🔗","한 번 말하면 이어진다","단기 신청 내용을 토대로 정기 신청서까지 자동 작성 — 재입력이 없습니다."),
     ("POINT 03","🛡️","사람이 최종 결정","단기·정기 제출 모두 이용자가 직접 버튼을 누르는 HITL 안전장치.")]
x=0.9
for num,emo,t,body in kps:
    card(s,x,2.5,3.75,3.4,fill=WHITE,line=LINE)
    rect(s,x,2.5,0.12,3.4,fill=PINK500)
    text(s,x+0.4,2.8,3.2,0.4,num,size=12.5,bold=True,color=BLUE500)
    text(s,x+0.4,3.2,3.2,0.7,emo,size=34)
    text(s,x+0.4,4.05,3.2,0.7,t,size=17,bold=True,line=1.2)
    text(s,x+0.4,4.85,3.25,1.0,body,size=13,color=INKSOFT,line=1.45)
    x+=3.95
progress(s,11,TOTAL)

# ============================================================ 12 BEFORE & AFTER
s=slide()
head(s,"BEFORE & AFTER · 시연2 비교",[[("원본 서비스 vs ",{'size':26,'bold':True}),("AI 음성 챗봇",{'color':PINK600,'size':26,'bold':True}),(", 같은 신청 다른 경험",{'size':26,'bold':True})]],"12 · Before & After")
# before
card(s,0.9,2.25,5.6,3.95,fill=GRAYBG,line=RGBColor(0xe1,0xe6,0xef))
icon_badge(s,1.18,2.5,"🌐",bg=RGBColor(0xe6,0xe9,0xf0),fg=RGBColor(0x5b,0x64,0x78))
text(s,1.83,2.55,4.5,0.4,"BEFORE · idolbom.go.kr",size=15.5,bold=True)
text(s,1.18,3.1,5.1,0.35,"여성가족부 공식 서비스 · AI 없는 원본",size=11.5,color=INKMUTE)
bullets(s,1.18,3.5,5.1,2.6,[
 [("주민센터 접수 → 소득판정·적격통보 → 홈페이지 등록 → ",{}),("연계",{'bold':True,'color':INK}),(" 다단계",{})],
 [("온라인 신청은 ",{}),("복지로·정부24",{'bold':True,'color':INK}),(" 경유, 로그인 필요",{})],
 [("일시연계·정기를 ",{}),("각각 폼에 직접 입력",{'bold':True,'color':INK})],
 [("날짜·시간·아동을 ",{}),("매번 재선택·재입력",{'bold':True,'color':INK})],
 [("데스크톱 폼 중심 · 메뉴 탐색 부담",{})],
],size=12.5,marker=RGBColor(0x9a,0xa3,0xb5),gap=7,line=1.3)
# after
card(s,6.85,2.25,5.6,3.95,fill=PINK100,line=RGBColor(0xf8,0xcf,0xde))
icon_badge(s,7.13,2.5,"🎙️",bg=WHITE,fg=PINK600)
text(s,7.78,2.55,4.5,0.4,"AFTER · idolbom.ai.kr",size=15.5,bold=True)
text(s,7.13,3.1,5.1,0.35,"완성형 AI 음성 챗봇",size=11.5,color=PINK600,bold=True)
bullets(s,7.13,3.5,5.1,2.6,[
 [("“내일 이용하고 싶어” ",{}),("음성 한마디로 바로 진입",{'bold':True,'color':INK})],
 [("날짜·시간·아동·요청사항을 ",{}),("대화로 자동 작성",{'bold':True,'color':INK})],
 [("단기 내용을 정기로 ",{}),("그대로 이어받아",{'bold':True,'color':INK}),(" 재입력 0",{})],
 [("제출만 사람이 — ",{}),("HITL 안전장치",{'bold':True,'color':PINK600})],
 [("모바일 친화 · 약 ",{}),("4분 내 단기→정기 완료",{'bold':True,'color':INK})],
],size=12.5,marker=PINK500,gap=7,line=1.3)
text(s,0.9,6.4,11.5,0.4,"※ 시연2는 공식 사이트 단기신청 vs 챗봇의 한 번의 대화 신청·변경을 나란히 비교하는 별도 영상으로 진행합니다.",size=11.5,color=INKMUTE)
progress(s,12,TOTAL)

# ============================================================ 13 CLOSING
s=slide(BLUE700); rect(s,0,0,SW.inches,SH.inches,fill=BLUE700)
o=s.shapes.add_shape(MSO_SHAPE.OVAL,Inches(-2),Inches(4),Inches(6),Inches(6))
o.fill.solid();o.fill.fore_color.rgb=RGBColor(0x2a,0x68,0xb8);o.line.fill.background();o.shadow.inherit=False
kicker(s,SW.inches/2-1.6,1.2,"🌸  NEXT · 다음 단계",fill=RGBColor(0x2a,0x68,0xb8),fg=WHITE,w=3.2,h=0.5)
text(s,0,2.0,SW.inches,1.4,[[("급한 단기부터 정기 전환까지,",{'color':WHITE,'size':36,'bold':True})],[("음성 대화",{'color':RGBColor(0xff,0xd1,0xe0),'size':36,'bold':True}),(" 하나로",{'color':WHITE,'size':36,'bold':True})]],align=PP_ALIGN.CENTER,line=1.15)
# next cards
card(s,1.8,4.1,4.6,1.8,fill=RGBColor(0x2a,0x68,0xb8),line=RGBColor(0x2a,0x68,0xb8))
text(s,2.1,4.3,4.0,0.4,"🎬  시연2 · Before & After",size=14.5,bold=True,color=WHITE)
text(s,2.1,4.8,4.1,1.0,"공식 사이트 단기신청 vs 완성형 챗봇의 한 번의 대화 신청·변경을 비교(별도 기획).",size=12,color=RGBColor(0xe6,0xf1,0xfd),line=1.35)
card(s,6.95,4.1,4.6,1.8,fill=RGBColor(0x2a,0x68,0xb8),line=RGBColor(0x2a,0x68,0xb8))
text(s,7.25,4.3,4.0,0.4,"⚙️  기술 고도화",size=14.5,bold=True,color=WHITE)
text(s,7.25,4.8,4.1,1.0,"백엔드 STT/TTS 연동, 정기 자동작성(fill) 구현·검증, capability 계약 일반화.",size=12,color=RGBColor(0xe6,0xf1,0xfd),line=1.35)
text(s,0,6.3,SW.inches,0.4,"감사합니다 · idolbom.ai.kr",size=14,color=RGBColor(0xcf,0xe2,0xfa),align=PP_ALIGN.CENTER)

prs.save("demo-presentation/아이돌봄_챗봇_라이브시연_발표자료.pptx")
print("saved:", len(prs.slides.__iter__.__self__._sldIdLst), "slides")
