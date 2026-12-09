# iOS 取消屏幕共享后重试卡住（2026-12-09）

用户确认发生于 iOS：关闭系统广播弹窗、不开始共享时已不再出现黑屏 Tile，但下一次共享按钮持续 loading。

## 根因与修复

当前 `@livekit/react-native-webrtc@144.2.0` 的 iOS `SocketConnection` 只有在广播扩展连接 Unix socket 后才启动 networkThread。未开始广播就取消时，停止预创建的轨道会调用 close；旧 close 无条件向尚未启动的线程发送 unscheduleStreams，并同步等待完成。

这会阻塞 WebRTC 的串行原生队列。JS 的 track.stop 返回不代表原生清理已完成，后续 getDisplayMedia 排在阻塞任务之后，Promise 无法返回，媒体控制器的 busy 状态因此无法结束。

修复以 pnpm patchedDependencies 保存于 `patches/@livekit__react-native-webrtc@144.2.0.patch`，锁文件记录补丁哈希，未升级依赖版本。close 仅在网络线程已执行时调度流清理；若就在该线程上则直接执行，避免自等待。未连接的场景继续关闭监听 socket 和取消线程，不再等待未启动的线程。

继续保留“收到广播首帧后才发布轨道”的逻辑，不通过提前发布黑屏轨道规避问题。

## 验证

- `node --test scripts/tests/ios-screen-socket.test.mjs`：在 macOS 上编译实际依赖中的 Objective-C SocketConnection；旧实现稳定超时，安装补丁后连续创建/取消 20 次，再建立真实本地 Unix socket 连接并关闭，通过。其他平台显式跳过此原生测试。
- 新增媒体控制器回归：首次取消不发布轨道、busy 清除；第二次确认后发布、busy 再次清除。
- `pnpm test`：67 个文件 / 284 项通过。
- `pnpm typecheck:mobile`、`pnpm check:boundaries`、`git diff --check` 通过。
- 通过 iPhoneOS SDK 的 arm64 Objective-C 语法编译检查；这不等同于完整 IPA 构建或真机 ReplayKit 验收。
- `pnpm install --offline --frozen-lockfile --ignore-scripts` 通过，补丁随依赖安装生效。

## 真机回归与交付边界

本次未生成或上传新 IPA。已有 1.0.1 (6) 成品不包含本次补丁；必须重建 iOS 原生包，单独 JS 更新无效。

新包回归：入会 → 点击共享 → 关闭系统广播弹窗 → 再点共享 → 确认广播 → 验证远端看到屏幕；然后停止共享，连续取消数次再共享。取消过程中不应出现本地/远端黑屏 Tile，取消和成功共享后的按钮均应结束 loading。
