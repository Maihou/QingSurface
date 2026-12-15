const $ = (s) => document.querySelector(s),
  node = (tag, text = "") =>
    Object.assign(document.createElement(tag), { textContent: text });
const btn = (parent, title, fn, cls = "") => {
  let b = node("button", title);
  b.onclick = fn;
  b.className = cls;
  parent.append(b);
  return b;
};
const item = (parent, type, title, right, fn) => {
  let b = btn(parent, "", fn, "item");
  b.append(
    node("i", type),
    document.createTextNode(title),
    node("span", right),
  );
  return b;
};
let timer;
function notify(msg) {
  clearTimeout(timer);
  $("#toast").textContent = msg;
  $("#toast").classList.add("show");
  timer = setTimeout(() => $("#toast").classList.remove("show"), 2300);
}
const modal = $("dialog"),
  content = $("#body");
function openBox(title) {
  $("dialog b").textContent = title;
  content.replaceChildren();
  if (!modal.open) modal.showModal();
}
modal.querySelector("button").onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal && e.clientX < modal.getBoundingClientRect().left)
    modal.close();
};
function preview(title, src) {
  openBox(title);
  let im = new Image();
  im.alt = title;
  im.src = src;
  im.className = "full";
  content.append(im);
}
function menu(show) {
  $("#links").classList.toggle("open", show);
  $("#menu").setAttribute("aria-expanded", show);
}
$("#menu").onclick = () => menu(!$("#links").classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!e.target.closest("#menu")) menu(false);
  if (!e.target.closest("#pop,.dock")) $("#pop").hidden = true;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    menu(false);
    $("#pop").hidden = true;
  }
});
const samples = [
  ["PDF", "案例索引.pdf", "开场用一张桌面截图，对照整理前后的文件位置。"],
  ["DOC", "讲述提纲.docx", "先说明问题，再展开两个案例。结尾留三分钟讨论。"],
  ["TXT", "课堂讨论记录.txt", "如何在不同项目之间快速找回上一次的工作状态？"],
  [
    "PPT",
    "课程汇报.pptx",
    "课程汇报　/　桌面上的信息管理",
    "assets/folder.png",
  ],
];
const tasks = [
  ["确定汇报主题", true],
  ["整理参考资料", false],
  ["准备汇报 PPT", false],
];
const events = [
  { d: 5, name: "课程汇报" },
  { d: 10, name: "小组讨论" },
  { d: 16, name: "案例复盘" },
];
const picked = new Set();
let linked = null,
  phase = 0,
  month = 11,
  year = 2026;
