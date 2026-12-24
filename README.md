<p align="center">
  <a href="https://card.ykm.lol/"><img src="docs/preview/cover.png" width="100%" alt="Bankcard 我的银行卡收藏 · 三家银行的四张卡横竖同排"></a>
</p>

<p align="center"><strong>把喜欢的卡面，排成自己的在线收藏册。</strong></p>
<p align="center">
  <a href="https://card.ykm.lol/"><strong>在线体验 ↗</strong></a>　 · 　
  <a href="https://github.com/kyccyyds/bankcard/releases/latest/download/deploy.zip"><strong>下载 deploy.zip ↓</strong></a>　 · 　
  <a href="#界面预览">界面预览</a>　 · 　
  <a href="#快速开始">本地运行</a>　 · 　
  <a href="#宝塔部署">宝塔部署</a>　 · 　
  <a href="#升级已有站点">版本升级</a>　 · 　
  <a href="#后台使用">后台使用</a>　 · 　
  <a href="#许可证">AGPL v3</a>
</p>

## 想快速部署？把下面这段话发给你的 AI

推荐用 **Codex + SSH + 宝塔面板**。准备好这三项，就可以展开下方的提示词。

| 准备项 | 你需要做的事 |
| --- | --- |
| **01　SSH** | 在 Codex「设置 → 连接 → SSH」添加服务器，测试连接并记下别名。 |
| **02　宝塔** | 在服务器上安装宝塔，用 **Codex 内置浏览器** 登录，打开「网站 → Node.js 项目」并保留标签页。 |
| **03　域名** | 提前把域名解析到服务器并等它生效。没有域名就填 `暂未配置`，先在服务器本机验证。 |

不会配置 SSH？直接问你的 Codex：「请帮我配置 SSH 连接，测试能否登录服务器，并告诉我部署时该填哪个 SSH 别名。」

> [!WARNING]
> **发送前先改第一行的 SSH 别名和域名。** 域名不带 `https://` 和路径。不要把私钥、密码或宝塔登录信息发到聊天里。
>
> **填写示例**　请通过 SSH 连接服务器「my-vps」，为域名「cards.example.com」部署 Bankcard。

<details>
<summary><strong>展开部署提示词</strong>　复制代码框中的完整内容，填好第一行后发给 Codex</summary>

```text
请通过 SSH 连接服务器「填写 SSH 别名」，为域名「填写域名」部署 Bankcard。
项目地址为 https://github.com/kyccyyds/bankcard
我已在 Codex 内置浏览器里打开并登录目标服务器的宝塔面板。请完成部署和验证。

先检查第一行。如果有空项、未替换的占位符或示例值 my-vps、cards.example.com，
请先问我，确认前不要连接服务器或修改配置。域名填「暂未配置」表示只做本机部署。

1. 核对 SSH 主机与宝塔面板是否对应同一台服务器，检查系统资源、端口、Node.js、
   反向代理和已有站点。确认项目目录与数据库，区分新装和升级，不影响其他站点。
2. 升级前先备份并验证 SQLite 数据库、图片、配置、凭据及当前可运行版本。
   保留原卡片、排序、图片和密码。不要重置数据库、导入示例数据或强制覆盖目录。
   无法确认数据归属或备份不可恢复时，请在写入前停下并告诉我。
3. 阅读最新正式 Release 的 README 和升级说明。优先下载 deploy.zip，核对 SHA-256，
   解压到独立目录。如果宝塔有 Git Manager，也可改用「仓库地址」拉取上述公开仓库。
   认证选 Public，分支选 main，先测试连接。确认分支对应正式版且目标目录为空后再部署。
   如果无法确认，请使用发布包。不要对已有站点直接点击「保存并部署」。
4. 安装兼容的 Node.js 和依赖。新装时创建空库和 .env，配置管理员密码哈希。
   升级时按已有迁移历史更新。生成 Prisma 客户端并构建，用宝塔 Node.js 项目管理服务，
   以普通用户运行，配置开机启动，不直接对公网开放应用端口。
   需要密码时让我在本机不回显的输入框中填写，不要在聊天、截图或日志中显示凭据。
5. 如果有域名，先核实 DNS 和站点绑定，配置反向代理。确认解析正确后，在宝塔该站点的 SSL 页面
   检查证书。已有有效证书就沿用，否则申请并部署 SSL 证书（如 Let's Encrypt）。
   验证 HTTPS 访问和证书正常后开启「强制 HTTPS」，实测 HTTP 会跳转到同域名的
   HTTPS 页面，且没有重定向循环。若域名未配置或解析未生效，先完成服务器本机验证，
   告诉我需要添加的 DNS 记录，暂不申请证书或开启强制跳转。
6. 检查首页、管理入口、图片和服务日志。升级时对比银行数、卡片数及原有数据。
   如果升级失败，恢复可运行版本并保留最新数据。最后报告访问地址、版本号、部署目录、
   备份位置、证书和跳转验证结果、回退方法，以及仍需我处理的事项。
```

