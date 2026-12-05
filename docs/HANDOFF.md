# Home Alone AI（homealoneai.app）— D 线交接

需求依据：`~/Projects/哥飞知识库/HANDOFF-AI特效新词线-2026-12-01.md`（A 线出的 HANDOFF）。本文件是 D 线的唯一依据，每做完一步就更新。

## 目标（不变）
抢 **home alone ai**：同名域名 → 当天上线并提交 GSC → 上线当天开始做外链 → 后补功能和内页。窗口约到 12/25。**这条线拼的是速度**，不用 A 线的"技术门槛"标准评估。

## 已定（2026-12-01 Jiayi）
- 域名 **homealoneai.app**（Jiayi 自己买）
- 收款 **Creem**（代收代缴税），订阅 Starter $9.90/月 = 100 积分，Pro $19.90/月 = 220 积分
- 模型 **fal.ai** 一个 key：照片步骤用 Nano Banana 2 edit，视频步骤用 Kling O3 standard 图生视频（5 秒，带声音）
- 先付费后生成；登录用 Google + 邮箱链接（邮件走 Resend）

## 产品
- 照片特效 2 积分（约 $0.04–0.08 成本）；视频特效 10 积分 = 两步：Nano Banana 把用户放进 1990 场景（竖版 9:16）→ Kling 做 5 秒带声音视频（约 $0.56）。Pro 用满 22 条视频成本约 $13，毛利偏薄但大部分人用不满。
- 6 个特效（`lib/effects.js` 是唯一配置，提示词、积分、模型都在里面）：
  Aftershave Scream Video（主推）/ Scream Photo / 90s Christmas Movie Still / Booby-Trap Defender（照片）/ Booby-Trap Video / 1992 New York Christmas Video
- 页面（`src/pages.json`）：首页 home alone ai、/home-alone-scream-ai/、/home-alone-ai-photo/、/home-alone-ai-video/、/home-alone-ai-trend/（免费提示词 + 教程，接信息类搜索，含麦当劳视频那类问题的 FAQ），另有 /pricing/ /privacy/ /terms/。
- **版权/商标边界**：不用影片截图、原声、角色名、演员；提示词只描述"1990 圣诞喜剧的画面风格"；页脚和 FAQ 写明非官方、与 20th Century Studios / Disney 无关。HANDOFF 里的 Grinch 特效**没做**：Grinch 是苏斯博士的角色，生成角色本身就是侵权，风险高于收益。
- 未上线模式：fal / Creem 环境变量没配齐时，网站照常可访问、可登录，生成按钮提示"马上开放"——这样域名一到就能先上线让 Google 收录。

## 结构
- `scripts/build.mjs` → `dist/`（静态页、sitemap、robots、og）。`SITE_URL`、`NOINDEX=1`（预览不收录）。
- `functions/api/`（Cloudflare Pages Functions）：`me` `auth/google` `auth/email` `auth/verify` `auth/logout` `generate` `job` `checkout` `webhook/creem` `e`（匿名计数，写共用的 site-events 库）。
- `lib/`：`effects.js`（特效配置）`fal.js`（fal 队列 API）`util.js`（会话、D1 帮助函数）。
- `schema.sql`：D1 库 homealone 的表（users / sessions / login_tokens / jobs / payments）。
- 测试：`npm test`（真 SQLite + 模拟 fal/Creem/Google/Resend，33 项，要求 failures: 0）。覆盖：登录、跨站拦截、没积分 402、Creem 签名校验、同一笔交易两个事件只加一次积分、续费按客户 ID 找人、照片任务、视频两步任务（视频只提交一次）、失败自动退积分且只退一次、邮箱链接一次性、未上线模式。

## 环境变量（Cloudflare Pages → Settings → Variables，Secret 用加密）
| 名称 | 说明 |
|---|---|
| FAL_KEY | fal.ai → API Keys |
| CREEM_API_KEY | Creem → Developers → API key（测试期可用测试 key + `CREEM_TEST=1`）|
| CREEM_WEBHOOK_SECRET | Creem → Developers → Webhooks，地址 `https://homealoneai.app/api/webhook/creem` |
| CREEM_PRODUCT_STARTER / CREEM_PRODUCT_PRO | 两个月付订阅产品的 prod_ ID |
| CREEM_PRODUCT_PACK | Holiday pack 一次性产品（$4.99 / 30 积分，Creem 建成 one-time，不是订阅）；不填时该卡片点了提示"暂未开放" |
| 可选 FREE_DAILY_CAP | 新账号送 2 积分（首张照片免费）的每日上限（UTC 天），默认 150，0 = 关闭；计数在 D1 表 free_grants |
| GOOGLE_CLIENT_ID | Google Cloud → OAuth 客户端（Web），授权 JS 来源 `https://homealoneai.app` |
| RESEND_API_KEY / MAIL_FROM | Resend，验证域名后，例如 `Home Alone AI <hello@homealoneai.app>` |
| 绑定 APP | D1 库 homealone（先在控制台执行 schema.sql）|
| 绑定 DB | 共用 D1 库 site-events（和其他站一样）|
| 可选 FAL_PHOTO_MODEL / FAL_VIDEO_MODEL | 换模型时用，默认见 lib/effects.js |

