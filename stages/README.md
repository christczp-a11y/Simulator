# 阶段开工包（2026-12-01 起）

每集拆成三个线程（12-02 起四段：第 2 段拆成 ② 角色和分镜、③ 3D 世界，都读 `2_scene.md`），每个线程只读本页说的三样东西，省掉每次重读十几万字的档案。

| 线程 | 做十步里的 | 开工读 |
|---|---|---|
| 1 故事和旁白 | 1、2、3 前半（到 words.json） | `0_common.md` + `1_story.md` + 本集 `handoff.md` |
| 2 镜头和场景 | 3 后半（镜头表）、4、5、6、渲染估算 | `0_common.md` + `2_scene.md` + 本集 `handoff.md` |
| 3 渲染和收尾 | 7、8、9、10 | `0_common.md` + `3_finish.md` + 本集 `handoff.md` |

- `handoff_template.md`：第 1 段开工时复制成 `Out\epNN-名字\handoff.md`，每段结束写自己那一节。
- 完整档案（不再整份读、不再同步新规矩）：`Out\next-episode-brief.md`、`WORKFLOW.md`、频道制作指南、`Out\错题本.md`（错题本继续追加新错）。
- 规矩的正本是这几份开工包；“结束会话”时把新规矩写回对应阶段的包。改完复制到 Simulator 仓库 main 的 `stages\`。
- `COVERAGE.md`：每份研究、拆解、Chris 的决定落在哪个包的哪一条（读的程度逐行注明）。改开工包时同步改这张表。
- **各段必读原文清单**（12-02）：每段只读自己那张清单上的原文，清单在各开工包开头，总表在 `0_common.md`“各段必读原文和依据对照表”。② ③ ④ 用 `tools\stage_read.py` 拼合订本、`tools\basis_lint.py` 查依据对照表；① 用 `tools\story_read.py` 和 `story_lint.py`。
