"""questions.json -> ../기말고사_객관식문제지.pdf (문제지 + 답안지 + 정답표 + 해설)
그리고 각 문제가 실린 PDF 쪽(pg)을 questions.json에 적어 둔다. 퀴즈 앱이 이 쪽 번호를 보여 준다.
실행: python3 make_pdf.py  (node, playwright, pypdf, 인터넷(Google Fonts) 필요)"""
import json, pathlib, subprocess, html, tempfile
from pypdf import PdfReader, PdfWriter

h = pathlib.Path(__file__).parent
OUT = h.parent / "기말고사_객관식문제지.pdf"
data = json.load(open(h / "questions.json", encoding="utf-8"))
allq = data["questions"] + data["bank"]
assert [x["no"] for x in allq] == list(range(1, len(allq) + 1)), "build.py를 먼저 돌려 no를 붙여야 한다"
L = "①②③④"
E = html.escape
PARTS = [("Ⅰ", "기본 문제", 1, 30), ("Ⅱ", "추가 문제", 31, 60), ("Ⅲ", "형식별 문제", 61, len(allq))]

def qtext(s):
    lines = s.split("\n")
    out = f'<p class="qt">{E(lines[0])}</p>'
    if len(lines) > 1:
        out += '<div class="box">' + "".join(f"<div>{E(l)}</div>" for l in lines[1:]) + "</div>"
    return out

def question(x):
    return f'''<div class="q" id="q{x["no"]}">
 <div class="qh"><a class="num" href="#e{x["no"]}">{x["no"]}</a><span class="sec">{E(x["sec"])}</span></div>
 {qtext(x["q"])}
 <ol class="ch">{"".join(f"<li><b>{L[i]}</b> {E(c)}</li>" for i, c in enumerate(x["c"]))}</ol>
</div>'''

def omr():
    cols = []
    for start in range(1, len(allq) + 1, 25):
        rows = "".join(
            f'<tr><td class="n">{n}</td>' + "".join(f"<td><span class=\"bb\">{k + 1}</span></td>" for k in range(4)) + "</tr>"
            for n in range(start, min(start + 25, len(allq) + 1)))
        cols.append(f'<table class="omr"><tr><th>번호</th><th colspan="4">답 란</th></tr>{rows}</table>')
    return "".join(cols)

def keygrid():
    rows = []
    for r in range(0, len(allq), 10):
        rows.append("<tr>" + "".join(f'<td><a href="#q{x["no"]}"><small>{x["no"]}</small>{L[x["a"]]}</a></td>' for x in allq[r:r + 10]) + "</tr>")
    return '<table class="key">' + "".join(rows) + "</table>"

def explain(x):
    return f'''<div class="ex" id="e{x["no"]}"><a class="num" href="#q{x["no"]}">{x["no"]}</a>
 <b class="ans">{L[x["a"]]}</b> <span class="ansT">{E(x["c"][x["a"]])}</span>
 <p>{E(x["e"])}</p></div>'''

parts_html = ""
for roman, name, a, b in PARTS:
    xs = allq[a - 1:b]
    parts_html += f'<section class="part"><h2 id="part{roman}">{roman}. {name} <small>{a}–{b}번 · {len(xs)}문제</small></h2><div class="cols">{"".join(map(question, xs))}</div></section>'

