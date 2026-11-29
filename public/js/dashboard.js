// 대시보드: 입력창(마이크 = 음성 메모, 글 = 음성 비서) + 숫자 4칸 + 오늘 이것부터(AI) + 통합 타임라인 + 브리핑(TTS) + 동기화
const $ = (id) => document.getElementById(id);
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const kstNow = () => new Date(Date.now() + 9 * 3600000).toISOString().replace("T", " ").slice(0, 19);
const addDays = (ymd, n) => new Date(Date.parse(ymd) + n * 86400000).toISOString().slice(0, 10);
const hm = (v) => v.slice(11, 16);
// 마감이 급한 정도: 오늘·지남 = 빨간 알약(red), 사흘 안 = 검정 글자(near), 그 뒤 = 회색 글자(far)
const dueTone = (cls) => (cls.includes("due-red") ? "red" : cls.includes("due-orange") ? "near" : "far");
// 마감 시각을 말하듯: 오늘 21:00 · 내일 18:00 · 12/2 (수) 23:59
function dueWhen(due) {
  const today = kstNow().slice(0, 10);
  const day = due.slice(0, 10);
  const head = day === today ? "오늘" : day === addDays(today, 1) ? "내일" : day === addDays(today, -1) ? "어제" : `${md(due)} (${WEEK[new Date(day + "T12:00:00Z").getUTCDay()]})`;
  return `${head} ${hm(due)}`;
}

// ---------- 입력창 ----------
// 비어 있으면 검은 마이크(음성 메모 화면으로), 글을 적으면 보내기 버튼이 나타나 음성 비서 패널이 답한다
// 비서 호출은 assistant.js가 맡는다 (assistant:ask 이벤트). 여기서는 문장만 넘긴다
const askForm = $("ask-form");
const askInput = $("ask-input");
const askAssistant = (text) => document.dispatchEvent(new CustomEvent("assistant:ask", { detail: { text } }));
const askSync = () => askForm.classList.toggle("typed", !!askInput.value.trim());
askInput.addEventListener("input", askSync);
askForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = askInput.value.trim();
  if (!text) return askInput.focus();
  askAssistant(text);
  askInput.value = "";
  askSync();
});
document.querySelectorAll(".d-chip[data-ask]").forEach((b) => b.addEventListener("click", () => askAssistant(b.dataset.ask)));

// ---------- 숫자 4칸 + 오늘 이것부터 ----------
// 숫자 칸의 값. 못 불러오면 "-"만 보이고 단위(개·건)는 숨긴다
function setNum(id, v) {
  const el = $(id);
  el.textContent = v;
  el.parentElement.classList.toggle("na", v === "-");
}

// 숫자는 AI 없이 바로(?ai=0), 오늘 이것부터는 AI 추천이 오면 그린다. 숫자가 2~5초씩 비어 있지 않게
async function loadSummary() {
  const quick = api("/api/tasks/summary?ai=0", { quiet: true }).then((r) => r.ok && (renderCounts(r.data), true));
  const r = await api("/api/tasks/summary", { quiet: true });
  const countsShown = await quick;
  if (!r.ok) {
    if (!countsShown) {
      ["sum-today", "sum-week", "sum-nearest"].forEach((id) => setNum(id, "-"));
      $("hero-due").textContent = ""; // 날짜 줄의 '남은 마감' 자리도 비운다
    }
    $("top-list").innerHTML = `<li class="empty"><div class="empty-icon"><svg class="i"><use href="#i-alert"/></svg></div>
      <p class="title">할 일을 불러오지 못했어요</p><p class="desc">저장한 할 일은 그대로 있어요. 잠시 뒤 새로고침해 주세요.</p></li>`;
    return;
  }
  const s = r.data;
  renderCounts(s);
  renderTop(s);
}

