# -*- coding: utf-8 -*-
r"""第 ②③④ 段动手前必读原文（Chris 12-02 写死：“各个部门不得再凭印象去搞这些事情”“看属于自己部分的”）。
第 ① 段用 tools\story_read.py（故事线程管），这里不碰。

清单正本是开工包里的表，本脚本直接读那张表，不另存一份：
  ② 2_scene.md “## ②必读原文清单”  ③ 2_scene.md “## ③必读原文清单”  ④ 3_finish.md “## ④必读原文清单”

用法：
  python tools\stage_read.py Out\epNN-名字 2            # 拼合订本 Out\epNN-名字\stage2_bundle.md，写 stage2_read.json；然后用 Read 从头读到尾
  python tools\stage_read.py Out\epNN-名字 3 --when 有水  # 清单里“什么时候”写“有水的集”的段也拼进去
  python tools\stage_read.py Out\epNN-名字 2 --check     # 不拼，只报还有哪段没读 / 原文改过（退出码 1 = 有）
  python tools\stage_read.py --list 3                    # 只列清单

第二次起只拼“改过的段”和“清单新加的段”，只重读那几段（不整份重读）；--all 强制全拼。
每一段记的是那一段原文的 sha256（不是整份文件），别的段改了不用重读。
"""
import hashlib, json, re, sys, time
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
PACKS = {
    2: ("Out/stages/2_scene.md", "## ②必读原文清单", "角色和分镜"),
    3: ("Out/stages/2_scene.md", "## ③必读原文清单", "3D 世界"),
    4: ("Out/stages/3_finish.md", "## ④必读原文清单", "渲染和收尾"),
}
MIN_ROWS = {2: 10, 3: 12, 4: 8}


def read_text(p):
    return Path(p).read_text(encoding="utf-8").replace("\r\n", "\n")


def head_re(h):
    return re.compile(r"^" + re.escape(h), re.M)


def parse_list(stage):
    """读开工包里的清单表 → [{n, path, start, end, what, when, must}]"""
    pack, heading, _ = PACKS[stage]
    t = read_text(ROOT / pack)
    m = head_re(heading).search(t)
    if not m:
        raise SystemExit(f"{pack} 里找不到“{heading}”：清单被删了或改了标题")
    nxt = re.compile(r"^## ", re.M).search(t, m.end())
    sec = t[m.start(): nxt.start() if nxt else len(t)]
    rows, cols = [], None
    for line in sec.split("\n"):
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if cols is None:
            cols = cells
            continue
        if all(re.fullmatch(r":?-+:?", c) for c in cells):
            continue
        r = dict(zip(cols, cells))
        path = re.findall(r"`([^`]+)`", r.get("文件", ""))
        rng = re.findall(r"`([^`]+)`", r.get("读哪一段", ""))
        if not path:
            raise SystemExit(f"{pack} 清单这一行没写文件：{line[:80]}")
        if "全文" in r.get("读哪一段", "") or not rng:
            start, end = "开头", "文末"
        else:
            start, end = rng[0], (rng[1] if len(rng) > 1 else "文末")
        rows.append({"n": r.get("#", ""), "path": path[0], "start": start, "end": end,
                     "what": r.get("为什么读（落在本包哪条）", ""), "when": r.get("什么时候", "每集"),
                     "must": "必引" in r.get("对照表", "")})
    if not rows:
        raise SystemExit(f"{pack} 的“{heading}”下面没有表")
    return rows


def key(r):
    return f"{r['path']} | {r['start']} → {r['end']}"


def section(r):
    """清单这一行指定的那一段原文（找不到标题就报错，不静默读全文）"""
    f = ROOT / r["path"]
    if not f.exists():
        raise FileNotFoundError(f"清单里的文件不存在：{r['path']}")
    t = read_text(f)
    i = 0
    if r["start"] != "开头":
        m = head_re(r["start"]).search(t)
        if not m:
            raise ValueError(f"{r['path']} 里找不到小节“{r['start']}”（原文改了标题？改开工包清单）")
        i = m.start()
    j = len(t)
    if r["end"] != "文末":
        m = head_re(r["end"]).search(t, i + 1)
        if not m:
            raise ValueError(f"{r['path']} 里“{r['start']}”后面找不到“{r['end']}”")
        j = m.start()
    return t[i:j]


def sha(s):
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def wanted(rows, when):
    return [r for r in rows if r["when"] in ("", "每集") or any(w in r["when"] for w in when)]


