# TestFlight 启动崩溃：UIScene 生命周期（2026-12-04）

## 日志证据

用户反馈目录为 Downloads/testflight_feedback，本次不复制反馈个人信息到仓库。崩溃包为 com.privoce.vocespace 1.0.1 (4)，设备 iPhone16,2，iOS 27.2.1，启动约 0.19 秒后主线程触发 EXC_BREAKPOINT / SIGTRAP。

栈顶为 `___UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption_block_invoke`，发生于 UIKit 建立 scene 阶段。现有 AppDelegate 仍在 didFinishLaunchingWithOptions 创建 `UIWindow(frame: UIScreen.main.bounds)`，Info.plist 无 scene 配置。这是原生启动生命周期缺失，不能通过 API 权限调整或 JS 更新修复。

Apple 说明：[UIScene 迁移](https://developer.apple.com/documentation/uikit/transitioning-to-the-uikit-scene-based-life-cycle)。iOS 27 系列对使用最新 SDK 构建的应用要求采用 scene 生命周期，否则不能启动。

## 修复

- 新增 Expo CNG 插件 withSceneLifecycle.cjs，在 Info.plist 声明单 Scene 配置，并把窗口创建/React 启动移到 VoceSpaceSceneDelegate。
- SceneDelegate 源码由插件合并到已有 AppDelegate.swift，不依赖被忽略的 ios/ 工程手工文件；重复 prebuild 不重复插入，并更新已生成的旧 scene 实现。
- 复用唯一 React 实例与窗口，转发 Expo 前后台回调、运行中的 URL/Universal Link；冷启动链接传入 React launchOptions。UIKit 自身继续发布供 RN AppState 使用的 UIApplication 通知。
- IPA 检查脚本新增已展开的 scene delegate 配置校验，防止没有迁移的包再次通过本地元数据检查；此检查本身不证明运行时通过。

## 本地验证

- 插件 3 项回归通过，覆盖窗口迁移、重复生成、更新已生成实现和未知模板拒绝；3 个隔离 IPA 元数据样例验证缺失/未展开 delegate 拒绝、正确配置接受。
- `pnpm typecheck:mobile`、`pnpm check:boundaries`、`git diff --check` 通过。
- 两次非 clean iOS prebuild 后，Xcode 27.2 / iOS Simulator 27.2 SDK 的 Release 构建通过；最终 Info.plist 的类名为 `VoceSpace.VoceSpaceSceneDelegate`。
- iPhone 18 Pro / iOS 27.2 模拟器冷启动进入登录页并显示麦克风权限弹窗；切到系统设置后返回仍显示该页面，进程 PID 保持不变。没有登录、加入会议或验证媒体采集。
- 本地构建日志及截图位于被忽略的 `build/mobile-scene-20261204/ios/`，`build-final.log` 为最终构建日志，`foreground.png` 为返回前台截图。该目录产物是未签名的模拟器 App，不是可上传 TestFlight 的 IPA。

## 分发

必须重新生成、编译并上传新的 TestFlight build，构建号须高于已使用的 4。保留用户当前 app.json 中的版本/构建号，本次未自动递增、签名导出或上传。

实际 iPhone 上的冷启动、后台返回、链接打开和屏幕广播仍需新 TestFlight 包回归。模拟器启动验证不能替代真机媒体和 TestFlight 分发验证。
