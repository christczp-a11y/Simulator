# -*- coding: utf-8 -*-
r"""剧本留存自检（2026-11-30 定，规则见交接文件第二十一节）。

用法：
  python tools\story_lint.py Out\epNN-名字            # 读 vo\script.txt + story_beats.json（+ vo\words.json 如有）
  python tools\story_lint.py Out\epNN-名字 --script x.txt --words y.json

story_beats.json（和 story.md 放一起，写稿时填）：
{
  "one_line": "朋友会怎么转述这条片，15 个词以内（英文）",
  "emotion": "surprise | anger | awe | humor",
  "argue": "评论区会站队的那个点（置顶评论就问它）",
  "reveal": "主揭晓那句话里的一段原文，例如 Argentina's Congress",
  "reveal_end": "（可选）揭晓有好几句时，最后一句的原文片段；尾巴从这句之后算",
  "about_you": "这件事碰到观众生活里的什么（例：你银行 App 里的钱）",
  "frame0": "第 0 帧画面（全片最大的奇观，同时是封面）",
  "frame0_why": "为什么它比全片其他画面都抓眼：一眼认得出、正在动、能当封面",
  "setups": [ {"name": "钥匙", "setup": "threw away the key", "payoff": "the key"} ]
}
没有 words.json（还没录旁白）时，按词序估位置；录完再跑一遍按真实时间查。

写死的读原文关卡（Chris 12-02）：动笔前先跑 tools\story_read.py 并把合订本从头读到尾；
本集要有 story_read.json（原文 hash 要和现在一致）、vo\script.txt 要比它新（先读后写），
story.md 要有“## 原文对照表”（≥ 8 行，每行写依据的原文文件和小节；02、03、07、ricks_scripts 四份都要被引用）。缺一条就 FAIL。
不过（FAIL）就不许录旁白 / 开渲；WARN 要在 story.md 里写明为什么保留。
"""
import json, re, sys, argparse, hashlib
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

LIST_STARTS = ("also", "plus", "another", "and another", "it's not just", "it’s not just", "on top of that",
               "what's more", "in addition", "not only that", "and there's more")
CTA = re.compile(r"\b(subscribe|follow (us|me|for)|like and|hit the bell|comment below|link in)\b", re.I)


def norm(s):
    return re.sub(r"[^a-z0-9$' ]+", " ", s.lower().replace("’", "'")).split()


