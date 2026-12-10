{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const L = ["①","②","③","④"];
const EMBED = JSON.parse($("#baseData").textContent);
const NOTES = JSON.parse($("#notesData").textContent);
const clean = s => String(s ?? "").replace(/\*\*/g, "").trim();

function valid(x) {
  if (!x || typeof x !== "object") return null;
  const c = Array.isArray(x.c) ? x.c.map(clean) : [];
  const a = Number(x.a);
  const q = { sec: clean(x.sec) || "기타", q: clean(x.q), c, a, e: clean(x.e) };
  if (!q.q || !q.e || c.length !== 4 || c.some(t => !t) || new Set(c).size !== 4) return null;
  if (!Number.isInteger(a) || a < 0 || a > 3) return null;
  if (x.ai) q.ai = true;
  const no = Number(x.no), pg = Number(x.pg);
  if (Number.isInteger(no) && no > 0 && no < 1000) q.no = no;
  if (Number.isInteger(pg) && pg > 0 && pg < 1000) q.pg = pg;
  if (Array.isArray(x.o) && x.o.length === 4 && [0, 1, 2, 3].every(k => x.o.includes(k))) q.o = x.o.map(Number);
  return q;
}
const validList = arr => (Array.isArray(arr) ? arr : []).map(valid).filter(Boolean);
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function shuffleChoices(x) {
  const p = shuffle([0, 1, 2, 3]);
  const o = x.o || [0, 1, 2, 3];
  return { ...x, c: p.map(i => x.c[i]), a: p.indexOf(x.a), o: p.map(i => o[i]) };
}

let base = validList(EMBED), bank = validList(JSON.parse($("#bankData").textContent));
let set = [], idx = 0, pick = null, right = 0, wrong = [], label = "", runKind = "", runN = 20, pending = null, first = [];
const seen = new Set();
let db = null, user = null, sample = null, canEdit = false;

function start(list, name, kind) {
  set = list; first = list.slice(); idx = 0; pick = null; right = 0; wrong = []; label = name; runKind = kind || "";
  document.querySelectorAll("#pickr .btn").forEach(b => b.classList.toggle("on", b.dataset.n === (runKind === "rand" ? String(runN) : runKind)));
  $("#mode").textContent = name;
  $("#upd").hidden = true;
  render();
}
const fresh = () => (runKind === "base" || runKind === "rand") && idx === 0 && pick === null;
const pool = () => [...base, ...bank];
function startRandom(n) {
  runN = n;
  const all = pool(), list = shuffle(all).slice(0, n);
  start(list, list.length === all.length ? `무작위 전체 ${list.length}문제` : `무작위 ${list.length}문제 · 전체 ${all.length}문제 중`, "rand");
}
const startBase = () => start(base.slice(), `기본 ${base.length}문제 · 순서대로`, "base");
const restartKind = () => runKind === "base" ? startBase() : startRandom(runN);

function head() {
  const n = set.length, done = idx + (pick !== null ? 1 : 0);
  $("#barI").style.width = (n ? done / n * 100 : 0) + "%";
  $(".bar").setAttribute("aria-valuenow", Math.round(n ? done / n * 100 : 0));
  $("#pos").textContent = `${Math.min(idx + 1, n)} / ${n}`;
  $("#score").textContent = right;
}

function render() {
  head();
  if (idx >= set.length) return result();
  const x = set[idx];
  const done = pick !== null;
  let h = `<div class="meta"><span class="chip">${esc(x.sec)}</span><span>${idx + 1}번</span></div>${where(x)}
   <p class="q">${esc(x.q)}</p>`;
  if (x.ai) h += `<p class="ai">AI가 만든 문제예요. 틀린 내용이 있을 수 있으니 교재로 확인하세요.</p>`;
  h += `<ul class="opts">` + x.c.map((t, i) => {
    const cls = done ? (i === x.a ? " ok" : i === pick ? " no" : "") : "";
    return `<li><button class="opt${cls}" data-i="${i}"${done ? " disabled" : ""}><span class="bub">${L[i]}</span><span class="t">${esc(t)}</span></button></li>`;
  }).join("") + `</ul>`;
  if (done) {
    const ok = pick === x.a;
    const sheetAns = moved(x) ? `<span class="sa">문제지 보기 순서로는 ${L[x.o[x.a]]}</span>` : "";
    h += `<div class="exp ${ok ? "ok" : "no"}"><b>${ok ? "정답" : "오답 · 정답은 " + L[x.a]}</b>${sheetAns}${esc(x.e)}</div>
     <div class="row"><button class="btn pri next" id="nextBtn">${idx + 1 < set.length ? "다음 문제" : "결과 보기"}</button></div>`;
  }
  $("#view").innerHTML = h;
  if (done) $("#nextBtn").focus();
}

const moved = x => !!(x.no && x.o && x.o.some((v, k) => v !== k));
function where(x) {
  if (!x.no) return `<p class="where none">문제지에 없는 새 문제</p>`;
  return `<p class="where"><span class="pin">문제지 ${x.no}번</span>${x.pg ? `<span>PDF ${x.pg}쪽</span>` : ""}${moved(x) ? `<span class="mv">보기 순서 섞임</span>` : ""}</p>`;
}
function choose(i) {
  if (pick !== null || idx >= set.length) return;
  const x = set[idx];
  pick = i;
  seen.add(x.q);
  if (i === x.a) right++; else wrong.push(x);
  render();
}
function next() { if (pick === null) return; idx++; pick = null; render(); }

function result() {
  const n = set.length;
  $("#barI").style.width = "100%";
  let h = `<div class="meta"><span class="chip">결과</span><span>${esc(label)}</span></div>
   <div class="big">${right} / ${n}</div><p style="margin:0">${n ? Math.round(right / n * 100) : 0}점 · 틀린 문제 ${wrong.length}개</p>`;
  if (wrong.length) h += `<ul class="wl">` + wrong.map(x => `<li>${x.no ? `<span class="pin">문제지 ${x.no}번${x.pg ? " · " + x.pg + "쪽" : ""}</span> ` : ""}${esc(x.q.split("\n")[0])}<small>정답 ${L[x.a]} ${esc(x.c[x.a])}</small></li>`).join("") + `</ul>`;
  h += `<div class="row">
   <button class="btn pri" id="reWrong"${wrong.length ? "" : " disabled"}>틀린 문제만 다시 (${wrong.length})</button>
   <button class="btn" id="reAll">같은 문제 처음부터</button>
   <button class="btn" id="reNew">${runKind === "rand" ? "새로 무작위 " + runN : "무작위 20"}</button>
   <button class="btn" id="reMix">섞어서 다시</button></div>`;
  $("#view").innerHTML = h;
  $("#reAll").focus();
}

$("#view").addEventListener("click", e => {
  const o = e.target.closest(".opt");
  if (o) return choose(Number(o.dataset.i));
  const id = e.target.closest("button")?.id;
  if (id === "nextBtn") next();
  else if (id === "reWrong") start(wrong.slice(), `틀린 문제 다시 · ${wrong.length}문제`);
  else if (id === "reAll") start(first.slice(), label, runKind);
  else if (id === "reNew") startRandom(runKind === "rand" ? runN : 20);
  else if (id === "reMix") start(shuffle(set).map(shuffleChoices), `섞어서 다시 · ${set.length}문제`);
});
document.addEventListener("keydown", e => {
  if (e.target.closest("input,textarea") || !$(".opts,.big")) return;
  if (/^[1-4]$/.test(e.key)) choose(Number(e.key) - 1);
  else if (e.key === "Enter" && pick !== null && document.activeElement?.id !== "nextBtn") next();
});
$("#updGo").addEventListener("click", () => { if (pending) base = pending; pending = null; restartKind(); });
$("#pickr").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || $("#ed")) return;
  if (b.dataset.n === "base") startBase(); else startRandom(Number(b.dataset.n));
});