function file(i) {
  let [type, name, info, img] = samples[i];
  openBox(name);
  content.append(node("p", info));
  if (img) {
    let pic = new Image();
    pic.src = img;
    pic.alt = name;
    content.append(pic);
  }
  btn(
    content,
    picked.has(i) ? "已在资料中 · 查看" : "加入资料",
    () => {
      modal.close();
      include(i);
    },
    "orange",
  );
}
function include(i) {
  picked.add(i);
  render(linked ? 3 : 0);
  location.hash = "collect";
  $("#collect").scrollIntoView();
  notify("已加入资料 · " + picked.size + " 项");
}
function collection(parent) {
  picked.forEach((i) =>
    item(parent, ...samples[i].slice(0, 2), "↗", () => file(i)),
  );
}
function visit(event) {
  openBox("12 月 " + event.d + " 日 · " + event.name);
  if (linked === event) {
    content.append(node("p", "关联资料 · " + picked.size + " 项"));
    collection(content);
    btn(content, "编辑资料", () => {
      modal.close();
      render(0);
      location.hash = "collect";
    });
  } else {
    content.append(node("p", "这一天还没有关联资料。"));
    btn(
      content,
      "去收集资料",
      () => {
        modal.close();
        render(0);
        location.hash = "collect";
      },
      "orange",
    );
  }
}
function calendar() {
  $("#month").textContent = year + " 年 " + (month + 1) + " 月";
  let grid = $("#days");
  grid.replaceChildren(...Array.from("一二三四五六日", (x) => node("span", x)));
  for (let i = 0; i < (new Date(year, month, 1).getDay() + 6) % 7; i++)
    grid.append(node("i"));
  for (let d = 1; d <= new Date(year, month + 1, 0).getDate(); d++) {
    let event = month === 11 && year === 2026 && events.find((e) => e.d === d);
    let b = btn(grid, d, () =>
      event
        ? visit(event)
        : notify(month + 1 + " 月 " + d + " 日 · 示例日历暂无安排"),
    );
    if (event) {
      b.classList.add("event");
      b.title = event.name;
      b.setAttribute("aria-label", d + " 日 " + event.name);
      if (event === (linked || events[2])) b.classList.add("active");
    }
  }
}
function move(delta) {
  let date = new Date(year, month + delta, 1);
  year = date.getFullYear();
  month = date.getMonth();
  calendar();
}
$("#prev").onclick = () => move(-1);
$("#next").onclick = () => move(1);
calendar();
function checklist() {
  let box = $("#checks");
  box.replaceChildren();
  tasks.forEach((t) => {
    let label = node("label"),
      check = node("input");
    check.type = "checkbox";
    check.checked = t[1];
    check.onchange = () => (t[1] = check.checked);
    label.append(check, t[0]);
    box.append(label);
  });
}
checklist();
$("#add").onsubmit = (e) => {
  e.preventDefault();
  let field = $("#add input");
  if (!field.value.trim()) return;
  tasks.push([field.value.trim(), false]);
  field.value = "";
  checklist();
  $("#checks").scrollTop = $("#checks").scrollHeight;
};
$("#fold").onclick = () => {
  let folded = $("#files").classList.toggle("folded");
  $("#files").inert = folded;
  $("#fold").textContent = folded ? "⌄" : "⌃";
  $("#fold").setAttribute("aria-expanded", !folded);
};
["案例图片", "参考文献", "讲述提纲", "课程汇报"].forEach((name, i) => {
  let b = btn($("#files"), name, () => {
    if (i > 1) return file(i === 2 ? 1 : 3);
    openBox(name);
    if (i === 0) {
      item(content, "JPG", "晨湖.jpg", "↗", () =>
        preview("晨湖", "assets/dawn.jpg"),
      );
      if (samples[4]) item(content, "PNG", samples[4][1], "↗", () => file(4));
    } else
      [0, 2].forEach((n) =>
        item(content, ...samples[n].slice(0, 2), "↗", () => file(n)),
      );
  });
  b.style.setProperty("--pos", [9.1, 29.5, 49.8, 70.2][i] + "%");
});
function search() {
  openBox("搜索桌面");
  let input = node("input"),
    results = node("div");
  input.placeholder = "输入文件、待办或日程名称";
  input.type = "search";
  content.append(input, results);
  input.oninput = () => {
    results.replaceChildren();
    let match = (t) =>
      t.toLowerCase().includes(input.value.trim().toLowerCase());
    samples.forEach(([type, name], i) => {
      if (match(name)) item(results, type, name, "↗", () => file(i));
    });
    events.forEach((e) => {
      if (match(e.name))
        item(results, "日程", e.name, "12/" + e.d, () => visit(e));
    });
    tasks.forEach((t) => {
      if (match(t[0]))
        item(results, "待办", t[0], t[1] ? "✓" : "○", () => {
          t[1] = !t[1];
          checklist();
          input.oninput();
        });
    });
    if (!results.childElementCount)
      results.textContent = "没有匹配项，试试“汇报”";
  };
  input.oninput();
  input.focus();
}
function glass() {
  let p = $("#pop");
  p.hidden = !p.hidden;
  p.innerHTML =
    '<div class="bar">桌面外观<button aria-label="关闭外观">✕</button></div>';
  p.querySelector("button").onclick = () => (p.hidden = true);
  ["清透", "雾面", "暖瓷", "墨色"].forEach((title, i) =>
    btn(p, title, () => {
      let style = $("#board").style;
      style.setProperty(
        "--glass",
        ["19 48 42", "65 88 88", "255 235 205", "18 22 24"][i],
      );
      style.setProperty("--tone", i === 2 ? "#432e1b" : "#fffdf5");
    }),
  );
  let range = node("input");
  range.type = "range";
  range.min = 55;
  range.max = 100;
  range.value = 100 * ($("#board").style.getPropertyValue("--opacity") || 0.78);
  range.oninput = () =>
    $("#board").style.setProperty("--opacity", range.value / 100);
  let l = node("label", "不透明度 ");
  l.append(range);
  p.append(node("br"), l);
}
let wall = 0;
function clearDesk() {
  let board = $("#board");
  board.inert = board.classList.toggle("away");
  notify(board.inert ? "已隐藏组件 · 再点一次恢复" : "桌面已恢复");
}
$("#desktop").ondblclick = (e) => {
  if (e.target === $("#desktop")) clearDesk();
};
[
  ["搜索桌面", "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6", search],
  [
    "收集资料",
    "M2 6h7l3 3h10v11H2zM12 12v5m-2.5-2.5h5",
    () => (location.hash = "collect"),
  ],
  ["隐藏或恢复组件", "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5", clearDesk],
  [
    "切换壁纸",
    "M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 8h1",
    () => {
      wall = (wall + 1) % 3;
      $("#desktop").style.setProperty(
        "--wall",
        "url(assets/" + ["dawn.jpg", "lake.svg", "forest.jpg"][wall] + ")",
      );
      $("#desktop").classList.toggle("alt", wall !== 0);
    },
  ],
  [
    "调节外观",
    "M3 7h5m4 0h9M3 17h9m4 0h5M12 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0M16 17a2 2 0 1 0-4 0 2 2 0 1 0 4 0",
    glass,
  ],
].forEach(([title, path, fn]) => {
  let b = btn($(".dock"), "", fn);
  b.setAttribute("aria-label", title);
  b.innerHTML =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
    path +
    '"/></svg>';
});
function render(step) {
  phase = step;
  const box = $("#demo");
  box.replaceChildren(
    node(
      "h3",
      [
        "选择资料",
        "关联到哪一天？",
        "日程已更新",
        linked?.name + " · 关联资料",
      ][step],
    ),
  );
  $("#progress").replaceChildren(
    ...["收集", "关联日程", "重新打开"].map((x, i) => {
      let li = node("li", x);
      li.dataset.n = i < step ? "✓" : i + 1;
      li.classList.toggle("current", i === Math.min(2, step));
      return li;
    }),
  );
  if (step === 0) {
    box.append(node("p", "网页示例 · 可多选，点击已选项取消"));
    let buttons = samples.map(([type, title], i) =>
      item(box, type, title, "＋", () => {
        if (picked.has(i)) picked.delete(i);
        else {
          picked.add(i);
          fly(buttons[i], next);
        }
        update();
      }),
    );
    let next = btn(box, "", () => render(1), "orange");
    function update() {
      buttons.forEach((b, i) => {
        b.setAttribute("aria-pressed", picked.has(i));
        b.lastChild.textContent = picked.has(i) ? "✓" : "＋";
      });
      next.disabled = !picked.size;
      next.textContent = "结束收集 · " + picked.size + " 项　→";
      if (!picked.size) {
        linked = null;
        calendar();
      }
    }
    update();
  } else if (step === 1) {
    box.append(node("p", "2026 年 12 月 · 已选 " + picked.size + " 项资料"));
    events.forEach((e) =>
      item(box, "12/" + e.d, e.name, "关联 ↗", () => {
        linked = e;
        year = 2026;
        month = 11;
        calendar();
        render(2);
      }),
    );
    btn(box, "← 返回选择", () => render(0));
  } else {
    box.append(node("p", "12 月 " + linked.d + " 日 · " + picked.size + " 项"));
    if (step === 2)
      item(box, "日程", linked.name, "打开资料 →", () => render(3));
    else collection(box);
    btn(
      box,
      "回到桌面查看日程 ↑",
      () => {
        showCalendar();
        month = 11;
        year = 2026;
        calendar();
        $("#board").classList.remove("away");
        $("#board").inert = false;
        location.hash = "desktop";
        $("#days .active").focus({ preventScroll: true });
      },
      "orange",
    );
    btn(box, "修改资料", () => render(0));
    btn(box, "更换日程", () => render(1));
  }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    box.animate(
      [
        { opacity: 0.3, transform: "translateY(9px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 280 },
    );
}
render(0);
$("#reset").onclick = () => {
  picked.clear();
  linked = null;
  calendar();
  render(0);
};
const canvas = $("canvas"),
  ctx = canvas.getContext("2d"),
  img = new Image();
let strokes = [],
  tool = 0,
  active = null;
function draw() {
  if (!img.naturalWidth) return;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  for (const s of strokes) {
    ctx.beginPath();
    ctx.strokeStyle = s.color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 6;
    let [x, y] = s.points[0],
      [u, v] = s.points.at(-1);
    if (s.tool === 0)
      ctx.ellipse(
        (x + u) / 2,
        (y + v) / 2,
        Math.abs(u - x) / 2,
        Math.abs(v - y) / 2,
        0,
        0,
        Math.PI * 2,
      );
    else if (s.tool === 1) {
      let a = Math.atan2(v - y, u - x);
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      for (let offset of [-0.48, 0.48]) {
        ctx.moveTo(u, v);
        ctx.lineTo(
          u - 30 * Math.cos(a + offset),
          v - 30 * Math.sin(a + offset),
        );
      }
    } else {
      ctx.moveTo(x, y);
      s.points.forEach((p) => ctx.lineTo(...p));
    }
    ctx.stroke();
  }
  $("#undo").disabled = !strokes.length;
}
img.onload = draw;
img.src = "assets/dawn.jpg";
const brushes = [...document.querySelectorAll("#brush button")].slice(0, 3);
brushes.forEach(
  (b, i) =>
    (b.onclick = () => {
      tool = i;
      brushes.forEach((t) => t.setAttribute("aria-pressed", t === b));
    }),
);
brushes[0].click();
function point(e) {
  let r = canvas.getBoundingClientRect();
  return [
    ((e.clientX - r.left) * canvas.width) / r.width,
    ((e.clientY - r.top) * canvas.height) / r.height,
  ];
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  active = e.pointerId;
  canvas.setPointerCapture(active);
  strokes.push({ tool, color: $("#brush input").value, points: [point(e)] });
};
canvas.onpointermove = (e) => {
  if (e.pointerId !== active) return;
  strokes.at(-1).points.push(point(e));
  draw();
};
canvas.onlostpointercapture = (e) => {
  if (active !== e.pointerId) return;
  active = null;
  if (strokes.at(-1)?.points.length === 1) strokes.pop();
  draw();
};
$("#undo").onclick = () => {
  strokes.pop();
  draw();
};
$("#save").onclick = () => {
  let a = node("a");
  a.href = canvas.toDataURL();
  a.download = "QingSurface-晨湖.png";
  a.click();
};
$("#attach").onclick = () => {
  samples[4] = [
    "PNG",
    "晨湖标注.png",
    "来自网页截图标注体验",
    canvas.toDataURL(),
  ];
  include(4);
};
function tabs(id, data, fn) {
  let buttons = data.map(([name, key, desc]) =>
    btn($(id), name, () => {
      buttons.forEach((b) =>
        b.setAttribute("aria-pressed", b.textContent === name),
      );
      fn("assets/" + key + ".png", desc, name);
    }),
  );
  buttons[0].click();
}
tabs(
  "#tabs",
  [
    ["文件格子", "folder", "折叠项目格子，给桌面留出空间。"],
    ["日历", "calendar", "把日程和资料放在同一个日期下。"],
    ["资料收集", "collect", "在收集面板里整理一组资料。"],
    ["收集胶囊", "capsule", "收起面板，继续浏览。"],
    ["关联日程", "linked", "在日程编辑器里查看附件。"],
    ["随手记", "editing", "用列表和勾选框梳理汇报思路。"],
    ["下载", "quick", "从快捷面板找到最近下载的文件。"],
    ["截图", "screenshots", "从截图记录里找回画面。"],
    ["搜索", "search", "同一个关键词，可以找到文件和日程。"],
    ["窗口组", "presets", "保存常用窗口组合。"],
  ],
  (src, desc, name) => {
    $("#shot").src = src;
    $("#shot").alt = name;
    $("figcaption").textContent = desc + "　点击图片放大";
  },
);
$("#zoom").onclick = () => preview($("#shot").alt, $("#shot").src);
tabs(
  "#install",
  [
    ["安装位置", "install-start"],
    ["安装进度", "install-progress50"],
    ["安装完成", "install-done"],
  ],
  (src) => ($("#wizard").src = src),
);
$("#link").onclick = async () => {
  try {
    await navigator.clipboard.writeText($(".direct").href);
    notify("下载链接已复制");
  } catch {
    openBox("复制下载链接");
    let i = node("input");
    i.value = $(".direct").href;
    content.append(i);
    i.select();
  }
};

// On compact screens the list and calendar share one slot.
const toggleNote = btn(
  $(".dock"),
  "",
  () => {
    let visible = $("#board").classList.toggle("writing");
    $("#board").classList.remove("away");
    $("#board").inert = false;
    toggleNote.setAttribute("aria-pressed", visible);
    toggleNote.setAttribute("aria-label", visible ? "显示日历" : "打开待办");
  },
  "toggleNote",
);
toggleNote.setAttribute("aria-label", "打开待办");
toggleNote.innerHTML =
  '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5h11M4 10h8M4 15h5m1 5 1-4 8-8 3 3-8 8z"/></svg>';
function showCalendar() {
  $("#board").classList.remove("writing");
  toggleNote.setAttribute("aria-pressed", "false");
  toggleNote.setAttribute("aria-label", "打开待办");
}
// The drawing hint is separate from the export canvas.
const reduced = matchMedia("(prefers-reduced-motion:reduce)");
const frame = node("div");
frame.className = "frame";
canvas.before(frame);
frame.append(canvas);
const hint = node("div");
hint.className = "hint";
hint.setAttribute("aria-hidden", "true");
hint.innerHTML =
  '<svg viewBox="0 0 1200 620" fill="none" stroke="#e8591c" stroke-width="7" stroke-linecap="round"><path pathLength="1" d="M305 193C178 127 36 153 34 214S214 296 302 262 251 129 85 170"/><path pathLength="1" d="M770 416Q946 381 1014 503L967 486M1014 503L1017 456"/></svg>';
frame.append(hint);
function dismiss() {
  hint.remove();
}
frame.addEventListener("pointerdown", dismiss, true);
$("#brush").addEventListener("click", dismiss, true);
$("#save").addEventListener("click", dismiss, true);
const observer = new IntersectionObserver(
  (entries) => {
    for (let { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (reduced.matches) continue;
      if (target === frame) {
        hint.classList.add("playing");
        continue;
      }
      target.animate(
        [
          { opacity: 0, transform: "translateY(24px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 690, easing: "cubic-bezier(.2,.7,.25,1)" },
      );
    }
  },
  { threshold: 0.19 },
);
for (let el of [
  frame,
  ...document.querySelectorAll(
    ".copy,.scene,.studio,#gallery h2,figure,#download .duo",
  ),
])
  observer.observe(el);
function fly(from, to) {
  if (reduced.matches) return;
  const a = from.getBoundingClientRect(),
    b = to.getBoundingClientRect();
  const dot = node("div", "✓");
  dot.className = "fly";
  document.body.append(dot);
  const place = (x, y, s) =>
    "translate(" + x + "px," + y + "px) scale(" + s + ")";
  dot
    .animate(
      [
        { transform: place(a.right - 35, a.top + 10, 1) },
        { transform: place(a.right - 10, a.top - 5, 1.2), offset: 0.27 },
        {
          transform: place(b.left + b.width * 0.7, b.top + 8, 0.3),
          opacity: 0,
        },
      ],
      { duration: 510, easing: "ease-in-out" },
    )
    .finished.then(() => dot.remove());
}
