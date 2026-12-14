# AVO 互通、共享全屏方向与 iOS 白板（2026-12-14）

## 原因与修改

- Native AVO 原先仅调用本地 Creature.pop，没有发送或订阅点击事件；Web Phone 共享会议布局同样未接入旧 mouse_click 通道。PC 的 LiveKit 头像占位层默认 pointer-events:none，导致画布与点击监听收不到事件。
- Web 改为头像组件的本地点击处理，移除 p5 全局鼠标/触摸点击处理，避免同一点击触发两次；PC 仅在摄像头关闭且显示 AVO 时恢复占位层事件。Web Phone 与 Native 接入 mouse_click / mouse_click_response，收到事件只更新对应头像动画，不再次发送。退出会议取消监听，离线不缓存点击。
- API 允许已确认 Native 成员发送 mouse_click。每次重验会话与入会状态，按服务端成员重建 senderId/name；只允许点击同一业务 Room 的现存成员，只向同房间的有效会话发送。仍不开放 Native mouse_move 或其他控制事件。该协议也保留既有屏幕点击通知的兼容性。
- Web Phone / Native 共享视频全屏按轨道宽高自动选择方向。横向共享在竖屏设备上旋转观看区域 90 度；右上角 reload 图标用于切换横竖方向。使用界面旋转，不依赖浏览器系统方向锁；设备旋转/窗口变化重新计算尺寸，视频 contain 显示，不裁切。手动切换不重建视频组件，退出全屏后恢复原布局；Native 考虑安全区。
- iOS 白板在触摸开始即取得 responder；绘制期间关闭会议列表的 scrollEnabled/bounces 和分页手势，原房间切换手势也维持禁用。释放、取消或卸载恢复滚动。

## 验证与交付范围

- `pnpm test`：73 个文件、303 项通过。自动测试覆盖双向 AVO 事件、一次点击一次动画、无回声、未知/跨房间目标拒绝、离房迟到事件、旋转几何、手动方向切换、视频组件保持挂载、白板绘制及取消恢复。
- Socket 测试使用本地真实 Socket.IO 服务和 Web/Native 客户端；会话和成员存储使用隔离模拟，不连接生产 Redis/LiveKit。
- 全项目、Mobile、共享 UI、API 类型与导入边界通过；API 独立构建通过。Web 定向 lint 无错误，保留 avo.tsx/tile.tsx 已有的 Hook 依赖警告。
- 未部署或打包。AVO 互通需要配套更新 API、Web 与 App。iOS/Android 实际绘制、Safari 手机全屏方向、屏幕共享视频和跨真机动画待用户回归，自动测试不代表设备验收。
