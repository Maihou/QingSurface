"use strict";
const $ = (s) => document.querySelector(s),
  dialog = $("dialog"),
  content = $("#content");
const icons = {
  plus: "M12 4v16M4 12h16",
  close: "M5 5l14 14M5 19L19 5",
  more: "M4 12h1m7 0h1m6 0h1",
  up: "M5 15l7-7 7 7",
  down: "M5 9l7 7 7-7",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6",
  camera: "M3 6h5l2-3h4l2 3h5v14H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  sort: "M3 5h13M3 12h18M3 19h9",
  pin: "M9 3h10l-2 3v6l3 4H5l3-4V6zM12 16v6",
  folder: "M2 5h8l2 2h10v13H2zM2 10h20",
  book: "M4 3h16v18H4zM8 3v18M12 8h5",
  settings: "M3 6h5m4 0h9M3 17h10m4 0h4M8 4h4v4H8zM13 15h4v4h-4z",
  clear: "M3 4h18v13H3zM8 21h8m-4-4v4",
  edit: "M4 16L17 3l4 4L8 20l-5 1z",
  back: "M9 4l-7 7 7 7M2 11h12q7 0 7 8",
  ellipse: "M22 12a10 7 0 1 1-20 0 10 7 0 1 1 20 0",
  rect: "M3 5h18v14H3z",
  arrow: "M4 20L20 4M10 4h10v10",
};
const esc = (x) =>
  String(x).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const svg = (n) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  icons[n] +
  '"/></svg>';
const tool = (id, name, icon, cls = "") =>
  `<button class="tool ${cls}" title="${name}" aria-label="${name}" data-do="${id}">${svg(icon)}</button>`;
const button = (id, name, cls = "") =>
  `<button data-do="${id}" class="${cls}">${esc(name)}</button>`;
const entry = (id, name, type = "", meta = "") =>
  `<button class="entry" data-do="${id}">${type ? "<i>" + esc(type) + "</i>" : ""}<span>${esc(name)}</span><small class="push">${esc(meta)}</small></button>`;
const actions = (...items) =>
  '<div class="actions">' + items.join("") + "</div>";