def status(ep, stage, when=()):
    """返回 (要读的行, 问题列表)。问题 = 没读过 / 原文改过 / 清单新加 / 文件或小节找不到"""
    rows = wanted(parse_list(stage), when)
    jf = Path(ep) / f"stage{stage}_read.json"
    old = json.loads(jf.read_text(encoding="utf-8")) if jf.exists() else {"files": {}}
    if jf.exists():  # 上次读时选进来的条件段，这次也照样要
        rows = wanted(parse_list(stage), tuple(when) + tuple(old.get("when", [])))
    todo, probs = [], []
    for r in rows:
        k = key(r)
        try:
            h = sha(section(r))
        except (FileNotFoundError, ValueError) as e:
            probs.append(str(e)); continue
        if k not in old["files"]:
            todo.append((r, "没读过" if not jf.exists() else "清单新加的段"))
        elif old["files"][k]["sha256"] != h:
            todo.append((r, "原文改过"))
    return rows, todo, probs, old


def main():
    a = sys.argv[1:]
    if not a or a[0] in ("-h", "--help"):
        print(__doc__); sys.exit(2)
    if a[0] == "--list":
        st = int(a[1])
        for r in parse_list(st):
            print(f"{r['n']:>3}. {r['path']}  [{r['start']} → {r['end']}]  {r['when']}  {'必引' if r['must'] else ''}  {r['what']}")
        return
    ep = Path(a[0]); ep = ep if ep.is_absolute() else Path.cwd() / ep
    stage = int(a[1])
    if stage not in PACKS:
        raise SystemExit("段号只能是 2、3、4（第 ① 段用 story_read.py）")
    when = tuple(a[a.index("--when") + 1].split(",")) if "--when" in a else ()
    rows, todo, probs, old = status(ep, stage, when)
    if probs:
        print("清单有问题（先修开工包清单或原文路径）：\n- " + "\n- ".join(probs)); sys.exit(1)
    if "--check" in a:
        if todo:
            print(f"第 {stage} 段还有 {len(todo)} 段没读：")
            for r, why in todo:
                print(f"  [{why}] {key(r)}")
            sys.exit(1)
        print(f"第 {stage} 段 {len(rows)} 段原文都读过、和现在的原文对得上。"); return
    if "--all" in a or not old["files"]:
        todo = [(r, "全读") for r in rows]
    if not todo:
        print(f"第 {stage} 段 {len(rows)} 段原文都读过、没有改动，不用重读。"); return
    now = time.strftime("%Y-%m-%d %H:%M:%S")
    files = dict(old.get("files", {}))
    bar = "=" * 80
    parts = []
    for r, why in todo:
        body = section(r)
        files[key(r)] = {"path": r["path"], "start": r["start"], "end": r["end"], "sha256": sha(body),
                         "chars": len(body), "what": r["what"], "must": r["must"], "read_at": now}
        parts.append(f"\n{bar}\n== [{why}] {r['path']}  （{r['start']} → {r['end']}）  {len(body)} 字符\n== 为什么读：{r['what']}\n{bar}\n{body}")
    keep = {key(r) for r in rows}
    files = {k: v for k, v in files.items() if k in keep}  # 清单删掉的段不再记
    ep.mkdir(parents=True, exist_ok=True)
    bundle = ep / f"stage{stage}_bundle.md"
    part_note = "全部" if len(todo) == len(rows) else f"只有改过 / 新加的 {len(todo)} 段（其余 {len(rows) - len(todo)} 段读过、没变）"
    head = (f"# 第 {stage} 段（{PACKS[stage][2]}）必读原文合订本（tools/stage_read.py {now} 生成；{part_note}）\n"
            f"# 用 Read 从第 1 行读到最后一行，分段读也要读完。摘要不算读过。交之前写 stage{stage}_basis.md 的“## 依据对照表”，原句要逐字抄原文。\n")
    bundle.write_text(head + "".join(parts), encoding="utf-8")
    ts = time.time()
    rec = {"stage": stage, "first_read": old.get("first_read", now), "first_ts": old.get("first_ts", ts), "last_ts": ts,
           "reads": old.get("reads", []) + [now],
           "when": sorted(set(old.get("when", [])) | set(when)), "files": files}
    (ep / f"stage{stage}_read.json").write_text(json.dumps(rec, ensure_ascii=False, indent=2), encoding="utf-8")
    n = bundle.read_text(encoding="utf-8").count("\n") + 1
    for r, why in todo:
        print(f"  [{why}] {files[key(r)]['chars']:>6} 字符  {key(r)}")
    print(f"\n合订本 {bundle}（{n} 行）。现在用 Read 把它从第 1 行读到第 {n} 行，读完再动手。")


if __name__ == "__main__":
    main()
