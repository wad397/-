"""questions_src.py -> questions.json, 기말고사_객관식문제.md
정답(보기 첫 번째)을 0~3 위치에 고르게 옮긴다. 시드 고정이라 다시 돌려도 같다."""
import json, random, sys, pathlib
here = pathlib.Path(__file__).parent
sys.path.insert(0, str(here))
from questions_src import BASE, MORE, EXTRA

def place(items, seed):
    n = len(items)
    pos = [i % 4 for i in range(n)]
    random.Random(seed).shuffle(pos)
    out = []
    for (sec, q, c, e), a in zip(items, pos):
        c = list(c)
        c[0], c[a] = c[a], c[0]
        out.append({"sec": sec, "q": q, "c": c, "a": a, "e": e})
    return out

base = place(BASE, 11)
bank = place(MORE, 22) + place(EXTRA, 33)
allq = base + bank
for n, x in enumerate(allq, 1):
    x["no"] = n  # 문제지 PDF 번호

errs = []
for i, x in enumerate(allq, 1):
    if len(x["c"]) != 4 or len(set(x["c"])) != 4: errs.append(f"{i}: 보기 4개가 아니거나 중복")
    if "**" in x["q"] + "".join(x["c"]) + x["e"]: errs.append(f"{i}: ** 포함")
    if not (x["q"].strip() and x["e"].strip() and all(t.strip() for t in x["c"])): errs.append(f"{i}: 빈 칸")
qs = [x["q"] for x in allq]
if len(set(qs)) != len(qs): errs.append("문제 중복")
if errs: sys.exit("\n".join(errs))

json.dump({"questions": base, "bank": bank}, open(here / "questions.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

def count(xs):
    return [sum(1 for x in xs if x["a"] == k) for k in range(4)]
print("기본30 정답위치", count(base), "추가70", count(bank), "전체", count(allq), "문항", len(allq))

L = "①②③④"
def section(title, xs, start):
    out = [f"## {title}\n"]
    for i, x in enumerate(xs, start):
        out.append(f"### {i}. [{x['sec']}] " + x["q"].split("\n")[0])
        for line in x["q"].split("\n")[1:]:
            out.append(f"- {line}")
        out.append("")
        for k, t in enumerate(x["c"]):
            out.append(f"{L[k]} {t}  ")
        out.append("")
    out.append("### 정답·해설\n")
    out.append("| 번호 | 정답 | 해설 |")
    out.append("|---|---|---|")
    for i, x in enumerate(xs, start):
        out.append(f"| {i} | {L[x['a']]} | {x['e']} |")
    out.append("")
    return "\n".join(out)

md = ["# 기계공작법응용 기말고사 객관식 100문제\n",
      "근거: 기말고사_요점정리.md (해설 끝 괄호는 키워드 번호와 교재 쪽). 정답 위치 분포: "
      + " ".join(f"{L[k]} {n}개" for k, n in enumerate(count(allq))) + ".\n",
      section("기본 30문제", base, 1),
      section("추가 30문제", bank[:30], 31),
      section("형식별 40문제", bank[30:], 61)]
(here.parent / "기말고사_객관식문제.md").write_text("\n".join(md), encoding="utf-8")