</details>

## 界面预览

### 一排四张，横竖都能放

上方封面里，三家银行按 **1 + 2 + 1** 排在同一行。横卡的信息放在下方，竖卡的信息移到左侧，卡面完整保留。某家银行有三张或更多卡时，它会独占整组，最后一行也留给自己。

<details>
<summary><strong>展开完整卡墙</strong>　看三家银行合排和一家银行独占一行的区别</summary>

![四家示例银行、八张卡的分组与排列](docs/preview/catalog.png)

</details>

### 从电脑到手机，点开看大图

电脑上，卡面和资料左右并排。手机上，卡面放在上方，向下就能看到卡种、支付网络和状态。上传了背面图片的卡片还可以点击「背面」翻看。

![电脑端查看横版星际漫游卡，手机端查看竖版千里江山卡](docs/preview/details.png)

<sub>以上为 Bankcard 实际界面截图，使用虚构银行与演示卡面。部署包不含示例收藏数据。</sub>

<details>
<summary><strong>展开首页全貌</strong>　查看收藏统计和银行、卡种、支付网络筛选</summary>

![Bankcard 首页的统计、筛选和卡片展示](screenshot.png)

</details>

| 想做什么 | 在哪里操作 |
| --- | --- |
| 找一张卡 | 在首页按银行、借记卡或信用卡、支付网络组合筛选。 |
| 调整收藏顺序 | 进入「管理 → 银行 & 卡片」，拖动银行或卡片左边的手柄。 |
| 换个角度看收藏 | 在「设置」开启时间线，按月份浏览。点击右上角按钮切换中英文。 |
| 换 Logo 或卡面 | 在后台上传图片并保存，返回首页即可查看。 |

> [!IMPORTANT]
> 首页和图片对访客公开。上传前请遮挡正反面的卡号、姓名、有效期、安全码和签名。不要在备注等字段保存完整卡号、密码或安全码。

## 快速开始

Bankcard 使用 **Next.js、React、Prisma 和 SQLite**，可以部署在自己的服务器上。准备 Node.js 和 npm，推荐使用 Node.js 22.12+ 或 24 LTS。