function renderCounts(s) {
  setNum("sum-today", s.today);
  setNum("sum-week", s.week);
  // 지난 마감은 날짜 줄에서만 한 번 알린다. 없으면 오늘 남은 마감 수를 보여 준다
  $("hero-due").innerHTML = s.overdue
    ? `<span class="red">지난 마감 <b>${s.overdue}</b>개</span>`
    : `남은 마감 <b>${s.today}</b>개`;

  if (s.nearest) {
    const { short, cls } = dueInfo(s.nearest.due_at);
    setNum("sum-nearest", short);
    $("sum-nearest").classList.toggle("red", cls.includes("due-red"));
    $("sum-nearest-title").textContent = `${s.nearest.title} · ${hm(s.nearest.due_at)}`;
  } else {
    setNum("sum-nearest", "없음");
    $("sum-nearest").classList.remove("red");
    $("sum-nearest-title").textContent = "남은 마감이 없어요";
  }
}

function renderTop(s) {
  // AI 추천을 못 받았으면 마감 순으로 고른 것이니 'AI 추천' 표시는 내린다
  $("top-ai").classList.toggle("hidden", !s.ai_ok);
  $("top-note").textContent = s.ai_ok ? "" : "마감 순으로 골랐어요";
  $("top-list").innerHTML = s.top.length
    ? s.top
        .map((t) => {
          // 한 줄 = 체크(과목색) | 제목 / 과목 · 고른 이유 | D-day / 마감 시각
          const { short, cls } = dueInfo(t.due_at);
          return `<li data-id="${t.task_id}" data-status="${esc(t.status || "todo")}">
            <button class="check" type="button"${t.subject_color ? ` style="--c:${esc(t.subject_color)}"` : ""} aria-label="${esc(t.title)} 완료로 표시"></button>
            <p class="t">${esc(t.title)}</p>
            ${t.due_at ? `<p class="when ${dueTone(cls)}"><b>${esc(short)}</b><span>${esc(dueWhen(t.due_at))}</span></p>` : ""}
            <p class="meta">${[t.subject_name, t.reason].filter(Boolean).map(esc).join(`<i aria-hidden="true"> · </i>`)}</p>
          </li>`;
        })
        .join("")
    : `<li class="empty"><div class="empty-icon"><svg class="i"><use href="#i-check"/></svg></div>
        <p class="title">오늘은 마음껏 쉬어도 돼요</p><p class="desc">남은 할 일이 없어요.</p></li>`;
}

// 오늘 이것부터: 동그라미를 누르면 바로 완료. 먼저 화면에 반영하고, 실패하면 되돌린다. 토스트에서 실행 취소
const reloadTasks = () => {
  loadSummary();
  loadTimeline();
};
$("top-list").addEventListener("click", async (e) => {
  const btn = e.target.closest(".check");
  const li = btn?.closest("li");
  if (!li || li.classList.contains("done")) return;
  const { id, status } = li.dataset;
  li.classList.add("done");
  btn.classList.add("on");
  const r = await api(`/api/tasks/${id}`, { method: "PATCH", body: { status: "done" } });
  if (!r.ok) {
    li.classList.remove("done");
    return btn.classList.remove("on");
  }
  toast("완료했어요", {
    action: {
      label: "실행 취소",
      onClick: async () => {
        await api(`/api/tasks/${id}`, { method: "PATCH", body: { status: status === "doing" ? "doing" : "todo" } });
        reloadTasks();
      },
    },
  });
  setTimeout(reloadTasks, 450);
});

// ---------- 받은 편지함 새 후보 ----------
async function loadInbox() {
  const r = await api("/api/inbox?status=pending", { quiet: true });
  const n = r.ok ? r.data.counts.pending : 0;
  setNum("sum-inbox", r.ok ? n : "-");
}

// ---------- 통합 타임라인 ----------
let range = "today";

// 곧 시작: "40분 후" / "2시간 후" (3시간 안쪽만)
function soon(start, now) {
  const min = Math.round((Date.parse(start.replace(" ", "T")) - Date.parse(now.replace(" ", "T"))) / 60000);
  if (min <= 0 || min > 180) return "";
  return `<span class="st near">${min < 60 ? `${min}분 후` : `${Math.floor(min / 60)}시간 후`}</span>`;
}

