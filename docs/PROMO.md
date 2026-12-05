# Home Alone AI — 推广（外链 + 社媒）

依据：HANDOFF「上线当天就要开始做外链」；同名站成功案例都靠大量外链（burningbridgesai.com 外链域名 1.2K），热度 3–4 周。哥飞《上线 4 天获得 4700 个外链》：快 + 在开放社区发帖，用户主动转发。手册：推广链接一律带 `?utm_source=渠道`，看「来源 → 开始 → 成功 → 付费」。

**前提：Creem 正式收款开通前，先发不依赖付费转化的渠道（目录外链、样片视频），社区大帖等能收钱后再发。**

## 素材（直接可用）
- 样片：https://homealoneai.app/samples/scream-video （主推）、/samples/trap-video、/samples/nyc-video，照片 /samples/scream-photo、/samples/christmas-still、/samples/trap-photo。人像是 AI 生成的虚构人物，可公开使用。
- 一句话（英文）：Home Alone AI — upload one selfie, get the 1990 aftershave-scream video (or a 90s Christmas movie still) with your own face.
- 短描述（≤160 字符）：Turn a selfie into the Home Alone scream: a 5-second 90s Christmas-movie video or photo with your own face. Not affiliated with the film.
- 分类：AI Video Generator / AI Photo Effects / Image-to-Video
- 定价写法：Paid（$9.90/mo, 100 credits）

## 1. AI 工具目录（外链）
| 目录 | 提交入口 | 状态 |
|---|---|---|
| AIAI.Tools / Ai Tool List | https://tally.so/r/3NADy0 | ✅ 12/2 18:20 已提交（链接 ?utm_source=aiai.tools，截图 og.png，回链选"否"），人工审核 |
| theaitouse | https://tally.so/r/mRgXKl | ✅ 12/2 18:22 已提交（分类 AI Video Generator，定价 Subscription，链接 ?utm_source=theaitouse），人工审核数天 |
| AiExpert.tools | https://tally.so/r/wodo5b | ✅ 12/2 18:24 已提交（表单只收联系人：Jiayi Shen / Home Alone AI / hello@homealoneai.app），对方可能发邮件要工具详情，免费上线最长 7 天 |
| Best AI Brands | https://bestaibrands.com/submit | ✖ 已改为付费（$10 起，"No FREE Submission"），跳过 |
| Toolwave | toolwave.io | ✖ 域名已停放（失效），跳过 |
| TopAI.tools | https://topai.tools/submit | 付费 $47 起，先不做 |
| **需要账号的（Jiayi 登录一次后 Claude 代填）** | | |
| Turbo0 | turbo0.com | ✅ 12/2 已提交免费档，状态 Waiting。免费档要求本站 DR>10 并挂它的徽章，否则大概率不过；付费 $29.9 直接上线——待 Jiayi 决定 |
| SaaSCity | saascity.io | ✅ 12/2 23:20 页脚挂徽章（nofollow，必须一直可见）后提交免费编辑池审核，入选会发邮件。侧栏出现两条 Home Alone AI（第一次中途退出留下的），不影响 |
| findly.tools | findly.tools | ✅ 12/2 23:15 页脚挂徽章后验证通过，已直接发布：https://findly.tools/home-alone-ai（1 条 dofollow，徽章撤掉会下架） |
| AlternativeTo | alternativeto.net | ✅ 12/2 已提交免费队列（Commercial / Online / 标签 ai-video-generator, ai-photo-editor, image-to-video；替代品 KLING AI、Pika Labs）。官网链接按其规则不带 UTM。没买 $19 加速，排队可能很久 |
提交时链接用 `https://homealoneai.app/?utm_source=<目录名>`。