下载 [最新 Release 的 deploy.zip](https://github.com/kyccyyds/bankcard/releases/latest/download/deploy.zip)，解压到空目录，在含有 `package.json` 的目录运行 `npm ci`。源码包不含数据库、私人卡面、凭据、依赖或预构建文件。

在项目根目录新建 `.env`，按[管理员密码](#管理员密码)生成并替换第二行的值。

```dotenv
DATABASE_URL="file:./prisma/dev.db"
ADMIN_PASSWORD_HASH="替换为生成的完整哈希"
```

全新安装时运行以下命令。第一条命令创建空的 SQLite 文件，路径已存在时会停止。已有数据请先看[升级已有站点](#升级已有站点)。

```sh
node -e "const fs=require('node:fs'); fs.closeSync(fs.openSync('prisma/dev.db','wx',0o600))"
npx prisma migrate deploy
npx prisma generate
npm run dev
```

访问 [首页](http://localhost:3000) 或 [管理面板](http://localhost:3000/admin)。初始收藏为空，登录后先添加银行，再添加卡片。

### 管理员密码

在 Bash 中运行下方命令，按提示输入自选密码。输入不回显，命令只输出 `salt:hash`。将整行结果写入 `.env` 的 `ADMIN_PASSWORD_HASH`，不要公开密码或哈希。

```bash
read -rs -p "Admin password: " ADMIN_PASSWORD
echo
printf '%s' "$ADMIN_PASSWORD" | node -e 'const c=require("node:crypto"), p=require("node:fs").readFileSync(0,"utf8"); if(p.length<8||p.length>128) throw Error("Use 8 to 128 characters"); const s=c.randomBytes(16).toString("hex"); console.log(s+":"+c.scryptSync(p,s,64).toString("hex"))'
unset ADMIN_PASSWORD
```

已有 `.admin-password` 文件时，应用优先使用该文件。没有有效凭据时管理登录不可用。运行用户需要能在项目根目录创建并读写私有的 `.auth/` 会话目录。

## 宝塔部署

以下示例使用 Linux、宝塔 Node 项目和 Nginx，项目目录为 `/www/wwwroot/bankcard`。请换成自己的目录和域名。

<details open>
<summary><strong>1. 准备环境和源码</strong></summary>

在宝塔安装 Node.js 和 Nginx，让面板与终端使用相同的 Node 版本。已用 Node.js 20.20.2 跑通生产构建，新安装建议使用上方推荐的版本。先在终端运行 `node -v` 和 `npm -v` 确认环境。

- **下载部署包**。将 [deploy.zip](https://github.com/kyccyyds/bankcard/releases/latest/download/deploy.zip) 解压到空的项目目录，确认根目录下有 `package.json`。
- **使用 Git**。安装 Git 后在 `/www/wwwroot` 下运行 `git clone https://github.com/kyccyyds/bankcard.git bankcard`。
- **使用宝塔 Git Manager（可选）**。如果面板提供此功能，打开「网站 → Node.js 项目 → 项目设置 → Git Manager → 仓库地址」。填写 `https://github.com/kyccyyds/bankcard`，认证选择 **Public**，分支选择 `main`，点击「测试连接」。公开仓库无需绑定 GitHub 账号。「保存并部署」会立即部署，请先核对目标目录和提交版本。已有站点请先看[升级已有站点](#升级已有站点)。

以上方式任选一种。在终端进入项目目录，运行 `npm ci`，再按[管理员密码](#管理员密码)生成哈希。

</details>

<details>
<summary><strong>2. 配置和构建</strong></summary>

新建 `/www/wwwroot/bankcard/.env`，使用数据库的绝对路径。

```dotenv
DATABASE_URL="file:/www/wwwroot/bankcard/prisma/dev.db"
ADMIN_PASSWORD_HASH="替换为生成的完整哈希"
```

```sh
cd /www/wwwroot/bankcard
node -e "const fs=require('node:fs'); fs.closeSync(fs.openSync('prisma/dev.db','wx',0o600))"
npx prisma migrate deploy
npx prisma generate
npm run build
```

以上创建空库的命令仅用于全新安装。如果已存在 `prisma/dev.db`，请保留它并按升级步骤操作。换用其他数据库位置时，创建的文件路径也要跟着修改。

让项目运行用户能读取代码和 `.env`，并能写入项目根目录、`prisma/`、`.auth/` 和 `public/img/`。建议用同一项目用户安装依赖、构建和启动。限制 `.env` 和管理员凭据的读取权限，备份放在网站目录外。

</details>

<details>
<summary><strong>3. 启动项目</strong></summary>

在宝塔「网站 → Node 项目」中添加项目。目录选 `/www/wwwroot/bankcard`，选择已安装的 Node 版本，启动脚本选 `start`（`next start`），端口填 `3000`，运行用户可选 `www`。

让 Nginx 把请求反向代理到 `http://127.0.0.1:3000`，保留原始 Host，正确传递协议和客户端 IP。限制外部直接访问 3000 端口，避免把项目根目录当静态网站公开。

</details>

<details>
<summary><strong>4. 申请 SSL 证书并开启强制 HTTPS</strong></summary>

1. 在「域名管理」中绑定自己的域名，确认解析已经生效，访问时能到达目标站点。
2. 打开该站点的「SSL」，沿用覆盖此域名的有效证书，或申请并部署 Let's Encrypt 等证书。
3. 用浏览器访问 HTTPS 地址，确认证书有效、页面正常后再开启「强制 HTTPS」。用 HTTP 地址测试一次，确认能跳转到正确的 HTTPS 页面且没有循环跳转。

没有域名或解析尚未生效时，先在服务器本机验证服务，等域名就绪再完成这一步。生产环境的管理登录需要 HTTPS。

运行 `curl -I http://127.0.0.1:3000` 检查应用响应，再通过自己的 HTTPS 域名打开首页和管理面板。遇到 502 时先查看 Node 项目日志、端口和代理地址。

</details>

## 升级已有站点

**v1.1.0 新增 `Card.cardLayout` 列**，现有卡片默认横版。原图保持不变，需要竖向展示的卡片可逐张编辑。

1. 安排维护时间，停止写入并备份。保留完整 SQLite 数据库及其相关文件、`public/img/`、`.env`、`.admin-password`、`.auth/` 和 `site-settings.json`。确认备份可恢复。
2. 使用 Git 的站点可运行 `git pull --ff-only`。使用部署包的站点先解压到新目录，只更新代码和迁移文件。保留自己的图片和配置，避免整目录覆盖。旧版的 `src/middleware.ts` 已由 `src/proxy.ts` 取代，勿同时保留。
3. 运行 `npm ci`，确认 `DATABASE_URL` 指向正确的库。根据数据库历史选择下方方式。
   - **已有 Prisma 迁移记录**。运行 `npx prisma migrate status` 确认待执行项，再运行 `npx prisma migrate deploy`。
   - **旧教程用 `db push` 建库且没有迁移记录**。先在备份副本上执行 `npx prisma db push`，核实本次只新增展示方向列，验证数据后再对原库执行同一命令。出现数据丢失或重置提示时立即停止，不要强制覆盖。若之后要切换到迁移管理，先为旧库建立基线。
4. 运行 `npx prisma generate` 和 `npm run build`。构建成功后在宝塔启动新版，检查首页、管理登录、银行和卡片数量。浏览器若保留旧页面，刷新后再编辑。

## 后台使用

点击右上角「管理」，登录后进入「银行 & 卡片」。

### 添加银行

在「所有银行」右上角点击「添加银行」。填写银行 ID、简称、英文名称和中文名称。ID 创建后不能修改，建议用不重复的小写英文，例如 `examplebank`。选择品牌色，Logo 高度可从 `3.3rem` 开始调整。填写 Logo URL 或点击「上传 Logo」，确认后点击「创建」。

### 银行 Logo 的 SVG 去哪找？

1. 先去 [card.ykm.lol](https://card.ykm.lol/) 看看有没有现成的。找到对应银行的 Logo，右键点击它，选择「图片另存为」。
2. 没有？先下载对应银行清晰的 Logo 图片，再去 [Google 搜索「png to svg」](https://www.google.com/search?q=png+to+svg)，选一个工具把 Logo 转成 SVG。**已经是 SVG 就跳过这一步。**
3. 打开 [SVG Crop](https://svgcrop.com/)，裁掉 SVG 四周多余的空白，下载后就可以在后台上传啦！

只把公开的银行 Logo 交给在线工具处理。后台会将上传的 SVG 转成 PNG 展示，建议自己留一份 SVG 原件。

### 添加卡片

1. 点击目标银行右侧的「添加卡片」。填写卡名、类型、支付网络（如 `unionpay` 或 `visa`）和有效期，按需补充英文名称、状态、BIN、编码、备注。
2. 上传已打码的正面图片或填写图片 URL，背面图片可选。可填写替代文本，并指定有效期、BIN 和备注显示在哪一面。
3. 选择「卡面方向」，然后点击「创建」。编辑已有卡片时点击铅笔图标，修改后点击「更新」。

| 手里的图片 | 卡面方向 | 旋转角度 |
| --- | --- | --- |
| 正常横卡 | 横版（默认） | 无需选择 |
| 已经摆正的竖卡 | 竖版 | 0°（默认） |
| 竖卡横着存，卡片顶部朝右 | 竖版 | 逆时针 90° |

竖卡的正反面共用同一角度，旋转只影响展示。后台列表会标注竖卡及角度。支持上传 PNG、JPEG、WebP 和 SVG，单张图片最大 5 MiB。

### 排序与设置

- 拖动左侧手柄调整银行或卡片顺序，点击银行右侧箭头展开或收起。删除前请确认已备份。
- 在「设置」中修改密码和登录时长。站点 Logo、中英文标题、描述、页脚和时间线开关保存在当前浏览器。页脚支持完整的 HTTP 或 HTTPS 链接。
- CORS 白名单用于允许额外的跨域来源，多个来源用逗号分隔。留空时只允许同源浏览器访问。多人编辑遇到冲突时，先重新读取最新设置再保存。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 生产构建 |
| `npm start` | 启动生产服务器 |
| `npm run lint` | 检查代码 |
| `npm test` | 运行测试 |

## 许可证

Copyright © 2026 YKM

Bankcard 采用 [GNU Affero 通用公共许可证第 3 版](LICENSE)（`AGPL-3.0-only`）。你可以自用、修改、分发，也可以收费。软件按现状提供，不附带任何担保。具体权利与义务以许可证全文为准。

- **修改后部署网站**时，请在页面显眼位置向所有通过网络与修改版交互的用户提供免费获取该版本完整对应源码的入口，例如页脚的「查看源码」。链接应指向实际运行的版本，包含你的改动和必要的构建、安装脚本。
- **分发修改版**时，请保留版权与许可声明，注明修改内容和日期，按同一协议许可受覆盖的作品，并按协议要求提供对应源码。
- **保护个人数据**。提供源码时请使用示例配置，切勿打包真实数据库、私人卡面、密码、密钥或 `.env`。第三方依赖、商标和银行标志的权利归各自权利人所有。

<p align="center"><a href="https://card.ykm.lol/">在线体验</a> · <a href="https://github.com/kyccyyds/bankcard/releases/latest">最新发布</a> · <a href="#界面预览">回看界面</a></p>