const more = (id) => tool(id, "更多操作", "more");
let timer;
function toast(s) {
  clearTimeout(timer);
  $("#toast").textContent = s;
  timer = setTimeout(() => ($("#toast").textContent = ""), 2900);
}
function openPanel(title, body, back = "", wide = false) {
  $("#title").innerHTML =
    (back ? tool(back, "返回", "left") : "") +
    esc(title) +
    tool("close", "关闭", "close", "push");
  dialog.classList.toggle("wide", wide);
  content.innerHTML = body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  content
    .querySelector("input:not([type=range]):not([type=color]),textarea")
    ?.focus();
}
const now = new Date(),
  key = (d) =>
    [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
const offset = (d, n) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
let anchor = offset(now, -((now.getDay() + 6) % 7)),
  day = key(now),
  weeks = 3,
  tab = 2,
  page = 0,
  wall = 0;
const notes = [
  [
    "会议要点",
    "核对最新文件，整理会议要点。\n会前确认时间和参会人员。\n\n会后同步记录。",
  ],
  ["待核对", "对照参考资料，确认资料来源。"],
];
const files = [
  { name: "图片素材", type: "文件夹", text: "山景壁纸.jpg", folder: true },
  {
    name: "参考资料",
    type: "文件夹",
    text: "资料索引.pdf、会议记录.txt",
    folder: true,
  },
  {
    name: "会议提纲.docx",
    type: "DOC",
    text: "确认安排 → 同步进度 → 讨论计划",
  },
  {
    name: "演示文稿.pptx",
    type: "PPT",
    text: "项目进度 · 项目资料\n第一部分 本周进度",
  },
  {
    name: "资料索引.pdf",
    type: "PDF",
    text: "文件一 · 计划\n文件二 · 进度",
  },
  { name: "会议记录.txt", type: "TXT", text: "下周例会时间待定。" },
  {
    name: "参考资料.pdf",
    type: "PDF",
    text: "项目说明与参考清单",
  },
  {
    name: "会议安排：进度、计划、讨论",
    type: "文字",
    text: "会议安排：进度、计划、讨论",
  },
];
let grid = [0, 1],
  loose = [3, 2, 4],
  recent = [[7], [], [4, 5, 6]],
  sets = [];
const events = [
  { date: key(now), time: "14:00", name: "项目会议" },
  { date: key(offset(now, 2)), time: "10:00", name: "例会" },
  { date: key(offset(now, 4)), time: "16:00", name: "进度回顾" },
];
let group = null,
  restored = false,
  appearance = false,
  cleared = false,
  returned = false,
  compact = false;
let touring = true,
  journeyId = null,
  completed = false;
function calendar() {
  const date = new Date(day + "T12:00:00");
  const name = date.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  let html =
    `<div class="bar"><b>${name}</b><span class="push period">${weeks} 周</span><span class="push"></span>` +
    tool("agenda", "摊开日程", "pin", "pin") +
    tool("searchEvents", "搜索日程", "search", "searchDay") +
    tool("addEvent", "新建日程", "plus") +
    tool("prev", "上一页", "left") +
    button("today", "今天") +
    tool("next", "下一页", "right") +
    more("calMenu") +
    "</div>";
  html +=
    '<div class="days" style="--weeks:' +
    weeks +
    '">' +
    [..."一二三四五六日"].map((w) => "<span>星期" + w + "</span>").join("");
  for (let i = 0; i < weeks * 7; i++) {
    const d = offset(anchor, i),
      k = key(d),
      items = events.filter((e) => e.date === k);
    html += `<button data-do="day:${k}" class="${k === day ? "selected" : ""}" aria-label="${k} ${esc(items.map((e) => e.name).join(" "))}"><span class="date">${d.getDate() === 1 ? d.getMonth() + 1 + "月" : ""}${d.getDate()}${"<small>" + lunar(d) + "</small>"}</span>${items.map((e) => '<em title="' + esc(e.time + " " + e.name) + '">' + esc(e.name) + "</em>").join("")}</button>`;
  }
  $("#calendar").innerHTML = html + "</div>";
  updateRoute();
}
function focusDate(k) {
  day = k;
  const d = new Date(k + "T12:00:00");
  anchor = offset(d, -((d.getDay() + 6) % 7) - (weeks > 2 ? 7 : 0));
  calendar();
}
const tile = (i) => {
  let f = files[i];
  return `<button draggable="true" class="tile" data-do="file:${i}" title="${esc(f.name)}"><i class="${f.folder ? "folder" : ""}" data-type="${esc({ DOC: "W", PPT: "P", PDF: "A", TXT: "T" }[f.type] || "Q")}" style="--color:${f.type === "DOC" ? "#315ecc" : "#d54b29"}"></i><span>${esc(f.name.replace(/\.[a-z]+$/i, ""))}</span></button>`;
};
function renderGrid() {
  const folded = $("#files").classList.contains("folded");
  $("#files").innerHTML =
    '<div class="bar">' +
    tool("fold", folded ? "展开格子" : "折叠格子", folded ? "down" : "up") +
    '<b class="center">项目资料　' +
    grid.length +
    "</b>" +
    tool("sort", "排序", "sort", "push") +
    more("fileMenu") +
    '</div><div class="tiles">' +
    grid.map(tile).join("") +
    "</div>";
  $("#loose").innerHTML = loose.map(tile).join("");
  updateRoute();
}
function notebook() {
  $("#notes").innerHTML =
    '<div class="bar"><b class="center">随手记</b>' +
    tool("pinNote", "摊开当前页", "pin", "push") +
    tool("addNote", "新建页签", "plus") +
    more("noteMenu") +
    '</div><div class="tabs">' +
    notes
      .map(([n], i) => button("note:" + i, n, i === page ? "on" : ""))
      .join("") +
    '</div><textarea aria-label="随手记内容">' +
    esc(notes[page][1]) +
    "</textarea>";
  $("#notes .tabs").insertAdjacentHTML(
    "beforeend",
    tool("addNote", "新增页签", "plus"),
  );
  $("#notes textarea").oninput = (e) => (notes[page][1] = e.target.value);
}
function historyPanel() {
  $("#recent").innerHTML =
    '<div class="bar"><div class="tabs">' +
    ["剪贴板", "截图", "下载"]
      .map((n, i) => button("tab:" + i, n, i === tab ? "on" : ""))
      .join("") +
    "</div>" +
    tool("capture", "立即截图", "camera", "push") +
    tool("collect", "收集资料", "folder") +
    more("recentMenu") +
    '</div><div class="list">' +
    (recent[tab]
      .map((i) => entry("file:" + i, files[i].name, files[i].type))
      .join("") || button("capture", "立即截图")) +
    "</div>";
}
function fileView(i) {
  const f = files[i];
  if (i === 3 && !collecting) {
    toast("演示文稿正在演示它自己。");
    return;
  }
  if (f.set != null) return loadSet(f.set);
  openPanel(
    f.name,
    (i === 3
      ? '<canvas width="1200" height="650" aria-label="演示文稿第三页"></canvas>' +
        button("capture", "截图标注")
      : f.image
        ? '<img class="preview" src="' + f.image + '" alt="截图">'
        : f.folder
          ? i === 0
            ? '<img class="preview" src="assets/Ridge0.jpg" alt="图片素材">'
            : entry("file:4", files[4].name) + entry("file:5", files[5].name)
          : '<p style="white-space:pre-wrap">' + esc(f.text) + "</p>") +
      actions(
        button(
          grid.includes(i) ? "out:" + i : "into:" + i,
          grid.includes(i) ? "放回桌面" : "移入项目资料",
        ),
        button("pick:" + i, collecting ? "复制到收集" : "收集资料", "primary"),
      ),
  );
  if (i === 3) drawSlide($("canvas").getContext("2d"));
}
function agenda() {
  openPanel(
    day,
    events
      .map((e, i) =>
        e.date === day
          ? entry("event:" + i, e.name, e.time, e.set != null ? "资料集" : "")
          : "",
      )
      .join("") + actions(button("addEvent", "新建日程", "primary")),
  );
}
let linking = null;
function editor(i) {
  let e = events[i] || { name: "", date: day, time: "14:00" };
  openPanel(
    "日程",
    `<input id="eventName" placeholder="日程标题" aria-label="日程标题" value="${esc(e.name)}"><div class="row"><input aria-label="日期" id="date" type="date" value="${e.date}"><input aria-label="开始时间" id="time" type="time" value="${e.time}"></div>` +
      (e.set != null
        ? (e.attachments ?? [e.set])
            .map((n) =>
              entry("attachment:" + n, sets[n].name, "附件", "打开资料集 ↗"),
            )
            .join("")
        : "") +
      actions(button("saveEvent:" + i, "保存", "primary")),
    "agenda",
  );
}
function saveEvent(i) {
  const name = $("#eventName").value.trim(),
    date = $("#date").value,
    time = $("#time").value;
  if (!name || !date || !time)
    return ($("#eventName").placeholder = "请填写完整日程");
  if (i < 0) i = events.length;
  events[i] = { ...events[i], name, date, time };
  if (linking != null) return link(i);
  focusDate(date);
  dialog.close();
  toast("日程已保存");
}
function search(mode) {
  const rows = [];
  if (mode === "library")
    sets.forEach((s, i) =>
      rows.push(["set:" + i, s.name, "资料集", s.items.length + " 项"]),
    );
  else {
    if (mode !== "searchEvents") {
      files.forEach((f, i) =>
        rows.push([
          "file:" + i,
          f.name,
          f.type,
          grid.includes(i) ? "项目资料" : "",
        ]),
      );
      notes.forEach(([n], i) => rows.push(["note:" + i, n, "随手记", ""]));
      sets.forEach((s, i) => rows.push(["set:" + i, s.name, "资料集", ""]));
    }
    events.forEach((e, i) => rows.push(["event:" + i, e.name, "日程", e.date]));
  }
  openPanel(
    { library: "资料集", searchEvents: "搜索日程", search: "搜索桌面" }[mode],
    '<input id="query" type="search" aria-label="搜索" placeholder="搜索"><div id="results"></div>' +
      (mode === "library"
        ? actions(button("collect", "开始收集", "primary"))
        : ""),
  );
  const input = $("#query");
  input.oninput = () =>
    ($("#results").innerHTML =
      rows
        .filter((r) => r[1].toLowerCase().includes(input.value.toLowerCase()))
        .map((r) => entry(...r))
        .join("") || "没有匹配的项目");
  input.onkeydown = (e) => {
    if (e.key === "Enter") $("#results button")?.click();
  };
  input.oninput();
}

let draft = null,
  collecting = false;
function start(target = false) {
  if (draft && !draft.dirty && draft.id >= 0 && !collecting) draft = null;
  if (!draft) {
    draft = { name: "项目资料", target, items: [], id: -1 };
    collecting = true;
  }
  tray();
}
function loadSet(id, fromEvent = false) {
  if (draft?.dirty && draft.id !== id) {
    openPanel(
      "关闭收集",
      "尚有未保存的资料。" +
        actions(
          button("collect", "返回收集"),
          button("discard:" + id, "放弃更改"),
        ),
    );
    return;
  }
  if (
    id === journeyId &&
    fromEvent &&
    events.some((e) => e.attachments?.includes(id))
  ) {
    completed = true;
    updateRoute();
  }
  draft = { ...sets[id], id, items: [...sets[id].items] };
  collecting = false;
  tray();
}
function sync() {
  draft.name = $("#topic")?.value.trim() || draft.name;
}
function capsule() {
  $("#capsule")?.remove();
  if (!draft) return;
  const bar = document.createElement("div");
  bar.id = "capsule";
  bar.className = "head";
  bar.innerHTML =
    button(
      "collect",
      (collecting ? "● 收集中" : "已暂停") +
        " · " +
        draft.items.length +
        "　展开",
    ) +
    button("pause", collecting ? "暂停" : "继续") +
    tool("end", "关闭收集", "close");
  $("#stage").append(bar);
}
function addItem(i) {
  if (!draft) start();
  if (!draft.items.includes(i)) {
    draft.items.push(i);
    draft.dirty = true;
  }
  tray();
}
function tray() {
  $("#capsule")?.remove();
  openPanel(
    (collecting
      ? "● 收集中"
      : draft.finished || draft.id >= 0
        ? "已整理"
        : "已暂停") +
      " · " +
      draft.items.length,
    '<input aria-label="专题名称" id="topic" value="' +
      esc(draft.name) +
      '">' +
      '<div class="row">' +
      button("min", "收起") +
      button("pause", collecting ? "暂停" : "继续收集") +
      button("text", "＋ 文字") +
      button("choose", "添加资料") +
      "</div>" +
      (draft.items
        .map(
          (id, i) =>
            '<div class="head">' +
            entry("detail:" + i, files[id].name, files[id].type) +
            (i ? tool("raise:" + i, "上移", "up") : "") +
            tool("remove:" + i, "移除", "close") +
            "</div>",
        )
        .join("") || entry("choose", "从桌面选择资料", "＋")) +
      (draft.finished || draft.id >= 0
        ? actions(
            button("export", "导出"),
            button("link", "关联日程"),
            button(
              "save",
              draft.id >= 0
                ? "保存更改"
                : draft.target
                  ? "存入格子"
                  : "保存资料集",
              "primary",
            ),
          )
        : actions(button("finish", "完成收集", "primary"))),
  );
  if (touring && draft.items.includes(3) && draft.items.includes(4)) {
    const area = document.createElement("div");
    area.className = "nextStep";
    area.innerHTML =
      completed && draft.id === journeyId
        ? "已从日程找回会议资料"
        : !draft.items.some((id) => files[id].image)
          ? button("markSlide", "标注会议图表 →")
          : !draft.items.some((id) => files[id].note)
            ? button("textNote", "加入随手记「" + notes[page][0] + "」 →")
            : draft.finished || draft.id >= 0
              ? button("link", "保存并关联日程 →")
              : "资料已齐，可以完成收集";
    content.prepend(area);
  }
  $("#topic").oninput = () => {
    draft.dirty = true;
    sync();
  };
}
dialog.addEventListener("close", () => {
  linking = null;
  if (draft && (collecting || draft.dirty || draft.id < 0)) capsule();
  else draft = null;
  updateRoute();
});
function save() {
  sync();
  if (!draft.items.length) {
    choose();
    return false;
  }
  if (draft.id < 0) {
    draft.id = sets.length;
    if (draft.target) {
      grid.push(files.length);
      files.push({ name: draft.name, type: "资料集", set: draft.id });
      renderGrid();
    }
  }
  if (draft.items.includes(3) && draft.items.includes(4)) {
    if (journeyId !== draft.id) completed = false;
    journeyId = draft.id;
  }
  sets[draft.id] = {
    name: draft.name,
    items: [...draft.items],
    target: draft.target,
  };
  const f = files.find((f) => f.set === draft.id);
  if (f) {
    f.name = draft.name;
    renderGrid();
  }
  draft.dirty = false;
  collecting = false;
  return true;
}
function choose() {
  sync();
  openPanel(
    "添加资料",
    files
      .map((f, i) =>
        !f.folder && f.set == null
          ? entry(
              "pick:" + i,
              f.name,
              f.type,
              draft.items.includes(i) ? "已添加" : "＋",
            )
          : "",
      )
      .join("") + actions(button("collect", "完成", "primary")),
    "collect",
  );
}
function link(i) {
  const e = events[i];
  e.attachments = [
    ...new Set(
      [...(e.attachments ?? [e.set]), linking].filter((n) => n != null),
    ),
  ];
  e.set = linking;
  focusDate(e.date);
  linking = null;
  updateRoute();
  openPanel(
    "已关联日程",
    entry("event:" + i, e.name, e.date, "查看附件 ↗") +
      actions(button("close", "回到桌面")),
  );
}
function exportSet() {
  const data = draft.items.map((i) => files[i]),
    a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        "# " +
          draft.name +
          "\n\n" +
          data
            .map((f) =>
              f.image
                ? "![" + f.name + "](" + f.image + ")"
                : f.name + "\n" + (f.text || ""),
            )
            .join("\n\n"),
      ],
      { type: "text/markdown" },
    ),
  );
  a.download = draft.name + ".md";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function capture(project = false) {
  openPanel(
    project ? "圈出完成率最高的一组" : "截图标注",
    '<canvas width="1200" height="650" aria-label="在项目资料示例图上绘制标注"></canvas><div class="row">' +
      ["rect", "ellipse", "arrow", "edit"]
        .map((n, i) =>
          tool(
            "brush:" + n,
            ["矩形", "椭圆", "箭头", "画笔"][i],
            n,
            i === 0 ? "active" : "",
          ),
        )
        .join("") +
      '<input type="color" style="max-width:44px" aria-label="颜色" value="#ec5423">' +
      tool("undo", "撤销", "back") +
      button("saveShot", "完成", "primary") +
      "</div>",
    "",
    true,
  );
  const c = $("canvas"),
    ctx = c.getContext("2d"),
    stack = [];
  let mode = "rect",
    path = null;
  const point = (e) => {
    const r = c.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * c.width) / r.width,
      ((e.clientY - r.top) * c.height) / r.height,
    ];
  };
  function draw() {
    drawSlide(ctx);
    for (const [kind, color, pts] of stack) {
      const [x, y] = pts[0],
        [a, b] = pts.at(-1),
        w = a - x,
        h = b - y;
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      if (kind === "rect") ctx.rect(x, y, w, h);
      if (kind === "ellipse")
        ctx.ellipse(
          x + w / 2,
          y + h / 2,
          Math.abs(w / 2),
          Math.abs(h / 2),
          0,
          0,
          Math.PI * 2,
        );
      if (kind === "edit") pts.forEach((p) => ctx.lineTo(...p));
      if (kind === "arrow") {
        ctx.moveTo(x, y);
        ctx.lineTo(a, b);
        for (const d of [-0.5, 0.5]) {
          let r = Math.atan2(h, w) + d;
          ctx.moveTo(a, b);
          ctx.lineTo(a - 25 * Math.cos(r), b - 25 * Math.sin(r));
        }
      }
      ctx.stroke();
    }
  }
  draw();
  c.onpointerdown = (e) => {
    content.querySelector('[data-do="saveShot"]').textContent = "完成";
    c.setPointerCapture(e.pointerId);
    path = [point(e)];
    stack.push([mode, $("input[type=color]").value, path]);
  };
  c.onpointermove = (e) => {
    if (path) {
      path.push(point(e));
      draw();
    }
  };
  c.onlostpointercapture = () => (path = null);
  content.querySelectorAll("button").forEach(
    (b) =>
      (b.onclick = () => {
        const [action, arg] = b.dataset.do.split(":");
        if (arg) {
          mode = arg;
          content.querySelector(".active")?.classList.remove("active");
          b.classList.add("active");
        }
        if (action === "undo") {
          stack.pop();
          draw();
        }
        if (action === "saveShot") {
          if (project && !stack.some((s) => s[2].length > 1)) {
            b.textContent = "请先标注";
            return;
          }
          let i = files.length;
          files.push({
            name: "工作进度 · 标注 " + (recent[1].length + 1) + ".png",
            type: "图片",
            image: c.toDataURL(),
          });
          recent[1].unshift(i);
          tab = 1;
          historyPanel();
          if (project || collecting) addItem(i);
          else {
            dialog.close();
            toast("已保存到「截图」");
          }
        }
      }),
  );
}
function settings() {
  openPanel(
    "外观",
    '<b>壁纸</b><div class="row">' +
      [0, 1, 2]
        .map(
          (i) =>
            `<button class="swatch" aria-label="壁纸 ${i + 1}" data-do="wall:${i}" style="background-image:url(assets/Ridge${i}.jpg)"></button>`,
        )
        .join("") +
      '</div><b>格子</b><div class="row">' +
      ["墨绿", "深灰", "赤陶"].map((n, i) => button("tone:" + i, n)).join("") +
      '</div><label>不透明度<input type="range" min="20" max="100" value="' +
      Math.round(
        parseFloat(
          getComputedStyle(document.body).getPropertyValue("--opacity"),
        ) * 100,
      ) +
      '"></label>' +
      actions(button("reset", "恢复布局"), button("close", "完成", "primary")),
  );
  $("input[type=range]").oninput = (e) => {
    appearance = true;
    document.body.style.setProperty("--opacity", e.target.value / 100);
  };
}
function guide() {
  openPanel(
    "功能导览",
    entry("journey", "整理项目资料", "体验", "整理文件 → 收集 → 关联日程") +
      entry("library", "资料集", "查看", "搜索与追加") +
      entry("capture", "截图标注", "工具", "矩形、箭头和画笔") +
      entry("pinNote", "随手记", "编辑", "摊开当前页") +
      entry("search", "搜索桌面", "查找", "文件、日程和资料集") +
      entry("settings", "外观", "定制", "壁纸与格子") +
      '<p class="muted" style="white-space:normal">网页使用示例数据，刷新后重置。双击空白处可隐藏或恢复桌面。</p>',
  );
}
function menu(name, items) {
  openPanel(name, items.map(([id, label]) => entry(id, label)).join(""));
}
function moveFile(i, into) {
  grid = grid.filter((n) => n !== i);
  loose = loose.filter((n) => n !== i);
  (into ? grid : loose).push(i);
  if (into) $("#files").classList.remove("folded");
  renderGrid();
  dialog.close();
}
function clearDesk() {
  const hidden = $("main").classList.toggle("clear");
  $("#widgets").inert = hidden;
  $("#loose").inert = hidden;
  if (hidden) cleared = true;
  else if (cleared) returned = true;
  updateRoute();
  if (hidden) toast("双击空白处恢复桌面");
}
function dispatch(action) {
  const [op, arg] = action.split(":"),
    i = Number(arg);
  if (desktopAction(op, arg)) return;
  switch (op) {
    case "minTasks":
      compact = !compact;
      updateRoute();
      break;
    case "finish":
      collecting = false;
      draft.finished = true;
      tray();
      break;
    case "close":
      dialog.close();
      break;
    case "journey":
      compact = false;
      touring = true;
      dialog.close();
      updateRoute();
      break;
    case "free":
      touring = false;
      updateRoute();
      break;
    case "step":
      advance();
      break;
    case "guide":
      guide();
      break;
    case "start":
      menu("QingSurface", [
        ["fileMenu", "格子"],
        ["widgets", "桌面组件"],
        ["settings", "外观"],
        ["library", "资料集"],
        ["guide", "功能导览"],
      ]);
      break;
    case "widgets":
      menu(
        "桌面组件",
        [
          ["toggle:calendar", "日历"],
          ["toggle:notes", "随手记"],
          ["toggle:recent", "最近项目"],
        ].map(([a, n]) => [
          a,
          n + ($("#" + a.split(":")[1]).hidden ? " · 显示" : " · 隐藏"),
        ]),
      );
      break;
    case "toggle": {
      const el = $("#" + arg);
      el.hidden = !el.hidden;
      dialog.close();
      break;
    }
    case "settings":
      settings();
      break;
    case "wall":
      appearance = true;
      wall = i;
      document.body.style.setProperty(
        "--wall",
        "url(assets/Ridge" + wall + ".jpg)",
      );
      break;
    case "tone":
      appearance = true;
      document.body.style.setProperty(
        "--glass",
        ["20 48 51", "37 37 41", "94 48 36"][i],
      );
      break;
    case "reset":
      document.querySelectorAll("section").forEach((s) => {
        s.removeAttribute("style");
        delete s.dataset.x;
        delete s.dataset.y;
        s.hidden = false;
      });
      dialog.close();
      break;
    case "fold":
      $("#files").classList.toggle("folded");
      renderGrid();
      break;
    case "fileMenu":
      menu("项目资料", [
        ["sort", "排序"],
        ["target", "收集资料…"],
        ["settings", "外观"],
      ]);
      break;
    case "sort":
      menu("排序", [
        ["order:name", "名称"],
        ["order:type", "类型"],
      ]);
      break;
    case "order":
      grid.sort((a, b) => files[a][arg].localeCompare(files[b][arg], "zh"));
      renderGrid();
      dialog.close();
      break;

    case "file":
      fileView(i);
      break;
    case "out":
    case "into":
      moveFile(i, op === "into");
      break;
    case "note":
      page = i;
      notebook();
      dialog.close();
      $("#notes").hidden = false;
      $("#notes textarea").focus();
      break;
    case "addNote":
      openPanel(
        "新建页签",
        '<input placeholder="页签名称" maxlength="12">' +
          actions(button("newNote", "新建", "primary")),
      );
      break;
    case "newNote":
      notes.push([$("dialog input").value.trim() || "新页签", ""]);
      dispatch("note:" + (notes.length - 1));
      break;
    case "noteMenu":
      menu("随手记", [
        ["pinNote", "摊开当前页"],
        ["addNote", "新建页签"],
        ["textNote", "收集当前内容"],
      ]);
      break;
    case "pinNote":
      openPanel(
        notes[page][0],
        '<textarea rows="10" aria-label="编辑随手记">' +
          esc(notes[page][1]) +
          "</textarea>" +
          actions(button("close", "收回桌面", "primary")),
      );
      $("dialog textarea").oninput = (e) => {
        $("#notes textarea").value = notes[page][1] = e.target.value;
      };
      break;
    case "markSlide":
      sync();
      capture(true);
      break;
    case "textNote":
      files.push({
        note: true,
        type: "文字",
        name: notes[page][0],
        text: notes[page][1],
      });
      addItem(files.length - 1);
      break;
    case "tab":
      tab = i;
      historyPanel();
      break;
    case "recentMenu":
      menu("最近项目", [
        ["capture", "立即截图"],
        ["collect", "收集资料"],
        ["library", "资料集"],
      ]);
      break;
    case "capture":
      capture();
      break;
    case "today":
      focusDate(key(now));
      $("#calendar").hidden = false;
      $("#calendar").scrollIntoView({ block: "nearest" });
      break;
    case "prev":
    case "next":
      anchor = offset(anchor, (op === "prev" ? -1 : 1) * weeks * 7);
      day = key(anchor);
      calendar();
      break;
    case "day":
      day = arg;
      calendar();
      agenda();
      break;
    case "agenda":
      agenda();
      break;
    case "calMenu":
      menu("日历", [
        ["agenda", "摊开日程"],
        ["searchEvents", "搜索日程"],
        ["week:2", "2 周"],
        ["week:3", "3 周"],
      ]);
      break;
    case "week":
      weeks = i;
      focusDate(day);
      dialog.close();
      break;
    case "event":
      day = events[i].date;
      editor(i);
      break;
    case "addEvent":
      editor(-1);
      break;
    case "saveEvent":
      saveEvent(i);
      break;
    case "search":
    case "library":
    case "searchEvents":
      search(op);
      break;
    case "target":
      start(true);
      break;
    case "collect":
      linking = null;
      if (draft) tray();
      else start();
      break;

    case "choose":
      choose();
      break;
    case "pick":
      addItem(i);
      break;
    case "min":
      sync();
      dialog.close();
      break;
    case "end":
      if (draft.dirty)
        openPanel(
          "关闭收集",
          "关闭后，尚未保存的资料将丢失。" +
            actions(button("collect", "返回"), button("discard", "放弃更改")),
        );
      else dispatch("discard");
      break;
    case "discard":
      draft = null;
      collecting = false;
      $("#capsule")?.remove();
      if (arg) loadSet(i);
      else dialog.close();
      break;
    case "pause":
      collecting = !collecting;
      if (collecting) draft.finished = false;
      if (dialog.open) tray();
      else capsule();
      break;
    case "text":
      openPanel(
        "添加文字或链接",
        '<textarea rows="4" aria-label="文字或链接"></textarea>' +
          actions(button("accept", "添加", "primary")),
        "collect",
      );
      break;
    case "accept": {
      let text = $("dialog textarea").value.trim();
      if (text) {
        files.push({
          name: text,
          text,
          type: /^https?:/.test(text) ? "链接" : "文字",
        });
        addItem(files.length - 1);
      }
      break;
    }
    case "detail": {
      const f = files[draft.items[i]];
      openPanel(
        "资料预览",
        f.image
          ? '<img class="preview" src="' + f.image + '" alt="截图">'
          : esc(f.text || f.name),
        "collect",
      );
      break;
    }
    case "raise":
      draft.items.splice(i - 1, 0, draft.items.splice(i, 1)[0]);
      draft.dirty = true;
      tray();
      break;
    case "remove":
      draft.items.splice(i, 1);
      draft.dirty = true;
      tray();
      break;
    case "export":
      sync();
      exportSet();
      break;
    case "attachment":
      loadSet(i, true);
      break;
    case "set":
      loadSet(i);
      break;
    case "save":
      if (save()) {
        dialog.close();
        toast(draft.target ? "已存入项目资料格子" : "已保存到资料集");
      }
      break;
    case "link":
      if (save()) {
        linking = draft.id;
        openPanel(
          "关联日程",
          events
            .map((e, j) =>
              entry(
                "linkTo:" + j,
                e.name,
                e.date,
                e.set != null ? "已有附件" : "关联",
              ),
            )
            .join("") + actions(button("addEvent", "新建日程", "primary")),
          "collect",
        );
      }
      break;
    case "linkTo":
      link(i);
      break;
    case "clear":
      dialog.close();
      clearDesk();
      break;
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (b) dispatch(b.dataset.do);
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  }
});
$("nav").innerHTML =
  '<button class="tool" data-do="system" title="开始" aria-label="开始"><i class="win"></i></button>' +
  tool("search", "搜索桌面", "search") +
  ["pc", "browser", "slides", "memo", "photo"]
    .map((k) => shortcut(k, true))
    .join("") +
  '<button class="tool" data-do="start" title="QingSurface"><img src="assets/app.png" alt="QingSurface"></button>';
