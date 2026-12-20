# final exam homework · Web

课程大作业「final exam homework」**图书馆借阅平台**的前端仓库（Vue 3 + TypeScript + Vite）。已实现完整业务页面：图书浏览/检索/详情、登录/注册、在线借阅、我的借阅（续借/归还）、个人中心（资料/改密）、管理端（数据概览、图书管理、分类管理、借阅管理、读者管理）以及 403/404 页，共 13 个页面；对接后端 28 个业务接口。

## 技术栈

| 分类 | 选型 |
|------|------|
| 框架 | Vue 3（`<script setup>`）+ TypeScript（`strict: true`） |
| 构建 | Vite 8 + `@vitejs/plugin-vue` |
| 包管理 | pnpm 10.24.0（`packageManager` 锁定） |
| 路由 | Vue Router 4（`createWebHistory`、懒加载、全局守卫） |
| 状态 | Pinia 3（setup store） |
| UI | Element Plus（按需自动导入，中文 locale） |
| 样式 | Tailwind CSS v4（`@tailwindcss/vite`，无 `tailwind.config.js`） |
| 图标 | `@lucide/vue` |
| HTTP | axios（仅 `src/utils/request.ts` 可直接引入） |
| 代码检查 | ESLint flat config（`@eslint/js` + `typescript-eslint` + `eslint-plugin-vue`） |
| 人机校验 | Cloudflare Turnstile（占位封装，未配置 site key 时不加载） |
| 对象存储 | Cloudflare R2（仅提供 URL 拼接工具） |

## 本地启动

要求 Node.js ≥ 22（CI 使用 Node 24）与 pnpm 10.24.0：

```bash
pnpm install
pnpm dev          # 开发服务器 http://localhost:5173，/api 代理到 http://localhost:8080
pnpm build        # vue-tsc -b && vite build，产物在 dist/
pnpm preview      # 预览构建产物
pnpm type-check   # 仅类型检查
pnpm lint         # ESLint 检查
pnpm lint:fix     # ESLint 自动修复
```

## 环境变量

复制 `.env.example` 为 `.env.local` 后按需填写（`.env.local` 不提交）：

| 变量 | 说明 | 示例 |
|------|------|------|
| `VITE_API_BASE_URL` | 后端根地址 | `https://libraryapi.20261020.xyz` |
| `VITE_CLOUDFLARE_TURNSTILE_SITE_KEY` | Turnstile site key，留空则不加载脚本、不渲染组件 | 空 |
| `VITE_R2_PUBLIC_URL` | R2 公开访问域名，用于 `resolvePublicUrl()` 拼接媒体地址 | 空 |

> 本地开发未配置 `VITE_API_BASE_URL` 时，默认请求 `http://localhost:8080`；如需走 Vite 代理可将其设为空以外的同源路径（或直接访问后端地址）。

## 目录结构

```
web/
├─ .github/workflows/deploy.yml   # GitHub Actions：构建并部署到服务器
├─ deploy/Caddyfile               # Caddy 站点 + 反向代理配置模板
├─ .env.example                   # 环境变量样例
├─ index.html                     # 入口 HTML（zh-CN）
├─ vite.config.ts                 # Vue / Tailwind v4 / EP 自动导入 / @ 别名 / 代理
├─ tsconfig*.json                 # TS 根配置、应用配置、Node 配置
├─ eslint.config.js               # ESLint flat config
└─ src/
   ├─ main.ts                     # 应用入口：Pinia、Router、样式
   ├─ App.vue                     # 根组件（el-config-provider 中文 + router-view）
   ├─ style.css                   # Tailwind v4 入口 + 基础样式 + .card/.btn-*/.input-field
   ├─ api/                        # 接口模块：auth / books / borrows / categories / stats / admin / health
   ├─ components/common/          # 通用组件（TurnstileWidget、BookCover）
   ├─ composables/                # 组合式函数（useTurnstile）
   ├─ layouts/MainLayout.vue      # 顶栏 + 侧边导航（管理端菜单按角色显示）
   ├─ router/index.ts             # 路由表、全局守卫（登录/角色）、sanitizeRedirect、标题设置
   ├─ stores/                     # Pinia：persistence / user / app
   ├─ types/                      # ApiResponse、PageResult、RouteMeta 扩展、业务类型等
   ├─ utils/                      # request.ts（唯一 axios 入口）、mediaUrl.ts、borrow.ts、cover.ts
   └─ views/                      # Login、Register、Books、BookDetail、MyBorrows、Profile、Forbidden、NotFound、admin/{Dashboard,BookManage,CategoryManage,BorrowManage,UserManage}
```