function info(t) { const n = $("#info"); n.textContent = t; n.hidden = !t; }

/* 새 문제 만들기 */
function localTen() {
  const pool = [...base, ...bank];
  let left = pool.filter(x => !seen.has(x.q));
  if (left.length < 10) left = pool;
  return shuffle(left).slice(0, 10).map(shuffleChoices);
}
function buildPrompt() {
  const used = [...base, ...bank].map(x => "- " + x.q.split("\n")[0]).join("\n");
  return `너는 기계공작법응용 기말고사 출제자다. 아래 [요점정리]만 근거로 4지선다 객관식 10문제를 새로 만든다.
규칙
- [이미 낸 문제]와 묻는 내용이 겹치지 않게 한다.
- 문제 앞에 형식을 붙이고 골고루 섞는다: [빈칸] [모두 고르기] [연결] [개수] [상황] [계산] [역계산] [단위] [함정] [순서] [틀린 것]
- [모두 고르기]는 문제 안에 줄바꿈으로 ㄱ. ㄴ. ㄷ. ㄹ.을 쓰고 보기는 "ㄱ, ㄴ" 같은 조합으로 한다.
- 정답 위치 a(0~3)를 골고루 섞는다. 계산은 암산할 수 있는 숫자만 쓴다. 마크다운 기호(**)를 쓰지 않는다.
- 해설 e 끝에 근거 키워드 번호와 쪽을 괄호로 적는다. 예: (4-12, p.12)
- sec는 "2장 소성가공", "4장 용접", "5장 열처리" 중 하나.
JSON만 출력한다: {"questions":[{"sec":"","q":"","c":["","","",""],"a":0,"e":""}]}

[요점정리]
${NOTES}

[이미 낸 문제]
${used}`;
}
let busy = false;
$("#genBtn").addEventListener("click", async () => {
  if (busy) return;
  if (!sample) { start(localTen(), "새 문제 10개 · 안 푼 문제에서 무작위"); return; }
  busy = true; const b = $("#genBtn"); b.disabled = true; b.textContent = "Claude가 문제를 만드는 중…";
  info("새 문제를 만들고 있어요. 30초쯤 걸릴 수 있어요.");
  try {
    const out = await sample.json(buildPrompt(), { cache: false });
    const got = validList((out && out.questions) || out).map(({ no, pg, o, ...x }) => ({ ...x, ai: true }));
    if (got.length < 1) throw { code: "invalid", message: "쓸 수 있는 문제가 없었어요" };
    info(got.length < 10 ? `형식에 맞는 ${got.length}문제만 받았어요.` : "");
    start(got, `AI 새 문제 ${got.length}개`);
    if (canEdit && db) saveToBank(got);
  } catch (err) {
    if (err && (err.code === "not_granted")) { sample = null; $("#toolNote").textContent = "새 문제 만들기: 아직 안 푼 문제 10개를 보기 순서를 섞어 냅니다."; }
    info(err && err.code === "rate_limited" ? "요청이 많아 잠시 뒤에 다시 해 주세요. 대신 안 푼 문제 10개를 냈어요." : "Claude로 문제를 만들지 못해서 안 푼 문제 10개를 대신 냈어요.");
    start(localTen(), "새 문제 10개 · 안 푼 문제에서 무작위");
  } finally { busy = false; b.disabled = false; b.textContent = "새 문제 만들기"; }
});
async function saveToBank(list) {
  try {
    const ref = db.doc("quiz/bank");
    const snap = await ref.get();
    const cur = snap.exists ? validList(snap.data().items) : bank;
    await ref.set({ items: [...cur, ...list], updatedAt: Date.now() });
    info(`만든 문제 ${list.length}개를 문제 은행에 추가했어요.`);
  } catch { info("문제 은행에 저장하지 못했어요. 지금 풀기는 그대로 됩니다."); }
}