// 한 줄 = 시각 | 막대 | 제목 + (종류 · 과목/장소) | 상태(글자)
// 막대 색: 수업·마감은 과목색, 일정은 파랑, 과목 없는 마감은 회색. 급한 마감만 오른쪽이 빨간 알약
function itemHtml(it, now, isNext) {
  const task = it.kind === "task";
  const start = task ? it.due_at : it.start_at;
  const end = task ? it.due_at : it.end_at;
  const done = it.status === "done";
  const past = !task && end < now;
  const due = task ? dueInfo(it.due_at) : null;
  let right = "";
  if (task) right = done ? `<span class="st">완료</span>` : `<span class="st ${dueTone(due.cls)}">${esc(due.short)}</span>`;
  else if (isNext && !past) right = soon(start, now);
  const meta = task ? ["마감", it.subject_name] : it.kind === "class" ? ["수업", it.location] : [it.provider === "google" ? "구글 캘린더" : "일정", it.location];
  return `<li class="it k-${it.kind}${past || done ? " past" : ""}"${it.kind !== "event" && it.subject_color ? ` style="--c:${esc(it.subject_color)}"` : ""}>
    <span class="time">${hm(start)}${task ? "" : `<small>~${hm(end)}</small>`}</span><i class="bar" aria-hidden="true"></i>
    <div class="body"><p class="t">${esc(it.title)}</p><p class="meta">${meta.filter(Boolean).map(esc).join(" · ")}</p></div>${right}</li>`;
}

const nowRow = (now) => `<li class="now" aria-label="지금 ${hm(now)}"><span>${hm(now)}</span><i aria-hidden="true"></i></li>`;

// 받침이 없으면 "예요", 있으면 "이에요"
const isAre = (word) => (/[가-힣]$/.test(word) && (word.charCodeAt(word.length - 1) - 0xac00) % 28 === 0 ? "예요" : "이에요");

// days: { 'YYYY-MM-DD': { kind, label } } 공휴일·종강·시험 기간·방학 (서버 config/academic.js)
function renderTimeline(items, days = {}) {
  const now = kstNow();
  const today = now.slice(0, 10);
  const todayNote = days[today];
  if (!items.length) {
    const why = range === "today" && todayNote && ["holiday", "break"].includes(todayNote.kind) ? `${todayNote.label}${isAre(todayNote.label)}. ` : "";
    $("timeline").innerHTML = `<li class="empty"><div class="empty-icon"><svg class="i"><use href="#i-calendar"/></svg></div>
      <p class="title">${range === "today" ? "오늘은 일정이 없어요" : "이번 주 일정이 없어요"}</p>
      <p class="desc">${why}수업도 약속도 없는 ${range === "today" ? "하루" : "한 주"}예요.</p></li>`;
    return;
  }
  const at = (it) => (it.kind === "task" ? it.due_at : it.start_at);
  items.sort((a, b) => at(a).localeCompare(at(b)));
  let html = "";
  let lastDay = null;
  let nowShown = false;
  for (const it of items) {
    const day = at(it).slice(0, 10);
    if (range === "week" && day !== lastDay) {
      const dow = WEEK[new Date(day + "T12:00:00Z").getUTCDay()];
      const note = days[day] && days[day].kind !== "break" ? `<span class="note ${days[day].kind}">${esc(days[day].label)}</span>` : "";
      html += `<li class="day"><b>${dow}요일</b><span>${md(day)}${day === today ? " · 오늘" : day === addDays(today, 1) ? " · 내일" : ""}</span>${note}</li>`;
      lastDay = day;
    }
    const next = !nowShown && day === today && at(it) > now;
    if (next) {
      html += nowRow(now);
      nowShown = true;
    }
    html += itemHtml(it, now, next);
  }
  if (!nowShown && range === "today") html += nowRow(now);
  const list = $("timeline");
  list.innerHTML = html;
  // 줄이 많으면 목록 안에서 스크롤된다 (카드 높이는 그대로). 그때는 방금 지난 일정 한 줄과 '지금' 선이 보이는 자리에서 시작한다
  const nowEl = list.querySelector("li.now");
  let top = 0;
  if (nowEl && list.scrollHeight > list.clientHeight) {
    const prev = nowEl.previousElementSibling;
    const head = range === "week" ? list.querySelector("li.day") : null; // 위에 붙어 있는 날짜 머리 높이만큼 덜 올린다
    top = (prev?.classList.contains("it") ? prev : nowEl).offsetTop - (head ? head.offsetHeight : 0) - 4;
  }
  list.scrollTop = Math.max(0, top);
}