## 状态
### 2026-12-01 21:30–23:00 首版代码完成（Claude）
- ✅ 5 个内容页 + 定价/隐私/条款，桌面和手机截图核过（无横向溢出）；前端上传→生成→轮询→出视频流程在浏览器里用模拟接口跑通。
- ✅ 后端全部写完，`npm test` 33 项 failures 0。
- ⏳ 还没有真实出图：拿到 FAL_KEY 后先每个特效跑 1–2 次，检查脸像不像、尖叫动作对不对，再把好的结果存成 `public/samples/<特效id>.webp`（页面会自动显示示例图，转化关键）。
- 未做：域名、GitHub 仓库、Cloudflare 部署、GSC/Bing、Creem/fal/Google/Resend 账号、外链。

### 2026-12-01 23:45 部署（Claude 在 Jiayi 的 Cloudflare 里操作，Jiayi 同意）
- ✅ Jiayi 买了 homealoneai.app、建了 GitHub 私有仓库 shenjiayi692-maker/homealoneai；代码已推 main。
- ✅ D1 库 homealone 已建，schema.sql 已执行（5 张表）。
- ✅ Pages 项目 homealoneai（构建 `npm run build`，输出 `dist`），首次部署成功；绑定 APP → homealone、DB → site-events。
- ✅ 自定义域名 homealoneai.app 已添加（CNAME → homealoneai.pages.dev），初始化中。
- ✅ 00:00 https://homealoneai.app 已上线（未开放生成模式）：首页、/api/me、sitemap、robots 均正常。
- ⚠️ Git 自动部署没触发：Cloudflare 显示"项目与 Git 账户断开"，push fbdccb9 后没有新部署。当前线上是手动"重试部署"的 41c7b4a（功能代码完整，只差这条文档提交）。修法：GitHub → Settings → Applications → Cloudflare Workers and Pages → Configure → 仓库权限加上 homealoneai（需 Jiayi 本人操作）。修好前每次改代码要在 Cloudflare 手动重新部署。
- ✅ 12/2 00:15 GSC：域名资源 sc-domain:homealoneai.app 已验证（Cloudflare DNS 手动加 TXT，未授权 Google 访问 Cloudflare），sitemap 已提交、Google 已发现首页。首页"请求编入索引"今日配额已满（与其他站共用）→ **12/2 再请求一次**。
- ✅ Bing：手动添加 https://homealoneai.app/，用 DNS CNAME 验证（8c2cf971bc37bda9a0d0d265be1f49a2 → verify.bing.com，DNS only），sitemap 已提交（Processing）。未授权 Bing 读取 GSC。
- ✅ 12/2 10:25 Git 自动部署修复：原因是 GitHub 上的 Cloudflare Workers and Pages 应用只授权了 5 个仓库、没有 homealoneai；Jiayi 已改为 All repositories（以后新仓库无需再加）。
- ✅ 12/2 10:30 GSC 网址检查：首页 + 4 个内页（scream / photo / video / trend）全部"已编入索引"（上线约 10 小时）。
- ✅ 12/2 11:00 按《出海网站实操手册》发布检查补齐（提交 dd65246）：
  - www.homealoneai.app → homealoneai.app 301（Cloudflare 重定向规则，保留路径和参数；www 记录为代理的 192.0.2.1 占位）。
  - hello@homealoneai.app 邮件转发到 shenjiayi692@gmail.com（Email Routing，MX/SPF/DKIM 已自动加）。
  - 统计：推广链接带 ?utm_source=xxx 时来源记为 utm:xxx（推广时一律加 utm）。
  - "能生成"（APP + FAL_KEY）和"能付款"（Creem 三个变量）拆成两个开关：fal 先接好就能跑样片，计划按钮在 Creem 接好前提示"即将开放"。
  - 订阅用户顶部显示 Manage plan → Creem 客户自助页（取消、换卡、发票），/api/portal；定价页加了"如何取消""结果链接会过期请及时下载"。
  - npm test 37 项 failures 0；浏览器模拟测过 utm 记录、Manage plan、未开放付款时的提示。
