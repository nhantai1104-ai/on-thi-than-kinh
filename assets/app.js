/* Ứng dụng ôn thi Thần kinh – không cần thư viện, chạy được khi mở file trực tiếp hoặc trên GitHub Pages. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const app = $("#app");
  const IDX = window.LESSONS_INDEX || [];
  const DATA = window.LESSON_DATA;
  const pad = (n) => String(n).padStart(2, "0");
  const idOf = (so) => "bai-" + pad(so);

  /* ---------- lưu tiến độ (chỉ trên máy này) ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem("tk:" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("tk:" + k, JSON.stringify(v)); } catch {} }
  };

  /* ---------- định dạng chữ ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (s) => esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/==(.+?)==/g, "<mark>$1</mark>")
    .replace(/\[GT\]/g, '<span class="b-gt" title="Bổ sung từ giáo trình">GT</span>')
    .replace(/\[BG\]/g, '<span class="b-bg" title="Ghi chú viết tay trong bài giảng">BG</span>')
    .replace(/\[!\]/g, '<span class="b-w" title="Slide/bài giảng khác giải phẫu chuẩn – cần lưu ý">!</span>');
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- tải các file bài ---------- */
  function loadAll() {
    const files = IDX.filter((x) => x.file);
    return Promise.all(files.map((x) => new Promise((ok) => {
      const s = document.createElement("script");
      s.src = "data/" + x.file;
      s.onload = ok; s.onerror = () => { console.warn("Không tải được", x.file); ok(); };
      document.body.appendChild(s);
    })));
  }

  /* ---------- khối nội dung ---------- */
  const liItem = (it) => typeof it === "string"
    ? `<li>${fmt(it)}</li>`
    : `<li>${it.x ? fmt(it.x) : ""}${it.sub ? `<ul>${it.sub.map(liItem).join("")}</ul>` : ""}</li>`;

  const R = {
    list: (b) => `<ul class="ul">${b.items.map(liItem).join("")}</ul>`,
    flow: (b) => `<div class="flow">${b.steps.map((s, i) =>
      `${i ? '<div class="arrow" aria-hidden="true">▼</div>' : ""}<div class="step"><span class="no">${i + 1}</span><div class="sh">${fmt(s.h)}</div>${s.d ? `<ul>${s.d.map((d) => `<li>${fmt(d)}</li>`).join("")}</ul>` : ""}</div>`).join("")}</div>${b.note ? `<p class="fnote">${fmt(b.note)}</p>` : ""}`,
    tree: (b) => `<div class="tree"><span class="root">${fmt(b.root)}</span><div class="kids">${b.kids.map((k) =>
      `<div class="kid"><h4>${fmt(k.h)}</h4><ul>${k.d.map((d) => `<li>${fmt(d)}</li>`).join("")}</ul></div>`).join("")}</div></div>`,
    table: (b) => {
      const head = `<thead><tr>${b.head.map((h) => `<th>${fmt(h)}</th>`).join("")}</tr></thead>`;
      const body = `<tbody>${b.rows.map((r) => `<tr>${r.map((c, i) => `<td data-l="${esc(b.head[i] || "")}">${fmt(c)}</td>`).join("")}</tr>`).join("")}</tbody>`;
      return `<div class="scroll"><table class="${b.head.length > 3 ? "stack" : ""}">${head}${body}</table></div>`;
    },
    timeline: (b) => `<div class="tl">${b.items.map((x) => `<div><b class="k">${esc(x.k)}</b><span>${fmt(x.v)}</span></div>`).join("")}</div>`,
    note: (b) => `<div class="note ${b.kind || ""}">${fmt(b.text)}</div>`
  };
  const block = (b) => `<div class="blk">${b.title ? `<h3>${fmt(b.title)}</h3>` : ""}${(R[b.t] || (() => ""))(b)}</div>`;

  /* ---------- trang chủ ---------- */
  const EX = window.EXAM;
  const nq = (x) => (x.hieu || 0) + (x.vd || 0);
  const wpill = (x) => x.hieu == null ? '<span class="pill">Đã soạn</span>'
    : `<span class="pill ${nq(x) > 1 ? "hot" : ""}" title="${x.hieu} hiểu + ${x.vd} vận dụng">${nq(x)} câu thi</span>`;
  const weightLine = (L) => { const x = IDX.find((i) => i.so === L.so); return x && x.hieu != null
    ? ` · Đề thi: <b>${nq(x)} câu</b> (${x.hieu} hiểu + ${x.vd} vận dụng)${x.gt && x.gt !== x.so ? ` · Giáo trình: Bài ${x.gt}` : ""}` : ""; };
  function home() {
    const ready = IDX.filter((x) => DATA[idOf(x.so)]);
    const totalQ = ready.reduce((n, x) => n + DATA[idOf(x.so)].tn.length, 0);
    $("#topStat").textContent = `${ready.length}/${IDX.length} bài đã soạn`;
    app.innerHTML = `
      <section class="hero">
        <h1>Ôn thi Thần kinh</h1>
        <p>Mỗi bài: kiến thức gộp slide + ghi chú bài giảng, sơ đồ, tóm tắt 80:20, flashcard và trắc nghiệm ca lâm sàng.</p>
        ${EX ? `<p class="exam">Đề cuối kỳ: <b>${EX.tong} câu</b> · ${EX.hieu} hiểu + ${EX.vd} vận dụng · ${esc(EX.diem)}. Bài có nhãn <b>2 câu</b> nên ôn kỹ trước.</p>` : ""}
        <div class="hero-row">
          ${ready[0] ? `<a class="btn pri" href="#${idOf(ready[0].so)}">Học bài ${ready[0].so}</a>` : ""}
          ${totalQ ? `<a class="btn" href="#tron">Trộn ${totalQ} câu hỏi</a>` : ""}
        </div>
      </section>
      <ul class="list">${[...ready, null, ...IDX.filter((x) => !DATA[idOf(x.so)])].map((x) => {
        if (x === null) return `<li class="grp">Chưa soạn – gửi slide để thêm</li>`;
        const L = DATA[idOf(x.so)];
        if (!L) return `<li class="les off"><span class="n">${x.so}</span><span><span class="t">${esc(x.ten)}</span><br><span class="s">Chờ slide${x.gt && x.gt !== x.so ? ` · GT bài ${x.gt}` : ""}</span></span>${wpill(x)}</li>`;
        const known = store.get("the:" + L.id, []).length;
        const best = store.get("best:" + L.id, null);
        const pct = Math.round((known / L.the.length) * 100);
        return `<li><a class="les on" href="#${L.id}"><span class="n">${x.so}</span><span><span class="t">${esc(L.ten)}</span><br><span class="s">${L.the.length} thẻ · ${L.tn.length} câu${best != null ? ` · cao nhất ${best}/${L.tn.length}` : ""}</span><span class="bar" title="Thẻ đã nhớ"><i style="width:${pct}%"></i></span></span>${wpill(x)}</a></li>`;
      }).join("")}</ul>`;
  }

  /* ---------- trang bài ---------- */
  const TABS = [["", "Bài học"], ["8020", "80:20"], ["the", "Flashcard"], ["tn", "Trắc nghiệm"]];
  function lesson(L, tab) {
    $("#topStat").textContent = `Bài ${L.so}`;
    app.innerHTML = `
      <div class="lh"><a class="back" href="#">← Tất cả bài</a><h1>Bài ${L.so}. ${esc(L.ten)}</h1><p class="src">${esc(L.nguon || "")}${weightLine(L)}</p></div>
      <nav class="tabs" aria-label="Phần của bài">${TABS.map(([k, t]) =>
        `<a class="tab" href="#${L.id}${k ? "-" + k : ""}" ${k === tab ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
      <div id="pane"></div>`;
    const pane = $("#pane");
    if (tab === "") learn(L, pane);
    else if (tab === "8020") pareto(L, pane);
    else if (tab === "the") cards(L, pane);
    else quiz(L.tn.map((q) => ({ ...q, from: L.id })), pane, "best:" + L.id);
  }

  function learn(L, pane) {
    pane.innerHTML = `
      <div class="chips">${L.phan.map((p, i) => `<a class="chip" href="#" data-go="s${i}">${esc(p.h)}</a>`).join("")}</div>
      ${L.mucTieu ? `<div class="goals"><h3>Mục tiêu</h3><ol>${L.mucTieu.map((m) => `<li>${fmt(m)}</li>`).join("")}</ol></div>` : ""}
      ${L.phan.map((p, i) => `<section class="sec" id="s${i}"><h2>${fmt(p.h)}</h2>${p.blocks.map(block).join("")}</section>`).join("")}`;
    pane.querySelectorAll("[data-go]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault(); document.getElementById(a.dataset.go).scrollIntoView({ behavior: "smooth" });
    }));
  }

  function pareto(L, pane) {
    pane.innerHTML = `<p class="lead">20% kiến thức “ăn” 80% điểm của bài. Thuộc hết các ô dưới đây trước, rồi mới quay lại phần chi tiết.</p>
      <div class="k8">${L.tam2.map((k, i) => `<article><h3><i>${i + 1}</i>${fmt(k.h)}</h3><ul>${k.d.map((d) => `<li>${fmt(d)}</li>`).join("")}</ul></article>`).join("")}</div>`;
  }

  /* ---------- flashcard ---------- */
  function cards(L, pane) {
    const key = "the:" + L.id;
    let known = new Set(store.get(key, []));
    let mode = "all", order = L.the.map((_, i) => i), pos = 0, back = false;
    const list = () => order.filter((i) => mode === "all" || !known.has(i));
    function draw() {
      const ls = list();
      if (pos >= ls.length) pos = Math.max(0, ls.length - 1);
      const i = ls[pos];
      pane.innerHTML = `
        <div class="fc-top">
          <div class="seg" role="group" aria-label="Lọc thẻ">
            <button data-m="all" aria-pressed="${mode === "all"}">Tất cả (${L.the.length})</button>
            <button data-m="left" aria-pressed="${mode === "left"}">Chưa nhớ (${L.the.length - known.size})</button>
          </div>
          <button class="btn" id="shuf">Trộn thẻ</button>
        </div>
        ${i == null ? `<p class="empty">Bạn đã nhớ hết các thẻ. Chọn “Tất cả” để ôn lại.</p>` : `
        <div class="card ${back ? "back" : ""}" id="card" role="button" tabindex="0" aria-label="Lật thẻ">
          <span class="side">${back ? "ĐÁP ÁN" : "CÂU HỎI"} · ${pos + 1}/${ls.length}${known.has(i) ? " · đã nhớ" : ""}</span>
          <div class="txt">${fmt(back ? L.the[i].a : L.the[i].q)}</div>
          <span class="hint">${back ? "Chạm để xem lại câu hỏi" : "Chạm để lật thẻ"}</span>
        </div>
        <div class="fc-nav"><button class="btn" id="prev">← Trước</button><button class="btn pri" id="flip">Lật</button><button class="btn" id="next">Sau →</button></div>
        <div class="fc-mark"><button class="btn no" id="nok">Chưa nhớ</button><button class="btn ok" id="ok">Nhớ rồi ✓</button></div>`}`;
      pane.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => { mode = b.dataset.m; pos = 0; back = false; draw(); });
      $("#shuf", pane).onclick = () => { order = shuffle(order); pos = 0; back = false; draw(); };
      if (i == null) return;
      const flip = () => { back = !back; draw(); };
      $("#card", pane).onclick = flip;
      $("#card", pane).onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } };
      $("#flip", pane).onclick = flip;
      $("#prev", pane).onclick = () => { pos = (pos - 1 + ls.length) % ls.length; back = false; draw(); };
      $("#next", pane).onclick = () => { pos = (pos + 1) % ls.length; back = false; draw(); };
      $("#ok", pane).onclick = () => { known.add(i); store.set(key, [...known]); if (mode === "all") pos++; back = false; if (pos >= list().length) pos = 0; draw(); };
      $("#nok", pane).onclick = () => { known.delete(i); store.set(key, [...known]); pos++; back = false; if (pos >= list().length) pos = 0; draw(); };
    }
    draw();
  }

  /* ---------- trắc nghiệm ---------- */
  function quiz(all, pane, bestKey) {
    let qs, cur, picks;
    function start(set) {
      qs = shuffle(set).map((q) => {
        const idx = shuffle([0, 1, 2, 3].slice(0, q.o.length));
        return { ...q, idx };
      });
      cur = 0; picks = [];
      draw();
    }
    function draw() {
      if (cur >= qs.length) return result();
      const q = qs[cur], p = picks[cur];
      const done = p != null;
      pane.innerHTML = `
        <div class="qz-top"><span>Câu ${cur + 1}/${qs.length}${q.from && !bestKey ? ` · Bài ${parseInt(q.from.slice(4), 10)}` : ""}</span><span>Đúng ${picks.filter((x, i) => x != null && qs[i].idx[x] === qs[i].a).length}</span></div>
        <div class="case"><b>Ca lâm sàng.</b> ${fmt(q.c)}</div>
        <div class="qq">${fmt(q.q)}</div>
        <div class="opts">${q.idx.map((oi, k) => {
          let cls = "";
          if (done) { if (oi === q.a) cls = "right"; else if (k === p) cls = "wrong"; }
          return `<button class="opt ${cls}" data-k="${k}" ${done ? "disabled" : ""}><span class="l">${"ABCD"[k]}</span><span>${fmt(q.o[oi])}</span></button>`;
        }).join("")}</div>
        ${done ? `<div class="why"><span class="v ${q.idx[p] === q.a ? "ok" : "no"}">${q.idx[p] === q.a ? "Chính xác." : "Chưa đúng."}</span>${fmt(q.g)}</div>` : ""}
        <div class="qz-nav"><button class="btn" id="qb" ${cur ? "" : "disabled"}>← Câu trước</button>${done ? `<button class="btn pri" id="qn">${cur + 1 < qs.length ? "Câu tiếp →" : "Xem kết quả"}</button>` : ""}</div>`;
      pane.querySelectorAll(".opt").forEach((b) => b.onclick = () => { picks[cur] = +b.dataset.k; draw(); });
      $("#qb", pane).onclick = () => { cur--; draw(); };
      if (done) $("#qn", pane).onclick = () => { cur++; draw(); window.scrollTo({ top: pane.offsetTop - 70 }); };
    }
    function result() {
      const ok = qs.filter((q, i) => q.idx[picks[i]] === q.a).length;
      const wrong = qs.filter((q, i) => q.idx[picks[i]] !== q.a);
      if (bestKey && qs.length === all.length) store.set(bestKey, Math.max(ok, store.get(bestKey, 0)));
      pane.innerHTML = `
        <div class="score">${ok}/${qs.length}</div>
        <p>${ok === qs.length ? "Làm đúng hết. Chuyển sang bài khác hoặc trộn câu hỏi để ôn." : `Có ${wrong.length} câu sai, xem lại bên dưới.`}</p>
        <div class="hero-row">${wrong.length ? `<button class="btn pri" id="rw">Làm lại ${wrong.length} câu sai</button>` : ""}<button class="btn" id="ra">Làm lại tất cả</button></div>
        ${wrong.map((q) => { const i = qs.indexOf(q); return `<div class="rev"><div class="qq">${fmt(q.q)}</div><p class="yours">Bạn chọn: ${fmt(q.o[q.idx[picks[i]]])}</p><p class="ans">Đáp án: ${fmt(q.o[q.a])}</p><p>${fmt(q.g)}</p></div>`; }).join("")}`;
      if (wrong.length) $("#rw", pane).onclick = () => start(wrong.map(({ idx, ...q }) => q));
      $("#ra", pane).onclick = () => start(all);
    }
    if (!all.length) { pane.innerHTML = `<p class="empty">Chưa có câu hỏi.</p>`; return; }
    start(all);
  }

  /* ---------- trộn tất cả bài ---------- */
  function mixed() {
    $("#topStat").textContent = "Trộn câu hỏi";
    const all = Object.values(DATA).flatMap((L) => L.tn.map((q) => ({ ...q, from: L.id })));
    app.innerHTML = `<div class="lh"><a class="back" href="#">← Tất cả bài</a><h1>Trộn câu hỏi</h1><p class="src">${all.length} câu từ ${Object.keys(DATA).length} bài đã soạn, thứ tự và đáp án được trộn mỗi lần.</p></div><div id="pane"></div>`;
    quiz(all, $("#pane"), null);
  }

  /* ---------- điều hướng ---------- */
  function route() {
    const h = location.hash.slice(1);
    if (h === "tron") return mixed();
    const m = h.match(/^(bai-\d+)(?:-(8020|the|tn))?$/);
    if (m && DATA[m[1]]) { lesson(DATA[m[1]], m[2] || ""); window.scrollTo(0, 0); return; }
    home();
  }
  window.addEventListener("hashchange", route);
  loadAll().then(route);
}
