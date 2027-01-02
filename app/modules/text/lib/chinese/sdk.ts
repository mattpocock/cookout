export const sdkStrings = {
  "sdk.badBody": "{method} {path} 返回的正文不符合协议。",
  "sdk.badEvent": "GET {path} 发送的 {event} 事件不符合协议。",
  "sdk.noErrorBody": "{method} {path} 失败，状态码为 {status}，且没有错误正文。",
  "sdk.urlMissing":
    "请将 COOKOUT_URL 设为 cookout 服务器的地址。cookout CLI 也会使用 `cookout login` 上次选择的讨论板。",
} as const;