$("#shortcuts").innerHTML = ["bin", "pc", "browser", "memo"]
  .map((k) => shortcut(k))
  .join("");
$("#apps").innerHTML =
  '<div class="bar">' +
  tool("collapse:apps", "折叠常用应用", "up") +
  '<b class="center">常用应用</b>' +
  tool("appsMenu", "应用菜单", "more", "push") +
  '</div><div class="desktiles">' +
  ["browser", "slides", "memo", "photo", "calc"]
    .map((k) => shortcut(k))
    .join("") +
  "</div>";
$("#courses").innerHTML =
  '<div class="bar">' +
  tool("collapse:courses", "折叠常用文件", "up") +
  '<b class="center">常用文件</b>' +
  tool("courseMenu", "资料菜单", "more", "push") +
  '</div><div class="desktiles">' +
  ["文档", "图片", "表格", "笔记", "归档", "素材"]
    .map(
      (n, i) =>
        '<button class="tile" data-do="course:' +
        i +
        '"><i class="folder"></i><span>' +
        n +
        "</span></button>",
    )
    .join("") +
  "</div>";
workspace();
function clock() {
  const d = new Date();
  $("#clock").innerHTML =
    d.toTimeString().slice(0, 5) + "<br>" + d.toLocaleDateString("zh-CN");
}
clock();
setInterval(clock, 15000);
calendar();
renderGrid();
notebook();
historyPanel();
$("main").ondblclick = (e) => {
  if (!e.target.closest("section,article,aside,button")) clearDesk();
};
let dragging = null;
$("main").ondragstart = (e) => {
  const tile = e.target.closest(".tile");
  if (tile) {
    dragging = Number(tile.dataset.do.split(":")[1]);
    e.dataTransfer.setData("text/plain", files[dragging].name);
  }
};
$("main").ondragover = (e) => {
  if (dragging != null) {
    e.preventDefault();
    $("#files").classList.toggle("drop", !!e.target.closest("#files"));
  }
};
$("main").ondrop = (e) => {
  $("#files").classList.remove("drop");
  if (dragging == null) return;
  e.preventDefault();
  const zone = e.target.closest("section");
  if (!zone || zone.id === "files") moveFile(dragging, !!zone);
  dragging = null;
};
$("main").ondragend = () => {
  dragging = null;
  $("#files").classList.remove("drop");
};
$("main").onpointerdown = (e) => {
  const bar = e.target.closest(".bar");
  if (!bar || e.target.closest("button") || innerWidth <= 760) return;
  const el = bar.parentElement,
    r = el.getBoundingClientRect(),
    bounds = $("main").getBoundingClientRect(),
    x = e.clientX,
    y = e.clientY;
  const dx = Number(el.dataset.x || 0),
    dy = Number(el.dataset.y || 0);
  bar.setPointerCapture(e.pointerId);
  el.style.zIndex = 4;
  bar.onpointermove = (p) => {
    el.dataset.x =
      dx +
      Math.min(
        bounds.right - r.right,
        Math.max(bounds.left - r.left, p.clientX - x),
      );
    el.dataset.y =
      dy +
      Math.min(
        bounds.bottom - r.bottom,
        Math.max(bounds.top - r.top, p.clientY - y),
      );
    el.style.translate = el.dataset.x + "px " + el.dataset.y + "px";
  };
  bar.onlostpointercapture = () => {
    bar.onpointermove = null;
    el.style.zIndex = 1;
  };
};
function drawSlide(ctx) {
  ctx.fillStyle = "#fcfaf5";
  ctx.fillRect(0, 0, 1200, 650);
  ctx.fillStyle = "#b45330";
  ctx.font = "bold 25px Microsoft YaHei";
  ctx.fillText("项目资料    /    03", 70, 77);
  ctx.fillStyle = "#183c3b";
  ctx.font = "bold 54px Microsoft YaHei";
  ctx.fillText("本周工作进度", 70, 166);
  ctx.font = "26px Microsoft YaHei";
  ctx.fillStyle = "#657473";
  ctx.fillText("各项任务完成比例", 70, 224);
  ["整理资料", "准备文稿", "核对清单"].forEach((label, i) => {
    const y = 290 + i * 96,
      v = [42, 76, 58][i];
    ctx.fillStyle = "#243f3b";
    ctx.fillText(label, 72, y + 34);
    ctx.fillStyle = "#e7ebe5";
    ctx.fillRect(245, y, 746, 48);
    ctx.fillStyle = "#39877c";
    ctx.fillRect(245, y, 7.46 * v, 48);
    ctx.fillStyle = "#143634";
    ctx.fillText(v + "%", 1025, y + 34);
  });
  ctx.font = "21px Microsoft YaHei";
  ctx.fillStyle = "#697675";
  ctx.fillText("进度汇总 · 示例数据", 70, 603);
}
function progress() {
  const event =
    journeyId == null
      ? null
      : events.find((e) => e.attachments?.includes(journeyId));
  const left = [3, 2, 4].filter((id) => !grid.includes(id));
  if (completed) return [5, "已找回会议资料", "查看资料", event];
  if (event) return [4, "打开「" + event.name + "」的附件", "去日历", event];
  if (journeyId != null) return [3, "把资料集关联到日程", "关联日程"];
  if (left.length)
    return [1, "拖进「项目资料」格子", "整理 " + left.length + " 份文件"];
  return [2, "把文件、标注和笔记收在一起", draft ? "继续收集" : "收集资料"];
}
function updateRoute() {
  const route = $("#route"),
    [n, label, cta, event] = progress();
  route.hidden = !touring;
  const shown = !$("#windows").hidden;
  const line = (id, name, done, cta, description) =>
    '<div class="mission ' +
    (done ? "achieved" : "") +
    '"><div><b>' +
    esc(name) +
    "</b><span>" +
    esc(description) +
    "</span></div>" +
    button(id, cta) +
    "</div>";
  route.classList.toggle("mini", compact);
  route.innerHTML = compact
    ? button(
        "minTasks",
        "体验任务　" +
          [completed, restored, returned && appearance].filter(Boolean).length +
          "/3",
      )
    : '<div class="head"><b>体验任务</b>' +
      tool("minTasks", "收起任务", "down", "push") +
      tool("free", "退出导览", "close") +
      "</div>" +
      line("step", "整理项目资料", completed, cta, label) +
      line(
        "workStep",
        "恢复窗口组",
        restored,
        !group
          ? shown
            ? "保存窗口组"
            : "打开窗口"
          : shown
            ? "收起窗口"
            : "恢复窗口组",
        restored
          ? "已还原笔记和文稿"
          : group
            ? "找回两个窗口的位置"
            : "把笔记和文稿并排打开",
      ) +
      line(
        "lookStep",
        "专注桌面",
        returned && appearance,
        !appearance
          ? "选外观"
          : returned
            ? "再试一次"
            : $("main").classList.contains("clear")
              ? "恢复桌面"
              : "清屏",
        returned && appearance
          ? "已恢复原有布局"
          : "换个外观，再双击空白处清屏",
      );
  $("#files").classList.toggle("target", touring && n === 1);
  document
    .querySelectorAll(".days button")
    .forEach((b) =>
      b.classList.toggle(
        "destination",
        touring && n === 4 && b.dataset.do === "day:" + event.date,
      ),
    );
}
function advance() {
  if ($("main").classList.contains("clear")) clearDesk();
  const [n, , , event] = progress();
  if (n === 1) {
    const from = [...document.querySelectorAll("#loose .tile")].map((b) => [
      b.dataset.do,
      b.getBoundingClientRect(),
    ]);
    for (const id of [3, 2, 4]) if (!grid.includes(id)) moveFile(id, true);
    $("#files").scrollIntoView({ block: "nearest" });
    if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
      from.forEach(([id, r], i) => {
        const b = document.querySelector('#files [data-do="' + id + '"]');
        if (!b) return;
        const dest = b.getBoundingClientRect();
        const ghost = b.cloneNode(true);
        ghost.inert = true;
        Object.assign(ghost.style, {
          position: "fixed",
          left: dest.left + "px",
          top: dest.top + "px",
          width: dest.width + "px",
          height: dest.height + "px",
          zIndex: 11,
          pointerEvents: "none",
          color: "white",
        });
        document.body.append(ghost);
        b.style.visibility = "hidden";
        ghost
          .animate(
            [
              {
                transform:
                  "translate(" +
                  (r.left - dest.left) +
                  "px," +
                  (r.top - dest.top) +
                  "px)",
                opacity: 1,
              },
              { transform: "none", opacity: 1 },
            ],
            {
              duration: 420,
              delay: i * 75,
              fill: "backwards",
              easing: "ease-out",
            },
          )
          .finished.finally(() => {
            ghost.remove();
            b.style.visibility = "";
          });
      });
  } else if (n === 2) {
    if (!draft) start(true);
    for (const i of [3, 2, 4])
      if (!draft.items.includes(i)) {
        draft.items.push(i);
        draft.dirty = true;
      }
    tray();
  } else if (n === 3) {
    loadSet(journeyId);
    if (draft?.id === journeyId) dispatch("link");
  } else if (n === 4) {
    $("#calendar").hidden = false;
    focusDate(event.date);
    agenda();
  } else loadSet(journeyId);
}
function lunar(d) {
  const date = Number(
    new Intl.DateTimeFormat("zh-CN-u-ca-chinese", { day: "numeric" })
      .formatToParts(d)
      .find((x) => x.type === "day")?.value,
  );
  return (
    { "01-01": "元旦", "12-24": "平安夜", "12-25": "圣诞节" }[
      key(d).slice(5)
    ] ||
    { 10: "初十", 20: "二十", 30: "三十" }[date] ||
    ["初", "十", "廿"][Math.floor(date / 10)] +
      "一二三四五六七八九"[(date % 10) - 1]
  );
}
function shortcut(k, tiny = false) {
  const [name, shape, action] = {
    pc: [
      "此电脑",
      '<rect x="4" y="5" width="40" height="30" rx="3" fill="#254962"/><path fill="#27b9e7" d="M6 7h36v25H6z"/><path fill="#c1cbd2" d="M21 35h6v5h8v3H13v-3h8z"/>',
      "system",
    ],
    bin: [
      "回收站",
      '<path fill="#eaf6ff" d="M6 6h36l-5 38H11z"/><path fill="#afcdda" d="M6 6l6-5 7 3 9-3 12 4 2 3H6z"/><text x="24" y="34" font-size="27" fill="#198ace" text-anchor="middle">♻</text>',
      "bin",
    ],
    browser: [
      "浏览器",
      '<circle fill="#04bfd8" cx="24" cy="24" r="22"/><path fill="#1067d0" d="M46 24C40 1 5 13 8 31Q17 53 38 40Q48 32 46 24"/><path fill="#ebfbff" d="M11 27Q23 9 38 21Q24 18 19 30Z"/>',
      "web",
    ],
    slides: [
      "演示文稿",
      '<circle cx="27" cy="24" r="20" fill="#e56b3a"/><path d="M27 4a20 20 0 0 1 20 20H27Z" fill="#ffb286"/><rect x="1" y="12" width="25" height="25" rx="3" fill="#b4371e"/><text x="7" y="32" fill="white" font-size="21">P</text>',
      "file:3",
    ],
    memo: [
      "记事本",
      '<rect x="6" y="4" width="36" height="41" rx="5" fill="#41a7e0"/><path fill="#fafcff" d="M9 11h30v31H9z"/><path d="M14 17h20m-20 6h20m-20 6h15m-15 6h17" stroke="#728ba0" stroke-width="2"/>',
      "pinNote",
    ],
    photo: [
      "照片",
      '<rect x="3" y="4" width="42" height="40" fill="#2777d5" rx="7"/><circle cx="31" cy="16" r="6" fill="#f5ce64"/><path fill="#93e0ed" d="M3 35l15-17 20 26H10q-7 0-7-9"/><path fill="#6cbd9c" d="M16 44l18-20 11 12q0 8-8 8"/>',
      "file:0",
    ],
    calc: [
      "计算器",
      '<rect x="7" y="2" width="34" height="44" rx="5" fill="#c7d2db"/><rect x="11" y="6" width="26" height="11" fill="#465667"/><path stroke="#556475" stroke-dasharray="6 4" stroke-width="6" d="M11 24h26M11 35h26"/><path stroke="#198be5" stroke-width="6" d="M31 35h6"/>',
      "calc",
    ],
  }[k];
  return (
    '<button class="shortcut" data-do="' +
    "prop:" +
    k +
    '" aria-label="' +
    name +
    '" title="' +
    name +
    '"><svg viewBox="0 0 48 48" aria-hidden="true">' +
    shape +
    "</svg>" +
    (tiny ? "" : "<span>" + name + "</span>") +
    "</button>"
  );
}
function workspace() {
  $("#workspace").innerHTML =
    '<div class="bar">' +
    svg("rect") +
    button(group ? "restore" : "workStep", group ? group.name : "添加窗口组") +
    more("workMenu") +
    "</div>";
}
function showPair(saved) {
  const layer = $("#windows");
  layer.hidden = false;
  layer.innerHTML =
    '<article><div class="bar">演示文稿.pptx' +
    tool("hidePair", "收起窗口", "down", "push") +
    '</div><canvas width="1200" height="650"></canvas></article><article><div class="bar">会议记录' +
    tool("hidePair", "收起窗口", "down", "push") +
    '</div><textarea aria-label="会议记录">' +
    esc(notes[0][1]) +
    "</textarea></article>";
  drawSlide($("#windows canvas").getContext("2d"));
  $("#windows textarea").oninput = (e) => {
    notes[0][1] = e.target.value;
    if (!page) $("#notes textarea").value = e.target.value;
  };
  if (saved)
    layer.querySelectorAll("article").forEach((el, i) => {
      const [x, y] = group.positions[i];
      el.dataset.x = x;
      el.dataset.y = y;
      el.style.translate = x + "px " + y + "px";
    });
  updateRoute();
}
function desktopAction(op, arg) {
  const layer = $("#windows");
  switch (op) {
    case "prop":
      toast(
        {
          pc: "这台电脑，住在你的电脑里。",
          bin: "空空如也，今天很清爽。",
          browser: "这是一个浏览器。你已经在用一个了。",
          slides: "这张幻灯片只负责出场。",
          memo: "这里的笔借给随手记了。",
          photo: "今天的照片，是桌面这片山。",
          calc: "算了一下，今天可以早点下班。",
        }[arg],
      );
      break;
    case "tools":
      menu("工具箱", [
        ["journey", "体验任务"],
        ["guide", "功能导览"],
        ["search", "搜索桌面"],
        ["library", "资料集"],
        ["collect", "收集资料"],
        ["capture", "截图标注"],
        ["widgets", "桌面组件"],
        ["settings", "外观"],
        ["clear", "隐藏或恢复桌面"],
      ]);
      break;
    case "collapse":
      $("#" + arg).classList.toggle("short");
      break;
    case "course":
      toast(
        [
          "这个文件夹里，文档正在排队。",
          "照片们在里面开会。",
          "今天不加表格了。",
          "记住了，真的。",
          "这件事已经归档。",
          "灵感暂时出去散步了。",
        ][arg],
      );
      break;
    case "courseMenu":
      menu("常用文件", [
        ["library", "资料集"],
        ["search", "搜索桌面"],
        ["collapse:courses", "折叠或展开"],
      ]);
      break;
    case "appsMenu":
      menu("常用应用", [
        ["workStep", "窗口组"],
        ["collapse:apps", "折叠或展开"],
      ]);
      break;
    case "downloads":
      openPanel(
        "下载",
        recent[2]
          .map((i) => entry("file:" + i, files[i].name, files[i].type))
          .join(""),
      );
      break;
    case "lookStep":
      if (!appearance) settings();
      else {
        if (returned) {
          returned = false;
          cleared = false;
        }
        clearDesk();
      }
      break;
    case "workMenu":
      menu("预设窗口组", [
        ["savePair", "添加窗口组"],
        ...(group ? [["restore", "恢复 " + group.name]] : []),
      ]);
      break;
    case "workStep":
      if ($("main").classList.contains("clear")) clearDesk();
      if (layer.hidden) dispatch(group ? "restore" : "openPair");
      else dispatch(group ? "hidePair" : "savePair");
      break;
    case "openPair":
      dialog.close();
      showPair(false);
      break;
    case "savePair":
      if (layer.hidden) showPair(false);
      openPanel(
        "添加窗口组",
        '<input aria-label="窗口组名称" id="pairName" value="工作区">' +
          entry("file:3", "演示文稿.pptx", "PPT") +
          entry("pinNote", "会议记录", "TXT") +
          actions(button("saveLayout", "保存", "primary")),
      );
      break;
    case "saveLayout":
      group = {
        name: $("#pairName").value.trim() || "工作区",
        positions: Array.from(layer.children, (e) => [
          Number(e.dataset.x || 0),
          Number(e.dataset.y || 0),
        ]),
      };
      restored = false;
      workspace();
      dialog.close();
      updateRoute();
      break;
    case "hidePair":
      layer.hidden = true;
      updateRoute();
      break;
    case "restore":
      dialog.close();
      restored = true;
      showPair(true);
      toast("已恢复 " + group.name);
      break;
    default:
      return false;
  }
  return true;
}

