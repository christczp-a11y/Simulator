# -*- coding: utf-8 -*-
r"""子代理指令拼接（2026-12-02，2_scene.md D-施工规范第 9 条）：把规矩原文拼进子代理指令，不许转述。
12-02 晚改（Chris：“注意节省TOKEN”“尽量优化 但是不得降低质量”）：
- 搭景研究由主线程读一遍（合订本），在 world_plan.md“## 4. 逐景原文”给每个景逐字抄跟它有关的原句；
  tools\plan_lint.py 查原句逐字在 ③ 清单原文里、每景够数、必引都引了，不过就不拼指令。
- 子代理拿：共用页“频道当前风格” + 2_scene.md“D-施工规范”“D. 造”“F.”（EP09 子代理拿到的搭景规矩一节不少）
  + ③ 清单第 2、4 行（施工规范代码、代码模型库的用法）+ 本集 world_plan.md 全文（含逐景原文）。
- 所有子代理的指令前面一字不差，任务说明放最后（共用缓存，重复部分算得便宜）。

用法：python tools\brief.py <集文件夹名> <任务说明> [选项]
  --stage 2_scene            开工包（2_scene / 3_finish）
  --sections "D-施工规范,D. 造,F."  附开工包里哪几节（按 “## ” 标题开头匹配，逗号分隔；all = 整份）
  --common 频道当前风格        附共用页哪几节（同上；none = 不附）
  --rows "3:2,4"              另附第 N 段必读清单的第几行原文（按清单 # 列；all = 整张；none = 不附；多段用 ; 分隔）
  --when 有水                 条件段
  --handoff                  附本集 handoff.md（默认不附；要的条目主线程写进 world_plan.md）
  --extra 文件 ...            另附整份文件
  --no-lint                  不是搭景子代理（如 ④ 的活）时跳过 plan_lint
输出：Out\<集>\briefs\brief_<时间>.md，打印字符数。把这个文件交给子代理（或让子代理第一步读它）。
"""
import sys, io, os, re, datetime, argparse
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('ep'); ap.add_argument('task')
ap.add_argument('--stage', default='2_scene')
ap.add_argument('--sections', default='D-施工规范,D. 造,F.')
ap.add_argument('--common', default='频道当前风格')
ap.add_argument('--rows', default='3:2,4')
ap.add_argument('--when', default='')
ap.add_argument('--handoff', action='store_true')
ap.add_argument('--extra', nargs='*', default=[])
ap.add_argument('--no-lint', action='store_true')
a = ap.parse_args()
EP = os.path.join(ROOT, 'Out', a.ep)
if not os.path.isdir(EP): sys.exit(f'没有这一集的文件夹：{EP}')

if not a.no_lint:
    import plan_lint
    fails = plan_lint.lint(EP)
    if fails:
        print('world_plan.md“## 4. 逐景原文”没过，不拼指令（子代理拿不到研究原句画质会掉）：')
        for f in fails: print('FAIL', f)
        sys.exit(1)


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


# 前面这一大段所有子代理一字不差（不放时间、不放任务），任务说明放最后
out = ['# 子代理指令（tools\\brief.py 自动拼的，规矩是原文，没有转述）', '',
       '## 必守', '- 下面的规矩原文照做；规矩里没写的取舍先问主线程，不凭经验补。',
       '- 共用文件（look 4 渲染页、舞台、人物、code_scene.js）不改，只改分给你的景的文件。',
       '- 搭景只写代码：用搭景工具包 room() 和三个模型入口，写完跑一次载入检查（施工规范 spec），过了就交。'
       '**不渲染、不打开任何图片**：所有景写完后由主线程统一上显卡渲一遍、看一张总览图，有问题只发回给你改一次（Chris 12-02：“写完代码进去显卡一起生成世界”“渲染一次视觉检查一次”）。',
       '- world_plan.md“## 4. 逐景原文”里你那个景的每一句原文都要落实到代码里；交的时候逐句写“落在哪个文件哪个函数”。',
       '- 省 token（Chris 12-02）：不反复复查，代码没变不重跑检查；回复只写结果，不贴长日志。', '']
if a.common.strip().lower() != 'none':
    p = os.path.join(ROOT, 'Out', 'stages', '0_common.md')
    out += ['## 共用页 Out\\stages\\0_common.md（只附这几节，原文）', ''] + h2_sections(rd(p), a.common, '0_common.md')
p = os.path.join(ROOT, 'Out', 'stages', a.stage + '.md')
out += [f'## 开工包 Out\\stages\\{a.stage}.md（只附这几节，原文）', ''] + h2_sections(rd(p), a.sections, f'{a.stage}.md')
if a.rows.strip() and a.rows.strip() != 'none':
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
docs = [('本集落实清单 world_plan.md（含“## 4. 逐景原文”）', os.path.join(EP, 'world_plan.md'))]
if a.handoff:
    docs.append(('本集交接 handoff.md', os.path.join(EP, 'handoff.md')))
docs += [(f, os.path.join(ROOT, f)) for f in a.extra]
for title, p in docs:
    out += [f'## {title}（原文全文）', '', rd(p) if os.path.exists(p) else '（没有这个文件）', '']
out += ['## 你的任务（这一段每个子代理不一样，放最后）', a.task, '',
        f'（指令生成于 {datetime.datetime.now():%Y-%m-%d %H:%M}）']
d = os.path.join(EP, 'briefs'); os.makedirs(d, exist_ok=True)
f = os.path.join(d, f'brief_{datetime.datetime.now():%m%d_%H%M%S}.md')
txt = '\n'.join(out)
open(f, 'w', encoding='utf-8').write(txt)
print(f'{f}  （{len(txt)} 字符）')