## 2. 短视频（TikTok / Reels / YouTube Shorts）
- 账号：已有闲置的 TikTok/YouTube 号可用（YouTube 用 Jiayi Builds Tools 前先确认当前频道）。
- 发法：每条只放一个样片，前 1 秒就是尖叫画面；文字条 "POV: you did the Home Alone AI trend" ；结尾帧 "homealoneai.app"。
- 文案：`Did the Home Alone AI trend with one selfie 😱🎄 Link in bio — homealoneai.app #homealone #homealoneai #aitrend #christmas #aivideo`
- 简介链接：TikTok 号目前放不了链接（个人号未满 1000 粉），文案改用 "search homealoneai.app"。Reels/Shorts 若能放链接用 `?utm_source=instagram` / `youtube`。
- 账号：TikTok 旧的无关视频已全部设为仅自己可见；10/13–17 六条被标为商业内容，只能在手机 App 里改。
- 每条都开「AI-generated content」+「Disclose post content → Your brand」。
- 素材：样片在后台 KV，下载方法：在 homealoneai.app 任意页面的控制台 fetch('/samples/<特效id>') 存成 mp4。上传流程（12/3 跑通）：Jiayi 的「下载」文件夹已连接 → stage 到容器 → ffmpeg 压到 3.8MB 以下放 /home/claude → claude-in-chrome file_upload 到 TikTok Studio → 填文案、开 AI 标签和 Your brand → Schedule（北京时间 09:00 = 美东前一晚 20:00）。等 Content check 完成再点 Schedule，否则弹出"Post now"确认框（会不会立刻发不确定，别点）。


### 即梦做宣传视频（12/3 定下）
- 网站本身的生成继续用 fal；即梦会员只用来做 TikTok 宣传片（会员下载无水印、720p、带声音）。
- 结构：自拍 1.3 秒（字：POV: AI put me in / a 1990 Christmas movie + "my selfie"）→ 即梦视频 ~5 秒（同一人，用自拍做「用作参考图」+ @图片1 保持五官）→ 最后 1.2 秒 "search homealoneai.app"。剪辑脚本 build_clip.sh（Poppins Bold 白字黑边）。
- 成本：自拍图 Seedream 5.0 Pro 8 积分/张（12/3 下午起不再免费，生成数量调成 1 张）；视频 Seedance 2.0 mini 5 秒 30 积分。12/3 晚余额约 669。
- 文案不要写 "one selfie turned into this"（不是网站做的），用 "The Home Alone AI trend 😱 Want your own face in it? Search homealoneai.app"。
- 7 条计划（12/6–12/12）：①非裔女生布楼梯陷阱（已提交生成）②60 岁白胡子大叔半夜一个人吃大桶冰淇淋看老电视 ③亚裔女生 90 年代浴室拍须后水尖叫（先拿起须后水瓶交代前因）④拉丁裔男生坐雪橇滑下楼梯 ⑤红发女士掀开百叶窗偷看门外两个贼，回头坏笑 ⑥印度裔男生在爸妈大床上蹦跳、枕头乱飞 ⑦50 岁女士 1992 纽约雪夜大圣诞树下拎购物袋转圈。
- 12/3 晚 7 条成片完成（homealoneai-tiktok-1…7.mp4，Jiayi「下载/homealoneai-batch1」原素材 s1–7.png、v1–7.mp4），排期与文案（统一后缀 "Want your own face in a 90s Christmas movie? Search homealoneai.app" + #homealone #homealoneai #christmas #aitrend #aivideo，开 AI 标签 + Your brand，关 Content check lite）：
  - 12/6 09:00 #1 布陷阱 "Setting the traps like it's 1990 🎄"
  - 12/7 #2 大叔吃冰淇淋 "Dad's favorite Christmas movie is now starring him 🍨"
  - 12/8 #3 须后水尖叫 "The aftershave scream, but it's me 😱"
  - 12/9 #4 雪橇滑楼梯 "Sledding down the stairs like it's 1990 🛷"
  - 12/10 #5 窗边盯贼 "Nobody is getting into this house 🏠"
  - 12/11 #6 床上蹦 "When the whole family leaves for Christmas 🛏️"
  - 12/12 #7 纽约雪夜 "Christmas 1992 in New York 🗽"
- 12/4 上午确认：7 条全部在 TikTok 排期（12/6–12/12 每天 09:00 北京时间，内容页可见）。连同 12/4、12/5 两条网站样片，TikTok 已排到 12/12。
- 即梦 12/3 晚余额约 433 积分（约够再做 10 条，12/13 起的素材）。
- TikTok 账号 12/3 改为 @homealoneai.app（名字 Home Alone AI、简介、头像都已换；30 天内用户名不能再改，名字 12/10 后才能改）。