- 已对照手册但暂不做：免费试用（手册建议当转化实验；先按复盘文章"先付费后生成"，看开始→付费数据再决定是否送 1 次照片特效）。
- ✅ 12/2 12:40 fal：Jiayi 注册 fal.ai（shenjiayi692@gmail.com，用途选 Build with API）、充值、建 key；Cloudflare Secret FAL_KEY 已加，重新部署后 /api/me live=true。
- ✅ 12/2 13:00 Google 登录：Google Cloud 新项目 homealoneai；Google Auth Platform 品牌信息（应用名 Home Alone AI，首页/隐私/条款链接，授权域 homealoneai.app，未上传 logo——上传会触发审核），受众 External，已发布为 In production（只用基础登录信息，无需审核）；Web 客户端 "homealoneai web"，JS 来源 https://homealoneai.app；Cloudflare 文本变量 GOOGLE_CLIENT_ID 已加并重新部署，登录弹窗里 Google 按钮正常显示。客户端密钥没用到（浏览器端登录不需要），未保存。
- ✅ 12/2 16:30 样片上线（提交 2a18a07、00c7bdd）：
  - 新增样片后台 https://homealoneai.app/admin/（noindex，只有 ADMIN_EMAILS 里的账号能用；Cloudflare 文本变量 ADMIN_EMAILS=shenjiayi692@gmail.com）：①文字生成虚构人像（fal-ai/nano-banana-2，不用真人脸）②用该人像跑 6 个特效 ③满意的点"Use as sample"→ 服务端把结果拷进 KV（命名空间 homealone-samples，绑定 SAMPLES），公开地址 /samples/<特效id>，首页和内页卡片自动显示（/api/samples）。
  - 第一次真实调用全部成功：人像约 20 秒，照片特效约 20 秒，视频约 1.5–2 分钟；脸一致、动作对。6 个样片已存：scream-video、scream-photo、christmas-still、trap-photo、trap-video、nyc-video。
  - 纽约视频第一版背景出现真实商店招牌（FAO Schwarz）→ 所有提示词加"不出现可读文字/招牌/logo/品牌名"，重跑后干净。
  - 测试积分：D1 里手动给 shenjiayi692@gmail.com 设 100 积分（测试用掉 48，剩 52）。
  - npm test 49 项 failures 0（新增：非管理员不能用人像/拷样片/传 fal 链接，样片存取与列表）。
- 已知待优化：3 个样片视频各 4–6 MB，首页自动播放，手机流量下偏重（后续可转小 mp4 或只在滚到时加载）。
- ✅ 12/2 18:05 Creem（测试模式）跑通：
  - Jiayi 注册 Creem（商店 Home Alone AI），看了 GenAI 销售要求视频；身份认证（证件+自拍）**还没做**，所以目前只有测试模式。
  - 测试产品：Starter prod_2fvzaRkKyESKjXxao5n9Tj（$9.90/月，到手约 $9.11）、Pro prod_78OKc8rJ26G2goaF07bD5r（$19.90/月，约 $18.72）；订阅模板、税类 SaaS（税另加）、返回页 /thanks/、关掉了弃单挽回邮件（营销邮件需同意 + 多收 5%）。
  - Webhook "homealoneai credits" → https://homealoneai.app/api/webhook/creem（全部事件，代码只处理 checkout.completed / subscription.paid）。
  - Cloudflare 变量：CREEM_PRODUCT_STARTER、CREEM_PRODUCT_PRO、CREEM_TEST=1（文本）；CREEM_API_KEY、CREEM_WEBHOOK_SECRET（Secret，Jiayi 粘贴）。
  - 实测：Jiayi 用测试卡买 Starter → 积分 52→152，payments 表只有 1 行（tran_5clrstvJcGh3LlOZzSxACn，两个事件没重复加）→ /api/portal 返回 creem.io 自助页。
