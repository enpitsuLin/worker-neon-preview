# worker-neon-preview

使用 pnpm monorepo 复现 Cloudflare Workers + Neon 按 PR 隔离预览的最小仓库。

## 结构

- `apps/web` (`@preview/web`): Vite + React SPA，构建时产出 `dist/version.json`，页面提供 `/api/v1/health/ready` 检查和 `preview_notes` 读写测试。
- `apps/backend` (`@preview/backend`): Hono + Drizzle ORM + Neon Serverless，通过 Wrangler 打包 Worker 并托管 `apps/web/dist` 静态资源。
- `.github/workflows/workers-preview.yml`: PR 打开/推送时构建产物、创建或复用 Neon 分支、执行 Drizzle 迁移、创建分支级最小权限角色 `preview_app`、发布 Cloudflare Worker Preview、健康检查并评论 PR；PR 关闭时按顺序回收 Worker Preview 与 Neon 分支。

## 首次配置

1. 创建专用 Neon 项目（Free 计划即可），使用默认 `main` 分支作为基线，默认库 `neondb` 与所有者 `neondb_owner`。**不要在基线分支创建 `preview_app` 角色**。
2. 在 GitHub 仓库创建 Environment `workers-preview`（可选配置审批人）。
3. 配置 Secrets 与 Repository Variables：

| 类型                | 名称                      | 用途                                                                      |
| ------------------- | ------------------------- | ------------------------------------------------------------------------- |
| Environment Secret  | `CLOUDFLARE_ACCOUNT_ID`   | 已启用 `workers.dev` 的 Cloudflare Account ID（也可放 Repository Secret） |
| Environment Secret  | `WORKERS_API_TOKEN`       | 具备 Workers Scripts Edit 权限的 Cloudflare API Token                     |
| Environment Secret  | `NEON_API_KEY`            | 仅管理预览项目的 Neon API Key                                             |
| Repository Variable | `NEON_PROJECT_ID`         | 专用预览 Neon 项目 ID                                                     |
| Repository Variable | `NEON_PARENT_BRANCH`      | 基线分支 ID（`br-` 开头）                                                 |
| Repository Variable | `WORKERS_PREVIEW_ENABLED` | 设为 `true` 开启部署与回收；未开启时仅运行 build                          |

## 推送与验证

1. 初始化仓库并推送到个人私有仓库的 `main` 分支。
2. 从 `main` 切出两个测试分支并分别提 PR 到 `main`。
3. 预览部署完成后，分别打开两个 PR 评论中的链接，在页面写入不同的 note，验证两个 Neon 分支数据完全隔离。
4. 向其中一个 PR 推送新提交，验证 `pr-<N>` 地址与 `preview/pr-<N>` 分支复用且历史数据保留。
5. 关闭该 PR，验证 Worker Preview 与对应 Neon 分支被自动清理。

## 本地命令

```sh
pnpm install
pnpm build
pnpm typecheck
pnpm check
```