function banner(google) {
  const box = $("tl-banner");
  if (google === "connected") return (box.innerHTML = "");
  box.innerHTML =
    google === "expired"
      ? `<div class="banner warn"><svg class="i" aria-hidden="true"><use href="#i-warn"/></svg><span class="grow">구글 연결이 만료됐어요. 저장된 일정만 보여요</span><a class="btn sm" href="/settings">다시 연결</a></div>`
      : `<div class="banner"><svg class="i" aria-hidden="true"><use href="#i-info"/></svg><span class="grow">구글 캘린더를 연결하면 일정도 여기에 모여요</span><a class="btn sm" href="/settings">연결하기</a></div>`;
}

async function loadTimeline() {
  const from = kstNow().slice(0, 10);
  const to = range === "today" ? from : addDays(from, 6);
  const r = await api(`/api/timeline?from=${from}&to=${to}`, { quiet: true });
  if (r.ok) {
    banner(r.data.google);
    return renderTimeline(r.data.items, r.data.days);
  }
  // 타임라인 API가 아직 없으면 오늘 수업만이라도 보여준다
  banner("disconnected");
  const classes = JSON.parse($("classes-data").textContent);
  renderTimeline(
    classes.map((c) => ({
      kind: "class", title: c.name, subject_name: c.name, subject_color: c.color, location: c.room,
      start_at: `${from} ${c.start_time}`, end_at: `${from} ${c.end_time}`,
    })),
  );
}

$("tl-range").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.dataset.range === range) return;
  range = b.dataset.range;
  $("tl-range").querySelectorAll("button").forEach((x) => {
    x.classList.toggle("active", x === b);
    x.setAttribute("aria-pressed", x === b);
  });
  loadTimeline();
});

// ---------- 브리핑 듣기: OpenAI 음성(mp3)을 먼저, 안 되면 브라우저 TTS ----------
const briefingBtn = $("briefing-btn");
const briefingLabel = briefingBtn.querySelector("span");
let player = null;
const briefingDone = () => {
  player = null;
  briefingLabel.textContent = "브리핑 듣기";
  briefingBtn.classList.remove("playing", "loading");
};
briefingBtn.addEventListener("click", async () => {
  if (player || Voice.speaking) {
    player?.pause();
    Voice.stopSpeaking();
    return briefingDone();
  }
  briefingBtn.classList.add("loading");
  briefingLabel.textContent = "준비 중…";
  const r = await api("/api/briefing/today");
  if (!r.ok) {
    briefingBtn.classList.remove("loading");
    return briefingDone();
  }
  const box = $("briefing-text");
  box.textContent = r.data.content;
  box.classList.remove("hidden");
  player = new Audio("/api/briefing/today/audio");
  player.onended = briefingDone;
  player.onerror = () => {
    player = null; // 음성 파일을 못 받으면 브라우저 목소리로
    briefingBtn.classList.remove("loading");
    Voice.speak(r.data.content, briefingDone);
  };
  player.oncanplay = () => briefingBtn.classList.remove("loading");
  player.play().catch(() => {});
  briefingLabel.textContent = "그만 듣기";
  briefingBtn.classList.add("playing");
  setTimeout(() => briefingBtn.classList.remove("loading"), 8000);
});