doc = f'''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=block" rel="stylesheet">
<style>
@page{{size:A4;margin:16mm 14mm 18mm}}
*{{box-sizing:border-box}}
body{{margin:0;font:10pt/1.55 "Noto Sans KR",sans-serif;color:#1b1f2a;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
a{{color:inherit;text-decoration:none}}
.cover{{break-after:page}}
.band{{background:#1d2a5b;color:#fff;padding:14mm 12mm 10mm;border-bottom:3mm solid #c8323c}}
.band small{{letter-spacing:.2em;color:#c9cfe6;font-size:9pt}}
.band h1{{margin:4px 0 2px;font-size:26pt;font-weight:900;line-height:1.2}}
.band p{{margin:0;color:#dfe3f3}}
.info{{display:grid;grid-template-columns:repeat(3,1fr);gap:0;margin:8mm 0;border:1px solid #1d2a5b}}
.info div{{padding:8px 10px;border-right:1px solid #1d2a5b}} .info div:last-child{{border:0}}
.info b{{display:block;font-size:8pt;color:#c8323c;letter-spacing:.1em}}
.info span{{font-size:13pt;font-weight:700}}
.how{{margin:0;padding-left:1.2em}} .how li{{margin:4px 0}}
.toc{{margin-top:8mm;border-top:2px solid #1d2a5b}}
.toc a{{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed #b9bfd3}}
h2{{font-size:14pt;margin:0 0 4mm;padding:0 0 2mm;border-bottom:2px solid #1d2a5b;color:#1d2a5b}}
h2 small{{font-size:9pt;color:#6a7086;font-weight:500;margin-left:6px}}
.part{{break-before:page}}
.cols{{column-count:2;column-gap:8mm;column-rule:1px solid #d8dcea}}
.q{{break-inside:avoid;margin:0 0 5mm}}
.qh{{display:flex;align-items:center;gap:6px;margin-bottom:2px}}
.num{{display:inline-block;min-width:8mm;padding:0 4px;text-align:center;background:#1d2a5b;color:#fff;font-weight:900;border-radius:2px}}
.sec{{font-size:7.5pt;color:#c8323c;font-weight:700}}
.qt{{margin:0 0 2px;font-weight:500}}
.box{{border:1px solid #b9bfd3;padding:3px 6px;margin:2px 0 3px;font-size:9.5pt}}
.ch{{list-style:none;margin:0;padding:0 0 0 2px}} .ch li{{margin:1px 0;padding-left:1.4em;text-indent:-1.4em}}
.ch b{{color:#1d2a5b}}
.sheet{{break-before:page}}
.omrwrap{{display:flex;gap:4mm;justify-content:space-between}}
.omr{{border-collapse:collapse;font-size:8.5pt}}
.omr th{{background:#c8323c;color:#fff;font-weight:700;padding:2px 4px}}
.omr td{{padding:1.6px 3px;border-bottom:1px solid #f0c9cc;text-align:center}}
.omr td.n{{font-weight:700;color:#c8323c;border-right:1px solid #c8323c}}
.bb{{display:inline-block;width:12px;height:16px;border:1px solid #c8323c;border-radius:6px;font-size:7pt;line-height:14px;color:#c8323c}}
.fill{{display:flex;gap:6mm;margin:0 0 4mm;font-size:9pt}} .fill span{{flex:1;border-bottom:1px solid #1d2a5b;padding-bottom:2px}}
.keyp{{break-before:page}}
.key{{width:100%;border-collapse:collapse;margin-bottom:6mm}}
.key td{{border:1px solid #b9bfd3;text-align:center;padding:3px 0;font-size:11pt;font-weight:700;color:#1d2a5b}}
.key small{{display:block;font-size:7pt;color:#6a7086;font-weight:500}}
.ex{{break-inside:avoid;margin:0 0 3.5mm;font-size:9pt}}
.ex p{{margin:1px 0 0}} .ans{{color:#c8323c}} .ansT{{font-weight:500}}
</style></head><body>
<section class="cover">
 <div class="band"><small>2026 · 기계공작법응용 · 기말고사 대비</small><h1>객관식 문제지</h1><p>2장 소성가공 · 4장 용접 · 5장 열처리</p></div>
 <div class="info"><div><b>문항 수</b><span>{len(allq)}문제 · 4지선다</span></div><div><b>성 명</b><span>&nbsp;</span></div><div><b>점 수</b><span>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ {len(allq)}</span></div></div>
 <ol class="how">
  <li>문제를 풀고 맨 뒤 답안지에 표시한다. 문제지만 있으면 끝까지 풀 수 있다.</li>
  <li>답안지 다음 쪽에 정답표, 그 뒤에 문제별 해설이 있다. 해설 끝 괄호는 요점정리 키워드 번호와 교재 쪽이다. 예: (4-12, p.12)</li>
  <li>문제 번호 칸을 누르면 그 문제의 해설로, 해설의 번호 칸을 누르면 문제로 간다.</li>
  <li>퀴즈 앱의 "문제지 37번 · 6쪽" 표시는 이 PDF의 문제 번호와 쪽(아래 가운데 숫자)이다. 앱에서 보기 순서를 섞었으면 앱이 문제지 기준 정답 번호도 알려 준다.</li>
 </ol>
 <div class="toc">{"".join(f'<a href="#part{r}"><span>{r}. {n} ({a}–{b}번)</span></a>' for r, n, a, b in PARTS)}
  <a href="#sheet"><span>답안지</span></a><a href="#keys"><span>정답표</span></a><a href="#exps"><span>해설</span></a></div>
</section>
{parts_html}
<section class="sheet" id="sheet"><h2>답안지 <small>정답에 표시</small></h2>
 <div class="fill"><span>성명</span><span>푼 날짜</span><span>맞힌 개수 &nbsp;&nbsp;&nbsp;&nbsp;/ {len(allq)}</span></div>
 <div class="omrwrap">{omr()}</div></section>
<section class="keyp" id="keys"><h2>정답표 <small>칸을 누르면 그 문제로</small></h2>{keygrid()}
 <h2 id="exps">해설</h2><div class="cols">{"".join(map(explain, allq))}</div></section>
</body></html>'''