- **切正式收款（Jiayi 身份认证通过后）**：Creem 关掉测试模式 → 在正式模式重建两个产品（同样设置）和 webhook → Cloudflare 改 CREEM_PRODUCT_STARTER / CREEM_PRODUCT_PRO / CREEM_API_KEY / CREEM_WEBHOOK_SECRET 为正式值、删掉 CREEM_TEST → 重新部署 → 用真卡买一次 Starter 再退款验证。测试订阅可在 Creem 后台取消。
- ✅ 12/2 18:30 安全修复（提交 c9119c9）：Creem 测试模式下只有管理员能打开结账（否则任何人可用公开测试卡白拿积分、消耗 fal 余额），访客看到"计划即将开放"；样片视频改为滚到才加载（手机首屏只加载 1 个）。npm test 53 项 failures 0。
- 推广计划见 docs/PROMO.md（目录外链 → 短视频 → Reddit/X），正式收款前先做不依赖付费的渠道。
- ✅ 12/2 目录外链（明细见 PROMO.md）：已提交 AIAI.Tools、theaitouse、AiExpert、Turbo0（免费档，Waiting）、AlternativeTo（免费队列）。
  - 12/2 23:20 页脚加了 SaaSCity、Findly 徽章（提交 94679be，**不要删**，删了会被下架）。Findly 已发布，SaaSCity 进免费审核队列。
  - Turbo0 $29.9：等正式收款后再决定。
  - 跳过：Best AI Brands（付费）、Toolwave（失效）。
- 待办：Creem 身份认证 → 切正式；Resend（邮箱登录，现在只有 Google 登录）；外链（样片视频可直接发 TikTok/Reddit，链接加 ?utm_source=）。

## 上线顺序（今天能做的先做）
1. Jiayi：Cloudflare 买 homealoneai.app；GitHub 建私有仓库 `homealoneai`，给 Claude 推送权限。
2. Claude：推代码；Jiayi 在 Cloudflare Pages 连仓库（构建 `npm run build`，输出 `dist`），绑定域名。→ **此时已可上线（未开放生成模式）**，立刻提交 GSC + sitemap、Bing。
3. Jiayi：建 D1 homealone、执行 schema.sql、绑定 APP/DB；建 Google OAuth 客户端 → 可登录。
4. Jiayi：fal.ai 充 $20、拿 key；Creem 建两个产品 + webhook → 填环境变量 → 生成开放。先用 Creem 测试模式走一遍付款。
5. Claude：真实跑样例、调提示词、放示例图。
6. 外链（上线当天开始）：AI 工具目录提交、Reddit/X 发自己做的尖叫视频、TikTok 发成品（水印写网址）。

## 不要做
- 不加 Grinch 等其他版权角色特效；不用电影原声。
- 不用 A 线"技术门槛"标准评估这条线。
- 不做 MAGI-2 视频模型词（已有同名站）。

## 第二个词：aura flex ai（12/1 晚 A 线补充，home alone ai 上线后接着做）
- 数据：Google Trends 美国近 7 天 "flex aura ai video" +2,300%，12/1 又开始上升；全球量已超过 burning bridges ai 峰值（主要是印度，付费能力弱 → 定价要考虑按次低价）。
- 效果：黑白奢华风人像视频。
- 域名：可注册 auraflex.ai（$89.98/年，最少 2 年）、auraflex.now；flexaura.io / .app / .xyz 已被注册。**待 Jiayi 决定买哪个。**
- 做法：复用本仓库代码（特效全在 lib/effects.js、页面在 src/pages.json），另开仓库和域名；时机是 homealoneai.app 上线并提交 GSC 之后。

### 2026-12-05 23:20 第二轮优化上线（17160fb）
- 免费首图：新账号送 2 积分（1 张照片），每天总上限 FREE_DAILY_CAP（默认 150）；D1 已建 free_grants 表。
- 一次性节日包 $4.99 / 30 积分（PLANS.pack，env CREEM_PRODUCT_PACK）：**开正式收款时在 Creem live 建一次性商品，把 prod_ ID 填进 Cloudflare 变量**；先用 test 模式真买一次验证。
- 首次来源归因：localStorage ha-src；upload/login/generate/gen_ok/gen_fail/checkout 的 detail 变为 `<值>:<来源>`；Creem metadata.src；paid 计数 detail=plan:src。
- SEO：/home-alone-ai-video/ 顶部放样片；新内页 /home-alone-new-york-ai/（不用 prank 一词：搜出来是"AI 流浪汉恶作剧"负面新闻）；首页加两条内链；已在 GSC 请求收录新页。
- 新特效：family-portrait、movie-poster（照片 2 积分），样片已在 /admin/ 生成保存。