/* 문제 편집 */
let draft = [];
function editor() {
  const v = $("#view");
  v.innerHTML = `<div class="meta"><span class="chip">문제 편집</span><span>기본 문제 ${draft.length}개</span></div>
   <div class="ed" id="ed">${draft.map((x, n) => `
   <div class="ei" data-n="${n}"><h3>${n + 1}번${x.no ? ` <small>(문제지 ${x.no}번)</small>` : ""} <button class="btn sm" data-del="${n}">삭제</button></h3>
    <label>단원<input type="text" data-f="sec" value="${esc(x.sec)}"></label>
    <label>문제<textarea data-f="q">${esc(x.q)}</textarea></label>
    ${x.c.map((t, i) => `<div class="cr"><input type="radio" name="a${n}" value="${i}" aria-label="${L[i]} 정답"${x.a === i ? " checked" : ""}><input type="text" data-c="${i}" value="${esc(t)}" aria-label="보기 ${L[i]}"></div>`).join("")}
    <label>해설<textarea data-f="e">${esc(x.e)}</textarea></label></div>`).join("")}</div>
   <div class="sticky row"><button class="btn" id="edAdd">문제 추가</button><button class="btn" id="edCancel">닫기</button><button class="btn pri next" id="edSave">저장</button></div>
   <p class="msg" id="edMsg"></p>`;
}
function readDraft() {
  return [...document.querySelectorAll(".ei")].map(el => ({
    ...(draft[Number(el.dataset.n)]?.no ? { no: draft[Number(el.dataset.n)].no, pg: draft[Number(el.dataset.n)].pg } : {}),
    sec: el.querySelector('[data-f="sec"]').value.trim(),
    q: el.querySelector('[data-f="q"]').value.trim(),
    c: [0, 1, 2, 3].map(i => el.querySelector(`[data-c="${i}"]`).value.trim()),
    a: Number(el.querySelector('input[type=radio]:checked')?.value ?? -1),
    e: el.querySelector('[data-f="e"]').value.trim()
  }));
}
$("#editBtn").addEventListener("click", () => { draft = base.map(x => ({ ...x, c: x.c.slice() })); $("#tools").hidden = true; editor(); });
$("#view").addEventListener("click", async e => {
  const t = e.target.closest("button"); if (!t || !$("#ed")) return;
  if (t.dataset.del !== undefined) { draft = readDraft(); draft.splice(Number(t.dataset.del), 1); editor(); }
  else if (t.id === "edAdd") { draft = readDraft(); draft.push({ sec: "", q: "", c: ["", "", "", ""], a: 0, e: "" }); editor(); $(".ei:last-child textarea").focus(); }
  else if (t.id === "edCancel") { $("#tools").hidden = false; render(); }
  else if (t.id === "edSave") {
    draft = readDraft();
    const bad = draft.map((x, n) => (!x.sec || !x.q || !x.e || x.c.some(c => !c) || x.a < 0) ? n : -1).filter(n => n >= 0);
    document.querySelectorAll(".ei").forEach((el, n) => el.classList.toggle("bad", bad.includes(n)));
    const m = $("#edMsg"); m.className = "msg";
    if (!draft.length) { m.textContent = "문제가 하나도 없어요."; return; }
    if (bad.length) { m.textContent = `빈 칸이 있어 저장하지 않았어요: ${bad.map(n => n + 1 + "번").join(", ")}`; document.querySelector(".ei.bad").scrollIntoView({ block: "center" }); return; }
    const dup = draft.findIndex(x => new Set(x.c).size !== 4);
    if (dup >= 0) { m.textContent = `${dup + 1}번 문제에 같은 보기가 있어요.`; return; }
    t.disabled = true; m.textContent = "저장 중…";
    try { await db.doc("quiz/questions").set({ items: draft, updatedAt: Date.now() }); m.className = "msg okm"; m.textContent = `${draft.length}문제를 저장했어요.`; }
    catch { m.textContent = "저장하지 못했어요. 편집 권한이 있는지 확인해 주세요."; }
    t.disabled = false;
  }
});