tmp = pathlib.Path(tempfile.mkdtemp())
(tmp / "sheet.html").write_text(doc, encoding="utf-8")
raw = tmp / "raw.pdf"
js = f'''const {{chromium}}=require("playwright");(async()=>{{const b=await chromium.launch();const p=await b.newPage();
await p.goto("file://{tmp}/sheet.html",{{waitUntil:"networkidle"}});await p.evaluate(()=>document.fonts.ready);
const ok=await p.evaluate(()=>document.fonts.check('700 12px "Noto Sans KR"','가'));if(!ok){{console.error("Noto Sans KR 로드 실패");process.exit(2)}}
await p.pdf({{path:"{raw}",format:"A4",printBackground:true,preferCSSPageSize:true,displayHeaderFooter:true,headerTemplate:"<span></span>",
footerTemplate:'<div style="width:100%;text-align:center;font-size:8pt;color:#6a7086"><span class="pageNumber"></span> / <span class="totalPages"></span></div>'}});await b.close()}})();'''
(tmp / "r.js").write_text(js)
subprocess.run(["node", str(tmp / "r.js")], check=True, cwd="/tmp")

# 문제별 쪽 번호 = 이름 붙은 목적지 q{n}의 쪽
rd = PdfReader(str(raw))
dests = {k.lstrip("/"): rd.get_destination_page_number(v) + 1 for k, v in rd.named_destinations.items()}
miss = [x["no"] for x in allq if f"q{x['no']}" not in dests]
assert not miss, f"쪽을 못 찾은 문제: {miss}"
for x in allq:
    x["pg"] = dests[f"q{x['no']}"]

# 책갈피
w = PdfWriter(clone_from=rd)
w.add_outline_item("표지", 0)
for r, n, a, b in PARTS:
    top = w.add_outline_item(f"{r}. {n} ({a}–{b}번)", dests[f"part{r}"] - 1 if f"part{r}" in dests else dests[f"q{a}"] - 1)
    for x in allq[a - 1:b]:
        if (x["no"] - a) % 10 == 0:
            w.add_outline_item(f"{x['no']}번~", x["pg"] - 1, parent=top)
for key, name in [("sheet", "답안지"), ("keys", "정답표"), ("exps", "해설")]:
    pg = dests.get(key) or dests.get(f"e1" if key == "exps" else "")
    if pg: w.add_outline_item(name, pg - 1)
w.add_metadata({"/Title": "기계공작법응용 기말고사 객관식 문제지"})
w.page_mode = "/UseOutlines"
with open(OUT, "wb") as f:
    w.write(f)

json.dump(data, open(h / "questions.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(OUT.name, len(rd.pages), "쪽", {r: (dests[f"q{a}"], dests[f"q{b}"]) for r, n, a, b in PARTS}, "답안지", dests.get("sheet"), "해설", dests.get("e1"))
