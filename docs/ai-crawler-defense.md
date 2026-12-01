# 防 AI 爬虫 / 防整站克隆：Hugo + GitHub Pages + Cloudflare

> **2026-12-01 状态：第一至四节、第六节已全部落地并验证通过。**
> 主域 `atomgreen.cn` → Cloudflare 橙云 → GitHub Pages，实测 AI 采集类 UA 一律 403，
> Googlebot / bingbot / Feedly / Inoreader 均正常 200。

静态站的 HTML 一旦发出就可以被任意复制，**真正的拦截只能放在边缘**（Cloudflare），
`robots.txt` 只是"君子协定"，负责拦住守规矩的爬虫、并留下明确的授权声明。

---

## 一、把 atomgreen.cn 绑到博客（一次性，约 30 分钟）

仓库里已经改好了：

- `static/CNAME` = `atomgreen.cn`（Hugo 构建时输出到 `public/CNAME`）
- `hugo.yaml` 的 `baseURL` = `https://atomgreen.cn/`

你还需要在 Cloudflare 和 GitHub 上操作，**顺序很重要**：

### 1. 域名接入 Cloudflare

Cloudflare → Add a site → `atomgreen.cn`，选 Free，按提示把域名的 NS 改成 Cloudflare
分配的两条（在域名注册商后台改）。等状态变成 **Active**。

### 2. 先"灰云"建记录，让 GitHub 完成校验和签发证书

| 类型 | 名称 | 内容 | 代理 |
| --- | --- | --- | --- |
| A | `@` | `185.199.108.153` | **DNS only（灰云）** |
| A | `@` | `185.199.109.153` | **DNS only（灰云）** |
| A | `@` | `185.199.110.153` | **DNS only（灰云）** |
| A | `@` | `185.199.111.153` | **DNS only（灰云）** |
| CNAME | `www` | `atindoc.github.io` | **DNS only（灰云）** |

> 如果注册商/旧解析里有 `atomgreen.cn` 的 A、AAAA、CNAME 记录（比如停放页、CDN 旧记录），
> 先全部删掉，否则会跟上面冲突。

然后仓库 Settings → Pages → Custom domain 填 `atomgreen.cn` → Save，
等 DNS check 打勾后勾选 **Enforce HTTPS**，等证书签发成功（几分钟到 24h）。

### 3. 校验通过后，把记录切回"橙云"

把上面 5 条记录的代理开关全部打开，并设置 **SSL/TLS → Overview → Full**（不要 Flexible）。

此时 Pages 设置页可能出现 *DNS check unsuccessful* —— **这是正常的**：
GitHub 检查的是 A 记录是否指向它自己的 IP，而橙云暴露的是 Cloudflare 的 IP。
只要 `https://atomgreen.cn` 能正常打开、锁图标正常，就不用管它。
GitHub 的证书续期走 HTTP-01，经 Cloudflare 回源可以正常通过。

> 万一哪天证书掉了：把那 5 条记录临时切回灰云，等 GitHub 重新签发后再开橙云。

### 4. 验证

```bash
curl -sI https://atomgreen.cn | grep -i -E 'cf-ray|server'
# 期望：server: cloudflare，且有 cf-ray 头
```

有 `cf-ray` 就说明边缘代理生效，GitHub Pages 只看到 Cloudflare 的 IP，源站 IP 不再暴露。

---

## 二、Cloudflare 后台开三个开关（免费版即可）

路径以你账号当时的面板为准，关键词如下：

1. **Security → Bots → Block AI bots / Bot Fight Mode**
   打开"Block AI bots"。它是按 Cloudflare 的机器人指纹判定，不只认 UA，
   UA 伪装的采集器也能拦掉。Bot Fight Mode 免费版可用，会顺带挑战明显异常的自动化流量。

2. **Security → Bots → AI Crawl Control（若账号已开放）**
   里面可以一键拦截已知 AI 爬虫，并可以让 Cloudflare 托管一份 `robots.txt`
   （自动声明 `Disallow` 给 AI 训练爬虫）。和我们仓库里的 `layouts/robots.txt` 不冲突。

3. **SSL/TLS → Overview → Full**；**Rules → Transform Rules** 可加一条响应头：

   ```
   X-Robots-Tag: noai, noimageai
   ```

   （部分抓取方会读这个头；不读的仍然靠第 1 步的指纹拦截。）

---

## 三、WAF 自定义规则：按 UA 直接封（免费版 5 条规则额度）

Security → WAF → Custom rules → Create rule（**已部署，规则名 `block AI crawlers`，动作 Block**）：

- **名称**：`block AI crawlers`
- **表达式**（直接粘，`or` 全部为小写）：

