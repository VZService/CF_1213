# CF_1213

南京大屠杀死难者国家公祭日（1213）纪念站点，线上地址 <https://1213.vzservice.top>。

以国家之名，祭奠死难同胞。铭记历史，勿忘国耻，珍爱和平。

## 功能

- 首页以视频开场，向下滚动为史实介绍与国家公祭日说明
- 访客可写下想对同胞说的话（限 1000 字），提交后存入 D1
- 输入框上方有动态蜡烛效果
- `/admin` 管理后台，密码登录后可以：
  - 开关是否允许提交
  - 查看全部提交记录（IP、内容、时间）

## 技术栈

- Cloudflare Pages：静态站 + Functions
- Cloudflare D1：存放寄语与开关配置
- 无第三方运行时依赖

## 目录结构

```
public/                 静态资源（Pages 构建输出目录）
  index.html            首页
  styles.css / app.js   首页样式与交互
  admin.html / admin.css / admin.js  管理后台
  video-v2.mp4          首页开场视频（有声）
  bg.jpg                背景图
  _routes.json          路由表
  _headers              响应头
  404.html
functions/
  api/status.js         查询提交开关（公开）
  api/submit.js         提交寄语（公开）
  api/admin/login.js    后台登录
  api/admin/messages.js 提交记录
  api/admin/setting.js  读写开关
src/
  store.js              D1 建表与通用方法
  auth.js               后台令牌签发与校验
wrangler.toml           Pages 与 D1 配置
```

## 接口

| 方法 | 路径 | 说明 | 鉴权 |
|---|---|---|---|
| GET | `/api/status` | 查询是否允许提交 | 无 |
| POST | `/api/submit` | 提交寄语 `{ "content": "..." }` | 无（受开关控制） |
| POST | `/api/admin/login` | 登录 `{ "password": "..." }`，返回 token | 无 |
| GET | `/api/admin/setting` | 读取开关 | Bearer token |
| POST | `/api/admin/setting` | 设置开关 `{ "allow_submit": true }` | Bearer token |
| GET | `/api/admin/messages?limit=&offset=` | 分页读取提交记录 | Bearer token |

## 部署

仓库已接入 Cloudflare Pages 的 Git 集成，推送到 `main` 分支会自动构建部署。

首次部署或重建时：

1. 创建 D1 数据库，记下 database id：

   ```bash
   npx wrangler d1 create cf-1213-db
   ```

2. 把得到的 id 填入 `wrangler.toml` 的 `database_id`，并在 Cloudflare Pages 项目设置中绑定同名数据库绑定 `DB`（production 与 preview 都要绑）。

3. 数据表在首次请求时自动创建（`messages` 与 `settings`），无需手动迁移。

4. 后台密码默认 `pwd`。在 Pages 项目的环境变量中设置 `ADMIN_PASSWORD` 即可修改，令牌以此密钥签发。

5. 自定义域名 `1213.vzservice.top` 已指向本项目。

本地预览：

```bash
npx wrangler pages dev public
```

## 许可

MIT，详见 [LICENSE](LICENSE)。
