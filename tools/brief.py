# -*- coding: utf-8 -*-
r"""子代理指令拼接（2026-12-02，2_scene.md D-施工规范第 9 条）：把规矩原文拼进子代理指令，不许转述。
用法：python tools\brief.py <集文件夹名> <任务说明> [--stage 2_scene] [--extra 文件 ...]
输出：Out\<集>\briefs\brief_<时间>.md，把这个文件全文交给子代理（或让子代理第一步读它）。
"""
import sys, io, os, datetime, argparse
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ap = argparse.ArgumentParser()
ap.add_argument('ep'); ap.add_argument('task')
ap.add_argument('--stage', default='2_scene'); ap.add_argument('--extra', nargs='*', default=[])
ap.add_argument('--read', default='3', help='附哪一段必读原文清单的全文（2/3/4，逗号分隔；0 = 不附）。12-02 Chris：子代理也不许凭印象')
ap.add_argument('--when', default='', help='条件段，如 有水')
a = ap.parse_args()
EP = os.path.join(ROOT, 'Out', a.ep)
if not os.path.isdir(EP): sys.exit(f'没有这一集的文件夹：{EP}')
parts = [('共用页 Out\\stages\\0_common.md', os.path.join(ROOT, 'Out', 'stages', '0_common.md')),
         (f'开工包 Out\\stages\\{a.stage}.md', os.path.join(ROOT, 'Out', 'stages', a.stage + '.md')),
         ('本集交接 handoff.md', os.path.join(EP, 'handoff.md')),
         ('本集落实清单 world_plan.md', os.path.join(EP, 'world_plan.md'))] + [(f, os.path.join(ROOT, f)) for f in a.extra]
out = [f'# 子代理指令（{datetime.datetime.now():%Y-%m-%d %H:%M}，tools\\brief.py 自动拼的，规矩是原文，没有转述）', '',
       '## 你的任务', a.task, '',
       '## 必守', '- 下面的规矩全文照做；规矩里没写的取舍先问主线程，不凭经验补。',
       '- 共用文件（look 4 渲染页、舞台、人物、code_scene.js）不改，只改分给你的景的文件。', '- 显卡只有一块：渲染和体检排队，不要和别的子代理同时跑。', '']
for title, p in parts:
    if not os.path.exists(p): out += [f'## {title}', '（没有这个文件）', '']; continue
    out += [f'## {title}（原文全文）', '', open(p, encoding='utf-8').read().replace('\r\n', '\n'), '']
# 12-02：本段必读原文清单（开工包开头那张表）的每一段原文原样附上，子代理第一步读完再动手（tools\stage_read.py 同一套清单）
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stage_read as SR
for st in [int(x) for x in a.read.split(',') if x.strip() and x.strip() != '0']:
    rows = SR.wanted(SR.parse_list(st), tuple(w for w in a.when.split(',') if w))
    out += [f'## 第 {st} 段必读原文（{len(rows)} 段，清单在开工包开头；原文全文，先读完再动手，交东西时依据对照表的原句要逐字抄这里）', '']
    for r in rows:
        if r['path'] == f'Out/stages/{a.stage}.md': continue  # 开工包全文上面已经附了
        out += [f'### {r["path"]}（{r["start"]} → {r["end"]}）：{r["what"]}', '', SR.section(r), '']
d = os.path.join(EP, 'briefs'); os.makedirs(d, exist_ok=True)
f = os.path.join(d, f'brief_{datetime.datetime.now():%m%d_%H%M%S}.md')
open(f, 'w', encoding='utf-8').write('\n'.join(out))
print(f)
