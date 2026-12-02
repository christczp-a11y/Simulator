# -*- coding: utf-8 -*-
r"""逐景原文检查（12-02 晚，Chris：“尽量优化 但是不得降低质量”）。
搭景研究只由第 ③ 段主线程读一遍；它在 Out\epNN-名字\world_plan.md 的“## 4. 逐景原文”给每个景逐字抄跟这个景有关的原句，
子代理只拿这些原句（tools\brief.py 拼），不再每个子代理都读一遍全部研究。这里查抄得对不对、够不够：

格式：
## 4. 逐景原文
### 景 A 冷库前厅
| 落到这个景的什么 | 依据文件 | 哪一节 | 原文原句 |
|---|---|---|---|
| 冷库门当光入口 | `Out/next-episode-brief.md` | 二十二 | 「这里逐字抄原文」 |

查（缺一条就 FAIL）：
1. 有“## 4. 逐景原文”，下面至少一个“### 景 …”。
2. 每行“原文原句”至少一句「」原话（≥ 6 个字），逐字出现在 ③ 必读清单指定的那一段里（同 basis_lint.py 的比法）。
3. 每个景有效行 ≥ 8；每个景都引了光影清单（`Out/next-episode-brief.md`）、`research/visual_study/REPORT.md`、`toon/docs/11_SET_DETAIL.md`、`Out/错题本.md` 各至少一次。
用法：python tools\plan_lint.py Out\epNN-名字      退出码 0 = 过
"""
import re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stage_read as SR  # noqa: E402
from basis_lint import norm  # noqa: E402

MUST = ["Out/next-episode-brief.md", "research/visual_study/REPORT.md", "toon/docs/11_SET_DETAIL.md", "Out/错题本.md"]
MIN_ROWS = 8


def lint(ep):
    ep = Path(ep)
    wp = ep / "world_plan.md"
    if not wp.exists():
        return ["缺 world_plan.md"]
    t = wp.read_text(encoding="utf-8").replace("\r\n", "\n")
    m = re.search(r"^## 4\. 逐景原文", t, re.M)
    if not m:
        return ["world_plan.md 缺“## 4. 逐景原文”：主线程读完 ③ 合订本后，给每个景逐字抄跟它有关的原句（格式见 tools/plan_lint.py 开头）"]
    nxt = re.compile(r"^## ", re.M).search(t, m.end())
    sec = t[m.end(): nxt.start() if nxt else len(t)]
    scenes = re.split(r"^### (景[^\n]*)\n", sec, flags=re.M)[1:]
    if not scenes:
        return ["“## 4. 逐景原文”下面没有“### 景 …”"]
    by_path = {}
    for r in SR.parse_list(3):
        try:
            by_path.setdefault(r["path"], []).append(norm(SR.section(r)))
        except (FileNotFoundError, ValueError):
            pass
    fails = []
    for name, body in zip(scenes[0::2], scenes[1::2]):
        good, cited, cols = 0, set(), None
        for line in body.split("\n"):
            if not line.startswith("|"):
                continue
            cells = [c.strip() for c in re.split(r"(?<!\\)\|", line.strip())[1:-1]]
            if cols is None:
                cols = cells; continue
            if all(re.fullmatch(r":?-+:?", c) for c in cells if c):
                continue
            row = dict(zip(cols, cells))
            c2 = row.get("依据文件", "").replace("\\", "/")
            paths = [p for p in by_path if p in c2]
            quotes = re.findall(r"「([^」]+)」", row.get("原文原句", ""))
            if not paths or not quotes:
                fails.append(f"{name}：这一行依据文件不在 ③ 清单上或没有「」原话：{line[:60]}"); continue
            bad = [q[:30] for q in quotes if len(norm(q)) < 6 or not any(norm(q) in s for p in paths for s in by_path[p])]
            if bad:
                fails.append(f"{name}：「{bad[0]}」在 {paths[0]} 清单指定的段里找不到（要逐字抄）"); continue
            good += 1; cited.update(paths)
        if good < MIN_ROWS:
            fails.append(f"{name}：有效原句只有 {good} 行，每景至少 {MIN_ROWS} 行")
        for p in MUST:
            if p not in cited:
                fails.append(f"{name}：没引 {p}")
    return fails


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(2)
    ep = Path(sys.argv[1]); ep = ep if ep.is_absolute() else Path.cwd() / ep
    fs = lint(ep)
    for f in fs:
        print("FAIL", f)
    print(f"逐景原文：FAIL {len(fs)}" + ("。不过不许拼子代理指令。" if fs else "。过了。"))
    sys.exit(1 if fs else 0)
