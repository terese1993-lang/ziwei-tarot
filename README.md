# 赛博星盘测试 · 紫微塔罗

深靛星夜与暖琥珀金的中文排盘工具。Web 和微信小程序共用 `shared/core`，在设备上完成计算。无需账号、数据库或外部 AI 接口。

- **八字紫微**　输入出生日期与时分，查看四柱、十二宫、主星和推演依据。可用示例盘体验。
- **专属每日黄历**　结合命盘和选定日期，给出配色、方位、数字与三件日常小事。前后翻页可比较不同日期，展开查看依据。首页日期按北京时间计算。
- **原创塔罗与牌灵**　78 张宣白松绿插画，支持正逆位、单牌、三牌、五牌和 20 题牌灵测试。手记可下载，分享前可核对牌面。
- **古籍与星曜**　Web 端支持按书目、章节与关键词查阅整理资料。

本项目供传统文化学习与休闲体验。公开版没有云端登录、管理后台或跨设备同步。出生资料在页面内计算，选择保存命盘才会把宫位与星曜摘要写入当前浏览器。公共设备上请清除本次资料，并在手记中解除已保存的关联。

## 运行

使用 Node.js 24、npm 和 Git。在仓库根目录执行以下命令。

```sh
npm ci
npm run dev
```

浏览器访问 http://localhost:3000 。运行测试和生产构建时使用以下命令。

```sh
npm run typecheck
npm test
npm run test:core
npm run build
npm run build:wechat
```

Web 使用 Next.js 静态导出，产物为 `out/`。在 Vercel 从个人仓库导入，使用 Next.js 预设和默认根路径。静态托管需支持子目录默认文档 `index.html`。部署到 CloudBase 的独立路径时，构建前将 `NEXT_PUBLIC_BASE_PATH` 设为对应路径（例如 `/ziwei-tarot`，末尾不带斜线），仅将 `out/` 内文件上传到该目录。根路径构建请移除此变量。请勿上传本机配置或历史归档。

微信构建依赖系统 tar。用微信开发者工具导入 `dist/personal-wechat/wechat/`，默认使用游客 AppID。若要在 Windows 运行编译和页面回归，另行安装开发工具后执行测试。

```sh
npm install --no-save --package-lock=false miniprogram-compiler@0.2.3 miniprogram-ci@2.1.31
npm run test:wechat
```

微信脚本只做本地构建与验证，不上传或送审。微信与 Web 共用计算逻辑、黄历文案、牌阵与牌灵规则，各自保留界面和设备交互。

## 来源与许可

- 基于 [Renhuai123/ziwei-doushu](https://github.com/Renhuai123/ziwei-doushu) 的紫微算法及古籍整理开发。代码沿用 [MIT](LICENSE)，保留 Copyright (c) 2026 紫微研究。上游样本数据集另见 [DATASET-LICENSE](DATASET-LICENSE)，本仓库未附该数据集。
- 八字与古籍的来源、固定版本和整理记录见 [清单](third_party/integration-manifest.json)、[bazi-pro 许可](third_party/bazi-pro.LICENSE.txt) 和 [bazi-wiki 说明](third_party/bazi-wiki-README.md)。
- 宫位解读的课程整理部分参考 [天纪语料](https://github.com/Renhuai123/nihai-tianji-corpus/tree/462faa4c70af40b8b87ad82ffa82a5823a485e94)，改编涉及的规则摘要和解读文字按 [CC BY-NC-SA 4.0](docs/tianji-ziwei/LICENSE.md) 共享。未附课程原文库。牌义与牌阵参考 [Tarot-Reading-Web](https://github.com/LeeBigelow/Tarot-Reading-Web)。
- [原创牌面及美术说明](public/toy-full-clean/credits.md)与[依赖许可](public/toy-full-clean/licenses.md)。牌面、插画和第三方资料不随代码 MIT 许可一并授权。星夜版日常文案采用 Gemini v2.0 整理稿，以本地 JSON 随包提供。
