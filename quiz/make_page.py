"""template.html + questions.json + 요점정리 -> index.html, 그리고 스크립트 문법 검사용 page.js"""
import json, pathlib, re
h = pathlib.Path(__file__).parent
data = json.load(open(h / "questions.json", encoding="utf-8"))
notes = (h.parent / "기말고사_요점정리.md").read_text(encoding="utf-8")
safe = lambda v: json.dumps(v, ensure_ascii=False).replace("<", "\\u003c")
t = (h / "template.html").read_text(encoding="utf-8")
t = t.replace("/*BASE*/", safe(data["questions"])).replace("/*NOTES*/", safe(notes)).replace("/*BANK*/", safe(data["bank"]))
(h / "index.html").write_text(t, encoding="utf-8")
js = re.findall(r"<script>\n(.*?)</script>", t, re.S)[-1]
(h / "page.js").write_text(js, encoding="utf-8")
print(len(t), "bytes")