// The installer is a local transition only. Download links stay independent.
const setupButton = $("#install"),
  reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
$("#download").href = $("header .primary").href;
setupButton.onclick = async () => {
  if (setupButton.disabled) return;
  setupButton.disabled = true;
  const label = setupButton.querySelector("span");
  label.textContent = "正在安装…";
  const duration = reducedMotion.matches ? 0 : 1050;
  await setupButton.animate(
    [
      { backgroundSize: "0% 100%" },
      { backgroundSize: "74% 100%", offset: 0.65 },
      { backgroundSize: "100% 100%" },
    ],
    { duration, fill: "forwards", easing: "ease-in-out" },
  ).finished;
  label.textContent = "安装完成";
  const setup = $("#setup");
  await setup.animate(
    [
      { opacity: 1, scale: 1 },
      { opacity: 0, scale: 1.035 },
    ],
    {
      duration: duration ? 340 : 0,
      delay: duration ? 180 : 0,
      fill: "forwards",
    },
  ).finished;
  const enteringDesktop = scrollY < innerHeight * 0.4;
  setup.hidden = true;
  document.body.classList.remove("welcome");
  $("main").inert = $("footer").inert = false;
  $("#tryAgain").textContent = "回到桌面 ↑";
  if (!reducedMotion.matches)
    document
      .querySelectorAll("#widgets section:not([hidden])")
      .forEach((el, i) =>
        el.animate(
          [
            { opacity: 0, translate: "0 10px" },
            { opacity: 1, translate: "0 0" },
          ],
          {
            duration: 380,
            delay: i * 42,
            fill: "backwards",
            easing: "ease-out",
          },
        ),
      );
  if (enteringDesktop) {
    window.scrollTo({ top: 0, behavior: "instant" });
    $("header [data-do=tools]").focus({ preventScroll: true });
  }
  updateHeader();
};
function updateHeader() {
  const below = $("#features").getBoundingClientRect().top < innerHeight * 0.42;
  document.body.classList.toggle("reading", below);
  $("#returnDesk").hidden = !below;
  $("#returnDesk").textContent = document.body.classList.contains("welcome")
    ? "网页体验"
    : "回到桌面";
}
window.addEventListener("scroll", updateHeader, { passive: true });
window.addEventListener("resize", updateHeader);
$("#returnDesk").onclick = () =>
  window.scrollTo({
    top: 0,
    behavior: reducedMotion.matches ? "instant" : "smooth",
  });
