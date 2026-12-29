# 一起改进同声

欢迎工友、设计师、测试人员和开发者一起试用。第一次贡献可以从一段不清楚的文案、一张示意图或一次可复现的操作开始。

## 先试一个小场景

下载 [单文件演示](https://github.com/albertwangkaibo/tongsheng-offline/releases/latest/download/index.html)，用 Chrome 或 Edge 打开。试试选「同城」后再发帖，看看能否一眼分清浏览筛选与发帖时显示的城市。也可以挑选 [适合第一次参与的议题](https://github.com/albertwangkaibo/tongsheng-offline/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22)。

- **反馈体验**。用 [问题表单](https://github.com/albertwangkaibo/tongsheng-offline/issues/new/choose) 写下操作步骤、预期、实际结果和浏览器。提建议时说清谁会用到、在哪一步需要帮助。
- **保护隐私**。GitHub Issue 和 PR 会公开显示你的 GitHub 用户名和提交内容。只用虚构例子，截图请裁去账号、文件路径和真实资料。不要上传浏览器存储、密码、真实聊天记录或未核对的反馈导出文件。应用内的反馈不会自动传到 GitHub。
- **交流衍生作品**。欢迎介绍你解决的问题、保留或修改的功能，附上公开仓库或截图。无需提供职业、单位或所在地。

## 提交代码

1. [Fork 仓库](https://github.com/albertwangkaibo/tongsheng-offline/fork)，克隆你的副本，基于 `main` 建立一个分支。较大的改动可先开 Issue 讨论。
2. 使用 Node.js 24，安装依赖，执行以下检查。浏览器测试使用本机已安装的 Chrome，也支持设置环境变量 `BROWSER_CHANNEL=msedge` 改用 Edge。

```sh
npm ci
npm run build
npm test
npm run test:ui
```

3. 打开根目录的 `index.html`。界面改动请检查桌面和窄屏下的键盘操作、文字换行及弹窗是否可滚动。测试产生的截图在 `.qa/` 中。
4. 源码改动请一并提交构建出的 `index.html`。在 Pull Request 说明改了什么、如何验证、会不会影响旧版数据。不要提交个人配置、真实记录和依赖目录。

## 从哪里开始读代码

| 文件 | 功能 |
| --- | --- |
| `src/app.jsx`、`src/card.jsx` | 导航、动态、筛选与本机状态 |
| `src/model.js`、`src/seed.js` | 数据规则、旧记录迁移和虚构样例 |
| `src/assembly.jsx`、`src/roles.jsx` | 工友议事、分类发言和职业标签 |
| `src/discover.jsx`、`src/messages.jsx`、`src/jobs.jsx` | 标签与同城、临时对话、技能互助 |
| `src/photo.jsx`、`src/feedback.jsx` | 配图遮挡、用户反馈与导入导出 |
| `src/vault.js`、`src/lock.jsx` | 本机加密和解锁 |
| `build.mjs`、`tests/` | 单文件构建、数据与浏览器测试 |

主项目保持单文件、离线、免注册，使用虚构样例。请避免收集真实身份、自动定位、追踪统计和针对个人的内容。保持讨论自愿、非暴力并尊重不同意见。

## 创建独立项目

欢迎基于 [MIT 许可](LICENSE) 修改和分发。请在副本中保留版权和许可声明，以及随包附带的第三方许可。欢迎自行命名并说明与同声的关系。如果改变了数据保存或网络行为，请同步更新醒目的隐私提示。
