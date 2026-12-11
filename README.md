# KitaFold

## 本地开发

需要 Node.js 22 或更新版本。在仓库根目录运行 `npm ci`、`npm run dev`，然后在本机访问 `http://localhost:3000/en/`。`npm run dev` 明确启用模拟模式。使用 `npm run lint`、`npm test` 和 `npm run build` 检查构建。用 `npm start` 提供最近生成的 `dist/`。部署只应上传正式构建的 `dist/`，其中不含内部 MYR 参考表。

语言路径为 `/en/`、`/zh/`、`/ms/`、`/th/`、`/vi/`、`/km/`。每种语言使用自己的 `services/`、`quote/`、`contact/` 等相对路径。套餐详情、部分表单字段及长篇内容尚需市场语言审校与翻译。

## 价格和汇率

1. 在 Touch ’n Go eWallet FX Calculator 观察 USD/MYR 参考值并记录时间。用 `node scripts/pricing.mjs propose <已核实每美元MYR数值> <价格版本>` 生成 USD 整数分草稿。人工批准后保存至 `config/prices.json`。保留批准版本与报价文本，便于追溯。报价器目前保留浏览器选项及可复制、打印的报价文本。
2. 每次汇率采集使用一个批次标识。CSV 表头为 `currency,units,myr,batch,observedAt,active`。JSON 是具有 `currency`、`units`、`myr`、`batch`、`observedAt`、`active`、`source` 的对象数组。使用带时区的 ISO 8601 实际观察时间。JSON 来源必须为 `Touch ’n Go eWallet`，仅导入已核实的数据。
3. 用 `node scripts/pricing.mjs rates <文件>` 导入并重建。导入会保留旧观测记录，`active: false` 可停用货币。报价使用同一有效批次，24 小时后隐藏估算。更新汇率不会改变已批准的 USD 价格。

本地模拟定价读取私有文件 `config/internal-myr.json`，格式为套餐或服务 ID 到 MYR 金额的 JSON 映射。请把该文件保存在本地或私有备份中。公开仓库副本可直接构建，缺少本地参考表时，开发预览使用已审核价格配置或显示待报价。

## 上线准备

设置 `SITE_URL` 为正式站点域名。正式站点配置域名和已批准价格版本后，才生成可索引站点地图、canonical 与 hreflang。配置 `PUBLIC_CONTACT_EMAIL` 和 `PUBLIC_WHATSAPP`（国际号码纯数字）后重建。当前询盘流程可生成本地草稿，配置邮箱后可交由来访者的邮件客户端发送。发布前补齐真实作品、客户授权、公司资料、隐私与商业条款，审校多语言内容并确认正式报价。上线后可在 Search Console 验证域名并提交 sitemap，逐个检查主要市场的页面索引。

## 内部成本估算

用 `node scripts/cost.mjs /path/to/private-estimate.json` 在仓库外读取内部测算文件。输入 `hours` 对象可含 `development`、`design`、`communication`、`revision`、`testing`。输入 `costsMyr` 可含 `aiSubscription`、`aiTokenUsage`、`imageGeneration`、`api`、`hosting`、`paidTools`、`other`。可选字段 `hourlyRateMyr`、`contingency`、`targetMargin` 可覆盖规划默认值。比较收入时提供 `saleUsd` 和 `verifiedMyrPerUsd`。将真实项目成本文件放在仓库之外。

## 分析与收录

可选环境变量 `PUBLIC_GTM_ID` 启用访客自愿开启的 Tag Manager 集成。经同意后发送的事件只包括服务页面路径、套餐/功能标识、语言、币种和报价操作。通过 GTM 配置 GA4、Meta Pixel 和 TikTok Pixel，并在发布规则前检查同意设置。询盘草稿、邮箱及 WhatsApp 点击不会记为已提交线索。可用 `PUBLIC_GOOGLE_VERIFICATION` 配置 Search Console 验证。

## GitHub Pages 与 kitafold.com

1. 在 GitHub 仓库进入 **Settings → Pages**，将 Source 设为 **GitHub Actions**，在 **Custom domain** 中保存 `kitafold.com`。
2. 在域名 DNS 管理面板添加以下记录。如果根域已有指向其他网站的 A 或 AAAA 记录，先确认可以替换。保留邮件的 MX 和验证用的 TXT 记录。

| 类型 | 名称 | 值 |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | erichoang996-commits.github.io |

3. 在 GitHub **Actions → Deploy KitaFold to GitHub Pages → Run workflow** 选择 `main`。确认部署成功、Pages 的 DNS 检查通过，然后启用 **Enforce HTTPS**。

## 添加自己的作品

1. 在 GitHub 的 `src/projects/` 上传项目封面，支持 WebP、AVIF、PNG 和 JPEG。建议使用小写英文文件名，例如 `coffee-site.webp`。
2. 编辑 `config/projects.json`，复制一个项目并修改唯一 `id`、`title`、`description`、`category`、`cover` 和 `coverAlt`。可以补充年份 `year`、标签 `stack` 和作品链接 `url`（外部链接使用 HTTPS）。分类可选 `website`、`commerce`、`branding`、`software`、`seo`。
3. 标题、描述和封面替代文字支持单个字符串，或以 `en` 为默认值的语言对象。用 `published: false` 暂存未公开项目。推送到 `main` 后，修改作品目录或配置会自动触发 Pages。只上传拥有公开展示许可的材料。

站点页脚链接到独立的服务条款、隐私、Cookie、退款与取消、交付与售后页面。中英文文案在 `src/policies.mjs`，其余语言暂以英文显示。正式接单前，请核对实际经营主体、联系方式、退款约定和适用的消费者要求。