updateHeader();

const sample = $("#sampleFiles");
for (const i of [0, 1, 2, 3]) {
  const holder = document.createElement("div");
  holder.innerHTML = tile(i);
  const file = holder.firstElementChild;
  file.removeAttribute("data-do");
  file.removeAttribute("draggable");
  file.disabled = true;
  sample.append(file);
}
function foldExample() {
  const folded = sample.toggleAttribute("hidden");
  $("#sampleGrid").classList.toggle("closed", folded);
  $("#foldDemo").setAttribute("aria-expanded", String(!folded));
  $("#foldDemo").setAttribute(
    "aria-label",
    folded ? "展开项目资料" : "折叠项目资料",
  );
  $("#switchGrid").textContent = folded ? "展开格子" : "折叠格子";
}
$("#switchGrid").onclick = $("#foldDemo").onclick = foldExample;
const examples = [
  ["项目计划.docx", "项目资料"],
  ["项目会议", "日程"],
  ["项目资料", "资料集"],
  ["会议记录.txt", "下载"],
  ["会议提纲.docx", "桌面"],
  ["参考资料.pdf", "下载"],
];
function results() {
  const q = $(".lookup input").value.trim().toLowerCase();
  const rows = examples.filter((r) => r.join(" ").toLowerCase().includes(q));
  $("#matches").innerHTML =
    rows
      .map(
        ([name, kind]) =>
          "<div>" +
          svg(
            kind === "日程" ? "rect" : kind === "资料集" ? "book" : "folder",
          ) +
          esc(name) +
          "<small>" +
          esc(kind) +
          "</small></div>",
      )
      .join("") || "<p>没有找到匹配的示例</p>";
  $("#hitCount").textContent = "示例搜索　·　" + rows.length + " 项";
}
$(".lookup input").oninput = results;
results();
$("#setList").innerHTML = [
  ["DOC", "会议提纲.docx"],
  ["PDF", "参考资料.pdf"],
  ["文字", "会后同步记录"],
]
  .map(([type, name]) => "<div><small>" + type + "</small>" + name + "</div>")
  .join("");