## 关键约定

- 后端统一响应：`{ code, message, data }`，`code === 0` 成功；`request<T>()` 返回整个 `ApiResponse<T>`，`requestData<T>()` 返回 `data`。
- `src/utils/request.ts` 是**唯一**允许 `import axios` 的文件；其他模块只能通过它发请求。
- 需鉴权请求默认携带 `Authorization: Bearer <token>`（`requireAuth` 默认 `true`，公开接口传 `false`）。
- 401（HTTP 401 或业务 `code === 401`）且需鉴权时：清空 `user` store 会话并跳转 `/login?redirect=<当前路径>`；403 仅提示错误信息，不清会话。
- 路由守卫：`guestOnly`（登录/注册）已登录时回跳 `redirect`；`requiresAuth` 未登录跳登录页并带 `redirect`；`roles`（`LIBRARIAN`）不满足时进入 `/403`；登录后按角色回跳（管理员默认 `/admin/dashboard`，读者默认 `/books`）。`/` 重定向到 `/books`。
- `redirect` 经 `sanitizeRedirect()` 校验，仅允许站内相对路径，防止开放重定向。
- 路由 `meta.title` 自动设置 `document.title` 为 `<title> - final exam homework`。
- `src/auto-imports.d.ts`、`src/components.d.ts` 由插件在 dev/build 时自动生成，已加入 `.gitignore`。

## 部署说明

前端生产域名为 **`https://20261020.xyz`**，由 Caddy 托管静态产物；后端域名为 **`https://libraryapi.20261020.xyz`**，由 Caddy 反代到 `127.0.0.1:8080`。

- 服务器静态目录：`/var/www/final-exam-homework/web`（属主 `caddy:caddy`）。
- Caddy 配置模板见 `deploy/Caddyfile`：`20261020.xyz` 托管前端静态产物，`libraryapi.20261020.xyz` 反代后端。
- CI 工作流 `.github/workflows/deploy.yml`：推送到 `main` 或手动触发 → 安装依赖 → Lint → 构建 → 打包 `web-dist.tar.gz` → 通过 SSH 上传并解压到服务器目录 → 重新加载 Caddy → 访问 `https://20261020.xyz` 验证。

### GitHub Actions Secrets 清单

| Secret | 说明 |
|--------|------|
| `VITE_API_BASE_URL` | 后端根地址：`https://libraryapi.20261020.xyz` |
| `VITE_CLOUDFLARE_TURNSTILE_SITE_KEY` | Turnstile site key（可留空） |
| `VITE_R2_PUBLIC_URL` | R2 公开访问域名（可留空） |
| `DEPLOY_HOST` | 部署服务器地址 |
| `DEPLOY_PORT` | SSH 端口（留空时默认 22） |
| `DEPLOY_USER` | SSH 登录用户（需具备免密 sudo 权限执行部署脚本） |
| `DEPLOY_SSH_KEY_B64` | 部署私钥的 base64 编码（`base64 -w0 deploy_key`） |

- 流量入口：阿里云对未备案域名直接回源 80/443 会拦截（`403 Non-compliance ICP Filing`），因此 Cloudflare 上两个域名均为 **Proxied CNAME → Cloudflare Tunnel**（`e482e44a-1001-4da3-95f2-1232bb861557.cfargotunnel.com`），Tunnel ingress 回源 `https://127.0.0.1:443`（宿主机 Caddy 负责 Let's Encrypt 证书与反代）。
- 部署流程 `deploy.yml` 已加 `timeout-minutes: 20` 与 SSH `ConnectTimeout` / 保活参数，服务器不可达时快速失败而非挂起。

## 待办（TODO）

1. R2 与 Turnstile 真实密钥及业务接入（当前图书封面使用书名首字渐变色占位）。
2. 补充对话截图与根目录 `AI-CONVERSATION.md` / `.txt` 记录。
