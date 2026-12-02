# 每集固定十步工作流（最高优先，必须照做）

1 选题写故事 → 2 ElevenLabs 旁白 → 3 Whisper 逐词时间 → 4 角色造型 → 5 three.js 预演并自检到没毛病 → 6 造 3D 世界（无逻辑错误）→ 7 渲染 → 8 ElevenLabs MCP 音效（压在旁白之下）→ 9 Remotion 字幕 → 10 全部组装。

# 按阶段开工（2026-12-01 起，取代“每个会话完整读交接文件、指南、错题本”）

每集拆成三个阶段线程（12-02 Chris 改成四段：① 故事和旁白 ② 角色和分镜 ③ 3D 世界 ④ 渲染和收尾；②③ 都读 `2_scene.md`），每个线程只读三样：共用页（下面一行自动载入）+ 本阶段开工包 + 本集 `Out\epNN-名字\handoff.md`。
- 第 1 段 故事和旁白（十步 1、2、3 前半）：读 `Out\stages\1_story.md`
- 第 2 段 镜头和场景（3 后半、4、5、6、渲染估算）：读 `Out\stages\2_scene.md`
- 第 3 段 渲染和收尾（7、8、9、10）：读 `Out\stages\3_finish.md`
- 不是做某一集的会话（研究、修工具、改渲染代码）：只读共用页，用到哪条规矩再查开工包或档案的那一节。

第一条回复说明本集在第几步、本阶段要落实的条目（引开工包编号）。频道风格已定型（共用页“频道当前风格”：纯代码 Three.js 精细场景 + Roblox R15 积木人 + Roblox 现成脸（12-02 起只用 Gemini 脸 gem_*）、表情搞笑夸张），不要再问 Chris 是不是卡通集；toon-style 技能只在 Chris 明说做卡通版时加载。ElevenLabs 连接器开工先核对旁白、音效、音乐工具在不在。

完整档案（不再整份读、12-01 起不再同步新规矩）：`Out\next-episode-brief.md`（交接文件）、`WORKFLOW.md`、频道制作指南 https://claude.ai/artifact/8q1ada16EKEkmmgW33xHBo 、`Out\错题本.md`（错题本继续追加新错）。

Chris 说「结束会话」时：新规矩写回本阶段开工包（跨阶段的写共用页），Chris 指出的错追加进错题本，更新本集 handoff.md；第 3 段收尾整集时另在频道制作指南迭代表补一行。细则见共用页最后一节。

开工包改了以后复制到 Chris 的私有仓库 christczp-a11y/Simulator 的 main 分支 `stages\`（云端会话读那份）；开工前先拉 main，云端补过的内容同步回 `Out\stages\`。

不动 api-keys.env、harbor-radio、SHORT 里的私人视频；装任何东西先问 Chris。

@stages/0_common.md

（云端副本说明：这里是 Simulator 仓库，开工包在仓库根目录 `stages\`，交接文件、WORKFLOW、错题本也在根目录；文中的 `Out\`、`threejs\` 等路径指 Chris 电脑上的 C:\YouTubeNewscopia。）
