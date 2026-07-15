# A Leaf, A Tao — 一叶一道

> **愿你我如叶，各有其道。**

一个融合手势识别与禅意交互的网页应用。通过摄像头捕捉手部动作，在空中"捡起"飘落的树叶，阅读树叶上的智慧语录。

## ✨ 功能特性

- 🌿 **手势交互** — 基于 MediaPipe Hands 的实时手势识别，用食指靠近树叶即可"捡起"
- 🖐️ **握拳撒叶** — 握拳后张开手掌，让树叶重新飘落
- 📷 **摄像头切换** — 支持前后摄像头切换
- 🍃 **三种叶片** — 陪伴叶、经典叶、公益叶，每片叶子蕴含不同的人生智慧
- 🎨 **精美视觉** — 菩提树背景、多种叶片形态、流畅动画

## 🚀 快速开始

### 方式一：直接运行

双击 `start_server.bat`（需要 Python 3）

### 方式二：命令行

```bash
# 启动本地服务器（任选其一）
python -m http.server 8080
# 或
npx serve .
# 或使用 VS Code Live Server 插件
```

然后在浏览器访问 `http://localhost:8080`

> **注意：** 摄像头功能需要 HTTPS 或 localhost 环境。

## 🛠️ 技术栈

- **手势识别：** MediaPipe Hands
- **前端：** 原生 HTML/CSS/JavaScript
- **视觉：** SVG 矢量树 + CSS 动画

## 📁 项目结构

```
一叶一道/
├── index.html          # 主页面
├── app.js              # 核心逻辑（手势识别、叶片交互）
├── data.js             # 叶片语录数据
├── styles.css          # 样式与动画
├── hands.min.js        # MediaPipe Hands 库
├── start_server.bat    # Windows 快速启动脚本
└── assets/
    └── images/         # 图片资源（叶片、树、背景）
```

## 🏆 参赛信息

本项目参加 **Trae AI 创造力大赛**。

## 📄 许可

MIT License

---

*别怕，来捡起属于你的叶子吧，看看这次的脉络会指向何方。*
