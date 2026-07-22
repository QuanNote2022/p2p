# P2P 视频通话功能设计

**日期**: 2026-07-22
**状态**: 已确认

## 1. 概述

构建一个基于 WebRTC 的纯 P2P 视频通话应用，无需任何服务器即可实现两人之间的视频通话和文字聊天。信令通过 URL 手动交换，媒体和数据完全点对点传输。

## 2. 技术选型

| 类别 | 选择 | 理由 |
|------|------|------|
| 框架 | React 18 + TypeScript | 生态成熟，类型安全 |
| 构建工具 | Vite | 开发体验好，构建快 |
| 媒体协议 | WebRTC (原生 API) | 浏览器原生支持，无需第三方库 |
| 信令方式 | URL 手动交换 SDP | 零服务器依赖 |
| NAT 穿透 | 公共 STUN 服务器 | `stun:stun.l.google.com:19302` |
| 文字通道 | WebRTC DataChannel | 低延迟，P2P 直连 |

## 3. 整体架构

```
┌─────────────┐         URL (offer SDP)          ┌─────────────┐
│   创建方 A    │ ◄──────────────────────────────  │   加入方 B    │
│  (Caller)    │         URL (answer SDP)          │  (Callee)   │
└──────┬───────┘ ──────────────────────────────►   └──────┬───────┘
       │                                                  │
       └────────────── WebRTC P2P Connection ────────────┘
                     (视频/音频/数据通道)
```

### 分层设计

- **信令层**：通过 URL 手动交换 SDP（Session Description Protocol）和 ICE Candidate
- **连接层**：RTCPeerConnection，使用公共 STUN 服务器进行 NAT 打洞
- **媒体层**：getUserMedia 获取摄像头/麦克风，通过 SRTP 传输
- **数据层**：RTCDataChannel 传输文字聊天消息

## 4. 核心流程

### 4.1 创建方（Caller）流程

1. 用户点击"发起通话"
2. 调用 `getUserMedia()` 获取本地音视频流
3. 创建 `RTCPeerConnection`，添加本地流
4. 调用 `createOffer()` 生成 Offer SDP
5. 将 Offer SDP 经 base64 编码后拼接为 URL（存入 hash 部分）
6. 显示房间码和链接，等待对方加入
7. 用户通过外部渠道（微信/邮件等）分享链接

### 4.2 加入方（Callee）流程

1. 用户打开链接
2. 页面检测到 URL hash 中包含 Offer SDP
3. 调用 `getUserMedia()` 获取本地音视频流
4. 创建 `RTCPeerConnection`，添加本地流
5. 调用 `setRemoteDescription(offer)` 设置远端描述
6. 调用 `createAnswer()` 生成 Answer SDP
7. 将 Answer SDP 编码后生成新 URL，显示给用户
8. 用户将该 URL 分享回创建方

### 4.3 连接建立

1. 创建方打开/粘贴 Answer URL
2. 调用 `setRemoteDescription(answer)` 设置远端描述
3. 双方 ICE Candidate 通过 URL 链式传递
4. DTLS/SRTP 握手完成
5. `connectionState` 变为 `connected`
6. 视频/音频流开始双向传输

### 4.4 文字聊天

1. 创建方通过 `createDataChannel('chat')` 创建数据通道
2. 连接建立后，双方通过 DataChannel 收发消息
3. 消息格式：`{ id: string, sender: 'local' | 'remote', text: string, timestamp: number }`

## 5. 项目结构

```
p2p-video-call/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   └── vite.svg
└── src/
    ├── main.tsx                 # 应用入口
    ├── App.tsx                  # 根组件，路由控制
    ├── App.css                  # 全局样式
    ├── types/
    │   └── webrtc.ts            # TypeScript 类型定义
    ├── utils/
    │   ├── signaling.ts         # SDP 编解码（URL ↔ 对象转换）
    │   ├── media.ts             # 媒体流获取与控制工具
    │   └── room.ts              # 房间码生成工具
    ├── hooks/
    │   ├── usePeerConnection.ts # WebRTC 连接管理 Hook
    │   └── useDataChannel.ts    # 文字聊天数据通道 Hook
    ├── components/
    │   ├── VideoPlayer.tsx      # 视频显示组件（本地/远端）
    │   ├── CallControls.tsx     # 通话控制栏（挂断/静音/摄像头开关）
    │   ├── ChatPanel.tsx        # 文字聊天面板
    │   ├── CreateCall.tsx       # 发起通话页面
    │   └── JoinCall.tsx         # 加入通话页面
    └── pages/
        ├── Home.tsx             # 首页（发起/加入选择）
        └── CallRoom.tsx         # 通话房间页面（双方共用）
```

