# worker-neon-preview

> **已归档的参考仓库**：已完成端到端验证，公开归档作为基于 pnpm monorepo 实现 **Cloudflare Workers Previews + Neon 数据库分支** 按 PR 隔离预览的最小复现模板。

## 方案特性

所有指向 `main` 的 PR 都会自动获得独立的完整前后端预览环境：

1. **双阶段构建与发布（`build` -> `publish`）**：
   - `build` 在 PR `head` 上构建 Vite SPA（`@preview/web`）和 Hono Worker（`@preview/backend`），校验 `version.json` 内的 `gitCommit` 与 `HEAD_SHA` 一致，并上传编译产物及 Drizzle 迁移文件。
   - `publish` 在 `workers-preview` GitHub Environment 中运行，从受信任的 `base.sha` 检出工具链与 `wrangler.jsonc`，再发布构建产物。
2. **按 PR 隔离的 Neon 分支与最小权限角色**：
   - 基于 `NEON_PARENT_BRANCH` 创建或复用 `preview/pr-<N>` 分支。
   - 使用直连 `neondb_owner` 执行当前 PR 的 Drizzle 迁移。
   - 在子分支本地创建或复用受限角色 `preview_app`（仅授予 `neondb.public` 读写权限），发布前校验其不具备 `neon_superuser` 成员资格及 `public` 建表权限，并仅向 Worker 注入该角色的池化 `DATABASE_URL`。
3. **同源 SPA + API 预览与探活**：
   - Cloudflare Workers Static Assets 托管 `apps/web/dist`，通过 `run_worker_first` 将 `/api/v1/*` 路由至 Hono Worker。
   - 部署后轮询验证 `/version.json`（Git SHA 一致）与 `/api/v1/health/ready`（数据库连接可用），通过后再更新 PR 评论。
4. **PR 关闭自动回收**：
   - 关闭 PR 时先删除对应 Cloudflare Worker Preview，再校验分支归属后删除 Neon `preview/pr-<N>` 分支，并将 PR 评论更新为 `Preview removed`。

## 目录结构

```text
.
├── .github/workflows/workers-preview.yml   # 构建、部署、校验与清理工作流
├── apps/
│   ├── web/                                # @preview/web：Vite + React 19 SPA，产出 /version.json
│   └── backend/                            # @preview/backend：Hono + Drizzle + Neon + Wrangler
│       ├── drizzle/                        # Drizzle SQL 迁移文件
│       ├── src/
│       │   ├── app.ts                      # Hono 路由（/api/v1/health/*、/api/v1/notes）
│       │   ├── db/schema/                  # 表结构定义（preview_notes）
│       │   └── worker/                     # Cloudflare Worker 入口与 Neon WebSocket 连接池
│       └── wrangler.jsonc                  # Workers 与静态资源配置
└── tooling/tsconfig/                       # 共享 TypeScript 配置（@preview/tsconfig）
```

## 复用配置步骤

1. **创建专用 Neon 项目**（Free 计划即可）：
   - 使用干净的基线分支（如 `main`），默认库 `neondb` 与所有者 `neondb_owner`。
   - **不要在基线分支创建 `preview_app` 角色**：子分支会继承父分支角色密码，由工作流在每个子分支单独创建才能保证凭证隔离。
2. **创建 Cloudflare API Token**：
   - 在已启用 `workers.dev` 的账号下创建 Token，使用 **Edit Cloudflare Workers** 模板即可。
3. **在 GitHub 仓库创建 Environment `workers-preview`**（可选配置审批人），并添加以下配置：

| 类型                | 名称                      | 用途                                                   |
| ------------------- | ------------------------- | ------------------------------------------------------ |
| Environment Secret  | `CLOUDFLARE_ACCOUNT_ID`   | 已启用 `workers.dev` 的 Cloudflare Account ID          |
| Environment Secret  | `WORKERS_API_TOKEN`       | 具备 Workers Scripts Edit 权限的 Cloudflare API Token  |
| Environment Secret  | `NEON_API_KEY`            | 仅管理预览项目的 Neon API Key                          |
| Repository Variable | `NEON_PROJECT_ID`         | 专用预览 Neon 项目 ID                                  |
| Repository Variable | `NEON_PARENT_BRANCH`      | 基线分支 ID（`br-` 开头）                              |
| Repository Variable | `WORKERS_PREVIEW_ENABLED` | 设为 `true` 开启发布与自动回收；未开启时仅运行 `build` |

4. **按需替换标识**：
   - 若修改 Worker 名称，需同步更新 `apps/backend/wrangler.jsonc` 中的 `name` 与 `.github/workflows/workers-preview.yml` 的删除接口路径。
   - 若新增数据表，需同步更新 `.github/workflows/workers-preview.yml` 中的 `preview_app` 权限检查表名数组。

## 已验证场景

1. **首次 PR 部署**：自动构建 SPA + Worker、创建 `preview/pr-<N>` 分支、执行迁移、创建 `preview_app`、发布 `https://pr-<N>-<worker>.<subdomain>.workers.dev`、校验 `/version.json` 与 `/api/v1/health/ready` 并评论 PR。
2. **多 PR 数据隔离**：在 PR #1 通过 `POST /api/v1/notes` 写入标记数据，PR #2 查不到该数据，反之亦然。
3. **增量提交复用**：向已开启的 PR 推送新提交时，预览域名与 Neon 分支保持复用、历史数据保留、`/version.json` 更新为新 SHA，且原 PR 评论就地更新。
4. **关闭自动回收**：关闭 PR 后自动删除对应 Worker Preview（返回 `HTTP 404`）与 Neon 子分支，且不影响其他开启中的 PR 预览。

## 本地命令

```sh
pnpm install
pnpm build       # 构建 @preview/web 并 dry-run 打包 @preview/backend Worker
pnpm typecheck   # 全仓库类型检查
pnpm check       # Biome 格式与 Lint 检查
```