$("#openSet").onclick = () => {
  const open = !$("#setList").toggleAttribute("hidden");
  $("#openSet").setAttribute("aria-expanded", String(open));
  $("#openSet span").textContent = open ? "收起附件　−" : "查看附件　＋";
};
const showcase = [
  ["随手记", "用不同页签分开记录。把当前页摊开置顶，切换窗口时也能接着写。"],
  [
    "截图标注",
    "框选区域或选中窗口，用箭头、矩形和画笔标出重点。可以复制、保存，也可以贴到屏幕上。",
  ],
  [
    "窗口组",
    "把常用窗口的位置和大小保存下来。下次打开同一组应用，一键回到熟悉的布局。",
  ],
  [
    "桌面外观",
    "调整格子的颜色和透明度，换一张壁纸。双击桌面空白处，临时隐藏组件，再双击就能回来。",
  ],
];
function showTool(i) {
  [...$("#toolChoices").children].forEach((el, j) => {
    el.querySelector("button").setAttribute("aria-expanded", i === j);
    el.querySelector("p").hidden = i !== j;
  });
  const art = $("#toolArt");
  art.dataset.mode = i;
  art.innerHTML = [
    '<div class="glassNote"><b>随手记</b><div class="labels">会议要点　 <span>待核对　＋</span></div>确认会议时间和参会人员。<br>准备最新的项目资料。<br><br>会后同步记录。</div>',
    '<div class="cropMark"><svg viewBox="0 0 320 180"><ellipse cx="110" cy="85" rx="65" ry="38"/><path d="M250 138L178 100l13 21m-13-21 25-1"/></svg></div><div class="pens">' +
      ["arrow", "rect", "ellipse", "edit", "back", "pin"].map(svg).join("") +
      "</div>",
    '<div class="windowSample"><div>演示文稿<div class="bars"></div></div><div>会议记录<hr><hr><hr></div></div><div class="groupName">' +
      svg("rect") +
      "工作区　 ···</div>",
    '<div class="miniWall">' +
      [0, 1, 2]
        .map(
          (k) =>
            '<button aria-label="预览壁纸 ' +
            (k + 1) +
            '" style="background-image:url(assets/Ridge' +
            k +
            '.jpg)"></button>',
        )
        .join("") +
      "</div>",
  ][i];
  art.style.backgroundImage = "";
  if (i === 3)
    art
      .querySelectorAll("button")
      .forEach(
        (el) =>
          (el.onclick = () =>
            (art.style.backgroundImage = el.style.backgroundImage)),
      );
  if (!reducedMotion.matches)
    art.firstElementChild.animate(
      [
        { opacity: 0, translate: "0 10px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 330 },
    );
}
showcase.forEach(([title, copy], i) => {
  const el = document.createElement("div");
  el.innerHTML = "<button>" + title + "</button><p>" + copy + "</p>";
  el.querySelector("button").onclick = () => showTool(i);
  $("#toolChoices").append(el);
});
showTool(0);