def find_phrase(words, phrase):
    """返回 phrase 在 words（已 norm 的词列表）里第一次出现的起始下标，找不到 -1。"""
    p = norm(phrase)
    if not p:
        return -1
    for i in range(len(words) - len(p) + 1):
        if words[i:i + len(p)] == p:
            return i
    return -1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ep")
    ap.add_argument("--script")
    ap.add_argument("--words")
    ap.add_argument("--beats")
    a = ap.parse_args()
    ep = Path(a.ep)
    script = Path(a.script) if a.script else ep / "vo" / "script.txt"
    beatsf = Path(a.beats) if a.beats else ep / "story_beats.json"
    wordsf = Path(a.words) if a.words else ep / "vo" / "words.json"

    fails, warns, info = [], [], []
    raw = script.read_text(encoding="utf-8")
    text = re.sub(r"\[[^\]]*\]", " ", raw)            # 去掉 ElevenLabs 语气标签
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", text) if s.strip()]
    toks = norm(text)
    n = len(toks)

    beats = {}
    if beatsf.exists():
        beats = json.loads(beatsf.read_text(encoding="utf-8"))
    else:
        fails.append(f"缺 {beatsf.name}：先写一句话复述、主情绪、可吵的点、揭晓句、埋/兑现清单")


    # 0 读原文关卡（Chris 12-02：剧本不许凭印象写，原文完整读完才能动笔，交稿附原文对照表）
    root = Path(__file__).resolve().parent.parent
    readf = ep / "story_read.json"
    if not readf.exists():
        fails.append("缺 story_read.json：动笔前先跑 python tools/story_read.py " + str(a.ep) + "，再用 Read 把合订本 story_read_bundle.md 从头读到尾")
    else:
        rd = json.loads(readf.read_text(encoding="utf-8"))
        for rel, meta in rd.get("files", {}).items():
            f = root / rel
            if not f.exists():
                fails.append(f"story_read.json 里的原文不存在了：{rel}")
            elif hashlib.sha256(f.read_text(encoding="utf-8").encode("utf-8")).hexdigest() != meta.get("sha256"):
                fails.append(f"原文改过，要重读：{rel}（重跑 story_read.py 再读合订本）")
        if script.exists() and script.stat().st_mtime < readf.stat().st_mtime:
            fails.append("vo/script.txt 比 story_read.json 旧：稿子是读原文之前写的，读完原文后要重写")
    storyf = ep / "story.md"
    must = {"02_SCRIPT_WRITING": "toon/docs/02_SCRIPT_WRITING.md", "03_HOOK_WRITING": "toon/docs/03_HOOK_WRITING.md",
            "07_RICKS_DEEP_STUDY": "toon/docs/07_RICKS_DEEP_STUDY.md", "ricks_scripts": "research/ricks_scripts/scripts.md"}
    known = list(must) + ["next-episode-brief", "错题本", "1_story", "story_lint"]
    if not storyf.exists():
        fails.append("缺 story.md")
    else:
        md = storyf.read_text(encoding="utf-8")
        mh = re.search(r"^## [^\n]*原文对照表", md, re.M)
        if not mh:
            fails.append("story.md 缺“## 原文对照表”：每条写法写清依据是哪份原文哪一节，拿不出原文依据的稿子不许交")
        else:
            sec = md[mh.start():]
            nxt = sec.find("\n## ", 5)
            sec = sec if nxt < 0 else sec[:nxt]
            rows = [l for l in sec.split("\n") if l.startswith("|") and not re.match(r"\|\s*-", l)]
            rows = [r for r in rows if not any(c.strip().startswith("依据") for c in r.split("|"))]  # 去掉表头
            if len(rows) < 8:
                fails.append(f"原文对照表只有 {len(rows)} 行（至少 8 行：钩子、You see、挖苦、时间升级、Wait、比喻、揭晓、结尾……）")
            bad = [r[:40] for r in rows if not any(k in r for k in known)]
            if bad:
                fails.append("原文对照表这些行没写依据的原文文件：" + " | ".join(bad))
            for k, path in must.items():
                if k not in sec:
                    fails.append(f"原文对照表没引用 {path}：四份 Ricks 原文都要对照")

    # 1 一句话复述
    ol = beats.get("one_line", "")
    if beats and not ol:
        fails.append("one_line 为空：说不出一句话复述就换角度")
    elif ol and len(norm(ol)) > 15:
        warns.append(f"one_line {len(norm(ol))} 个词，超过 15")
    # 2 情绪
    emo = beats.get("emotion", "").lower()
    if beats and emo not in ("surprise", "anger", "awe", "humor"):
        fails.append(f"emotion='{emo}'：只能选 surprise / anger / awe / humor（高能量情绪，不做悲情）")
    # 3 可吵的点
    if beats and not beats.get("argue"):
        warns.append("argue 为空：新闻类靠评论扩散，给评论区留一个会站队的点")

    # 5 第一句
    first = norm(sents[0]) if sents else []
    if len(first) > 12:
        fails.append(f"第一句 {len(first)} 个词（上限 10，宽限到 12）：{sents[0][:80]}")
    elif len(first) > 10:
        warns.append(f"第一句 {len(first)} 个词，目标 ≤ 10")

    # 总词数
    if n < 150 or n > 200:
        (warns if 130 <= n <= 215 else fails).append(f"总词数 {n}（目标 150–200，片长 45–60 秒）")

    # 7 罗列句
    lst = [s for s in sents if s.lower().replace("’", "'").startswith(LIST_STARTS)]
    if lst:
        warns.append("像罗列的句子（改成 but / therefore 接上一拍）：" + " | ".join(x[:50] for x in lst))
    bt = sum(1 for s in sents if re.match(r"(but|so|therefore|until|then|wait|still|yet|instead)\b", s.lower()))
    info.append(f"but/so/then/wait 开头的句子 {bt}/{len(sents)}")

    # CTA
    if CTA.search(text):
        fails.append("结尾不许喊关注 / 订阅")

    # 11 和观众有关（EP08 教训：v1 用 they 讲机构，Chris 改成“你的银行账户”才对）
    head = " ".join(norm(" ".join(sents[:2])))
    if not re.search(r"\b(you|your|you're|yours)\b", head):
        fails.append("前两句没有 you / your：开头要先碰观众自己的东西（钱、手机、饭、房子、工作）")
    if beats and not beats.get("about_you"):
        fails.append("story_beats.json 缺 about_you：一句话写清这件事碰到观众生活里的什么")

    # 12 数字要能懂（EP08 教训：“原子数的三次方”观众听不懂）
    abstract = re.findall(r"\b(cubed|squared|to the power|digits?|exponent\w*|quadrillion|quintillion|sextillion|googol)\b", text, re.I)
    bignum = [m for m in re.findall(r"\d[\d,]*", text) if len(m.replace(",", "")) >= 7]
    if abstract or bignum:
        fails.append("旁白里有观众听不懂的数字（" + ", ".join(abstract + bignum) + "）：换成一个看得见的场面 + 结果")

    # 13 开场奇观（EP08 教训：第 0 帧原来是手机小锁，不够抓眼）
    f0 = beats.get("frame0", "") if beats else ""
    if beats and (not f0 or not beats.get("frame0_why")):
        fails.append("story_beats.json 缺 frame0 / frame0_why：写第 0 帧画面，并说明它为什么是全片最抓眼、能当封面、一眼认得出、正在动")

    # 时间：有 words.json 用真实时间，否则按词序
    times = None
    if wordsf.exists():
        w = json.loads(wordsf.read_text(encoding="utf-8"))
        if isinstance(w, dict):
            w = w.get("words", w)
        key_w = "w" if "w" in w[0] else ("word" if "word" in w[0] else "text")
        key_s = "s" if "s" in w[0] else "start"
        key_e = "e" if "e" in w[0] else "end"
        wt = [(norm(x[key_w]), x[key_s], x[key_e]) for x in w]
        flat, times = [], []
        for t, s, e in wt:
            for tok in t:
                flat.append(tok)
                times.append((s, e))
        toks_t = flat
        dur = times[-1][1] - times[0][0]
        wps = len(w) / dur
        gaps = [w[i + 1][key_s] - w[i][key_e] for i in range(len(w) - 1)]
        long_gaps = sum(1 for g in gaps if g > 0.4)
        info.append(f"旁白 {dur:.1f} 秒，{wps:.2f} 词/秒，>0.4 秒停顿 {long_gaps} 处")
        if wps < 3.2:
            (warns if wps >= 3.0 else fails).append(f"语速 {wps:.2f} 词/秒（门槛 ≥ 3.2）")
        if long_gaps > 6:
            (warns if long_gaps <= 10 else fails).append(f">0.4 秒停顿 {long_gaps} 处（门槛 ≤ 6，用 tighten_voice 只剪静音）")
        if dur > 62:
            fails.append(f"旁白 {dur:.1f} 秒，超过 60 秒上限")
    else:
        toks_t = toks
        info.append("没有 words.json：位置按词序估算，录完旁白再跑一遍")

    def pos(i):
        if times:
            return (times[i][0] - times[0][0]) / (times[-1][1] - times[0][0])
        return i / max(1, len(toks_t))

    def tail_after(i_end):
        if times:
            return times[-1][1] - times[i_end][1], "秒"
        return (len(toks_t) - 1 - i_end) / 3.4, "秒（按 3.4 词/秒估）"

    # 8 揭晓位置 + 9 揭晓后尾巴
    rv = beats.get("reveal", "")
    if beats and not rv:
        fails.append("reveal 为空：写出主揭晓那句的原文片段")
    elif rv:
        i = find_phrase(toks_t, rv)
        if i < 0:
            fails.append(f"稿子里找不到揭晓句片段：{rv}")
        else:
            p = pos(i)
            info.append(f"主揭晓在 {p*100:.0f}%")
            if p < 0.75 or p > 0.92:
                fails.append(f"主揭晓在 {p*100:.0f}%（要 80–88%，不早于 75%）")
            elif p < 0.80 or p > 0.88:
                warns.append(f"主揭晓在 {p*100:.0f}%，目标 80–88%")
            # 揭晓句结束 = 揭晓片段之后第一个句末
            j = i
            seen = 0
            for k, s in enumerate(sents):
                seen += len(norm(s))
                if seen > i:
                    j = seen - 1
                    break
            # 揭晓有好几句时，用 reveal_end（揭晓最后一句的原文片段）定揭晓结束
            re_ = beats.get("reveal_end", "")
            if re_:
                k2 = find_phrase(toks_t, re_)
                if k2 < 0:
                    fails.append(f"稿子里找不到 reveal_end：{re_}")
                else:
                    seen = 0
                    for s in sents:
                        seen += len(norm(s))
                        if seen > k2:
                            j = seen - 1
                            break
                    info.append(f"揭晓段 {pos(i)*100:.0f}%–{pos(j)*100:.0f}%")
            t, unit = tail_after(j)
            info.append(f"揭晓句之后还有 {t:.1f} {unit}")
            if t > 6:
                fails.append(f"揭晓后还有 {t:.1f} {unit}：最多一句回扣（≤ 3–4 秒）")
            elif t > 4:
                warns.append(f"揭晓后还有 {t:.1f} {unit}，目标 ≤ 3–4 秒")

    # 10 契诃夫清单
    for su in beats.get("setups", []):
        a_i = find_phrase(toks_t, su.get("setup", ""))
        b_i = -1
        p_ = norm(su.get("payoff", ""))
        if a_i >= 0 and p_:
            for k in range(a_i + 1, len(toks_t) - len(p_) + 1):
                if toks_t[k:k + len(p_)] == p_:
                    b_i = k
        if a_i < 0:
            fails.append(f"埋点「{su.get('name')}」在稿子里找不到：{su.get('setup')}")
        elif b_i < 0:
            fails.append(f"埋点「{su.get('name')}」没兑现（之后找不到：{su.get('payoff')}）")
        elif pos(b_i) < 0.75:
            warns.append(f"埋点「{su.get('name')}」在 {pos(b_i)*100:.0f}% 就兑现了，最后一次兑现最好在揭晓附近")
        elif a_i >= 0 and pos(a_i) > 0.75:
            warns.append(f"「{su.get('name')}」到 {pos(a_i)*100:.0f}% 才第一次出现：结尾才出的新东西要提前埋")

    print(f"== story_lint: {ep} ==")
    for s in info:
        print("  ·", s)
    for s in warns:
        print("  WARN", s)
    for s in fails:
        print("  FAIL", s)
    print("结果：", "不过（先改稿）" if fails else ("过（有 WARN，写明理由）" if warns else "过"))
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
