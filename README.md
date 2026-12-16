# tongzhi

本项目基于 [壳子（kezi-desktop）](https://github.com/serosme/kezi-desktop) 脚手架开发。

桌面应用端口为 `2072`（开发和打包后相同）。本地 Worker 默认使用 `8787`。

接收端订阅通知。其他服务、脚本或插件通过 HTTP 向 Worker 发布消息；Worker 是统一入口，多个发送端只要持有同一令牌即可向同一 topic 发送。

## 发送消息

```http
POST {worker-address}/topics/{topic}/messages
Authorization: Bearer {TOKEN}
Content-Type: application/json

{"message":"要通知的内容"}
```

`TOKEN` 是 Worker 配置的 32 位十六进制令牌。`message` 必须是非空字符串。成功返回：

```json
{ "delivered": 1 }
```

`delivered` 是发送时在线并成功接收的 WebSocket 连接数。接收端未运行、未连接或订阅了其他 topic 时，消息不会保存或补发；接口通常仍返回 200，但 `delivered` 为 `0`。

`topic` 必须与接收端一致；包含中文或其他特殊字符时需要 URL 编码。

### curl

```bash
curl -X POST "https://<worker-address>/topics/demo/messages" \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"message":"构建已完成"}'
```

错误响应：`401` 表示令牌错误或未配置 `TOKEN`，`400` 表示 `message` 为空或请求体不是合法 JSON，`404` 表示路径或请求方法错误。
