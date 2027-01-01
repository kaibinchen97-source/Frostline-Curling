# Frostline · 冰线冰壶

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/kaibinchen97-source/Frostline-Curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/kaibinchen97-source/Frostline-Curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

[项目仓库 · kaibinchen97-source/Frostline-Curling](https://github.com/kaibinchen97-source/Frostline-Curling) · [make.fun 冰壶赛事](https://make.fun/bounty/best-curling-game-20261228-2125) · [MIT 许可证](LICENSE)

赤峰与蓝湾在同一条冰道上争夺圆心。试着把一壶留在大本营前挡住中路，再用旋转绕开防守壶。最后一投是争取多得一分，还是清空大本营，把后手留到下一局？

An original offline curling game for desktop browsers. Play eight ends against the computer or share a mouse with a friend. Draw, guard, sweep and take out stones on a top-down Canvas sheet.

![赤峰投出顺时针旋转壶，刷冰延长滑行](screenshots/1-sweep.jpg)

## 开始比赛

下载仓库 ZIP 并解压，或克隆仓库。保留目录结构，用桌面 Chrome 打开 [game/index.html](game/index.html) 即可离线游玩。游戏不需要安装依赖、构建或连接网络。也可用 Node.js 22.18 或更高版本在项目根目录运行本地服务器。

```sh
node serve.ts
```

访问 [本地冰道](http://127.0.0.1:8080/)。用 Ctrl+C 停止服务器。README 中的赛事徽章由文档阅读器加载，游戏运行时只读取本地文件。

默认人机标准档，玩家执红先投。点击顶部模式按钮，可选择新手、标准、挑战或本地双人，也可指定首局后手。新手档的 AI 出手误差较大，玩家滑行时会看到停刷预测虚圈。各档使用相同冰道、碰撞与计分规则。

## 投出第一壶

1. 按住冰面拖动。水平方向设定力度，竖直方向调整偏移。没有障碍时，居中、直线、82% 力度约能到达圆心。
2. 看虚线末端。黄色表示预计停点，青色表示首次接触点，红色提示短壶或出界。松开鼠标投壶。要取消，按 Esc 或移出冰面再松开。
3. 滑行时再次按住冰面、刷冰按钮或空格。刷冰会让冰壶走得更远、弯得更少。松手后效果逐渐消退。首次碰撞后停止刷冰。

| 操作 | 键盘 |
| --- | --- |
| 上下偏移、减小或增大力度 | ↑ ↓、← → |
| 逆时针向上弯、直线、顺时针向下弯 | Q、W、E |
| 从当前设置投壶 | 空格 |
| 刷冰 | 出手后重新按住空格 |
| 暂停或继续 | P，或 Esc |
| 打开或关闭说明 | H |
| 重新开始，需确认 | R |

暂停后选择「退出比赛」进入比赛设置，确认开始新比赛才会清空进度。刷新页面会重置比赛，游戏没有跨会话存档。

## 看懂比分

- 双方每局各投 8 壶，交替出手。金色 HAMMER 标记最后投壶的一方。上方大数字是累计比分，局次栏按红方在前、蓝方在后显示最近八局的分数。
- 触及大本营外圈也有效。某方比对方最近有效壶更靠近圆心的壶，每壶 1 分。最近壶等距或营内无壶则为空局。额外壶等距时只计严格更近的壶。
- 得分方下局先手，空局保持原后手。固定打满 8 局。总分相同则继续加局，直至分出胜负。
- 触边线或完全越过底线的壶出界。未完全越过远端前掷线的投出壶移除，撞壶例外。
- 全局前五次投掷期间，对方位于远端前掷线与圆心横线之间、大本营外的防守壶受保护。撞壶后合法留在前掷线附近的壶也受保护。金圈提示受保护壶。直接或间接将其击出会消耗本投，移除投出壶并恢复其余壶位。第六投解禁。局末金圈改为标出得分壶。

本作采用压缩的俯视冰道，始终向右投掷。规则参考 [World Curling 2026](https://worldcurling.org/wp-content/uploads/2026/10/Rules-of-Curling-2026.pdf) 的 R2、R6、R12。本赛制允许保护期内合法移位，未启用额外的 R7 中线禁移规则。模拟异常超时或碰撞计算超限时，系统会提示重投并恢复投前状态。

## 实机画面

| 弧线瞄准 | 碰撞 | 局末结算 |
| --- | --- | --- |
| ![瞄准对方壶或目标区](screenshots/2-aim.jpg) | ![冰壶接触与动量传递](screenshots/3-impact.jpg) | ![得分壶和下一局后手](screenshots/4-end.jpg) |

## 项目结构与打包

游戏资源位于 `game/`。入口 `index.html` 加载本地样式和以下脚本。

| 文件 | 职责 |
| --- | --- |
| `js/main.js`、`js/ui.js` | 输入、暂停、比赛控制、记分牌和菜单 |
| `js/renderer.js` | Canvas 冰面、壶体、轨迹、刷痕和碰撞 |
| `js/physics.js`、`js/sweeping.js` | 每秒 120 步的运动模拟、连续碰撞检测和刷冰 |
| `js/curling.js`、`js/scoring.js` | 投掷、犯规复位、局分、后手和加局 |
| `js/ai.js` | 在壶位副本上试投，选出方向、力度、旋转和刷冰时长 |

根目录 `main.ts` 使用 Kit 的 `vendor/makefun-game.ts` 生成 dossier。运行游戏无需执行打包。要复核打包，请把输出指向一个新的空目录，避免旧截图混入。

PowerShell

```powershell
$env:MAKEFUN_OUTPUT_DIR = Join-Path $PWD 'out'
node main.ts
```

macOS 或 Linux

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

生成 `out/game/`、`out/screenshots/` 和 `out/dossier.json`。本地打包不会上传文件。游戏使用 [MIT 许可证](LICENSE)，保留 Kit 原始许可声明。