// ---------- 연결된 서비스 (연동 설정에 들어가지 않아도 무엇이 연결돼 있는지 보이게) ----------
const SERVICES = [
  ["google", "구글 캘린더·메일", "logo-google", "일정·과제 메일"],
  ["notion", "노션", "logo-notion", "할 일 주고받기"],
  ["lms", "학교 LMS", "logo-lms", "과제·시험 마감"],
];
function renderConnect(data) {
  const live = [];
  $("connect-list").innerHTML = SERVICES.map(([key, name, logo, what]) => {
    const x = data?.[key] || { connected: false };
    const state = !x.connected ? "off" : x.expired ? "warn" : "on";
    if (state === "on" && x.last_synced_at) live.push(x.last_synced_at);
    const tip = state === "off" ? `${name} 연결하기 · ${what}` : state === "warn" ? `${name} 다시 연결 필요` : `${name} 연결됨${x.last_synced_at ? ` · ${ago(x.last_synced_at)} 동기화` : ""}`;
    return `<a class="cdot ${state}" href="/settings" title="${esc(tip)}" aria-label="${esc(tip)}"><span class="tile brand ${key}"><svg><use href="#${logo}"/></svg></span><i aria-hidden="true"></i></a>`;
  }).join("");
  // 가장 최근에 맞춘 시각 한 줄 ("12분 전 동기화")
  $("sync-note").textContent = live.length ? `${ago(live.sort().pop())} 동기화` : "";
}

// ---------- 동기화 (캘린더 + Gmail + 노션 가져오기 + LMS 과제) ----------
const syncBtn = $("sync-btn");
async function sync({ auto = false } = {}) {
  syncBtn.classList.add("loading");
  syncBtn.querySelector("span").textContent = "동기화 중…";
  const [cal, mail, notion, lms] = await Promise.all([
    api("/api/sync/calendar", { method: "POST", quiet: true }),
    api("/api/sync/gmail", { method: "POST", quiet: true }),
    api("/api/notion/sync", { method: "POST", quiet: true }),
    api("/api/lms/sync", { method: "POST", quiet: true }),
  ]);
  const notionChanged = notion.ok && notion.data.updated + notion.data.added + notion.data.removed > 0;
  const lmsChanged = lms.ok && lms.data.added + lms.data.updated + lms.data.removed > 0;
  syncBtn.classList.remove("loading");
  syncBtn.querySelector("span").textContent = "동기화";
  if (!cal.ok && !mail.ok && !notion.ok && !lms.ok) return auto || toast(lms.not_connected ? cal.error || "구글·노션·LMS 중 하나를 연결하면 동기화할 수 있어요" : lms.error, { type: "fail" });
  const googleOk = (!cal.ok && !mail.ok) || (cal.ok && mail.ok && !mail.data.ai_failed);
  if (!auto || mail.data?.found || mail.data?.auto_added || notionChanged || lms.data?.added) toast(syncMessage(cal, mail, notion, lms), { type: googleOk ? "sync" : "fail" });
  loadTimeline();
  loadInbox();
  // 연결 상태 줄을 다시 읽어 "방금 동기화"로 바꾼다. 못 읽으면 글자만 바꾼다
  api("/api/integrations", { quiet: true }).then((r) => (r.ok ? renderConnect(r.data) : ($("sync-note").textContent = "방금 동기화")));
  if (notionChanged || lmsChanged) loadSummary();
}
syncBtn.addEventListener("click", () => sync());

// 대시보드에 들어왔을 때 마지막 동기화가 10분 넘게 지났으면 자동 1회 (@Dev.md logic 9)
// 구글·노션·LMS 중 하나라도 연결돼 있으면 (노션 양방향 동기화·LMS 과제 2026-11-27 추가)
api("/api/integrations", { quiet: true }).then((r) => {
  renderConnect(r.ok ? r.data : null);
  if (!r.ok) return;
  const stale = (x) => x?.connected && !x.expired && Date.now() - (x.last_synced_at ? Date.parse(x.last_synced_at.replace(" ", "T") + "+09:00") : 0) > 10 * 60 * 1000;
  if (stale(r.data.google) || stale(r.data.notion) || stale(r.data.lms)) sync({ auto: true });
});

// 음성 비서가 일정·할 일을 바꾸면 바로 반영
document.addEventListener("assistant:done", reloadTasks);

loadSummary();
loadTimeline();
loadInbox();
