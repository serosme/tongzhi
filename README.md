# tongzhi

Windows 桌面通知接收器和配套的 Cloudflare Worker。脚本或服务通过 HTTP 发布消息，Worker 通过 WebSocket 推送给在线订阅者。桌面端基于 [壳子（kezi-desktop）](https://github.com/serosme/kezi-desktop) 开发。

## 使用

在 `Settings → Notification Service` 中填写 `Server URL`、`Topic` 和 `Token`。令牌须与 Worker 的 `TOKEN` 一致。点击 `Send` 可向当前主题发送测试通知。

## 本地开发

使用 Node.js 24 和 pnpm 12，在仓库根目录运行以下命令。

启动前，将 [apps/worker/.dev.vars.example](apps/worker/.dev.vars.example) 复制为 `apps/worker/.dev.vars`，将 `TOKEN` 设为 32 位十六进制字符串。

```bash
pnpm install
pnpm dev
```

开发和打包后的桌面应用共用端口 `2072`，设置保存在 `~/.config/tongzhi/config.json`。

`pnpm dev` 同时启动本地 Worker。桌面端默认连接 `http://127.0.0.1:8787`，订阅主题为 `demo`。

## 发送消息

向 `POST /topics/{topic}/messages` 发送 JSON，`message` 必须是非空字符串。主题包含中文或特殊字符时要进行 URL 编码。多个发送端可以共用同一令牌。

```bash
curl -X POST "https://<worker-address>/topics/demo/messages" \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"message":"构建已完成"}'
```

成功时返回的 `{"delivered":1}` 表示已向一个在线连接发送消息。无人订阅时仍可能返回 `200` 和 `{"delivered":0}`。离线消息不会保存或补发。

| 状态码 | 检查项 |
| --- | --- |
| `400` | 请求体是否为有效 JSON，`message` 是否为空 |
| `401` | Worker 是否已配置 `TOKEN`，发送端的令牌是否匹配 |
| `404` | 请求路径和 HTTP 方法是否正确 |

## 检查与打包

```bash
pnpm lint
pnpm typecheck
pnpm build
```

Windows x64 压缩包输出到 `apps/desktop/out/make/zip/win32/x64/`。推送到 `main` 会触发[发布工作流](.github/workflows/release.yml)，更新 `latest` 和 Scoop 清单。

`pnpm build` 只打包桌面应用。用 `pnpm deploy:worker` 单独部署 Worker，并在 Cloudflare 为它配置 `TOKEN` 密钥。
