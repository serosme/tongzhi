# Tongzhi

Tongzhi 是一款个人消息推送工具，可通过 HTTP 接口向接收端发送通知。

```bash
curl -i https://tongzhi.example.com/messages \
  -H "Authorization: Bearer $TONGZHI_TOKEN" \
  -H 'Content-Type: application/json; charset=utf-8' \
  --data-binary @- <<'JSON'
{"message":"构建完成"}
JSON
```
