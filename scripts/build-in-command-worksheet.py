#!/usr/bin/env python3
"""The one-page, fillable Command Worksheet for In Command: Live from the Sacred Middle.
Wording approved by Babs 2026-12-27 (My Pages: sacred-middle-live). Run: python3 scripts/build-in-command-worksheet.py"""
from pathlib import Path
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

FONTS = "/System/Library/Fonts/Supplemental/"
for name, file in [("Geo", "Georgia.ttf"), ("Geo-B", "Georgia Bold.ttf"), ("Geo-I", "Georgia Italic.ttf")]:
    pdfmetrics.registerFont(TTFont(name, FONTS + file))

INDIGO, GOLD, GOLD_D, GREEN, INK, RULE, CREAM = (HexColor(x) for x in ("#1F2B3A", "#C8A24A", "#8C6D1F", "#3E7D5A", "#2E3A46", "#C9BFAC", "#FBF8F1"))
W, H = letter
M = 54
OUT = Path(__file__).resolve().parent.parent / "public/in-command/in-command-worksheet.pdf"

c = canvas.Canvas(str(OUT), pagesize=letter)
c.setTitle("The Command Worksheet | In Command: Live from the Sacred Middle")
c.setAuthor("AmiLynne Carroll")
form = c.acroForm
c.setFillColor(CREAM); c.rect(0, 0, W, H, stroke=0, fill=1)
c.setFillColor(INDIGO); c.rect(0, H - 100, W, 100, stroke=0, fill=1)
c.setFillColor(GOLD); c.rect(0, H - 104, W, 4, stroke=0, fill=1)
c.setFillColor(white); c.setFont("Geo-B", 17); c.drawCentredString(W / 2, H - 46, "IN COMMAND: LIVE FROM THE SACRED MIDDLE")
c.setFillColor(HexColor("#D9BE78")); c.setFont("Geo-I", 11.5); c.drawCentredString(W / 2, H - 68, "The Command Worksheet")
c.setFillColor(white); c.setFont("Geo", 9); c.drawCentredString(W / 2, H - 86, "Pause. Assess. Decide.")

def box(name, x, y, w, h=20, multiline=False, label=""):
    c.setStrokeColor(RULE); c.setLineWidth(0.7); c.setFillColor(white); c.roundRect(x, y, w, h, 4, stroke=1, fill=1)
    form.textfield(name=name, x=x + 2, y=y + 1, width=w - 4, height=h - 2, borderWidth=0, fillColor=white, textColor=INK,
                   fontName="Helvetica", fontSize=10, fieldFlags="multiline" if multiline else "", tooltip=label or name)

def line(label, name, y, h=38):
    c.setFillColor(INK); c.setFont("Geo", 10.5); c.drawString(M, y, label)
    box(name, M, y - h - 5, W - 2 * M, h, h > 24, label)
    return y - h - 22

def heading(text, y, color=GOLD_D):
    c.setFillColor(color); c.setFont("Geo-B", 13); c.drawString(M, y, text)
    c.setStrokeColor(GOLD); c.setLineWidth(1.2); c.line(M + c.stringWidth(text, "Geo-B", 13) + 10, y + 4, W - M, y + 4)
    return y - 20

y = H - 128
c.setFillColor(INK); c.setFont("Geo", 10.5); c.drawString(M, y, "My dimension today:")
box("dimension", M + 118, y - 6, W - 2 * M - 118, label="My dimension today")

y = heading("PAUSE", y - 30)
c.setFillColor(INK); c.setFont("Geo-I", 10.5); c.drawString(M, y, "Breathe out longer than you breathe in."); y -= 17
y = line("Right now I am:", "right_now", y, 20)
y = line("What is pulling at me:", "pulling", y, 20)

y = heading("ASSESS", y - 2)
y = line("What I know:", "know", y, 32)
y = line("What I am assuming:", "assume", y, 32)
y = line("What I am afraid of:", "afraid", y, 32)
y = line("What belongs to someone else:", "someone_else", y, 24)
y = line("What it is costing me:", "cost", y, 24)
y = line("What I need to know in this moment:", "need", y, 24)

y = heading("DECIDE", y - 2)
c.setFillColor(INK); c.setFont("Geo", 10.5); c.drawString(M, y, "Decide it, delegate it or drop it (circle one):")
x = M + 262
for value, text in [("decide", "Decide"), ("delegate", "Delegate"), ("drop", "Drop")]:
    form.radio(name="choice", value=value, x=x, y=y - 3, size=13, buttonStyle="circle", shape="circle", borderColor=GOLD_D, fillColor=white, textColor=INDIGO, selected=False, tooltip=text)
    c.drawString(x + 18, y, text); x += 36 + c.stringWidth(text, "Geo", 10.5)
y -= 22
y = line("My next practical step:", "step", y, 32)
c.setFillColor(INK); c.setFont("Geo", 10.5); c.drawString(M, y - 4, "By when:")
box("by_when", M + 58, y - 10, 180, label="By when")

c.setFillColor(GREEN); c.setFont("Geo-B", 18); c.drawRightString(W - M, y - 8, "GO TRUE.")
c.setFillColor(GOLD_D); c.setFont("Geo-I", 8.5); c.drawCentredString(W / 2, 24, "AmiLynne “Babs” Carroll  ·  lccommandsuite.com/in-command")
assert y - 10 > 34, f"the page overflows: {y}"
c.showPage(); c.save()
print(OUT, "written; lowest field at", round(y - 10))