## 6. 关键模块设计

### 6.1 signaling.ts — 信令编解码

```typescript
// 核心函数签名
encodeSessionDescription(desc: RTCSessionDescriptionInit): string
decodeSessionDescription(encoded: string): RTCSessionDescriptionInit
encodeICECandidate(candidate: RTCIceCandidateInit): string
decodeICECandidate(encoded: string): RTCIceCandidateInit
buildSignalingUrl(base: string, data: object): string
parseSignalingUrl(url: string): { offer?: ...; answer?: ...; candidates?: ... }
```

- 使用 `btoa/atob` + `encodeURIComponent` 进行 base64 URL 安全编码
- SDP 和 ICE Candidate 统一序列化为 JSON 后编码

### 6.2 usePeerConnection.ts — 连接管理 Hook

```typescript
// 核心接口
interface UsePeerConnectionReturn {
  peerConnection: RTCPeerConnection | null
  remoteStream: MediaStream | null
  connectionState: RTCPeerConnectionState
  createOffer(): Promise<RTCSessionDescriptionInit>
  createAnswer(offer: RTCSessionDescriptionInit): Promise<RTCSessionDescriptionInit>
  setRemoteDescription(desc: RTCSessionDescriptionInit): Promise<void>
  addICECandidate(candidate: RTCIceCandidateInit): Promise<void>
  close(): void
}
```

- 封装 RTCPeerConnection 完整生命周期
- 自动收集 ICE Candidate 并通过回调暴露给上层
- 监听 `ontrack`、`onconnectionstatechange`、`onicecandidate` 事件

### 6.3 useDataChannel.ts — 文字聊天 Hook

```typescript
// 核心接口
interface ChatMessage {
  id: string
  sender: 'local' | 'remote'
  text: string
  timestamp: number
}

interface UseDataChannelReturn {
  messages: ChatMessage[]
  sendMessage(text: string): void
  isOpen: boolean
}
```

- 通过 DataChannel 收发文字消息
- 消息本地状态管理，支持消息历史

### 6.4 media.ts — 媒体工具

```typescript
getLocalMediaStream(constraints?: MediaStreamConstraints): Promise<MediaStream>
stopMediaStream(stream: MediaStream): void
toggleAudio(stream: MediaStream, enabled: boolean): void
toggleVideo(stream: MediaStream, enabled: boolean): void
isSecureContext(): boolean  // 检查 HTTPS/localhost
```

## 7. 错误处理

| 场景 | 处理方式 |
|------|---------|
| 用户拒绝摄像头/麦克风权限 | 显示友好提示，引导用户在浏览器设置中开启权限 |
| ICE 连接失败 | 显示"连接失败，请检查网络"，提供重试按钮 |
| 对方断流或关闭页面 | 检测到 `connectionState = 'disconnected'`，显示"对方已离开" |
| URL 中信令损坏或过期 | 捕获解析异常，显示"链接无效，请重新获取" |
| 非 HTTPS 且非 localhost | 检测 `isSecureContext`，提示"视频通话需要 HTTPS 或 localhost 环境" |
| getUserMedia 不可用 | 检测 API 存在性，提示"当前浏览器不支持视频通话" |

## 8. 安全考虑

- 媒体流通过 WebRTC 内置的 DTLS/SRTP 加密传输
- SDP 通过 URL hash 传递（hash 部分不会发送到任何服务器）
- 仅在 HTTPS 或 localhost 环境下运行（WebRTC 安全要求）
- 房间码使用加密安全的随机生成（`crypto.randomUUID()`）

## 9. 后续扩展（不在本次范围）

- TURN 服务器支持（处理对称 NAT 场景）
- 屏幕共享（`getDisplayMedia`）
- 多人视频会议（Mesh 或 SFU 架构）
- Electron 桌面端打包
- 移动端适配打包
- 信令 URL 压缩优化（当前 SDP 较长时 URL 会很长）
