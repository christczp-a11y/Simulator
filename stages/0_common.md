# 共用页（每个阶段线程开工都读，故意写短）

2026-12-01 起每集拆成三个阶段线程。每个线程只读：**本页 + 本阶段开工包 + 本集 `handoff.md`**。
`Out\next-episode-brief.md`（交接文件）、`WORKFLOW.md`、频道制作指南、`Out\错题本.md` 是 12-01 之前的完整档案，不再整份读；开工包里写着“需要时查第 X 节”的，做到那一步再只查那一节。

**频道名：Newscopia（写死，Chris 12-01）**。品牌、片尾、字幕卡、发布文案、缩略图、文件夹、代码注释里一律写 Newscopia，不写任何旧名；看到旧名的地方顺手改掉。唯一例外是本机已有的旧文件夹路径（如品牌素材 `SHORT\LastSecond-Brand\`），路径照原样引用，但文字里不把它当频道名。
频道定位：新闻还原竖屏 Shorts，1080×1920，24 fps，英文旁白。项目文件夹 `C:\YouTubeNewscopia`（遇到旧文件夹名的路径就改成这个）。本集文件夹 `Out\epNN-名字\`。技术路线：纯代码 Three.js（WebGPU + TSL），本机 1660 Ti 渲，不用 Blender、不用 Colab。

## 频道当前风格（定型，和 EP08 一样，每集照用，不许再问 Chris“是不是卡通集”）
1. **画面**：纯代码 Three.js 精细 3D 场景（最新 three + WebGPU + TSL），场景按新闻发生的真实地点、真实年代搭，密、有生活痕迹（2_scene.md D 节）。
2. **人物**：Roblox R15 积木人（`threejs\r15\`，比例、衣服画法见项目记忆“R15 积木角色分支”）；脸用 **Roblox 官方现成脸贴图**（`threejs\r15\data\faces\`，表情库 + 切换过渡 + 眨眼由「角色升级」线程接进 `face.js` / `faceanim.js`），**不自己画脸**；表情要**搞笑、夸张、抽象，不要太克制**（Chris 12-01：“现在的太克制了，不够搞笑抽象”“roblox 都有现成的”）。表情跟着旁白的意思变（约每 0.3–0.8 秒一次），旁人要有反应。
3. **光和材质**：look 4 的规矩（2_scene.md D0）；look 4 整片渲染页做出来之前，整片用 look 3 渲。色彩中性明亮，不推蓝紫、不加暗角，不参考 Ricks 的色彩（Chris 11-29）。
4. **讲故事**：学 RicksClips 的讲法（一个人、一个诡计、一个反转，he / you，“You see,”，“Wait…?”，日常比喻），不学它的画风和色彩。
5. **字幕和 2D**：Inter Tight 小写粗体（subscribe 那种），字幕带 y 1180–1400，品牌五色（3_finish.md C 节）。
6. **旁白**：Johnny Kid Serious（`8JVbfL6oEdmuxKn5DK2C`，eleven_v4）；背景音乐每集都加。
7. **toon-style 技能和 `toon\` 卡通风格包**（2D 豆头角色卡 + Blender 场景）是 11-26 的旧方向，**正式集不用、不加载**；只有 Chris 明说“这集做卡通版”才用。`toon\docs\` 里的 Ricks 研究（02、03、07）是讲故事和动态密度的参考，要点已并进各开工包；`09_LOOK_SPEC.md` 的“暖主光冷紫阴影”和字幕“画面正中 1–3 词”不适用于正式集。

## 三个阶段

| 阶段 | 十步里的哪几步 | 开工包 | 交给下一段的东西 | 结束关口 |
|---|---|---|---|---|
| 1 故事和旁白（现有「故事」线程） | 1 选题写故事、2 旁白、3 前半 Whisper 逐词时间 | `1_story.md` | `story.md`、`story_beats.json`、`vo\script.txt`、`vo\voice.wav`、`vo\words.json` | Chris 点头故事（第 1 步停）+ 听过旁白 |
| 2 镜头和场景 | 3 后半镜头表、4 角色、5 预演、6 造世界和光、7 前的渲染估算 | `2_scene.md` | `shots.csv`、`previz\shot_design.json`、`previz\shots.json`、`previz\selfcheck.md`、场景代码、风格帧、`set_detail_check.md`、`render_estimate.md` | Chris 点头渲染估算（第 7 步停） |
| 3 渲染和收尾 | 7 渲染、8 音效和音乐、9 字幕、10 组装和发布包 | `3_finish.md` | 成片、手机版、缩略图、发布文案、README | Chris 收片（第 10 步停） |

第 2 段最长：预演过关（第 5 步“停”，Chris 点头）后可以换一个新线程续做第 6 步，读同一份 `2_scene.md` + handoff。别再切得更碎。

## 开工三件事
1. 读本页、本阶段开工包、本集 `handoff.md`（第 1 段开工时从 `Out\stages\handoff_template.md` 复制一份建好）。
2. 第一条回复写：本集在第几步；本阶段要落实的条目（引开工包编号）；handoff 里上一段留下的未决事项。
3. 风格按上面“频道当前风格”，不用开工时再确认；toon-style 不加载（除非 Chris 明说做卡通版）。

## 通用硬规矩（每段都适用）
1. 十步顺序不变、不跳步；标“停”的地方等 Chris 点头。
2. 给 Chris 看任何东西之前先按本阶段自检清单查完、改完重查，回复里写明查了什么、改了什么。不许让 Chris 第一个发现错。
3. 给 Chris 看的更新放本集网页墙（每集一个 Artifact，同一链接重发；同一步每一版都留，最新在上，写改了什么和 Chris 的意见）。回复只贴链接和一句改了什么。
4. 渲染预算：单帧 ≤ 2 秒，全片 ≤ 1 小时。开渲前报全片估算（每镜 `--bench` 实测 × 帧数）；超过 1 小时不开渲，先改做法再找 Chris。
5. 闸门 `.claude\hooks\gate.py`：缺 `previz\selfcheck.md`、`set_detail_check.md`、`render_estimate.md` 不许整段渲染；音效只能先加载 sound-effects 技能再走 ElevenLabs MCP。被拦就补步骤，不许改写命令躲正则。
6. Chris 点名的工具、技能必须实际调用，装好不算数；清单里写“用了某技能”要有调用记录（EP05 的教训）。
7. 事实：每个数字带来源，没公开的标 ILLUSTRATIVE；空间事实（谁在哪侧、往哪走）两个来源互证；没核对过不许说“核对过”，只能说“我推断”。
8. 结构性、技术性的取舍自己判断、直接做，说一声做了什么（Chris 11-30、12-01）；只有改变目标的事才拿给他定。
9. 不动 `api-keys.env`、`harbor-radio`、`SHORT` 里的私人视频；装任何东西先问 Chris。
10. Chris 的话记进规矩前先确认意思，不自己加规矩（错题本一·五 EP05 卡通版）。
11. ElevenLabs 生成（旁白、音效、音乐）**每样只生成 1 次**，`generations_count: 1`，不许一次出多版来挑；要多出先问 Chris（12-01）。音效和音乐先用全频道共用库 `Out\sfx_library\`，能循环就循环，库里没有才生成（3_finish.md B0）。下载的 3D 模型和贴图同样先用共用模型库 `Out\model_library\`，库里没有才下载，下完收进库（2_scene.md D1 第 3b 条）。

## 交接
- **自动接力**：一段到了结束关口、Chris 点头后，本线程写完 handoff 本段那一节，马上给项目助手发一条消息：“请开本机线程『EPNN 第 N+1 段：镜头和场景 / 渲染和收尾』，开工读 `Out\stages\0_common.md`、`Out\stages\<包>.md`、`Out\epNN-名字\handoff.md`”。Chris 不用自己开线程、不用转述。第 2 段在预演过关后要换线程续做时也这样发。第 3 段收尾后，请项目助手通知「故事」线程可以开下一集。
- 本集 `handoff.md`：每段结束时写自己那一节（产出路径、Chris 点头了什么、还没定的、给下一段的提醒），下一段只读它，不翻上一段的聊天记录。
- 上一段线程结束后有新的修改（比如第 3 段发现要回改场景），在 handoff 的“回改记录”加一行，谁改谁写。

## Chris 说“结束会话”时
1. 本阶段的新规矩、提速办法、风格决定，写进本阶段开工包对应的条目（改原条，没有对应条才新加一条，注日期）；跨阶段的写进本页“通用硬规矩”。
2. Chris 这次指出的错，追加进 `Out\错题本.md` 对应类别（错题本继续当完整错误档案），同时在开工包相关条目里加一句“以后怎么做”。
3. 更新本集 `handoff.md` 本段那一节。
4. 第 3 段收尾整集时，另在频道制作指南（https://claude.ai/artifact/8q1ada16EKEkmmgW33xHBo）第一节迭代表补一行这一集。
5. 交接文件、`WORKFLOW.md`、指南的其他章节不再同步（12-01 起冻结为档案）。开工包改了以后，复制到 Simulator 仓库 main 的 `stages\`（云端会话读那份）。`fe\Simulator` 平时停在别的分支、有未提交改动，别在那里切分支：在草稿目录 `git clone --branch main` 一份，复制、提交、推送。写 Windows 路径别让反斜杠被当成转义（`\r`、`\t`、`\a`、`\f` 曾把 research、tools、analysis、flickcheck 吃掉），写完查一遍控制字符。
