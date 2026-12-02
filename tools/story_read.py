# -*- coding: utf-8 -*-
r"""写剧本前必读原文（Chris 12-02 写死：摘要不算，动笔前把原文完整读一遍）。

用法：
  python tools\story_read.py Out\epNN-名字          # 把下面每份原文拼成 Out\epNN-名字\story_read_bundle.md，并写 story_read.json；然后用 Read 工具把合订本从头读到尾
  python tools\story_read.py --list                  # 只列文件

story_read.json 记下每份原文的 sha256 和读的时间；story_lint.py 检查它在不在、和现在的文件对不对得上。
原文改过（hash 变了）就要重读。全文必须真的读进上下文：分段读也行，但每份都要读到最后一行。
"""
import hashlib, json, sys, time, re
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent

# (路径, 说明, 只读其中一节时的起止标题；None = 全文)
SOURCES = [
    ("toon/docs/02_SCRIPT_WRITING.md", "Ricks 写稿公式", None),
    ("toon/docs/03_HOOK_WRITING.md", "三段式钩子", None),
    ("toon/docs/07_RICKS_DEEP_STUDY.md", "Ricks 19 支逐帧拆解（第 5 节写稿、S1 标题、S5 画面里的字、S6 You see、S7 结尾、S8 旁白）", None),
    ("research/ricks_scripts/scripts.md", "Ricks 文字稿原文（14 支全文）", None),
    ("Out/next-episode-brief.md", "交接文件第二十一节：故事与留存规则（剧本怎么一轮轮优化来的）",
     ("## 二十一、", "## 二十二、")),
    ("Out/错题本.md", "错题本第五类：台词（Chris 指出过的剧本错）", ("## 五、台词", "## 六、")),
    ("tools/story_lint.py", "story_lint 规则（文件头说明）", ('r"""', '"""')),
    ("Out/stages/1_story.md", "第 1 段开工包全文", None),
]


def section(text, rng):
    if not rng:
        return text
    a, b = rng
    i = text.index(a)
    j = text.index(b, i + len(a))
    return text[i:j + (len(b) if b == '"""' else 0)]


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    if sys.argv[1] == "--list":
        for p, d, r in SOURCES:
            print(f"{p}  —  {d}")
        return
    ep = Path(sys.argv[1])
    if not ep.is_absolute():
        ep = Path.cwd() / ep
    stamp = {"read_at": time.strftime("%Y-%m-%d %H:%M:%S"), "files": {}}
    parts = []
    for p, d, rng in SOURCES:
        f = ROOT / p
        raw = f.read_text(encoding="utf-8")
        body = section(raw, rng)
        stamp["files"][p] = {"sha256": hashlib.sha256(raw.encode("utf-8")).hexdigest(), "chars": len(body), "what": d}
        bar = "=" * 80
        parts.append(f"\n{bar}\n== {p}  （{d}）  {len(body)} 字符\n{bar}\n{body}")
    ep.mkdir(parents=True, exist_ok=True)
    bundle = ep / "story_read_bundle.md"
    head = "# 写稿前必读原文合订本（tools/story_read.py 生成，用 Read 工具从头读到尾，分段读也要读完）\n"
    bundle.write_text(head + "".join(parts), encoding="utf-8")
    (ep / "story_read.json").write_text(json.dumps(stamp, ensure_ascii=False, indent=2), encoding="utf-8")
    n = bundle.read_text(encoding="utf-8").count("\n") + 1
    for p, d, r in SOURCES:
        print(f"  {stamp['files'][p]['chars']:>6} 字符  {p}  {d}")
    print(f"\n合订本 {bundle}（{n} 行）。现在用 Read 工具把它从第 1 行读到第 {n} 行，读完再动笔；story.md 里写“## 原文对照表”。")


if __name__ == "__main__":
    main()
