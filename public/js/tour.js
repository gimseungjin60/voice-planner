// 처음 안내 (온보딩 투어): 대시보드에 처음 들어온 사람에게 화면을 한 곳씩 밝혀 가며 설명한다
// - 설명하는 곳만 또렷하게 두고 나머지는 어둡고 흐리게 덮는다. [확인]을 누르면 다음 설명으로 넘어간다
// - 끝까지 봤거나 건너뛴 사람에게는 다시 띄우지 않는다 (브라우저 localStorage에 사용자별로 기록. DB는 쓰지 않는다)
// - 내 메뉴의 '처음 안내 다시 보기'(/?tour=1)로 언제든 다시 볼 수 있다
(() => {
  const main = document.querySelector("main.dash");
  if (!main) return;
  const KEY = `vp-tour-v1:${main.dataset.uid || "me"}`;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 설명 순서. target이 없으면 화면 가운데 카드. closest가 있으면 그 조상(카드 전체)을 밝힌다
  // 화면 폭 때문에 안 보이는 곳은 건너뛴다
  const STEPS = [
    {
      title: "보이스 플래너에 오신 걸 환영해요",
      body: "말로 남기면 AI가 할 일·마감·과목을 정리해 주는 대학생 플래너예요. 화면을 30초만 둘러볼까요?",
      next: "둘러보기",
    },
    {
      target: "#ask-form",
      title: "말하거나 적어 보세요",
      body: "마이크를 누르고 “운영체제 과제 다음 주 화요일까지”처럼 말하면 AI가 할 일로 정리해요. 글로 적어 보내면 비서가 일정을 잡거나 마감을 알려 줘요.",
    },
    {
      target: ".d-stats",
      title: "오늘 상황을 숫자로",
      body: "오늘·이번 주 마감, 가장 가까운 마감, 메일에서 찾은 과제 후보를 한눈에 봐요.",
    },
    {
      target: "#top-list",
      closest: ".d-card",
      title: "AI가 고른 오늘 할 일",
      body: "마감과 중요도를 보고 먼저 하면 좋은 일 3개를 골라 줘요. 동그라미를 누르면 바로 완료돼요.",
    },
    {
      target: "#timeline",
      closest: ".d-card",
      title: "하루가 한 줄로",
      body: "시간표 수업, 캘린더 일정, 과제 마감이 시간순으로 모여요.",
    },
    {
      target: ".gnav-links",
      title: "메뉴",
      body: "할 일 달력, 시간표, 메모, 받은 편지함을 여기서 오가요. 시간표를 먼저 넣어 두면 메모에서 과목을 알아서 찾아 줘요.",
    },
    {
      target: ".d-util",
      title: "흩어진 일정을 한곳에",
      body: "구글 캘린더·Gmail·노션·학교 LMS를 연결하면 일정과 과제를 자동으로 가져와요. 연결은 ‘연동 설정’에서 해요.",
    },
    {
      target: "#assist-fab",
      title: "언제든 비서에게",
      body: "“내일 3시에 회의 잡아 줘”라고 말해 보세요. 수업과 겹치면 다른 시간을 먼저 제안해요.",
    },
    {
      title: "준비 끝!",
      body: "마이크를 눌러 첫 메모를 남겨 보세요. 이 안내는 내 메뉴의 ‘처음 안내 다시 보기’에서 언제든 다시 볼 수 있어요.",
      next: "시작하기",
    },
  ];

  const PAD = 8; // 밝히는 곳 둘레 여백
  const GAP = 16; // 밝히는 곳과 설명 카드 사이
  const EDGE = 12; // 화면 가장자리 여백
  let root, dim, ring, pop, index, targetEl, hole, running, lastFocus;

  const elOf = (step) => {
    const el = step.target && document.querySelector(step.target);
    const box = el && (step.closest ? el.closest(step.closest) : el);
    return box && box.getClientRects().length ? box : null;
  };
  // 보여 줄 수 있는 단계인가 (가운데 카드이거나, 가리킬 곳이 화면에 있다)
  const usable = (i) => STEPS[i] && (!STEPS[i].target || elOf(STEPS[i]));
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));

  function build() {
    root = document.createElement("div");
    root.className = "tour";
    root.innerHTML = `<div class="tour-dim"></div><div class="tour-ring"></div>
      <section class="tour-pop" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
        <span class="tour-arrow" aria-hidden="true"></span>
        <div class="tour-head">
          <span class="logo" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="tour-count num" id="tour-count"></span>
          <button class="tour-skip" type="button" id="tour-skip">건너뛰기</button>
        </div>
        <h2 id="tour-title"></h2>
        <p id="tour-body"></p>
        <div class="tour-foot">
          <span class="tour-dots" id="tour-dots" aria-hidden="true"></span>
          <button class="btn line sm" type="button" id="tour-prev">이전</button>
          <button class="btn sm" type="button" id="tour-next"><svg class="i sm" aria-hidden="true"><use href="#i-check"/></svg><span></span></button>
        </div>
      </section>`;
    document.body.append(root);
    dim = root.querySelector(".tour-dim");
    ring = root.querySelector(".tour-ring");
    pop = root.querySelector(".tour-pop");
    root.querySelector("#tour-skip").addEventListener("click", finish);
    root.querySelector("#tour-prev").addEventListener("click", () => go(-1));
    root.querySelector("#tour-next").addEventListener("click", () => go(1));
  }

  // 밝힐 자리 (화면 좌표). 화면 밖으로 나가지 않게 자른다
  function holeOf(el) {
    const r = el.getBoundingClientRect();
    const x = Math.max(EDGE / 2, r.left - PAD);
    const y = Math.max(EDGE / 2, r.top - PAD);
    return {
      x,
      y,
      w: Math.min(root.clientWidth - EDGE / 2, r.right + PAD) - x,
      h: Math.min(root.clientHeight - EDGE / 2, r.bottom + PAD) - y,
    };
  }

  // 설명 카드 자리: 밝힌 곳의 아래·위·오른쪽·왼쪽 중 가장 넉넉한 쪽. 어디에도 안 들어가면 화면 아래(또는 위)에 붙인다
  function placePop(h) {
    const pw = pop.offsetWidth;
    const ph = pop.offsetHeight;
    // 화면 크기는 안내 막 자체의 크기로 잰다 (스크롤바 자리를 뺀, 실제로 보이는 영역)
    const vw = root.clientWidth;
    const vh = root.clientHeight;
    let side = "center";
    let left = (vw - pw) / 2;
    let top = (vh - ph) / 2;
    if (h) {
      const slack = {
        bottom: vh - (h.y + h.h) - ph - GAP - EDGE,
        top: h.y - ph - GAP - EDGE,
        right: vw - (h.x + h.w) - pw - GAP - EDGE,
        left: h.x - pw - GAP - EDGE,
      };
      side = Object.keys(slack).reduce((a, b) => (slack[b] > slack[a] ? b : a));
      if (slack[side] < 0) side = "pin";
      const cx = h.x + h.w / 2;
      const cy = h.y + h.h / 2;
      if (side === "bottom" || side === "top") {
        left = clamp(cx - pw / 2, EDGE, vw - pw - EDGE);
        top = side === "bottom" ? h.y + h.h + GAP : h.y - ph - GAP;
        pop.style.setProperty("--arrow", `${clamp(cx - left, 24, pw - 24)}px`);
      } else if (side === "right" || side === "left") {
        top = clamp(cy - ph / 2, EDGE, vh - ph - EDGE);
        left = side === "right" ? h.x + h.w + GAP : h.x - pw - GAP;
        pop.style.setProperty("--arrow", `${clamp(cy - top, 24, ph - 24)}px`);
      } else {
        // 밝힌 곳이 화면 위쪽이면 카드는 아래에, 아래쪽이면 위에
        left = (vw - pw) / 2;
        top = cy < vh / 2 ? vh - ph - EDGE : EDGE;
      }
    }
    pop.dataset.side = side;
    pop.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
  }

  // 매 프레임: 밝힌 자리가 가리키는 곳을 따라가게 한다 (데이터가 늦게 그려져 자리가 바뀌어도 맞는다)
  function frame() {
    if (!running) return;
    const to = targetEl ? holeOf(targetEl) : null;
    if (!to) hole = null;
    else if (!hole || reduce) hole = to;
    else
      for (const k of ["x", "y", "w", "h"])
        hole[k] = Math.abs(to[k] - hole[k]) < 0.5 ? to[k] : hole[k] + (to[k] - hole[k]) * 0.22;
    if (hole) {
      const { x, y, w, h } = hole;
      const r = Math.min(16, w / 2, h / 2);
      // 화면 전체에서 둥근 네모 하나를 뺀 모양 (evenodd)
      dim.style.clipPath = `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z")`;
      ring.style.translate = `${x}px ${y}px`;
      ring.style.width = `${w}px`;
      ring.style.height = `${h}px`;
      ring.style.borderRadius = `${r}px`;
    } else dim.style.clipPath = "none";
    ring.classList.toggle("on", !!hole);
    placePop(to);
    requestAnimationFrame(frame);
  }

  function show(i) {
    index = i;
    const step = STEPS[i];
    const shown = STEPS.map((_, n) => n).filter(usable);
    const pos = shown.indexOf(i);
    targetEl = elOf(step);
    if (targetEl) {
      // 화면 밖이면 가운데로 데려온다 (왼쪽 사이드바처럼 고정된 곳은 그대로)
      const r = targetEl.getBoundingClientRect();
      if (r.top < 72 || r.bottom > innerHeight - 72)
        targetEl.scrollIntoView({
          block: r.height > innerHeight * 0.7 ? "start" : "center",
          behavior: "instant",
        });
    }
    const last = pos === shown.length - 1;
    root.querySelector("#tour-count").textContent = `${pos + 1} / ${shown.length}`;
    root.querySelector("#tour-title").textContent = step.title;
    root.querySelector("#tour-body").textContent = step.body;
    root.querySelector("#tour-dots").innerHTML = shown
      .map((_, n) => `<i class="${n < pos ? "done" : n === pos ? "now" : ""}"></i>`)
      .join("");
    root.querySelector("#tour-prev").hidden = pos === 0;
    root.querySelector("#tour-skip").hidden = last;
    const next = root.querySelector("#tour-next");
    next.querySelector("span").textContent = step.next || "확인";
    next.querySelector("svg").style.display = step.next ? "none" : "";
    pop.classList.toggle("hello", !step.target);
    // 카드가 다시 떠오르게
    pop.classList.remove("in");
    void pop.offsetWidth;
    pop.classList.add("in");
    next.focus({ preventScroll: true });
  }

  function go(dir) {
    let i = index + dir;
    while (STEPS[i] && !usable(i)) i += dir;
    if (!STEPS[i]) return dir > 0 ? finish() : undefined;
    show(i);
  }

  function onKey(e) {
    if (e.key === "Escape") finish();
    else if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "Tab") {
      // 초점이 안내 카드 밖으로 나가지 않게
      const items = [...pop.querySelectorAll("button:not([hidden])")];
      const at = items.indexOf(document.activeElement);
      items[(at + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }

  function start() {
    if (running) return;
    if (!root) build();
    lastFocus = document.activeElement;
    running = true;
    hole = null;
    document.documentElement.classList.add("tour-on");
    document.addEventListener("keydown", onKey, true);
    show(0);
    requestAnimationFrame(() => {
      root.classList.add("in");
      frame();
    });
  }

  function finish() {
    running = false;
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* 저장을 막아 둔 브라우저는 다음에도 안내가 뜰 수 있다 */
    }
    document.removeEventListener("keydown", onKey, true);
    document.documentElement.classList.remove("tour-on");
    root.classList.remove("in");
    setTimeout(() => {
      if (!running) (root.remove(), (root = null));
    }, 260);
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
    lastFocus?.focus?.({ preventScroll: true });
  }

  const forced = new URLSearchParams(location.search).has("tour");
  let seen = true;
  try {
    seen = !!localStorage.getItem(KEY);
  } catch {
    /* localStorage를 못 쓰면 매번 띄우지 않게 본 것으로 친다 */
  }
  if (forced) history.replaceState(null, "", location.pathname);
  // 대시보드 숫자·카드가 그려질 시간을 조금 준 뒤 시작
  if (forced || !seen) setTimeout(start, 700);
})();