/* 공유 데이터 */
function applyBase(list) {
  if (!list.length || JSON.stringify(list) === JSON.stringify(base)) return;
  if (fresh() && !$("#ed")) { base = list; restartKind(); }
  else { pending = list; $("#upd").hidden = false; }
}
async function cap(name) { try { return window.claude ? await window.claude.use(name) : null; } catch { return null; } }
(async () => {
  [db, user, sample] = await Promise.all([cap("db"), cap("user"), cap("sample")]);
  if (sample) $("#toolNote").textContent = "새 문제 만들기: Claude가 요점정리를 보고 새 문제 10개를 만듭니다. 안 되면 안 푼 문제 10개를 냅니다.";
  if (user) { try { canEdit = !!(await user.canEdit()); } catch {} }
  if (!db) return;
  if (canEdit) $("#editBtn").hidden = false;
  const timer = setTimeout(() => info("공유 문제를 불러오지 못해 기본 문제로 풀고 있어요."), 10000);
  db.doc("quiz/questions").onSnapshot(s => {
    clearTimeout(timer); info("");
    if (s.exists) applyBase(validList(s.data().items));
  }, () => { clearTimeout(timer); });
  db.doc("quiz/bank").onSnapshot(s => {
    if (!s.exists) return;
    const next = validList(s.data().items);
    if (JSON.stringify(next) === JSON.stringify(bank)) return;
    bank = next;
    if (runKind === "rand" && fresh() && !$("#ed")) startRandom(runN);
  }, () => {});
})();

startRandom(20);
}