### 其他视频平台（12/4 开号）
- YouTube：新频道 Home Alone AI（@homealoneaiapp，挂在 shenjiayi692 的 Google 账号下，和 Jiayi Builds Tools / China Care Explained 分开），头像、简介、链接 homealoneai.app/?utm_source=youtube 已设。
- Pinterest：商业号 pinterest.com/homealoneai，名字/简介/头像/网站（?utm_source=pinterest）已设；网站已 claim（build.mjs 里 p:domain_verify meta，不要删）。以后 IG 建好可在 Pinterest「Link to Pinterest → Instagram」自动同步。
- Instagram：新号 homealoneai.app（邮箱 hello@homealoneai.app），等 Jiayi 填密码/生日/验证码完成注册。网页端原登录的 china.care_ 已退出（号没动）。

## 3. Reddit（要先有 karma，按哥飞 Reddit 经验：别直接打广告）
- 适合版块：r/aivideo、r/HomeAlone、r/StableDiffusion（周展示帖）、r/SideProject（讲做站过程）。先看各版规则，带 "made with AI" 标注。
- r/aivideo 草稿：
  - 标题：Put a random face into the 1990 aftershave scream (Kling + Nano Banana)
  - 正文：Made this from one selfie of a fictional person: Nano Banana builds the 1990 bathroom around the face, then Kling animates the scream (5 s, sound generated, no movie audio). Happy to share the prompts. I wrapped it into a small site if you want to try your own: homealoneai.app
- r/SideProject 草稿：讲"新词当天上线 + 两步生成 + 成本 $0.6/条视频 + 收入"的过程（等有数据再发）。

## 4. X / Threads
- `The Home Alone AI trend, but with your own face — 5 s scream video from one selfie. Free prompts if you want to do the photo yourself: homealoneai.app/home-alone-ai-trend/?utm_source=x`

## 记录
| 日期 | 渠道 | 链接 | 结果（访问/开始/付费） |
|---|---|---|---|
| 12/2 | aiai.tools / theaitouse / aiexpert.tools | 见上表 | 待审核 |
| 12/2 | turbo0 / alternativeto | 见上表 | 待审核 |
| 12/2 | findly（已上线）/ saascity | 见上表 | findly 上线；saascity 待审核 |
| 12/3 11:00 | TikTok #1 尖叫视频 | 文案 "Did the Home Alone AI trend with one selfie… search homealoneai.app" + #homealone #homealoneai #christmas #aitrend #aivideo | 已过审公开 |
| 12/4 09:00（定时）| TikTok #2 陷阱视频 | "Defending the house like it's 1990…" 同组标签 | 已排期 |
| 12/5 09:00（定时）| TikTok #3 纽约视频 | "Christmas in snowy 1992 New York, starring me…" 同组标签 | 已排期 |

## 外链第二轮（12/5 晚）
依据哥飞《19 个 SEO 实战技巧》：低竞争词先找 3–5 个相关、能收录的页面做一轮，留表，2–4 周后回 GSC 看。12/5 GSC：主词 home alone ai 平均第 2.8（Google 美国实搜第 1），内页第 6.5–10，瓶颈是词量不是排名。
| 渠道 | 状态 |
|---|---|
| 内链 | ✅ 每个效果页工具下加 "Also try" 关键词锚文本内链（5b9e534） |
| AI Valley (aivalley.ai/submit-tool) | ⚠️ 表单填好点提交后一直 "submitting"（对方服务端卡住），需 Jiayi 稍后手动再点一次 |
| AI Tools Directory | ✖ 要求人工原创描述、禁 AI 写的文案 → 不代填，Jiayi 自己写可再提交 |
| Dofollow.tools | ✖ 免费档不给 dofollow，跳过 |
| Product Hunt | ✅ 12/5 已定时 12/9 发布（北京 12/9 16:01 上首页 24h）；标签 AI/Video/Photo & Video，Payment Required，maker 首评已写。Creem 未正式收款前若 12/8 还没开，改期（可随时改） |
| SaaSHub | ✅ 12/5 免费队列已提交（1–12 周）|
| Uneed | ✅ 产品页已建（uneed.best/tool/home-alone-ai，DR77），待选免费发布日期 |
| AI Valley | 表单提交卡住，Jiayi 12/6 再试（aivalley.ai/submit-tool/） |
| AI Tools Directory | 基础字段已填，三段描述 Jiayi 人工写后提交 |
| www http 522 | ✅ 打开 Always Use HTTPS |
