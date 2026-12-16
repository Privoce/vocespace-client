# 广场与 HLS 预览调优（2026-12-16）

## 广场人数

Mobile 与 Platform 从 LiveKit 列出房间，跳过明确为零人的房间，最多并发查询四间。仅计入 LiveKit 状态为 ACTIVE 的普通成员，排除隐藏成员、录制端和系统参与者。Redis 用于检查是否允许访客、业务成员身份和子房间归属。广场与预览都只计算主会场，只有子房间有人时不会显示。该筛选不删除历史数据。LiveKit 查询失败时不回退到历史人数，Mobile 清空旧列表并显示错误。

列表在客户端刷新后更新，Mobile 前台间隔 15 秒，Platform 间隔 30 秒。最后一人刚离开时，卡片可能短暂保留。创建预览前仍会检查成员。

## 本轮 P0

原 Egress 已设置 1 秒分片、1 秒关键帧间隔、独立 live.m3u8。保留经典 HLS 与 S3，不改编码服务。当前 SDK 配置没有直接控制底层编码器 zerolatency 和 B 帧的选项。

- 按房间串行启动、续活和清理，Redis 原子预留编码名额。同房间复用源，不同房间不互相等待启动。单 API 写入者约束不变。
- 复用 S3 连接池，同时读取同一对象时合并请求。媒体仍使用 no-store，读取前后逐请求检查租约、会话和主会场。缺失对象等待 150 毫秒后再试一次。未改变首个播放列表尚未生成时的 starting 返回。
- 对普通 TS 直播列表优先保留最近四片，必要时多留以覆盖三个目标时长，保留原序号和时间戳。提示从末尾前两秒起播。包含不连续点、初始化段等复杂标签时沿用原列表。列表中的所有资源仍先校验。
- 两端在编码启动期间每 500 毫秒重试，连续 starting 超过约 25 秒后停止本轮等待。Mobile 前向缓冲目标 2 秒，Android 起播缓冲 0.65 秒，iOS 设置直播偏移目标 2 秒。播放器能提供偏移时，仅在落后超过 3.5 秒且缓冲超过 1 秒时用 1.15 倍速追赶。首帧等待或播放停滞触发有限恢复，手动加入仍可用。
- Platform 使用 hls.js 时目标距直播边缘两片，最多四片，最高 1.2 倍速。支持原生 HLS 的浏览器继续原生播放。按实际观看时间限制自动加入，追帧不提前入会。
- 未更换打包器，不生成 LL-HLS part，不宣称支持阻塞刷新、ABR 或 P2P。先根据实测决定是否进入 P1。

## 邀请链接

会中复制、个人中心复制和系统分享共用 Mobile 配置的公开服务根地址及路径前缀，房间名按单个路径段编码。当前部署使用 https://vocespace.com/han 这样的地址。首页切换到「房间名」即可粘贴，保留原有主机校验，不允许链接切换 API。若以后 API 与 Web 改用不同的公开域名，需要单独配置 Web 邀请地址。

## 验证

自动测试 73 个文件、312 项通过。全项目、Mobile、Platform、API 类型检查、Platform 定向 lint、导入边界、API 构建、部署配置检查和 git diff --check 通过。自动验证使用模拟媒体与存储，不含生产测量。

真机回归时分别记录冷启动（无已有 Egress）和热启动（复用同一源），每个平台、每种条件至少测 10 次。开启原有统计时，Mobile 的 space_preview 事件在 playing 阶段用 elapsed_ms 记录本次激活到首帧的耗时，包含滑动停稳等待，自动重试会重新计时。另用同步秒表同时拍摄发布端与观看端，计算画面时间差的 P95。记录切后台或断网 5 秒后的追平时间和播放期间卡顿占比。P0 目标为首帧不超过 2.5 秒、端到端 P95 不超过 4 秒、恢复不超过 2 秒、卡顿占比不超过 0.5%。上述均为目标，尚无真机测量结果。

## 2026-12-17 本地 HLS 部署

旧配置省略 `preview.storage` 时沿用 `s3`。切到 `local` 只影响预览。保留原来的 `preview.rendererBaseUrl`、LiveKit、Redis 和录制 S3 设置。在现有 preview 对象内合并以下字段。

```json
{
  "enabled": true,
  "storage": "local",
  "maxSources": 2,
  "local": {
    "directory": "preview-cache",
    "egressDirectory": "/out/preview-cache",
    "maxSizeMB": 1024,
    "minFreeDiskGB": 10,
    "segmentRetentionSeconds": 30,
    "idleTimeoutSeconds": 15,
    "orphanTimeoutSeconds": 600
  }
}
```

1. 使用单个 API 数据目录并启用 worker。提前创建缓存目录，只允许 API 和 Egress 读写、删除。不要放入 Web 静态目录。相对路径基于 API 启动后的 `deployment.dataDir`。
2. API 和每个 Egress 实例必须读写同一个目录。例子中可把宿主机 `/var/vocespace/main/api-data/preview-cache` 绑定到容器 `/out/preview-cache`。若已有 `/root/livekit-egress:/out`，也可在该挂载下建子目录，并将服务器上的 `preview.local.directory` 设为 `/root/livekit-egress/preview-cache`，前提是 API 有访问权限。两种方式选一种。在容器写入测试文件，确认 API 用户可读且可删除。
3. 检查 [LiveKit Egress 存储回退逻辑](https://github.com/livekit/egress/blob/main/pkg/config/storage.go)。本地任务不携带上传目标，Egress 服务必须允许本地存储，且不能配置默认云上传。切换前确认没有其他依赖默认上传的任务。先停止旧预览，再切换配置，避免旧任务继续上传。已有 S3 对象和待清理队列不会在本地模式下处理。
4. 发起一次预览，确认 `hls-<UUID>/live.m3u8` 和 TS 分片持续更新，S3 无新增预览对象。通过带租约的预览 API 验证播放。目录不存在、没有剩余容量时拒绝新源。任务启动 30 秒后仍没有更新的直播列表时，worker 将停止该源。
5. worker 每 15 秒巡检一次，删除已超过保留时间且未被直播列表引用的分片。达到磁盘或缓存阈值会停止预览，阈值有巡检延迟。无观看请求 15 秒后停止任务，停止后再保留 30 秒。Redis 清理记录在 `v1:preview:local-cleanup`，无任务记录的目录按最后修改时间保留 600 秒。只处理专用目录下约定的列表和分片。
6. 回退前先关闭预览并等本地任务清理完成，再切回 `s3`。需先确认桶可访问且有配额。录制仍使用原有 S3 配置。