```
(lower(http.user_agent) contains "gptbot") or
(lower(http.user_agent) contains "oai-searchbot") or
(lower(http.user_agent) contains "chatgpt-user") or
(lower(http.user_agent) contains "claudebot") or
(lower(http.user_agent) contains "claude-web") or
(lower(http.user_agent) contains "anthropic-ai") or
(lower(http.user_agent) contains "ccbot") or
(lower(http.user_agent) contains "bytespider") or
(lower(http.user_agent) contains "amazonbot") or
(lower(http.user_agent) contains "applebot-extended") or
(lower(http.user_agent) contains "google-extended") or
(lower(http.user_agent) contains "meta-externalagent") or
(lower(http.user_agent) contains "facebookbot") or
(lower(http.user_agent) contains "perplexitybot") or
(lower(http.user_agent) contains "cohere") or
(lower(http.user_agent) contains "diffbot") or
(lower(http.user_agent) contains "imagesiftbot") or
(lower(http.user_agent) contains "omgilibot") or
(lower(http.user_agent) contains "timpibot") or
(lower(http.user_agent) contains "webzio") or
(lower(http.user_agent) contains "scrapy") or
(lower(http.user_agent) contains "python-requests") or
(lower(http.user_agent) contains "go-http-client") or
(lower(http.user_agent) contains "wget")
```

- **操作**：`Block`（不必弹验证码，AI 爬虫不会解）

> 如果发现误伤（例如你自己的脚本、RSS 阅读器），把对应项删掉即可。
> 不建议无条件封 `curl/`：部分正常工具和监控也用 curl。

---

## 四、速率限制：兜住没被 UA 拦住的匿名采集

Security → WAF → Rate limiting rules（免费版 1 条，**已部署**）：

- **Rule name**：`rate limit per IP`
- **匹配表达式**：`http.host eq "atomgreen.cn"`
- 阈值：`每 IP 每 10 秒 30 次请求`
- 动作：`Block`，持续时间 `10 分钟`
- 计数特征：`IP`

对个人博客来说这个阈值足够宽松，正常读者不可能触发；无头爬虫即使换 UA 也会被限速。

实测：同 IP 并发 80 次请求 → 1 个 200、79 个 `429`，封禁期内持续 `429`，
10 分钟后自动恢复。`/robots.txt`、`/sitemap.xml` 这类小文件仍会被计数，
所以调试期自己压测会被锁住，等 10 分钟即可。

---

## 五、顺手做的两件事

- **防盗链**（图片/字体被外站嵌套会白吃带宽）：Scrape Shield → Hotlink Protection 打开。
  或加一条 WAF 规则：`(http.referer ne "" and not http.referer contains "atomgreen.cn")`
  → Block，仅限 `/img/`、`/live2d/`、`/fonts/` 这类静态资源路径。
- **缓存**：Caching → Cache Rules，把 `*.css *.js *.woff2 /img/* /live2d/*` 设成
  `Edge TTL: 1 month`，`Cache Everything` 关闭 HTML，这样重复抓取不会反复回源。

---

## 六、验证

```bash
# 应该被 403 拦掉
curl -s -o /dev/null -w '%{http_code}\n' -A 'GPTBot/1.2' https://atomgreen.cn/
curl -s -o /dev/null -w '%{http_code}\n' -A 'CCBot/2.0'  https://atomgreen.cn/

# 正常浏览器 UA 应该 200
curl -s -o /dev/null -w '%{http_code}\n' \
  -A 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36' \
  https://atomgreen.cn/

# robots.txt 应能拉到我们自定义的版本
curl -s https://atomgreen.cn/robots.txt | head
```

Cloudflare → Security → Events 里按 `User agent` 过滤，能看到每天被拦下的真实来源，
这也是判断"是不是还在被抓"的最直接依据。

### 2026-12-01 实测结果

| UA | 结果 | 拦截来源 |
| --- | --- | --- |
| Chrome / Googlebot / bingbot / Feedly / Inoreader | 200 | — |
| GPTBot / CCBot / ClaudeBot / Bytespider / Amazonbot / Diffbot | 403 | Cloudflare 内置 AI 爬虫拦截 |
| Claude-User / PerplexityBot / meta-externalagent | 403 | 自建 WAF 规则 |
| Scrapy / python-requests / HeadlessChrome | 403 | 自建 WAF 规则 |
| OAI-SearchBot | 200 | 故意放行（检索类） |

结论：**已知 AI 训练/采集爬虫已无遗漏**，搜索引擎与 RSS 阅读器无损伤。
剩余缺口是「换 UA + 换 IP」的分布式采集，只能靠第四节限速 + 缓存摊薄成本。

---

## 七、预期与边界

- **已经抓走的内容收不回来**，以上措施只阻断后续抓取。
- UA 拦截对"改了 UA、分散 IP"的采集器无效，这类主要靠 Bot Fight 指纹 + 限速 + 缓存
  （把成本压到对方不划算）。
- 真要彻底防镜像，只能做**登录墙 / 付费墙 / 动态渲染**，那不适用于公开博客。
- 内容被整站搬运（非训练）时，Cloudflare 之外的手段是：页面埋唯一 canary 链接、
  Google/Bing 的 DMCA 投诉、以及向对方托管商发 abuse 邮件。
