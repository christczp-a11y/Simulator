# -*- coding: utf-8 -*-
r"""子代理指令拼接（2026-12-02，2_scene.md D-施工规范第 9 条）：把规矩原文拼进子代理指令，不许转述。
12-02 晚改（Chris：“注意节省TOKEN，你们今天白烧了我很多！”）：只附这个子代理的活用得上的那几节原文（原样照抄，不删字、不转述），
不再把共用页、整份开工包、整张必读清单全文塞给每个子代理。主线程读一遍全部规矩，子代理只拿自己那几节。

用法：python tools\brief.py <集文件夹名> <任务说明> [选项]
  --stage 2_scene            开工包（2_scene / 3_finish）
  --sections "D-施工规范,D. 造"  附开工包里哪几节（按 “## ” 标题开头匹配，逗号分隔；all = 整份）
  --common 频道当前风格        附共用页哪几节（同上；none = 不附）
  --rows "3:10,11;4:2"        另附第 N 段必读清单的第几行原文（按清单 # 列；all = 整张清单；none = 不附）。
                             默认 ③ 清单第 2、4–20 行全附（搭景研究、look 4、错题本，画质靠它们，12-02 Chris 担心画质下降后恢复）；
                             只省掉第 1 行开工包里非 D 节的部分和第 3 行舞台说明（子代理不碰舞台）
  --when 有水                 条件段
  --handoff                  附本集 handoff.md（默认不附；world_plan.md 总是附）
  --extra 文件 ...            另附整份文件
默认（③ 搭一个景的子代理）：共用页“频道当前风格” + 2_scene.md“D-施工规范”“D. 造” + ③ 清单第 2、4–20 行原文 + world_plan.md。
输出：Out\<集>\briefs\brief_<时间>.md，打印字符数。把这个文件交给子代理（或让子代理第一步读它）。
"""
import sys, io, os, re, datetime, argparse
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ap = argparse.ArgumentParser()
ap.add_argument('ep'); ap.add_argument('task')
ap.add_argument('--stage', default='2_scene')
ap.add_argument('--sections', default='D-施工规范,D. 造')
ap.add_argument('--common', default='频道当前风格')
ap.add_argument('--rows', default='3:2,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20')
ap.add_argument('--when', default='')
ap.add_argument('--handoff', action='store_true')
ap.add_argument('--extra', nargs='*', default=[])
a = ap.parse_args()
EP = os.path.join(ROOT, 'Out', a.ep)
if not os.path.isdir(EP): sys.exit(f'没有这一集的文件夹：{EP}')


def rd(p):
    return open(p, encoding='utf-8').read().replace('\r\n', '\n')


def h2_sections(text, keys, where):
    """按 “## ” 标题开头挑几节，原样照抄到下一个 “## ” 为止；找不到就报错，不静默跳过"""
    if keys.strip().lower() == 'all':
        return [text]
    heads = [m for m in re.finditer(r'^## (.*)$', text, re.M)]
    out = []
    for k in [k.strip() for k in keys.split(',') if k.strip()]:
        hit = [i for i, m in enumerate(heads) if m.group(1).startswith(k)]
        if not hit:
            sys.exit(f'{where} 里找不到以“{k}”开头的 “## ” 节（标题改了？）')
        for i in hit:
            end = heads[i + 1].start() if i + 1 < len(heads) else len(text)
            out.append(text[heads[i].start():end].rstrip() + '\n')
    return out


out = [f'# 子代理指令（{datetime.datetime.now():%Y-%m-%d %H:%M}，tools\\brief.py 自动拼的，规矩是原文，没有转述）', '',
       '## 你的任务', a.task, '',
       '## 必守', '- 下面的规矩原文照做；规矩里没写的取舍先问主线程，不凭经验补。',
       '- 共用文件（look 4 渲染页、舞台、人物、code_scene.js）不改，只改分给你的景的文件。',
       '- 显卡只有一块：渲染和体检排队，不要和别的子代理同时跑。',
       '- 省 token（Chris 12-02）：看图只看拼好的一张总览图，不逐张、逐帧打开；不反复复查，改完跑一次载入检查，过了就交。', '']
if a.common.strip().lower() != 'none':
    p = os.path.join(ROOT, 'Out', 'stages', '0_common.md')
    out += ['## 共用页 Out\\stages\\0_common.md（只附这几节，原文）', ''] + h2_sections(rd(p), a.common, '0_common.md')
p = os.path.join(ROOT, 'Out', 'stages', a.stage + '.md')
out += [f'## 开工包 Out\\stages\\{a.stage}.md（只附这几节，原文）', ''] + h2_sections(rd(p), a.sections, f'{a.stage}.md')
docs = [('本集落实清单 world_plan.md', os.path.join(EP, 'world_plan.md'))]
if a.handoff:
    docs.append(('本集交接 handoff.md', os.path.join(EP, 'handoff.md')))
docs += [(f, os.path.join(ROOT, f)) for f in a.extra]
for title, p in docs:
    out += [f'## {title}（原文全文）', '', rd(p) if os.path.exists(p) else '（没有这个文件）', '']
if a.rows.strip() and a.rows.strip() != 'none':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import stage_read as SR
    for spec in [s for s in a.rows.split(';') if s.strip()]:
        st, ns = spec.split(':') if ':' in spec else (spec, 'all')
        rows = SR.wanted(SR.parse_list(int(st)), tuple(w for w in a.when.split(',') if w))
        if ns.strip() != 'all':
            want = {n.strip() for n in ns.split(',')}
            rows = [r for r in rows if r['n'] in want]
        out += [f'## 第 {st} 段必读清单里分给你的几段（原文）', '']
        for r in rows:
            out += [f'### {r["path"]}（{r["start"]} → {r["end"]}）：{r["what"]}', '', SR.section(r), '']
d = os.path.join(EP, 'briefs'); os.makedirs(d, exist_ok=True)
f = os.path.join(d, f'brief_{datetime.datetime.now():%m%d_%H%M%S}.md')
txt = '\n'.join(out)
open(f, 'w', encoding='utf-8').write(txt)
print(f'{f}  （{len(txt)} 字符）')
