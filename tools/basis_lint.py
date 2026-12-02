# -*- coding: utf-8 -*-
r"""依据对照表检查（第 ②③④ 段交东西之前；Chris 12-02：“各个部门不得再凭印象去搞这些事情”）。
第 ① 段的“原文对照表”由 story_lint.py 查（故事线程管），这里不碰。

用法：python tools\basis_lint.py Out\epNN-名字 2|3|4      退出码 0 = 过，1 = 有 FAIL

查（缺一条就 FAIL）：
1. stageN_read.json 在；清单上每一段的 hash 和现在的原文对得上；清单新加的段也读了（stage_read.py --check 同一套）。
2. stageN_basis.md 比最后一次读原文新；本段交的东西比第一次读原文新（先读后做）。
3. “## 依据对照表”每行：依据文件在本段清单上；原文原句至少一句「」括起来的原话（≥ 6 个字），逐字出现在清单指定的那一段里
   （只忽略空白、**加粗**、`反引号`、表格竖线）。拿不出原话 = 没读，回去读。
4. 清单标“必引”的每份至少引一次；有效行数 ≥ 下限（②10、③12、④8）。引清单外的文件可以写，但不算行数。
"""
import json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stage_read as SR  # noqa: E402

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

DELIVER = {2: ["shots.csv", "previz/shot_design.json"], 3: ["world_plan.md"], 4: ["sfx/SOURCES.md", "*-publish-copy.txt"]}


def norm(s):
    s = s.replace("**", "").replace("`", "").replace("\\|", "|")
    s = s.replace("“", '"').replace("”", '"').replace("‘", "'").replace("’", "'")
    return re.sub(r"\s+", "", s)


def table(md):
    m = re.search(r"^## [^\n]*依据对照表", md, re.M)
    if not m:
        return None
    nxt = re.compile(r"^## ", re.M).search(md, m.end())
    sec = md[m.start(): nxt.start() if nxt else len(md)]
    rows, cols = [], None
    for line in sec.split("\n"):
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in re.split(r"(?<!\\)\|", line.strip())[1:-1]]
        if cols is None:
            cols = cells; continue
        if all(re.fullmatch(r":?-+:?", c) for c in cells if c):
            continue
        rows.append((dict(zip(cols, cells)), line))
    return cols, rows


def lint(ep, stage):
    ep = Path(ep); ep = ep if ep.is_absolute() else Path.cwd() / ep
    fails, warns = [], []
    # 1 读过没有
    jf = ep / f"stage{stage}_read.json"
    if not jf.exists():
        return [f"缺 stage{stage}_read.json：动手前先跑 python tools\\stage_read.py {ep.name} {stage}，再用 Read 把合订本从头读到尾"], warns
    rows, todo, probs, rec = SR.status(ep, stage)
    fails += probs
    for r, why in todo:
        fails.append(f"[{why}] {SR.key(r)}：重跑 stage_read.py {ep.name} {stage}，读合订本里这一段")
    # 2 先读后做、对照表在读之后写
    bf = ep / f"stage{stage}_basis.md"
    if not bf.exists():
        fails.append(f"缺 stage{stage}_basis.md：写“## 依据对照表”（格式见 0_common.md“各段必读原文和依据对照表”）")
        return fails, warns
    if bf.stat().st_mtime < rec.get("last_ts", 0):
        fails.append(f"stage{stage}_basis.md 比最后一次读原文旧：重读了原文，对照表要对照新原文再过一遍（改完存盘）")
    for pat in DELIVER[stage]:
        for f in ep.glob(pat):
            if f.stat().st_mtime < rec.get("first_ts", 0):
                fails.append(f"{f.relative_to(ep)} 比第一次读原文还旧：是读原文之前做的，读完要按原文重做（至少逐条对一遍再存）")
    # 3 每行原句必须真在原文那一段里
    tb = table(bf.read_text(encoding="utf-8"))
    if tb is None:
        fails.append(f"stage{stage}_basis.md 缺“## 依据对照表”标题"); return fails, warns
    cols, trs = tb
    need = ["做了什么", "依据文件", "原文原句"]
    miss = [c for c in need if c not in (cols or [])]
    if miss:
        fails.append(f"依据对照表缺列：{'、'.join(miss)}（表头要有 做了什么 | 依据文件 | 哪一节 | 原文原句）"); return fails, warns
    lst = SR.wanted(SR.parse_list(stage), tuple(rec.get("when", [])))
    by_path = {}
    for r in lst:
        try:
            by_path.setdefault(r["path"], []).append(norm(SR.section(r)))
        except (FileNotFoundError, ValueError):
            pass
    cited, good = set(), 0
    for i, (r, line) in enumerate(trs, 1):
        cell = r.get("依据文件", "")
        c2 = cell.replace("\\", "/")
        paths = [p for p in by_path if p in c2]
        if not paths:  # 只写了文件名：文件名在清单里唯一才认（README.md 这种重名的要写全路径）
            paths = [p for p in by_path if Path(p).name in c2 and sum(Path(q).name == Path(p).name for q in by_path) == 1]
        if not paths:
            warns.append(f"第 {i} 行引的不是本段清单上的文件，不算行数：{cell[:50]}")
            continue
        quotes = re.findall(r"「([^」]+)」", r.get("原文原句", ""))
        if not quotes:
            fails.append(f"第 {i} 行没有「」括起来的原文原话：{r.get('做了什么', '')[:40]}"); continue
        bad = []
        for q in quotes:
            nq = norm(q)
            if len(nq) < 6:
                bad.append(f"「{q}」太短（≥ 6 个字）")
            elif not any(nq in sec for p in paths for sec in by_path[p]):
                bad.append(f"「{q[:40]}」在 {paths[0]} 清单指定的那一段里找不到")
        if bad:
            fails.append(f"第 {i} 行：" + "；".join(bad) + "。只记得大意 = 没读，回去读原文抄原话"); continue
        good += 1
        cited.update(paths)
    # 4 必引、行数
    for r in lst:
        if r["must"] and r["path"] not in cited:
            fails.append(f"对照表没引用必引的 {r['path']}（{r['what'][:30]}）")
    lo = SR.MIN_ROWS[stage]
    if good < lo:
        fails.append(f"有效行只有 {good} 行，第 {stage} 段至少 {lo} 行")
    return fails, warns


def main():
    if len(sys.argv) < 3:
        print(__doc__); sys.exit(2)
    stage = int(sys.argv[2])
    fails, warns = lint(sys.argv[1], stage)
    for w in warns:
        print("WARN", w)
    for f in fails:
        print("FAIL", f)
    print(f"\n第 {stage} 段依据对照表：FAIL {len(fails)}，WARN {len(warns)}" + ("。不过不许交。" if fails else "。过了。"))
    ep = Path(sys.argv[1]); ep = ep if ep.is_absolute() else Path.cwd() / ep
    ok = ep / f"stage{stage}_basis_ok.json"   # 闸门开整段渲染时认这个：过过一次就算（之后原文再改不逼已经交了的段返工）
    if not fails:
        import time
        ok.write_text(json.dumps({"passed_at": time.strftime("%Y-%m-%d %H:%M:%S"), "warns": warns}, ensure_ascii=False, indent=2), encoding="utf-8")
    elif ok.exists():
        ok.unlink()
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
