# VoceSpace 重构 Checklist

每阶段完成实现与验证后更新勾选项；未验证项不得视为完成。

## iOS / Android 1.0.1 正式发布候选包（2026-12-29，build 17）

- [x] 基于 `3543bf7634bbeb7a4bda6e15dcf14e2d4fd88a28`，将 iOS buildNumber 与 Android versionCode 从 16 更新为 17；构建前工作区干净。打包 API 为 `https://vocespace.com`。
- [x] Mobile/UI 类型检查、依赖边界检查及 63 个测试文件 / 284 项测试通过。Node 24.12.0 / pnpm 10.27.0、Xcode 27.2 / iOS SDK 27.2、JDK 17.0.21 / Android SDK 与 Build Tools 36 / NDK 27.1.12297006。
- [x] iOS App Store Connect IPA：[VoceSpace.ipa](build/mobile-20261229-203000/ios/export/VoceSpace.ipa)；归档、导出配置、日志及校验资料见 [iOS 产物目录](build/mobile-20261229-203000/ios/)。主 App `com.privoce.vocespace` 与广播扩展均为 1.0.1 (17)，Apple Distribution 签名、Store profiles、App Group、Scene / ReplayKit、内置 API 检查通过。SHA-256：`acc58e273321c06faa663a7e239eb743f1541afc4fca3c1d5e7faecdb52176df`。
- [x] Android Google Play AAB：[VoceSpace-play-release.aab](build/mobile-20261229-203000/android/VoceSpace-play-release.aab)；Gradle 日志、清单、证书与校验资料见 [Android 产物目录](build/mobile-20261229-203000/android/)。`com.vocespace` 1.0.1 / versionCode 17 / target SDK 36；原 Play upload key 指纹匹配，bundletool 校验与固定上传证书后的 JAR strict 验签通过。Jarsigner 提示 AGP AAB 条目顺序导致 JarInputStream 未流式识别签名；AAB 内容签名校验成功。派生 universal APK 仅作本地校验（debug 签名，不交付），apksigner、16 KB ZIP 对齐、40 个原生库 ELF 静态对齐、JS / API 均通过。AAB SHA-256：`ef7215fc97f46e86f032eb30274f3ae15474841486fabe11edccaed0c069e308`。
- [ ] 未上传 App Store Connect / Google Play、未发布或分发，未安装或完成真机会议/媒体验收。构建完成不代表已正式上线。

## iOS / Android 1.0.1 正式发布候选包（2026-12-29）

- [x] 基于 `b27ecb07d5672a3e6b8d1e31565c7fca4c5d832d`，将 iOS buildNumber 与 Android versionCode 从 15 更新为 16；构建前工作区干净。公开 API 为 `https://vocespace.com`。
- [x] Mobile/UI 类型检查、依赖边界检查及 63 个测试文件 / 282 项测试通过。Node 24.12.0 / pnpm 10.27.0、Xcode 27.2 / iOS SDK 27.2、JDK 17.0.21 / Android SDK 与 Build Tools 36 / NDK 27.1.12297006。
- [x] iOS App Store Connect IPA：[VoceSpace.ipa](build/mobile-20261229-003700/ios/export/VoceSpace.ipa)；Archive、导出配置、日志及检查文件见 [iOS 产物目录](build/mobile-20261229-003700/ios/)。主 App `com.privoce.vocespace` 与广播扩展均为 1.0.1 (16)，Apple Distribution 签名、Store profiles、App Group、Scene / ReplayKit、内置 API 检查通过。SHA-256：`ac9031f012df5552ac40b5f70937541717c934747d202495b6f69c0feedc45a8`。
- [x] Android Google Play AAB：[VoceSpace-play-release.aab](build/mobile-20261229-003700/android/VoceSpace-play-release.aab)；Gradle 日志、清单、证书与校验记录见 [Android 产物目录](build/mobile-20261229-003700/android/)。`com.vocespace` 1.0.1 / versionCode 16 / target SDK 36，原 Play upload key 指纹匹配，bundletool 校验与固定上传证书后的 JAR strict 验签通过。Jarsigner 会提示 AGP AAB 条目顺序导致 JarInputStream 未流式识别签名；AAB 内容签名校验通过。派生 universal APK 仅作本地校验（debug 签名，不交付），apksigner、16 KB ZIP 对齐、40 个原生库 ELF 静态对齐、JS / API 均通过。AAB SHA-256：`4f646a6c63e3479923d0f13ac3bedbfcb8456154a2e7231807452479171c1676`。
- [ ] 未上传 App Store Connect / Google Play、未发布或分发，未安装或完成真机会议/媒体验收。构建完成不代表已正式上线。

## iOS / Android 1.0.1 封闭测试包（2026-12-25）

- [x] 基于 `7eb8642a7ed0bab5fc871515dc86f2e510329ea1`，将 iOS buildNumber 与 Android versionCode 更新为 15；保留并纳入本次构建前已存在的 Mobile/i18n 未提交修改。公开配置 API 为 `https://vocespace.com`。
- [x] Mobile/UI 类型检查、依赖边界检查及 62 个测试文件 / 275 项测试通过。Node 24.12.0、pnpm 10.27.0、JDK 17.0.21、Xcode 27.2、iOS SDK 27.2、Android SDK/Build Tools 36、NDK 27.1.12297006。
- [x] iOS TestFlight IPA：[VoceSpace.ipa](build/mobile-20261225-231756/ios/export/VoceSpace.ipa)；归档、导出配置、日志及检查产物见 [iOS 产物目录](build/mobile-20261225-231756/ios/)。主 App `com.privoce.vocespace` 与广播扩展均为 1.0.1 (15)，Apple Distribution 签名、Store provisioning profiles、App Group、Scene / ReplayKit、内置 API 检查通过。IPA SHA-256：`69361b2a8a45e297668d198038316f2f619af1344326fa1153ddb882c91664dc`。
- [x] Google Play AAB：[VoceSpace-play-release.aab](build/mobile-20261225-231756/android/VoceSpace-play-release.aab)；Android 构建日志、清单、证书与校验记录见 [Android 产物目录](build/mobile-20261225-231756/android/)。`com.vocespace` 1.0.1 / versionCode 15 / target SDK 36；原 Play upload key 指纹匹配，bundletool 与固定上传证书后的 JAR strict 验签通过。派生本地 APK 仅作校验（debug 签名，不交付），apksigner、16 KB ZIP/ELF 对齐、内置 JS/API 均通过。AAB SHA-256：`cfbc673d0441f41aa4b8b899388ac8f1e0bc5c49e246f110156ecfbc175187eb`。
- [ ] 未上传 TestFlight 或 Play、未分发或安装；iOS/Android 真机会议与媒体验收未执行。

## Android 1.0.1 (versionCode 14) Google Play 封闭测试 AAB（2026-12-24）

- [x] 基于 `7eb8642a7ed0bab5fc871515dc86f2e510329ea1`，保留工作区既有 iOS buildNumber 14，并将 Android versionCode 从 6 调整为 14。Google Play AAB：[VoceSpace-play-release.aab](build/mobile-20261224-211300/android/VoceSpace-play-release.aab)；构建日志、清单、证书与校验记录位于 [Android 产物目录](build/mobile-20261224-211300/android/)。
- [x] Node 24.12.0 / pnpm 10.27.0 / JDK 17.0.21 / SDK 36 / NDK 27.1.12297006；Mobile/UI 类型、边界检查及 273 项测试通过。bundletool 校验通过；清单确认为 `com.vocespace`、1.0.1 / versionCode 14、target SDK 36。AAB 由原 Play upload key 签名，SHA-256 指纹与已配置上传证书一致（`6049D170E5442459C4D71E7A1A95506D7A3BF6F9CCFF8385F6665354AD96BEBF`）；`jarsigner -verify` 成功。默认本机信任库下 `-strict` 返回 4；将该上传公证书固定到本地产物目录的校验 truststore 后，`-strict` 返回 0。Jarsigner 仍报告 AGP AAB 条目顺序导致 JarInputStream 未流式识别签名，但 JarFile 签名校验与 bundletool 校验均通过。
- [x] 从 AAB 生成的本地 universal APK 仅用于校验（debug 测试签名，不作为交付包）：`apksigner`、16 KB ZIP 对齐、40 个原生库的 ELF LOAD 对齐、内置 JS 与 API `https://vocespace.com` 均通过。AAB SHA-256：`a0a0e8334b0645f62cd8cfd647ea7eaa9be85c05f6463b209bc3d5b6d74db416`。
- [ ] 未上传 Play、未分发或安装；未进行 Android 真机会议/媒体验收。此前单独构建的测试 APK 不是本次交付物。

## iOS 1.0.1 (14) TestFlight 封闭测试包（2026-12-23）

- [x] 基于 `7eb8642a7ed0bab5fc871515dc86f2e510329ea1`，仅将 iOS buildNumber 从 13 调整为 14。本地 Release Archive 与 [TestFlight IPA](build/mobile-20261223-231200/ios/export/VoceSpace.ipa) 已生成；[归档、日志、配置及校验记录](build/mobile-20261223-231200/ios/)。
- [x] Node 24.12.0 / pnpm 10.27.0；Mobile/UI 类型、边界检查及 273 项测试通过。最终主 App / 广播扩展均为 1.0.1 (14)，Apple Distribution 签名、Store 描述文件、App Group、Scene / ReplayKit、内置 JS 与 API `https://vocespace.com` 核验通过。IPA SHA-256：`1869e8720d6b2190e5b7dc4d98b6ea6f54e7c061254fff05314f878ccf1c832e`。
- [ ] 未上传或分发，未安装或执行真机验收；需通过 App Store Connect / TestFlight 分发，真机启动与屏幕共享仍待回归。

## iOS 1.0.1 (13) TestFlight 封闭测试包（2026-12-22）

- [x] 基于 `bb55cb5d27d828fe3acedfe89c1f3d7c3e86e814`，仅将 iOS buildNumber 从 12 调整为 13。本地 Release Archive 与 [TestFlight IPA](build/mobile-20261222-015000/ios/export/VoceSpace.ipa) 已生成；[归档、日志、配置及校验记录](build/mobile-20261222-015000/ios/)。
- [x] Node 24.12.0 / pnpm 10.27.0；Mobile/UI 类型、边界检查及 269 项测试通过。最终主 App / 广播扩展均为 1.0.1 (13)，Apple Distribution 签名、Store 描述文件、App Group、Scene / ReplayKit、内置 JS 与 API `https://vocespace.com` 核验通过。IPA SHA-256：`34d4b04ea4c4b93dee337e7b610e6874a854c1be658cbde9dc8f85ae7d833e5f`。
- [ ] 未上传或分发，未安装或执行真机验收；需通过 App Store Connect / TestFlight 分发，真机启动与屏幕共享仍待回归。

## iOS 1.0.1 (12) TestFlight 封闭测试包（2026-12-18）

- [x] 基于 `a4290f61797dbb7bed0946daeaea6545311b0558`，仅将 iOS buildNumber 从 11 调整为 12。本地 Release Archive 与 [TestFlight IPA](build/mobile-20261218-193000/ios/export/VoceSpace.ipa) 已生成；[归档、日志、配置及校验记录](build/mobile-20261218-193000/ios/)。
- [x] Node 24.12.0 / pnpm 10.27.0；Mobile/UI 类型、边界检查及 330 项测试通过。最终主 App / 广播扩展均为 1.0.1 (12)，Apple Distribution 签名、Store 描述文件、App Group、Scene / ReplayKit、内置 JS 与 API `https://vocespace.com` 核验通过。IPA SHA-256：`e0eae5a0058b781bba618d079d68cdf8bcb4d93caf541f18736896d5ef19a040`。
- [ ] 未上传或分发，未安装或执行真机验收；需通过 App Store Connect / TestFlight 分发，真机启动与屏幕共享仍待回归。

## iOS 1.0.1 (11) TestFlight 封闭测试包（2026-12-17）

- [x] 基于 `b54beff7f7b702499894db02642b47d4a07d35fd`，仅将 iOS buildNumber 从 10 调整为 11。本地 Release Archive 与 [TestFlight IPA](build/mobile-20261217-223000/ios/export/VoceSpace.ipa) 已生成；[归档、日志、配置及校验记录](build/mobile-20261217-223000/ios/)。
- [x] Node 24.12.0 / pnpm 10.27.0；Mobile/UI 类型、边界检查及 325 项测试通过。最终主 App / 广播扩展均为 1.0.1 (11)，Apple Distribution 签名、Store 描述文件、App Group、Scene / ReplayKit、内置 JS 与 API `https://vocespace.com` 核验通过。IPA SHA-256：`4490528ae8905bef34f242fd63570d8914e8d44243a856fad40f2a1677270e4b`。
- [ ] 未上传或分发，未安装或执行真机验收；需通过 App Store Connect / TestFlight 分发，真机启动与屏幕共享仍待回归。

## iOS 1.0.1 (10) TestFlight 封闭测试包（2026-12-16）

- [x] 基于 `1c09fcdbc4b647190ca915a31ef5d99855794b96`，仅将 iOS buildNumber 从 9 调整为 10。本地 Release Archive 与 [TestFlight IPA](build/mobile-20261216-214900/ios/export/VoceSpace.ipa) 已生成；[归档、日志、配置及校验记录](build/mobile-20261216-214900/ios/)。
- [x] Node 24.12.0 / pnpm 10.27.0；Mobile/UI 类型、边界检查及 312 项测试通过。最终主 App / 广播扩展均为 1.0.1 (10)，Apple Distribution 签名、Store 描述文件、App Group、Scene / ReplayKit、内置 JS 与 API `https://vocespace.com` 核验通过。IPA SHA-256：`c226a4992a4b3dc818664614cbf95d8c4ddef7c02e0c139fa00b3f29e486e83f`。
- [ ] 未上传或分发，未安装或执行真机验收；需通过 App Store Connect / TestFlight 分发，真机启动与屏幕共享仍待回归。

## iOS 1.0.1 (9) TestFlight 封闭测试包（2026-12-14）

- [x] 基于 `3304f974ec8f370a2e07f86dc6050032c596023f`，仅将 iOS buildNumber 从 8 调整为 9。本地 Release Archive 与 [TestFlight IPA](build/mobile-20261214-212500/ios/export/VoceSpace.ipa) 已生成；[归档、日志、配置及校验记录](build/mobile-20261214-212500/ios/)。
- [x] Node 24.12.0 / pnpm 10.27.0；Mobile/UI 类型、边界检查及 303 项测试通过。最终主 App / 广播扩展均为 1.0.1 (9)，Apple Distribution 签名、Store 描述文件、App Group、Scene / ReplayKit、内置 JS 与 API `https://vocespace.com` 核验通过。IPA SHA-256：`07b01aece9e61e0de3114a1857415451f77095bef88f34a4aa9bf190c13a2769`。
- [ ] 未上传或分发，未安装或执行真机验收；需通过 App Store Connect / TestFlight 分发，真机启动与屏幕共享仍待回归。

## iOS 1.0.1 (8) TestFlight 封闭测试包（2026-12-10）

- [x] 基于 `b759775`，含工作区未提交的欢迎页、登录流程、多语言及构建号修改，导出 [TestFlight IPA](build/mobile-20261210-223402/ios/export/VoceSpace.ipa)。[归档、日志及校验和](build/mobile-20261210-223402/ios/)。Android 构建号保持 6。
- [x] Mobile/UI 类型、架构边界及 290 项测试通过。IPA 中主应用和广播扩展均为 1.0.1 (8)；分发签名、Store 描述文件、App Group、Scene / ReplayKit、内置 JS 与 API `https://vocespace.com` 均已核验。
- [ ] 未上传或分发；欢迎页、登录流程与屏幕共享仍待真机验收。

## iOS 1.0.1 (7) TestFlight 封闭测试包（2026-12-09）

- [x] 基于 `b759775` 及未提交的 iOS 构建号修改，本地导出 [TestFlight IPA](build/mobile-20261209-221824/ios/export/VoceSpace.ipa)。[归档、日志及 SHA256SUMS](build/mobile-20261209-221824/ios/)。Android 构建号保持 6。
- [x] Mobile/UI 类型、架构边界及 284 项测试通过；成品主应用与广播扩展均为 1.0.1 (7)，Apple Distribution 签名、Store 描述文件、App Group、Scene / ReplayKit、内置 JS 与 API `https://vocespace.com` 均已核验。
- [ ] 未上传或分发，真机启动及屏幕共享仍待验收。

## 双端 1.0.1 (6) 封闭测试包（2026-12-08）

- [x] 基于 `00ba757` 及未提交的双端构建号修改，共享执行 Mobile/UI 类型、架构边界和 283 项测试，全部通过；两端成品 API 均为 `https://vocespace.com`。
- [x] [TestFlight IPA](build/mobile-20261208-204939/ios/export/VoceSpace.ipa)：主应用 / 广播扩展均为 1.0.1 (6)，Apple Distribution 签名、Store 描述文件、App Group、Scene / ReplayKit 和内置 JS 已核验。[归档、日志及校验和](build/mobile-20261208-204939/ios/)。
- [x] [Google Play AAB](build/mobile-20261208-204939/android/VoceSpace-1.0.1-6.aab)：`com.vocespace`、versionCode 6、target SDK 36；原上传证书、bundletool、内置 JS、派生 APK 的 16 KB ZIP 对齐及 20 个 ARM64 库 ELF 对齐已核验。[日志及校验和](build/mobile-20261208-204939/android/)。
- [ ] 未上传、分发或安装；iOS 启动、屏幕共享及 Android 16 KB 真机运行仍待验收。

## iOS 1.0.1 (5) TestFlight 封闭测试包（2026-12-04 启动构建）

- [x] 基于 `49ef755` 及未提交的 iOS 构建号修改，导出 [TestFlight IPA](build/mobile-20261204-235541/ios/export/VoceSpace.ipa)。[归档、日志与 SHA256SUMS](build/mobile-20261204-235541/ios/)。
- [x] Mobile/UI 类型、架构边界及 251 项测试通过；已从 IPA 核验主应用与广播扩展版本 1.0.1 (5)、分发签名、Store 描述文件、App Group、Scene / ReplayKit 配置、内置 JS 与 API `https://vocespace.com`。
- [ ] 未上传或分发；iOS 27 真机启动和屏幕共享仍待验收。

## iOS 1.0.1 (4) TestFlight 封闭测试包（2026-12-04）

- [x] 基于 `ebb6f8e` 及未提交的 iOS 构建号和清单修改，重新归档并导出 [TestFlight IPA](build/mobile-20261204-024509/ios/export/VoceSpace.ipa)。[归档、校验日志与 SHA256SUMS](build/mobile-20261204-024509/ios/)。
- [x] Mobile/UI 类型、架构边界及 251 项测试通过。已从 IPA 核验主应用和广播扩展均为 1.0.1 (4)，Apple Distribution 签名、Store 描述文件、App Group、ReplayKit 及内置 API `https://vocespace.com` 通过。
- [ ] 未上传、分发或执行真机验收。

## iOS 1.0.1 TestFlight 重新打包（2026-12-03）

- [x] 基于 `ebb6f8e`（构建前仅本清单有未提交修改），按要求保留构建号 3，重新归档并导出 [TestFlight IPA](build/mobile-20261203-232906/ios/export/VoceSpace.ipa)。[本次归档、日志与 SHA256SUMS](build/mobile-20261203-232906/ios/)。
- [x] Mobile/UI 类型、架构边界和 251 项测试通过；成品已核验 Apple Distribution 签名、主应用与广播扩展的 Store 描述文件、版本、App Group、ReplayKit、内置 JS 与 API `https://vocespace.com`。
- [ ] 未上传、分发或真机验收。若此前已上传 1.0.1 (3)，再次上传需递增构建号并重打。

## Android 1.0.1 Google Play 封闭测试包（2026-12-03）

- [x] 基于 `f65564c` 及未提交修改，以原 Play 上传密钥构建 [VoceSpace-1.0.1-3.aab](build/mobile-20261203-201310/android/VoceSpace-1.0.1-3.aab)。成品清单为 `com.vocespace`、1.0.1、versionCode 3、target SDK 36。
- [x] Mobile/UI 类型、边界和 251 项测试通过。AAB 上传签名、bundletool、内置 JS/API（`https://vocespace.com`）、派生 APK 的 16 KB ZIP 对齐及 20 个 ARM64 库 ELF 对齐均已核验。[日志与 SHA256SUMS](build/mobile-20261203-201310/android/)。
- [ ] 未上传 Play、未分发，未在真机或 16 KB 设备上运行。

## Android 1.0.1 Google Play 封闭测试包（2026-12-02）

- [x] 基于 `8f6829c` 和未提交修改，以原上传密钥构建 [VoceSpace-1.0.1-2.aab](build/mobile-20261202-015758/android/VoceSpace-1.0.1-2.aab)。最终清单：`com.vocespace`、1.0.1、versionCode 2、target SDK 36。
- [x] Mobile/UI 类型、边界和 236 项测试通过。AAB 上传证书、bundletool、内置 JS 与 API `https://vocespace.com` 验证通过；派生测试 APK 的 16 KB ZIP 对齐及 20 个 ARM64 库 ELF 对齐通过。[日志及 SHA256SUMS](build/mobile-20261202-015758/android/)。
- [ ] 未上传或分发；Play 编号接受情况、真机安装与 16 KB 设备运行待验收。

## iOS 1.0.1 封闭测试包（2026-12-01）

- [x] 基于 `8f6829c` 及当前未提交修改，本地归档并导出 [TestFlight IPA](build/mobile-20261201-201706/ios/export/VoceSpace.ipa)，版本 1.0.1 (3)。[归档、日志和 SHA256SUMS](build/mobile-20261201-201706/ios/) 已保留。
- [x] Mobile/UI 类型、架构边界及 236 项测试通过。已核验 IPA 内主应用与广播扩展的 Apple Distribution 签名、Store 描述文件、版本、App Group 和 ReplayKit 配置，以及内置 JS 与 API `https://vocespace.com`。
- [ ] 未上传 App Store Connect、未分发或真机安装；商店构建号可用性及屏幕共享等真机行为尚未验收。

## Google Play 包名修正（2026-11-19）

- [x] 用户反馈 Console 要求 `com.vocespace`；已将 Android package 改为该值，保持 iOS `com.privoce.vocespace`、API `https://vocespace.com` 和原上传密钥不变。密钥仍在原仓库外目录，未重新生成。首次编译发现自动链接缓存引用旧包名，备份并移出该生成 JSON 后重新构建成功，未 clean 原生工程。
- [x] 新产物：[VoceSpace-com.vocespace-release.aab](build/mobile-20261119-015543/android/VoceSpace-com.vocespace-release.aab)，`1.0.0 / versionCode 1`、target SDK 36、双 ARM。基于 `8f6829c341392859896c3d89a008b7b991ab4dd5`，包含未提交包名修正，保留本会话测试/签名脚本/文档及用户技能改动。重新通过 Mobile/UI 类型、边界、配置隔离测试；未变更业务逻辑，复用本会话 224 项 Vitest 结果。
- [x] JAR 严格签名、bundletool 校验通过；最终 AAB 清单、内置 Expo 配置、MainApplication/MainActivity、重新生成的自动链接信息均为 `com.vocespace`，清单无旧包名。派生 APK 包名、原上传证书及 16 KB ZIP 对齐通过；20 个 ARM64 库 16 KB ELF 对齐与内置 Hermes/API 校验通过。SHA-256：`9c0e7ee3581ed6fd4a350414648013c399bcc053c1987fb6b6c78457ca0d47af`；[构建日志](build/mobile-20261119-015543/android/build.log)、[完整校验目录](build/mobile-20261119-015543/android/)。
- [ ] 新包尚待用户重新上传 Console；不代表商店已接受、测试轨道已发布或真机功能/16 KB 运行已验收。不要继续上传上一份 `com.vocespace.mobile.dev` AAB；构建号按此前首次上传信息保留为 1。

## Google Play 首次上传 AAB（2026-11-19）

- [x] 用户确认首次上传并保留永久包名 `com.vocespace.mobile.dev`；在仓库外 `~/Library/VoceSpaceSigning/com.vocespace.mobile.dev/` 生成 RSA 3072 上传密钥、随机密码和公开证书，目录 700 / 文件 600。证书 SHA-256：`6049d170e5442459c4d71e7a1a95506d7a3bf6f9ccff8385f6665354ad96bebf`，有效期至 2054-04-05；不是 debug key。密钥/密码未写入源码或产物，受控加密备份待用户完成。
- [x] 新增可显式加载的 [本地上传签名脚本](scripts/android-upload-signing.init.gradle)，缺少配置时失败，成功构建签名 AAB；不修改生成工程默认测试签名。复用 `8f6829c341392859896c3d89a008b7b991ab4dd5` 与尚未提交的 Tab 测试 mock 修正，保留用户技能文档改动；无运行时代码变更。复用本会话 Mobile/UI 类型、边界、224 项 Vitest + 1 项配置隔离测试结果，AAB 内 Hermes JS 与已验证 APK 完全一致。操作说明见 [本地上传签名与 AAB](mobile_deploy.md#android-本地上传密钥与-aab)。
- [x] 产物：[VoceSpace-play-release.aab](build/mobile-20261119-013231/android/VoceSpace-play-release.aab)，`1.0.0 / versionCode 1`，target SDK 36，双 ARM，内置 API `https://vocespace.com`。SHA-256：`78284e189a419a4cf3ee2dcc41e6ac071be49b3d03500f6c1c4c88abecb158ac`。JAR 严格签名校验、官方 bundletool 1.18.3 结构/清单校验、公开配置/内置 JS 和 20 个 ARM64 库 16 KB ELF 对齐通过；BundleConfig 为 `PAGE_ALIGNMENT_16K`。由 AAB 生成的验证 APK 签名、16 KB ZIP 对齐通过。Jarsigner 保留 AGP ZIP 条目顺序（JarInputStream）与 POSIX 属性提示，严格校验退出码为 0；bundletool 正常生成 APK。证据见 [构建与校验目录](build/mobile-20261119-013231/android/)。
- [ ] 用户随后尝试上传，Console 因包名不符拒绝此包；已由上方 `com.vocespace` 新产物替代。Play App Signing 配置、内部测试发布及真机运行仍未验收。正式上传密钥签名与已装 debug APK 不同，不自动卸载或清除数据；Google 分发后的签名由 Play App Signing 决定。

## Android 测试 APK（2026-11-19）

- [x] 基于 `8f6829c341392859896c3d89a008b7b991ab4dd5`，初始工作区干净；仅补充 Tab 语言测试的启动权限 Hook mock，避免加载原生 WebRTC 的 Flow 源码，未修改运行时代码。Mobile/UI 类型、边界、224 项 Vitest 与 1 项构建配置隔离测试通过；测试修正尚未提交。
- [x] Node 24.12.0 / pnpm 10.27.0 / JDK 17.0.21 / Build Tools 36.0.0，保留原生工程后非 clean prebuild，双 ARM Release 编译通过并内置 Hermes JS。产物：[VoceSpace-test.apk](build/mobile-20261119-004909/android/VoceSpace-test.apk)，`1.0.0 (versionCode 1)` / `com.vocespace.mobile.dev`，debug keystore 测试签名；证书 SHA-256 与 11-17 会话校验记录一致，旧包本机已不可用，未重新比对旧 APK。
- [x] APK v2 签名、非 debuggable、ZIP 16 KB 对齐通过；20 个 ARM64 库 LOAD 段至少 16 KB、20 个 ARM32 库至少 4 KB 对齐。内置 API 为 `https://vocespace.com`，公开字段与部署配置的 Expo 投影一致，未包含私有配置或签名凭据文件。SHA-256：`dc415f48108d70acacefc3ecea96ccfa68d90bd513b769c5b95f335d999235fe`；[构建日志](build/mobile-20261119-004909/android/build.log)、[测试日志](build/mobile-20261119-004909/android/checks-after-fix.log)、[内容/ELF 校验](build/mobile-20261119-004909/android/content-elf-check.log)。
- [ ] 未上传商店、安装设备、分发或部署 Web/API；登录/会议、启动权限与设备采集、白板/附件/屏幕共享、HLS 首帧及 16 KB 设备运行仍待真机验收。沿用构建号仅供本地测试，未核验商店上传编号；iOS 不在本次范围。

## Mobile 白板、设备反馈与预览启播（2026-11-17）

- [x] 补充白板工具栏与自己的笔迹编辑，串行同步避免撤销被旧请求覆盖；工具图标/文字统一点击，已有白板直接展开，创建操作显示等待状态。
- [x] Android 访客设备按钮从静默禁用改为服务端重验与明确权限提示，保留房主邀请要求和重复采集保护；控制栏显示处理中。
- [x] HLS 以约 5 秒首帧为优化目标：1 秒切片/关键帧、1 秒启动轮询、5 秒前向缓冲和 1 秒 Android 起播门槛；全项目/API/Mobile/UI 类型、边界、API 构建/制品检查、210 项全量测试及新增文字点击回归、Android JS 导出通过。详见 [交付说明](docs/mobile-whiteboard-controls-preview-2026-11-17.md)。
- [ ] 新 APK/API 更新、真机权限与白板互通、Egress 冷启动/已有源的首帧计时未验收；不保证所有网络环境下 5 秒出画面。

## Android 测试 APK（2026-11-17）

- [x] 从 `e4aa0b70183e59bfa8be14d157eb2be4281321a2` 构建，构建前工作区干净，无未提交业务源码；Node 24.12.0 / pnpm 10.27.0 / JDK 17.0.21，非 clean prebuild 后完成双 ARM Release，重新打包内置 Hermes JS。产物：[VoceSpace-test.apk](build/mobile-20261117-210359/android/VoceSpace-test.apk)，版本 `1.0.0` / `versionCode 1`，包名 `com.vocespace.mobile.dev`，沿用旧 APK 的 debug keystore，仅用于测试，不是正式商店签名。
- [x] Mobile/UI 类型、边界、201 项 Vitest 和 1 项构建配置隔离测试通过；APK v2 签名、非 debuggable、ZIP 16 KB 对齐、20 个 ARM64 原生库全部 LOAD 段至少 16 KB 对齐通过；20 个 ARM32 原生库至少 4 KB 对齐。部署配置公开投影与最终 APK 一致，内置 API 为 `https://vocespace.com`，未包含私有配置或签名凭据文件。日志与原生工程同步前备份见 [产物目录](build/mobile-20261117-210359/android/)，[构建日志](build/mobile-20261117-210359/android/build.log)、[内容/ELF 校验](build/mobile-20261117-210359/android/content-elf-check.log)。SHA-256：`fe6b1a45cce15b4e8528367511238dbfd037effa3b8a4a20fc618024b2a7217b`。
- [ ] 尚未安装或分发本次 APK、上传商店或部署 Web/API；真机登录/会议、权限与系统弹窗、附件/白板/工具互通、屏幕共享及 16 KB 设备运行仍待回归。保留原构建号用于本地测试，不代表商店上传编号已核验；iOS 不在本次范围。

## Dashboard AI 配置（2026-11-17）

- [x] 首页操作菜单新增 AI 配置；沿用 host token 验证与管理员配置读取，编辑 enabled / apiKey / apiUrl / model / maxTokens 并保存到 API 使用的配置文件。保存后保留受保护配置读取；服务端校验字段、URL 和正整数 Token 上限。
- [x] 201 项测试、全项目/API 类型检查、边界检查通过；相关目录 lint 仅有原有警告。未修改本机真实配置或请求模型提供商，未部署。

## Mobile / Web Phone 工具与附件互通（2026-11-16）

- [x] 统一主会场工具目录并兼容已有数据；补齐 Native 工具内嵌预览、关闭/全屏和 Web Phone 全屏；修正白板 HSL/归一化笔宽协议；图片消息预览与文件网格、原文件名接通。见 [修复记录](docs/mobile-tool-parity-2026-11-16.md)。
- [x] Web 屏幕共享显式使用 VP8；Native 屏幕轨道挂载及重连订阅恢复补齐。199 项测试、类型、边界、API 构建及 iOS/Android JS 导出通过。
- [ ] 更新 Web/API/Mobile 后真机验证附件、白板、iframe/Cobrowse 与屏幕共享；本次未部署或发布原生包。

## Mobile 系统弹窗与退会（2026-11-16）

- [x] 采集权限、广播选择器和文件选择器加系统操作保护；合并后台退会判断，覆盖系统调用完成与 AppState 恢复之间的竞态。186 项测试、类型/边界检查、iOS JS 导出通过，见 [修复记录](docs/mobile-system-dialogs-2026-11-16.md)。
- [ ] 更新后的真机首次权限、广播启动/停止、选图/文件及普通切后台回归；未打包发布。

## 工具 Tile 稳定性（2026-11-14）

- [x] 重连保留工具 Tile；无效清单/设置不覆盖有效状态；清单原子写入，读取异常返回失败；显示名统一为 Cobrowse。验证见 [修复说明](docs/tool-tile-stability-2026-11-14.md)。
- [ ] 线上 Web/API 更新与持续运行回归；尚无故障发生时日志，不能认定线上唯一根因。

## Phone 分享与聊天工具整合（2026-11-12）

- [x] `/labs/meeting-ui` 同步最新聊天展开、加号工具面板、文件弹窗、设备箭头及分享 UI，浏览器在实际测试路由完成交互验证；文件与工具仅本地演示。

- [x] 统一手机分享组件和单个“复制邀请”按钮：Web 复制 Space 链接，Native 复制名字；去除设备菜单箭头的负左偏移。
- [x] Web Phone / Native 移除重复聊天 Drawer 和工具集合 Tile，外层单份聊天原地展开；加号打开无遮罩共享工具面板，接入 folder 文件上传和会议文件弹窗。
- [x] 全项目 / Mobile / UI 类型、边界、175 项测试、Web 生产构建及 iOS JS 导出通过；浏览器隔离共享组件交互验证见 [交付记录](docs/phone-chat-tools-2026-11-12.md)。
- [ ] iOS/Android 真机软键盘与系统文件选择、真实文件发送/下载回归；本次未部署或发布原生包。

## Web Phone 浏览器修复（2026-11-02）

- [x] 2026-11-03：PC / 旧 Phone 统一显示原 LiveKit 共享按钮，移除替代按钮并恢复 Chat 组件；支持采集时由原按钮请求浏览器授权，缺少 API / 会议禁止发布时禁用并提示，已共享时保留停止入口。

- [x] Prejoin 使用动态视口高度、顶部滚动布局及底部安全区留白；Web Phone 两套聊天输入适配 16px 字号；Web / Native 英文占位统一为 `Send your message`。
- [x] Web 共享文案改为复制链接，两个复制入口均使用 `https://vocespace.com/{space}`；iPad 所走 PC 控制栏在屏幕采集不可用时保留提示入口。实现和排查证据见 [浏览器修复说明](docs/web-phone-browser-fixes.md)。
- [x] 实测 RustDesk 首页响应头含 `X-Frame-Options: SAMEORIGIN`，确认该地址禁止跨源 iframe 嵌入。
- [x] iPhone 16 Pro / iPad Pro M4 模拟器 Safari（18.3.1）独立页面均测得 `getDisplayMedia === undefined`，安全上下文正常；确认这两个环境缺少采集 API，提示已区分浏览器能力与会议授权。此结果不代表真机系统共享弹窗问题已解决。
- [x] 全项目 / API / Mobile / UI 类型、边界和 API 制品检查通过；25 个测试文件、93 项测试通过；相关目录 lint 无错误，存在已有警告。
- [x] 前一批标准 `pnpm build` 通过（API + Web standalone）；本次恢复原按钮执行类型、边界、lint 和测试检查，未在运行中的开发目录重复构建。`git diff --check` 通过。
- [ ] iPhone Safari 底部加入按钮、聊天键盘缩放及链接复制真机回归；iPad 实际采集能力与 iOS Chrome 系统共享弹窗未完成定位/回归，不标记为屏幕共享已修复。

## Deploy 发布平台（2026-11-03）

- [x] 新增 `apps/deploy` / `@vocespace/deploy`，独立端口 4848；只发布 Web / Server，提供创建发布、拉取当前分支更新、历史版本回滚、旧版本清理及持续刷新的操作日志。使用 `ROOT/api-data/vocespace.conf.json` 中的 hostToken 验证，业务 API 停机不影响平台登录。
- [x] 创建使用当前源码；更新先拒绝脏工作区，再 `git pull --ff-only`；均按选择项目调用现有 build/activate。独立 worker 持有共享部署锁，串行执行并持久记录任务；UI 重启不主动终止任务，异常中断不自动重试。当前/previous/PM2 引用版本不可删除，密钥在日志落盘前脱敏。
- [x] 新平台 9 项测试、原部署脚本 20 项、现有单元/Hook 93 项通过；Deploy 生产资源构建、根/API 类型、边界、配置及差异检查通过。浏览器用隔离测试数据验证登录、创建/更新模式、版本保护及日志展示。未操作真实发布目录/PM2/Redis。
- [x] 启动/PM2 常驻与行为边界见 [Deploy 平台说明](docs/deploy-platform.md)；Linux 文档已增加入口，CI 配置加入平台构建/测试及部署脚本测试。
- [ ] Ubuntu 实机 Git 拉取、真实 flock 竞争、生产 PM2 切换/回滚和公网访问待验证；远端 CI 尚未运行。本机测试使用假命令/临时目录，不代表服务器已上线。

## 按项目发布（2026-11-03）

- [x] Ubuntu deploy 新增 `-p` / `--project`：支持 web/api、完整包名及 all，默认仍为 Web/API；build 只构建所选项目，activate/rollback/status 按项目处理。
- [x] 构建副本仅复制所选应用源码、共享 packages 和工作区清单；依赖安装使用所选工作区依赖闭包及根工具，Mobile/其他应用源码不进入 release。新增服务不自动加入发布集合，需登记构建、启动和健康检查。
- [x] `.deploy-state.json` 原子记录各项目 current/previous，兼容旧公共链接；单项切换及失败恢复不重启另一项，Web 单项不备份正在写入的 API 数据，包含 API 时先停写再备份。说明与清理规则见 [Linux 部署](linux_deploy.md)。
- [x] 20 项隔离部署测试、Shell/Node 语法、模块边界、差异检查通过。Web/API 分别在独立副本中使用 Node 24.12.0、pnpm 10.27.0 离线过滤安装并完成真实生产构建及配置检查，未安装另一应用/Mobile 工作区依赖；Web 保留既有 lint/analytics 警告。
- [ ] Ubuntu 实机 PM2 切换、健康检查、开机恢复和公网业务回归待部署验证；隔离测试使用假 PM2/端口/健康响应，未连接生产服务。

## Ubuntu 部署脚本（2026-10-29）

- [x] 新增 `scripts/ubuntu/setup.sh` 和 `deploy.sh`：Ubuntu x64 / arm64 工具准备、独立 release 源码构建、API 配置预检、单实例 PM2 切换、文件 / Redis 备份、健康检查与失败恢复，以及手动代码回退；不修改 Caddy、LiveKit、Redis 服务配置或其他 PM2 应用。
- [x] `linux_deploy.md` 增加首次安装 / 旧部署迁移 / 升级 / 回退命令，修正 `deploy/README.md` 中旧 Nginx 入口。API 环境模板不覆盖已有配置，构建复制排除密钥和业务数据。
- [x] 本机 Bash / Node 语法检查、5 项隔离部署流程测试通过（含构建失败、备份失败、健康失败恢复、拒绝接管其他进程、回退保留数据）。测试使用临时目录与模拟 PM2 / Redis / 健康响应；没有停止本机实际服务。
- [ ] Ubuntu 实机依赖安装、真实 Redis 快照、PM2 开机恢复、Caddy 公网访问及账号 / 媒体发布验收；本次未连接生产服务器，不能将脚本测试视为上线完成。

## 当前进度入口（2026-10-27）

- 当前为首页 / 会议 / 我的三个 Tab；Supabase 账号已接入，会议 Tab 为我的 / 广场，自动加入按连续有效预览 **10 秒**。下方早期“四 Tab、15 秒、账号后置”仅保留为历史安排。
- 工程拆分、共享会议 UI、账号 / 头像 / 协议 / 反馈和会议 Tab 已有代码；真实账号、房间权属、媒体预览与双端真机验收仍未全部闭环。
- 用户已确认反馈弹窗小屏完整滚动验收通过。
- 用户最新决定：完成昵称写回与头像模块修复后暂停新增功能，优先测试版构建、Apple / Google 商店尝试，以及 Linux Web / API 重部署。个人房间权属等新功能后置。见 [当前计划](docs/mobile-next-steps.md)、[Linux 部署](linux_deploy.md)、[Mobile 构建](mobile_build.md)。
- 本次仅核对代码和维护计划，没有重新执行全量测试，也没有提交、部署或修改远程数据。

历史安排（2026-09-30）：依据 [App 总体规划](app_plan.md) 与 [直播发现技术方案](app_直播.md)，将新改造统一安排在 Umami 之后的阶段 4。原 Docker 与安装技能任务并入 4.3，原阶段 5「滑动发现研究」删除，相关目标由 4.5 的实施与验收覆盖。阶段 1、2 的完成记录及待回归项保留。

2026-10-08 调整：用户确认回归完成，先启动阶段 4，Umami 延后。下方执行顺序以本次调整为准，新模块完成度与历史回归分开记录。

## 阶段 1：基础结构与加入流程（用户已确认回归完成）

- [x] 盘点页面、hooks、设备判断与共享状态；记录改动前类型检查基线。
- [x] 建立入口、业务 hooks、Phone/PC 与共享组件规范；当前规范已按现有代码整理至 [Agents.md](Agents.md)。
- [x] 新页面与房间 store 统一布局判断，处理 SSR 和客户端初始化；旧房间视图的剩余布局分支在阶段 2 迁移。
- [x] 将 Socket.IO 移出页面模块，分离服务端通知。
- [x] 将连接生命周期独立于设备界面，明确退出、重连和卸载清理。
- [x] 拆分首页、创建/加入及预加入流程。
- [x] 根据设计稿完成首页和预加入手机界面。
- [x] 自动验证链接、参数、权限预检查、重复提交与离开后的异步结果处理。
- [x] 验证布局切换保留表单状态，Room/加密资源在重渲染时不重复创建。
- [x] 浏览器验证 375px、393px、1280px 布局和手机/PC 姓名保留。
- [x] 23 项自动化测试、TypeScript、新增模块 lint 通过。
- [x] 生产打包通过（next build --no-lint，仅该次验证跳过 lint，未修改项目检查配置）。
- [x] 全量标准构建：阶段 2 已修复原有 lint 阻断项，包含 lint 的标准 next build 通过。
- [x] 真机与真实服务验收（2026-10-08 用户确认完成回归）：摄像头/麦克风切换、E2EE 双端通话、网络重连、平台登录和邀请链接端到端流程。

## 阶段 2：房间与全站界面（用户已确认回归完成）

- [x] 按初始化、事件、成员权限、媒体订阅和布局数据拆分房间业务。
- [x] 拆分视频容器、控制栏、聊天、设置、子房间和小部件的控制器及 Phone/PC 界面。
- [x] 落地设计稿中的手机房间顶栏/底栏、全屏聊天、分组设置和小部件页签。
- [x] 保留 AI、工作模式、录制、文件、AVO、子房间及权限入口，修复远程可写小部件的空操作。
- [x] 重构管理后台与录制页，保留 PC 侧栏/表格，增加手机导航、统计卡片和录制卡片。
- [x] 实现安全区、手机可视区域/键盘、IME、长文本及滚动适配；真机验收单独保留。
- [x] 验证布局切换保留房间核心组件、录制搜索和聊天草稿；共用设置与应用面板保持挂载。
- [x] 修复录制自动搜索/竞态、聊天去重/未读、事件清理、过期结果、跨房间举手响应与后台定时器清理。
- [x] 34 项自动化测试、TypeScript、新增模块 lint 通过。
- [x] 浏览器检查 375/393px 手机后台/录制及 1280px PC 布局，验证输入保留和无页面横向溢出。
- [x] 最终标准生产构建通过（包含项目 lint 和类型检查；仍有存量警告，无错误）。
- [x] 用户统一回归（2026-10-08 用户确认）：真实服务的加入/通话/重连、角色权限、子房间、AI、录制、文件和后台操作。
- [x] 用户真机视觉验收（依据本次整体回归确认，未附逐项日志）：iOS/Android/微信、软键盘、安全区、横屏及完整手机画面。

原阶段 2 验收记录及旧测试目录当前已不在 checkout 中，上述数量为历史记录；后续迁移按当前代码重新记录证据，见 [阶段 4 盘点](docs/stage-4-baseline.md)。

## 阶段 3：Umami（2026-10-29 代码接入完成，线上 / 真机待验收）

- [x] 用户确认首期 15 项：页面访问 + 14 类业务事件，共用 Website ID，见 [埋点文档](埋点文档.md)。
- [x] contracts 定义事件与属性白名单，client-sdk 提供操作去重与固定载荷；Web / Native 端内分别加载手动脚本 / HTTP 发送。房间动态 URL、query、hash、标题、referrer 脱敏，不上传账号 ID、邮箱、内容或凭证。
- [x] Docker、源码部署与 App 默认关闭；显式构建参数启用，development / test 不发送。更新 Linux / Mobile 构建说明和 Compose / PM2 公共环境配置。
- [x] 已接入账号、创建 / 预览 / 加入 / 离开、媒体、切房、分享、聊天 ACK、反馈 / 举报及拉黑结果。Web 创建回执来自 Redis CAS，复用现有房间不计新建；不更改 Supabase 房间类型。
- [x] 95 项单元 / Hook 测试、5 项 Ubuntu 部署脚本测试、根 / API / Mobile 类型、模块边界、隔离标准 Web / API 构建及部署检查通过；iOS / Android JS 导出通过。脚本发送异常、关闭开关、敏感字段剔除、首屏语言、隐藏 Tab 与重复终态有回归覆盖。
- [x] 本地生产 Web + 隔离接收器抓包确认固定页面路径、空载荷 referrer、原始房间名 / query / hash 未上传。测试接收器不连接正式 Umami，线上无测试数据写入；不代替真实 Umami 脚本兼容性验收。
- [x] 交付计数 / 时长口径、内存队列上限、异常退出丢失终态、跨端 UV / 会话限制和发布开关说明。
- [ ] 本机访问自建 `rds.vocespace.com/script.js` 超时；待独立测试站点验证实例版本、Web / Native 采集及原生 User-Agent / 会话缓存，再由发布者启用正式采集。没有服务器部署、商店上传或真机采集验收。

## 阶段 4：Monorepo、独立服务与手机会议直播（创建与设置接口已接入，真实服务/真机回归待验收）

2026-10-09 按用户最新要求调整：仓库采用 pnpm monorepo，Web、React Native App、服务端分别维护和部署。Web 保持现有 UI 和能力；手机首版参考全民 K 歌的房间浏览体验，Tab 固定为「首页 / 会议 / 消息 / 我的」。先做会议直播的上下滑动、实时预览、延迟加入，不做曲库、K 歌评分、礼物、支付或新的用户体系。

已确认：「消息」「我的」先做入口与本机设置，不做私信或账号资料；普通观众可滑动离开，主持人、开麦/开摄像头、共享屏幕或管理录制时需确认。匿名会话与服务端权限仍保留，后续通过身份适配接入另一服务的用户体系。既有 Web 平台登录继续兼容。Umami 后置。

执行顺序：4.3 workspace → 4.4 RN 四个 Tab 与会议闭环 → 4.5 发现流与实时预览 → 4.6 独立部署 → 4.7 综合验收。原商业化和商店发布移入后续范围，不作为本轮完成条件。RN 工程准备可以与 Web 迁移后的回归并行，正式验收仍须真实媒体和双端真机证据。
执行记录：[当前架构与迁移盘点](docs/stage-4-baseline.md)、[首批验证记录](docs/stage-4-verification.md)。项目规范入口：[Agents.md](Agents.md)，具体规则位于 `.agents/rules/`。

### 历史执行口径（2026-10-11；最新见文首 2026-10-27）

- 最新 UI 对齐按 4.4f 执行；消息 Tab 已暂时注释，目前为首页/会议/我的。早期“四 Tab”是历史记录。

- 用户确认本次 Mobile 设置/图标「基本可以」，作为基本 UI 确认记录；不推断全部页面、三语、Android、设备和服务接口均已验收。
- 用户已授权接通服务端：Native 创建/加入、房主设置、自身偏好写入、成员展示数据与录制文件接口已完成代码接入，见 [交付记录](docs/native-service-parity.md)。自动验证不替代当前部署与真机验收。
- 下一批建议：4.4 核心会议短回归与 UI 收尾 → 4.5 L0/L1 预览小范围验证 → L2/L3 发现与滑动 → L4/L5 延迟加入 → L6 稳定性 → 4.6 部署 → 4.7 综合验收。
- 设置高级能力、AVO 动画等进入独立后续批次，不要求复刻 Web 全部功能后才开始发现流；现有授权、连接清理和退出保护仍是发现流的前置条件。
- 历史分批建议见 [后续实施计划](docs/mobile-next-steps.md)；最新实现与待验收状态以本清单和本批交付记录为准。


### 4.0：现状盘点与边界定稿（B0）

- [x] 记录 PC / 手机网页当前结构、类型检查基线及用户对阶段 1、2 的整体回归确认；后续服务迁移另行回归。
- [x] 建立 16 个 HTTP route、27 个 Socket 事件（含 disconnect）、数据/任务及已知授权问题的初步清单。
- [x] 补齐动作级 API / Socket 授权矩阵、兼容响应和 v1 错误约定，见 [4.2 交付说明](docs/stage-4-b2.md)；不等同于全量安全审计。
- [x] 盘点 Redis、配置、本地文件、对象存储和进程内状态，记录当前写入方、任务生命周期及迁移唯一归属要求。
- [x] 确定实例/租户、已验签平台账号或受控访客、Space、业务会话与 RTC identity 映射；保留旧邀请结构解析。
- [x] 确定 monorepo 方向、源码库边界、TypeScript Node 后端方向和模块迁移顺序（4.2 使用原生 HTTP + 标准 Request/Response 适配）；本批不改数据结构，保留旧接口回退路径。
- [x] 记录 Web / App 产品与部署边界，保留 App 技术、商业模式及发行地区待定项。
- [x] 创建 Agents.md 入口及 `.agents/rules/` 四份规则，依据实际 components / app hooks 结构编写。

### 4.1：服务抽取与统一库（B1）

- [x] 首批：建立入房 DTO / 运行时校验、identity / 白名单纯规则、端口注入的旧入房服务；Next 普通入房路径调用服务层。
- [x] 首批：建立带 baseUrl / fetch / 认证注入、取消、错误映射及 Socket 工厂的 SDK，接入现有 Web 入房、聊天历史与退出兼容入口。
- [x] 加入依赖边界检查和 GitHub Actions 配置；本地验证另见验收记录，尚未运行远程 CI。
- [x] 首批 23 项测试、全量 TypeScript、相关模块 lint、边界检查及隔离副本标准生产构建通过；真实服务联调待后续迁移回归。
- [x] 第二批：抽出 SpaceManager 兼容业务门面与基础 Space repository，保留 Redis key；Next 内懒创建并复用 Space Redis 连接。
- [x] 第二批：入房直接复用 repository，去除本机 HTTP 回调；存储不可用/损坏返回 503，不按空间不存在继续签发。
- [x] 第二批：保护已有实例配置覆盖及 AI/创建策略/SMTP/Hyperbeam 写入；过滤公开 LiveKit/S3 管理凭证并移除 Redis 密码日志。
- [x] 第二批：录制前端接入无密钥能力响应，处理请求失败、取消和卸载后的迟到结果。
- [x] 第二批：49 项测试、TypeScript、依赖边界、相关模块 lint 及隔离副本标准生产构建通过；新增实际服务回归范围见交付记录。

第二批边界、授权矩阵与验证见 [交付记录](docs/stage-4-batch-2.md)。

- [x] 建立 contracts：可序列化入房 DTO、运行时校验、事件确认、受限分页类型及 `/api/v1` 错误/版本约定。
- [x] 建立 server-core：抽取会话、Space 存储/创建规则、成员所有权判断、host 授权及媒体签发端口；复杂旧业务保留在后端兼容服务，Next route 仅转发。
- [x] 建立 client-sdk 基础：显式注入 baseUrl / 认证，支持请求取消、错误映射和可注入认证的 Socket 工厂；本批已接入服务端可信会话。
- [x] 首批提取 identity 与创建白名单纯规则；Web hook、视图、布局状态和 RTC adapter 保留在 Web。
- [x] Web 作为 SDK 首个消费者，完成登录/入房/聊天/退出接入、Hook 测试与隔离 HTTP/Socket 集成；真实媒体回归见 4.3。
- [x] 本地边界检查通过并纳入 CI：客户端不得依赖后端，共享库依赖受限，独立 API 构建拒绝 Next/React/Ant Design；尚未推送执行远程 CI。

### 4.2：独立后端与 Web 切换（B2，代码与自动验证完成）

- [x] 建立可脱离 Next 启动的 HTTP 服务；旧 API 与 `/api/v1` 共享处理器和授权规则，Next 只转发。
- [x] 从 server.js 拆出 realtime/worker；统一配置、Redis 和会话，持久化清理队列支持幂等/重试/恢复；本阶段一个 API 进程组合 Socket 和 worker。
- [x] 将文件、录制、AI、工作模式、平台集成、管理等 Web 请求迁入 SDK transport；小文件也通过 HTTP 上传，避免旧 Socket 文件旁路。
- [x] 同站 `/api`、`/uploads`、`/socket.io` 代理、Upgrade、请求上限与超时通过生产 Web 集成；浏览器跨域凭证不开放，检查 Origin/CSRF。
- [x] 实现 Redis 可信会话、严格平台验签、一次性 code 交换和退出撤销；新平台 POST 接入及登录跳转不携带长期/RTC token，旧 GET 接入保留兼容说明。
- [x] 验证 Socket ack、并发去重、重连、撤销及频道清理；修复握手后首事件竞态；Room/E2EE 生命周期保留在端内管理器。
- [x] 隔离后端凭证与客户端公开能力；API 是旧数据唯一写入方，worker 统一调度；切换必须停止旧组合服务，避免重复任务。
- [x] 契约/Hook/存储等 59 项测试，独立 API + 临时 Redis + 本地媒体响应模拟 + 生产 Web 代理 28 项集成检查通过；覆盖初始化、退出、上传/Range、重启恢复，无副作用双写。
- [x] 全项目 TypeScript、边界检查、相关模块 lint、API 独立构建与隔离副本标准生产构建通过（存量警告保留）。

交付、授权矩阵、数据所有权和切换方式见 [4.2 说明](docs/stage-4-b2.md)。平台需配置新的 `PLATFORM_JWT_SECRET`，运行中的旧服务需要重启；本次未改用户配置或重启现有服务。真实 LiveKit/S3/AI/平台联调、PC/手机全量回归属于下方 4.3，未据自动测试代为勾选。

### 4.3：Monorepo 与独立启动（首批迁移完成，兼容层拆分待继续）

- [x] 建立 pnpm workspace，根目录负责调度与测试；apps/web、apps/mobile、services/api、packages 各自管理职责与依赖。
- [x] 将 Web 页面、组件、静态资源、样式与 Next 配置迁往 apps/web，首批保持 React 18 / Next 14 和现有 Phone/PC 行为；随后已按 4.4a 升级为 React 19.2.0 / Next 15.5.27。
- [x] Web 仅启动 Web 与同站代理；API 独立启动。保持 /api、/uploads、Socket Upgrade 路径兼容。
- [x] contracts、domain、client-sdk、server-core 声明 workspace 依赖；检查 Web/Native 不能导入服务端。
- [ ] 逐步消除根 lib 的旧跨端类型/工具耦合，后端不依赖 Web 源码；不能将旧 lib 当作 Native 可复用库。
- [x] 明确配置、上传、sql、清理任务文件和 prompt 的路径与唯一写入方；子项目启动不得在不同 cwd 意外初始化另一套数据。
- [x] 分别验证 Web / API 构建、类型、现有单元与隔离 HTTP/Socket 测试；CI 按 workspace 执行。
- [x] Web standalone 自定义代理制品、API 最小生产包分别导出，在临时目录独立启动，28 项 HTTP/Socket 集成通过；API 运行依赖不包含 Next/React/Ant Design。
- [ ] 镜像、跨平台原生依赖和实际部署验收见 4.6；CI 配置已更新，但尚未运行远程 CI。

首批证据：59 项测试、Web/API/Native 类型与边界检查、标准 Web/API 构建、workspace 冻结锁文件安装通过。生产制品在隔离数据下通过 28 项检查；不等同于真实 LiveKit/S3/AI/平台或设备回归。启动命令和过渡边界见 [Monorepo 首批迁移](docs/monorepo-first-batch.md)。

2026-10-09 用户反馈：Web 和 API 实测无问题，确认本次 monorepo 首批迁移回归通过；未提供逐项记录，不据此勾选未来 Native、媒体预览或跨平台部署验收。

### 4.4：React Native 四个 Tab 与会议闭环

- [x] 按 Web layout 统一 `#22CCEE` 主题，接入 Ant Design Native 的 Provider、按钮、输入、开关、图标和 TabBar；主题与组件规范见 [App UI](docs/mobile-ui.md)；类型、现有测试、双平台 JS 导出、iOS 重编译及模拟器交互通过。

- [x] apps/mobile 建立独立 Expo development build 工程骨架，固定 Expo 55 / RN 0.83 / React 19；初始与 Web React 18 分开解析，随后按 4.4a 对齐 React 19.2.0；原生类型检查与 iOS/Android JS 导出通过。
- [x] 锁定 LiveKit RN 3.0.0 / WebRTC 144.2.0 / client 2.22.3 与 Expo 55 插件组合，接入 registerGlobals / AudioSession；iOS、Android 原生工程生成通过。
- [x] iOS development build 原生编译成功（Xcode 26.2 / arm64 Simulator），安装到 iPhone 17 / iOS 26.2 并通过四 Tab、会议未配置空态、本机设置页面启动检查。
- [ ] Android 原生编译、双端真机及实际 LiveKit 媒体 POC；iOS 模拟器页面检查不替代音视频验收。
- [x] 首页 / 会议 / 消息 / 我的四 Tab 骨架，首页会议入口、消息空态、会议手动加入入口，我的本机昵称、默认静音、自动加入偏好持久化；无账号资料/登录注册/私信。
- [ ] 接入真实 feed、全屏会议浏览与加入入口；当前已实现全量允许访客的业务 Space 目录、纵向卡片和 HLS 预览接入，真实源待回归；不使用演示列表或封面代替实时预览。
- [x] 当前页面与本机设置 Hook 分离，偏好由稳定 App 层持有，异步读取有卸载保护、写入串行，持久化失败显示提示。
- [x] 手动观众连接由稳定 App 层的控制器拥有；重复加入合并，Tab 切换 / 后台 / 取消清理连接，失败阻止下一次加入，迟到响应不订阅。
- [x] 预览播放器、15 秒倒计时与正式连接交接代码已实现，真实媒体回归见 4.5。
- [x] 接入 contracts / SDK、Native Bearer 访客与 SecureStore（按 API 地址隔离）；启动恢复时替换失效凭证，业务写入不自动重放；浏览器 Cookie 不兑换 Native token。
- [ ] 完善会话中途过期、进程被杀恢复、撤销后的媒体补偿；当前凭证撤销要求先完成会议退出，不等同于即时媒体撤销。
- [ ] 保留外部身份适配边界：映射外部 subject 到服务端 principal，不建设账号数据库/密码/注册/社交关系；后续不改 feed 与入房协议即可接入用户服务。
- [x] 手动观众流程代码：指定测试 Space 准备 → RTC 连接 → API 核验 → 成员确认 → 订阅；默认关闭、无子房间、不发布媒体；退出清理 RTC 与成员，取消墓碑和确认幂等通过隔离测试。
- [x] 会议文字聊天：确认加入后绑定 Socket / 历史读取，最近 50 条消息、单条 4000 字符、Web/App 共用存储与去重；失败保留草稿、稳定 ID 重试、重连补历史、退出清理；文件先显示网页端查看提示。
- [x] iOS 本地真实 RTC POC：独立 LiveKit 1.8.4 + Web SDK 发布测试轨道，iPhone 17 模拟器显示实时视频，Web/App 文字双向收发、离开后历史恢复、切 Tab / 后台释放 RTC 通过；使用模拟器签名构建验证 SecureStore。见 [会议聊天交付](docs/native-conference-chat.md)。
- [x] 用户确认现有 App 已能加入配置的测试 Space；此确认仅覆盖入房，不扩展为本轮新上麦/摄像头验收。
- [x] 参照 Web PC 会中组织实现 Native 画面 / 成员 / 聊天面板、视频固定放大、共享屏幕优先、说话状态及固定底部操作栏；继续使用 `#22CCEE` 与 Ant Design Native，Hook / 视图分离。代码与双平台 JS 导出已验证，新增 UI 模拟器验收待补。
- [x] 邀请上麦代码：App 举手 → Web 主持人同意或设备邀请 → 60 秒、单设备邀请 → App 主动点击 → API 核验当前成员/邀请人权限 → LiveKit 发布权限 → 本机采集；初始 RTC 仍禁止发布，Native 不能管理会议或发布屏幕/数据。
- [x] 会中退出保护代码：采集开启中或已开麦/摄像头时，退出、切 Tab、Android 返回先确认；取消保留会话。权限弹窗 inactive 保留连接，实际后台先停设备再清理；晚到授权/轨道、重复点击及清理失败重试有自动测试。
- [ ] Web 正式页面 / Native 双端真机媒体互通、显式上麦、摄像头和设备授权；本地合成视频 POC 不替代实际麦克风、扬声器和网络验收，首版无需复刻 Web 全部工具。
- [ ] 补齐前后台、权限拒绝和网络切换真机验收，以及音频路由/前后摄像头切换；未来加入主持、屏幕发布或录制管理能力时扩展退出保护。当前仅访客，不提供这些管理或发布能力。

本批验证：83 项单元/Hook 测试、73 项生产 Web 代理 + 最小 API 制品集成检查、类型与依赖边界、API 构建及 iOS/Android JS 导出通过。本批复用既有隔离 Web 生产制品验证代理；iOS 签名构建与本地 LiveKit 视频/聊天 POC 通过。Android 本机缺少 SDK，原生编译和双端真机仍待验收。

2026-10-10 会中批次：100 项单元/Hook 测试及 99 项生产 Web 代理 + 独立 API 集成检查通过，根/Native 类型、依赖边界、API 制品与 iOS/Android JS 导出通过。模拟器 UI 自动审批两次超时，新增邀请/采集界面与真机验证未完成；未开启本机麦克风或摄像头进行实测。详见 [Native 会中交付与回归](docs/native-meeting-controls.md)。

当前批次的配置、协议、限制见 [Native 观众试运行](docs/native-observer-pilot.md)。4.4 仍未整体完成；用户已确认旧入房流程可用，新会中功能需独立回归。

### 4.4a：共享 Phone 会议界面小范围验证（2026-10-10 用户选择方案一）

小范围验证记录：用户已于 2026-10-10 确认验证完成并授权扩大迁移；当前入口与新增范围见 4.4b。原方案和入口见 [共享会议 UI 验证](docs/shared-meeting-ui-pilot.md)。

- [x] 提取 meeting-core 纯分页/焦点规则；基础 UI、图标及单份 RN 会议/设置布局统一在 packages/ui（2026-10-11 按用户要求合并原 meeting-ui）。Web 使用 react-native-web，App 使用原生渲染。
- [x] Web Phone 通过 `?meetingUi=shared` 接入真实轨道；App 加入前启用「共享会议界面（试验）」。默认保留原界面，连接仍由原稳定父层持有。
- [x] 共用四宫格、分页、焦点、聊天面板外壳；Ant Design 控件与 RTC、设备授权、聊天内容保留端内适配。未迁移全部会中功能。
- [x] Web/root React 与 React DOM 对齐 App 的 19.2.0；Next 升至 15.5.27；修复异步路由参数和 Ref 类型，保留现有 LiveKit SDK。
- [x] 本批根/Web/Native/UI 类型、105 项测试、边界检查、标准 Web/API 生产构建、99 项隔离生产代理集成、双平台 JS 导出通过；浏览器完成 375px 静态布局与交互验证，真机/真实媒体待用户测试。
- [x] 修复 Native 换行网格将 tile 压为 4px 的问题；RN 自带 Yoga 复现及 iOS 模拟器热更新截图确认卡片恢复正常高度。
- [x] 用户整体确认小范围验证已完成；未提供逐项日志，不将此确认延伸为后续新增 UI 或双端真机采集验收。
- [x] 用户已授权扩大迁移；本批完成范围与剩余能力分列于 4.4b。PC 全面迁移另行确定。

### 4.4b：扩大共享会中 UI 迁移（2026-10-10）

目标：以现有 Web Phone 为视觉基准逐步对齐，新增会中基础组件由 Web / App 共同消费。交付与回归见 [扩大迁移说明](docs/shared-meeting-ui-migration.md)。

- [x] 共享紧凑顶栏、在线状态、按舞台高度排布的双列卡片、圆形头像/发言圈、底部姓名和状态角标；保持 #22CCEE。
- [x] 共享圆形控制栏与 actions、Button/Icon/Input 端口；Web/Native 设备授权和 RTC 生命周期保留端内。
- [x] 共享聊天消息列表/气泡/输入/空态/错误；保留草稿、确认重试与历史恢复，离线可编辑但不发送，Web 保留 IME 与 Shift+Enter。
- [x] 共享成员列表、更多菜单及面板；App 接入成员、举手、系统分享、邀请后的主动设备控制和退出确认。
- [x] Web 接回设备选择、成功操作后的偏好保存、文件上传/下载/管理、原更多菜单、AI 工作入口及嵌入播放器；播放器翻页/放大保持挂载。
- [x] App 统一使用公共会议界面（2026-10-11 移除版本开关和旧版渲染）；Web 保留 ?meetingUi=shared 对照入口，PC 与原 Phone 不强制切换。
- [x] 首页入口改为「创建/加入会议」，说明/输入提示/按钮复用 Web new_space 的共享 i18n；支持 Space 名称或会议链接；首页手动加入时不存在则按服务端策略创建。
- [x] 首页改造自动验证：177 项测试、根/Native 类型、导入边界及 diff 空白检查通过；本轮未执行模拟器视觉回归。
- [x] Native 创建接口与 SDK/Home 接入：创建策略校验、幂等创建、两个默认公共 Room、服务端创建者凭据、RTC 确认后开放房主主动采集；已有 Space 不抢占所有权。
- [x] Native 设置读写：兼容旧偏好缺省字段；名称/状态/提示音/AVO/音频/视频偏好/应用权限、房主持久化/访客策略/RBAC/应用开关，共用 Web 存储；拒绝越权字段与退出后的写入。
- [x] Native 成员展示投影与录制数据：名称、状态、房主标识、头像颜色；授权录制列表/下载/删除，删除前确认、短期下载链接、文件路径隔离。
- [x] 重新入会恢复同一匿名会话的创建者权限和自身偏好；新 RTC 身份隔离迟到退出，房主滑走需要确认，读写迟到结果不覆盖设置草稿。
- [x] 服务端接入自动验证：187 项单元/UI 测试、169 项隔离集成检查、根/API/Native 类型、导入边界、API 构建和 iOS/Android JS 导出通过。真实部署与真机回归未代为勾选。
- [ ] 本批真实服务双端回归：App 创建 → Web 发现/加入 → 两端查看保存结果；App 退出/重入/跨 Space；S3 实际列举/下载/删除、真机音量和音频处理效果。
- [ ] Native 平台能力继续独立验收：AVO 动画与文件导入导出、虚化/虚拟角色/背景和屏幕共享音频。配置保存不代表媒体效果实现；部署 AI/证书/订阅权限不因成为房主而开放。
- [x] 109 项测试、根/Native/UI 类型、边界检查、相关 lint、隔离标准 Web/API 构建与 iOS/Android JS 导出通过；已有 lint 警告保留。
- [ ] 本批实际会中视觉回归：卡片/图标、长昵称、横屏、中文键盘、分页/焦点、成员/更多、聊天草稿与网络变化；浏览器视觉检查自动审批超时，尚未完成。
- [ ] 继续 AVO 动画/自定义角色与细节对齐；评估 Native 播放器/白板/文件与设备高级设置的跨端能力，不能只搬运入口或将 DOM 组件导入 Native。
- [ ] Web 高级工具与断点状态回归后再决定共享界面默认替换范围；Native 上麦/摄像头/退出保护的实际设备回归仍需完成。

### 4.4c：仅提取原 Web Phone 设置（2026-10-10 范围纠正）

用户明确 Web PC/Phone 均已调整好，不改其视觉，只提取 Phone 供 RN 复用。上一轮统一重写全部设置的方案已撤回，不计作完成。见 [设置交付](docs/shared-room-settings.md)。

- [x] 恢复 Web 原 PC Tabs 和全部原设置面板，包括 AVO、权限表格、AI、录制、授权弹窗；保留 React 19 类型兼容。
- [x] 通用页恢复原控件与布局，仅保留已验证的请求 Hook；PC/Phone 切换不重建设置内容。
- [x] 从原 Phone 提取共享个人卡片/分组目录/返回栏编排，Web 使用原 DOM、SCSS 与图标；Native 根据原尺寸、颜色和间距提供 RN 渲染。
- [x] App 已有字段控件按原 Web token 适配；早期仅接通会议信息、获邀设备操作和关于页，后续增加下方只读设置调用；不扩大访客权限。
- [x] 新增原版 DOM 对照、分类导航、PC Tabs/草稿稳定性和 Native 返回检查；撤回方案的测试不再计入当前交付。
- [x] 回退后 122 项测试、根/Native/UI 类型、边界、改动文件 lint、隔离标准 Web/API 构建及最终 iOS/Android JS 导出通过；DOM 对照不代表真机视觉验收。
- [x] 扩展到 Phone 十类内容布局及 AVO/虚拟形象/AI 分析与配置/录制列表卡片/证书弹窗；PC 保留原分支，Web Phone 使用原 Ant Design 控件和 SCSS。
- [x] 共享完整中英俄词典和原 SVG（15 个），App 分类名、标题、字段和语言/设备图标与 Web 对应；语言选择本机保存，访客沿用 Web 隐藏 AI。
- [x] 实现自身偏好与 RBAC 表的只读 API、SDK 和 App 调用；接口按会话与入房绑定，读后重验撤销，不返回管理密钥、不开放配置写入。仅代表代码与隔离验证完成，当前环境读取尚未通过。
- [ ] 设置数据真实联调（用户要求暂缓）：定位当前「未能读取设置」；区分服务版本/地址、HTTP 鉴权与会话、历史数据/响应契约等问题。不得将未读取字段显示为已关闭或已保存。
- [x] 补齐原 DOM/图标对照与 AVO/录制冻结基准、语言保存竞态、AVO 草稿切换和 Native 设置鉴权验证；147 项测试（23 文件）、102 项隔离后端集成检查、根/Native/UI 类型、边界、改动模块 lint、标准隔离 Web/API 构建与 iOS/Android JS 导出通过。既有 lint 警告保留；该批当时未执行原生编译，后续 iOS 修复见下项，真机验收仍未完成。
- [x] 修复 Metro 未识别新增 i18n 包的问题（清缓存重启后开发模式导出通过）；补齐 RNSVG 15.15.3 原生依赖，iOS 模拟器 Debug 编译、安装与启动通过。
- [x] 用户对当前 Mobile 设置 UI/图标反馈「基本可以」；记录基本视觉确认，不代替下方逐项验收。
- [ ] Native 设置功能适配（后置独立批次）：自身偏好写入、AVO 动画与预设保存/导入导出、媒体处理/虚拟角色、录制和证书操作；按权限与平台能力拆批，不阻塞 4.5。
- [ ] 实际回归：Web PC/Phone 各设置页视觉、滚动、弹窗；App 目录、返回、长昵称、文字缩放、邀请/撤销/断线状态。
- [ ] 恢复设置联调时细分「加载中 / 尚未接通 / 无权限 / 服务失败 / 平台不支持」，保留实际错误诊断与重试；与 Web 共用字段文案，不能以统一失败提示代替能力状态。

### 4.4d：输入、设备与 Space / Room 导航修复（2026-10-11）

用户确认 iOS 模拟器的加入、退出、聊天、上麦、普通后台清理可用；新增行为独立回归，详见 [本批交付](docs/mobile-navigation-controls.md)。

- [x] 修复 Ant Design Native Input 键盘隐藏事件抢焦点，并用 pnpm patch 固化；真实控件事件回归通过。
- [x] 修复 Native 更多菜单「设置/会议成员」按钮内部 100% 高度，保持 Web PC/Phone 原样式。
- [x] 接通本机音频/摄像头枚举、切换、刷新及 iOS 音频路由；无需等待设置快照联调，设备提示三语共用。
- [x] 补齐独立屏幕邀请/source 授权与撤销、退出保护、iOS 广播扩展和 Android 前台服务配置；iOS 模拟器原生编译/安装通过。
- [x] 恢复新建 Space 的两个默认公开 Room；不覆盖旧 Space 数据。
- [x] Native 支持主房间/公开 Room 左右切换、按当前 Room 筛选媒体与聊天；先退出再加入，取消保持原会议，私密 Room 继续拒绝。
- [x] 新增多 Space 部署配置、受控目录、上下滑动信息卡及手动加入；尚无真实预览/自动加入，不将下方 L2/L3/L5 整体标完成。
- [x] 155 项测试、112 项隔离后端及生产 Web 代理集成检查、三类类型与依赖边界、隔离标准 Web/API 构建、双平台 JS 导出通过。
- [ ] 用户回归：输入稳定性、更多菜单高度、双向滑动/顶部 Room 入口、取消离开、快速重复操作及网络失败。
- [ ] iPhone 真机设备采集、屏幕共享/取消/后台/撤销，Android 原生构建和真机回归；模拟器不提供真实摄像头和屏幕采集验证。

2026-10-11 Web 回归补充：

- [x] 修复已有 Space 自填用户名检查漏返回成功；重名判断改用在线显示名与可信会话，保留自动生成访客名。
- [x] 移除连接期间虚构的两个默认 Room 占位；只显示后端真实目录，补齐新建后 HTTP 初始化/读取保留 Room 的检查。
- 旧测试 Space 数据恢复暂不继续：用户已通过 Web 创建 mobile-test / mobile1，当前优先推进下方全量发现；未修改旧 Redis 数据。

### 4.4e：取消 env 白名单，打通正常会议发现（2026-10-11）

见 [发现交付](docs/native-space-discovery.md)。本批优先发现和手动加入，直接滑动切换与实时预览后续处理。

- [x] 目录从全部业务 Space 读取，取消 NATIVE_CONFERENCE_SPACE(S) 对发现、加入和后续授权的限制。
- [x] 允许访客的 Space 可发现；仅邀请/禁止访客仍拒绝，未登记的 LiveKit Room 不绕过业务授权。
- [x] 包含私密 Room 的 Space 可加入主房间/公共 Room；隐藏私密目录，拒绝私密加入，Web 发布端限制 Native 订阅私密轨道。
- [x] 保留 Web 个人私密 Room 的创建和管理行为；Web PC/Phone 样式不变。
- [x] 打开列表、返回前台及停留浏览时刷新，取消和卸载清理请求/计时器。
- [x] 164 项测试、127 项生产 Web 代理/API 集成检查、根/Native 类型、依赖边界、标准 Web/API 构建及双平台 JS 导出通过。
- [ ] 两端更新后的真实回归：mobile-test / mobile1 均可发现并手动加入，聊天/邀请/退出正常，私密轨道不能被 Native 收到。

### 4.4f：Mobile 对齐现有 Web Phone（2026-10-11 本批）

交付说明：[Web Phone 对齐与实际边界](docs/mobile-web-phone-parity.md)。本批以 Web 为来源，不重新设计 PC/Phone 样式。

- [x] 从 Web 提取首页表单内容、成员行、Tile 工具栏的公共内容组合；保留 Web DOM/Ant Design 适配与 PC 样式。
- [x] Native 成员姓名头像、角色、设备状态、搜索/分享；目录不返回私密 Room 成员。
- [x] Native Tile 聚焦/全屏、本人 AVO 设置和同步应用只读入口；不新建媒体连接。
- [x] Web Phone / Native 左上 Menu 打开 Channel Drawer；Native 移除顶部 Room 横条，点击换房仍走退出保护。
- [x] 抽取 Web SVG / LiveKit SVG，两端共用图标；首页 Logo、临时房间/房间名 Tab 与 i18n 对齐。
- [x] 完整 AVO DTO、共享 Web Creature 引擎、Native SVG 适配与设置预览；保留后端预设 variant，禁用 AVO 不回退随机圆脸。
- [x] 消息 Tab 入口和渲染暂时注释，当前三个 Tab，源码保留。
- [x] 自动检查：195 项单元/组件测试、169 项隔离后端检查、Web/Mobile/UI/API 类型、导入边界、iOS/Android JS 导出、隔离 Web 标准生产构建通过；保留已有 Hook lint 警告。包含 AVO variant 和原 Web SVG 保持检查。
- [ ] 真机/模拟器与 Web 双端视觉、抽屉、全屏、预设保存及滑动回归；自动检查不替代用户验收。
- [ ] 后续能力：Native E2EE/Web 高清预设、成员管理动作、共享应用编辑、Channel 管理、AVO 指针互动仍需独立实现。

### 4.5：会议直播、上下滑动、预览与延迟加入

> 本节 15 秒为历史实现记录；2026-10-27 已按会议 Tab 新设计改为 10 秒，当前边界验收使用 9.9 / 10 秒。其余未勾选的真实媒体、容量和稳定性验收继续有效。

2026-10-11 最新约定覆盖原方案：手动加入移至首页；会议 Tab 纵向预览 Space，连续有效预览 **15 秒** 或点击加入后正式入房。用户确认已有 Egress，首版直接输出主会场，公共/私密子 Room 都不输出。部署方显式启用预览；旧“主持人单轨 + 10 秒”计划不再作为本批标准。见 [本批配置与验证](docs/native-space-preview.md)。

- [x] 手动加入入口移至首页；会议 Tab 直接浏览，已加入后保持现有会中界面与退出确认。
- [x] L0 / L3：停稳 300ms、分页偏差 ≤10%、单个 HLS player、首帧后连续有效播放 15 秒、本机静音/自动加入开关、滑动/后台/切 Tab 取消；控制器与 Hook 自动测试通过。
- [x] L2：实现主会场专用 Egress 模板、排除所有子 Room、隐藏服务身份、任务持久化/对账/停止/专用对象前缀清理。用户预览不连接正式 RTC、不写业务成员。
- [x] L2：Native 短期播放租约、续期/释放、每份 playlist/segment 授权；子 Room 变化更新 epoch，旧源和旧租约失效；非法路径/外链拒绝。隔离 HTTP/Redis 集成验证。
- [x] L5：手动/自动加入 single-flight；正式 RTC 前卸载 HLS 媒体；快滑和迟到请求不能让旧 Space 重新开始播放或加入。
- [ ] L1：部署配置真实 Egress + 私有 S3 + 可达模板地址，验证 iOS/Android 实际 HLS 首帧、音画和正式 RTC 交接；构建与模拟响应不是媒体验收。
- [ ] L2：大规模 feed 分页、CDN、源限额/成本与完整故障恢复压测；E2EE 暂不支持。
- [ ] L4：补齐原子容量 reservation 与租约对账；现有 prepare / RTC confirm / cancel 墓碑继续复用，不宣称已实现容量预留。
- [ ] L5 / L6：两端更新后真实验证主会场/公共子 Room/私密子 Room 隔离、14.9/15 秒边界、连续 100 次滑动、主持/媒体发布确认、超时与后台清理。
- [ ] 更细粒度 discovery / preview / autoJoin 服务端开关与分级降级；当前部署 PREVIEW_ENABLED、本机 autoJoin 和手动加入已支持。Umami 后置。

### 4.6：独立部署与安装

2026-10-11 本批见 [Monorepo 收尾](docs/monorepo-cleanup.md) 与 [独立部署手册](docs/independent-deployment.md)。

- [x] domain 按实际职责优化：身份格式归 contracts、创建白名单归 server-core；承接旧 lib 中共用的 Space/配置/AI/Socket 模型和兼容请求类型，移除 UI/媒体 SDK 依赖。
- [x] 根 lib 源码迁入 Web/API/domain；根 package.json 无运行 dependencies，各工作区显式声明直接依赖并通过边界检查，原磁盘数据位置不变。
- [x] Web/API 标准生产构建和独立产物通过，175 项单元/界面保留测试、144 项打包产物 HTTP/Redis/Socket 集成检查通过；安装幂等/不覆盖旧配置检查通过。
- [x] 完成 Next 取舍记录：当前保留 Next 的路由与构建体系，业务 API 已独立；纯静态 Web 需求明确后另立迁移批次，不改现有 PC/Phone UI。
- [x] 编写 Dockerfile web/api 两个目标、新 Compose、环境示例、进程健康检查、数据卷和按组件手动发布工作流；Compose 解析通过，镜像/真实部署验收单列。
- [x] 完成安装手册与 skills/vocespace-install/SKILL.md；技能结构校验通过，涵盖跨机器配置、旧数据迁移、备份与回退。

- [ ] 实际构建/启动 Web、API 镜像并验收；Socket 与 worker 已归同一 API 进程，保持单写入。本机 Docker 已启动，但 Docker Hub 基础镜像元数据下载在 90 秒重试后超时，未进入项目容器编译。
- [x] 明确 Web 同站代理及 Native 直连 HTTPS/WSS 路径；密钥只在后端，配置初始化幂等且不覆盖已有文件。
- [ ] 验证 amd64/arm64、全新安装、独立重启、备份恢复、升级回退；媒体端口和跨网络音视频单独验证。

### 4.7：本轮验收

- [ ] Web 迁移后的 PC/手机全量回归：会议、邀请、角色、设备、重连、E2EE、聊天、文件、子房间、录制、AI/工作模式、平台与后台；历史回归不替代新迁移验收。
- [ ] 双端真机四 Tab、空态、本机设置、加入/退出、前后台、网络切换、权限拒绝、耳机/蓝牙及与 Web 互通。
- [ ] 真实预览媒体链路、延迟加入和连续 100 次切换；记录首帧/RTC 连接/直播延迟 p95、内存、耗电和带宽，阈值以 POC 结果定稿。
- [ ] 验证容量、退出确认、无重复加入、无双房间正式会话、无私密媒体泄露；资源异常可降级或关闭自动加入。
- [ ] 本地构建与 CI、安装/升级回退及已知限制归档；区分自动测试、真实服务、模拟器和真机证据。

## 后续范围（不阻塞本轮）

- [ ] 集成用户指定的外部用户服务：主体/租户映射、会话交换、注销/封禁同步及访客身份迁移；具体协议待该服务提供。
- [ ] 用户资料、私信/消息中心、社交关系及依赖账号的举报/屏蔽能力；公开发布前补齐所需内容治理。
- [ ] 商业化、会员、礼物、支付等另行定稿，不默认进入本次会议直播首版。
- [ ] 商店签名、TestFlight/Google Play、隐私资料及审核发布另行安排；本轮不承诺商店上线。
- [x] 阶段 3 Umami 已接入 Web 与 Native；区分浏览、预览、正式加入/退出，不把预览计作会议在线人数。线上 / 真机采集仍待阶段 3 清单验收。

## 本轮最终验收

- [ ] Monorepo 可安装与分别构建，Web 保留既有能力，API 可独立部署且配置/数据归属明确。
- [ ] RN 首页 / 会议 / 我的三个 Tab 与 Supabase 账号流程通过真机验收，消息继续隐藏；资料与个人房间的持久化、身份和权限边界明确。
- [ ] 会议直播的上下滑动、真实预览、10 秒有效播放后加入、手动加入及取消/退出通过真实服务和双端真机验收。
- [ ] 部署说明可复现，自动检查通过；已知限制和后置事项有明确记录。


### 2026-10-15：Mobile 创建、PreJoin 与控制栏回归

> 本节为历史记录；Native PreJoin 已按 2026-10-19 的新设计移除，当前范围见下节。创建修复与图标交付继续有效。

交付和排查依据见 [本次说明](docs/mobile-prejoin-regression.md)。

- [x] 首页随机/指定 Space 和会议列表手动加入先进入 PreJoin；确认才连接，失败保留表单，支持取消和重试。
- [x] 提取 Web PreJoin 内容结构并复用 i18n；Native 本地摄像头/麦克风预览、音频试听、昵称填写；Web 原样式保留。
- [x] 本地轨道在提交、取消、后台、卸载时释放，迟到权限结果不遗留采集；房主设备选择须在服务端确认后应用，访客邀请规则保留。
- [x] Native 控制按钮中缺少 viewBox 的 SVG 补齐坐标范围与居中缩放。
- [x] 补充空数据库中首次 Native 创建、设置/目录 DTO 和两个默认公共 Room 的隔离回归；入会失败显示具体阶段和 API 错误信息。
- [x] 修正本地 Mobile API 地址：原来指向 Web 3000，现改为独立 API 3001；补充模拟器/真机配置说明，消除对运行 Web 代理的依赖。
- [x] 用户更新代码/配置后回复“可以了”，确认本次新 Space 创建故障已恢复；更完整的设备/平台场景仍单独回归。
- [x] 自动检查：203 项测试、180 项隔离 HTTP/Redis/Socket 检查、四项类型检查、依赖边界、API 构建/安装检查、Web 隔离生产构建/相关 lint、iOS/Android JS 导出通过。
- [ ] 用户验证 PreJoin 与图标视觉、真机本地预览/权限/入会后采集；原生视频虚化仍未实现。

### 2026-10-19：Mobile 登录/注册与“我的”重设计（仅 App）

交付与边界见 [Mobile 账号 UI 原型](docs/mobile-account-prototype.md)。真实用户服务仍后置；本节取代早期“我的只保留入口”和 Native PreJoin 计划。

- [x] 移除 Native PreJoin；首页、会议列表与个人会议入口直接使用当前昵称加入，初始摄像头/麦克风关闭，服务端授权与退出保护保留。
- [x] 按截图实现登录/注册 UI、游客入口、未登录/已登录“我的”、内容库和通用设置；主题保持 #22CCEE，Web 页面保持既有行为。
- [x] 环境文件配置演示账号，缺省 syf@outlook.com / test001；本机记住登录、退出、编辑昵称、偏好保存，密码不持久化。
- [x] 会议快捷入口复用现有创建/加入；复制/系统分享可用，未接入的账号权益和数据明确为原型。
- [x] 新增中英俄文案；202 项测试、四项类型检查、边界检查、iOS/Android JS 导出通过。
- [x] iOS 模拟器检查登录/注册、登录恢复、资料保存、退出与游客页布局；修正保存按钮文案和登录首屏间距。
- [x] 将 Web Icon 剩余资源迁入公共 UI 包，保留 Web 兼容入口；登录/注册顶部使用 logo2，Gmail 使用原版 google，Email 使用 MailOutlined。186 组 Web 渲染对照一致，202 项测试、类型/边界、双平台 JS 导出通过。
- [ ] 真机回归登录、键盘、资料编辑、昵称入会、权限与退出确认；本地演示不视为真实认证、社交/会员数据或设备验收。
- [ ] 后续外部用户服务接入：真实注册/OAuth、资料与统计、个人会议号、内容库、通知和注销同步。

### 2026-10-20：Mobile / Web Phone 会中 UI 重设计

交付、验证与回归范围见 [Phone 会议界面重设计](docs/phone-meeting-redesign.md)。此节替代此前已确认 Phone 外观；PC 保留原分支。

- [x] 两端共用底部弹层、更多、分享、成员与聊天布局；设置分组、常规和权限页按新设计调整，沿用既有业务动作及权限。
- [x] 主 Tile / 紧凑成员栏、聊天/成员页签、聚焦/全屏/应用与底部控制统一；头像使用首字母，原 AVO 编辑能力保留。
- [x] App 正式会议隐藏 TabBar，连接/清理期间保持隐藏，退出完成后恢复；预览列表保留导航。
- [x] 新增中英俄共享文案；修复 iOS 隐藏列表更新触发的布局崩溃，保持草稿挂载和输入状态。
- [x] 自动验证：206 项测试、根/Mobile/UI 类型检查、依赖边界、相关 lint（有既有警告）、iOS/Android JS 导出通过。
- [x] Web Phone 与 iOS 模拟器静态界面验证：更多、设置、常规/权限、成员/分享、聊天与草稿保留；没有连接真实 RTC。
- [ ] 用户回归真实会议：聊天/附件、举手和成员操作、设置保存、Channel、聚焦/全屏/应用、退出后导航恢复；Web PC 外观与交互复核。
- [ ] iPhone / Android 真机软键盘、安全区、旋转与音视频/屏幕共享验证。

### 2026-10-20：会议 Tile AVO 与形象入口修正

- [x] Mobile / Web Phone 会议 Tile 恢复既有 AVO 渲染，沿用成员的颜色、类型和启用状态；AVO 关闭时显示 Web ParticipantPlaceholder（Native 使用相同 SVG），全屏与紧凑 Tile 同步。
- [x] 自己的 Tile 增加“形象”按钮，直达 AVO 设置；成员列表和聊天保留首字母头像。
- [x] 206 项测试、根/Mobile/UI 类型检查、边界、相关 lint、iOS/Android JS 导出通过。
- [ ] 用户回归 AVO 开关/预设保存与跨端同步、全屏和形象入口；本次自动检查不替代真实会议视觉验收。

### 2026-10-20：手机会议交互与退出导航修正

- [x] Mobile / Web Phone 点击 Tile 触发 AVO 交互，放大仅由按钮触发；紧凑成员卡片保留独立放大入口。
- [x] 房主使用共用 SvgResource host 图标（#FFAA33）；Tile 工具和控制栏仅保留图标及无障碍标签。
- [x] 举手改为临时提醒和 Tile 左上角标记；可再次点击放下。Native 补齐本人状态写入、目录同步和失败反馈，不授予媒体权限。
- [x] 退出清理完成后显式恢复 TabBar，处理 Ant 样式缓存导致持续隐藏的问题。
- [x] 212 项测试、187 项隔离后端检查、根/API/Mobile/UI 类型、边界和 iOS/Android JS 导出通过；相关 lint 无错误（保留已有 Hook 依赖警告）。详见 [交付说明](docs/phone-meeting-redesign.md)。
- [ ] 重启 API、重新加载客户端后回归：AVO 点击、图标工具、跨端举手/放下、会议退出后预览列表导航恢复；模拟器/真机体验尚未验收。

### 2026-10-20：持续举手与 Phone 公用组件、按钮对齐

- [x] 对照 Web RaiseKeeper 提取 MeetingRaisedHand，明确覆盖层级并用于 Native 全屏；提醒消失不清除举手，失败不误报成功。
- [x] 提取两端会议图标映射、Tile 工具组合、按钮颜色规则；复用盘点见 [Phone 组件对齐](docs/phone-component-parity.md)。
- [x] Mobile 主按钮、设置保存按钮、选项和危险按钮按 Web 语义与主题对齐；权限与禁用条件保持原有行为。
- [x] 218 项测试、根/Mobile/UI 类型、边界、相关 Web lint 与 iOS/Android JS 导出通过；浏览器静态预览已验证持续举手和主按钮颜色。
- [ ] 当前服务进程早于举手持久化修改；重启 API、重新加载 App 后回归真实跨端举手/放下、Native 全屏标记及按钮状态。

### 2026-10-21：Phone / Mobile 四宫格与聚焦分页

- [x] 共用会议布局默认四宫格，每页最多四张；顶部增加网格/聚焦切换，Tile 聚焦后显示主卡片和每页两张下方卡片。
- [x] 布局区底部分页圆点、页数与前后按钮，左右滑动换页；Native 横滑不再触发 Room 切换，Channel 入口保留。
- [x] 223 项测试通过，覆盖页面收敛、成员离开、触摸取消、媒体节点和嵌入播放器保持；类型、边界、相关 lint 和 iOS/Android JS 导出通过。见 [布局交付](docs/phone-meeting-layout.md)。
- [x] 浏览器静态预览已检查 390×844 四宫格、聚焦与分页按钮。
- [ ] 用户回归 Mobile / Web Phone 真正会议的触摸翻页、AVO、视频/共享、全屏和成员进出；PC 保持原布局。

### 2026-10-22：Tile 状态与工具栏间距

- [x] Mobile / Web Phone 共用 Tile 的名称与在线状态恢复同一行，状态右对齐；工具栏高度减少 8px，图标由 20px 改为 18px，同步调整上方信息和媒体区留白。
- [x] 223 项测试、根/UI 类型检查、共享包边界与差异空白检查通过；本次样式调整未作真机视觉验收。

### 2026-10-22：Supabase 用户体系首批接入

- [x] 沿用旧平台 Supabase 项目，独立 API / contracts / server-core / SDK 接入邮箱登录、注册、刷新、退出、邮件找回密码及注销；Mobile 删除演示账号兜底并接入真实账号表单和 SecureStore。
- [x] Web 新增邮件密码重置页；PKCE 一次性回调、HttpOnly 恢复 Cookie、固定回跳、限流、CSRF 与服务端用户验证。
- [x] 用户确认注销全部删除：清理旧平台资料、所属 Space、Todo、AI 数据与已知上传文件，重验当前密码后执行，最后删除 Auth；失败可重试，不误报成功。
- [x] 241 项测试（其中 24 项认证专项）、187 项隔离后端检查、根/API/Mobile/UI 类型、边界、相关 lint、隔离标准 API/Web 生产构建、部署检查、Compose 配置解析及 iOS/Android JS 导出通过。生产构建存在原有 Hook / img 警告，没有关闭检查。
- [x] 环境示例及部署映射补齐，本机 Supabase 配置放在被 Git 忽略的 API env；未改远程 Supabase 项目、未启动或重启用户服务。见 [账号接入说明](docs/supabase-account-auth.md)。
- [ ] 配置实际 Web 邮件回调 allowlist / SMTP 后，验证旧账号登录、注册确认、邮件重置、测试账号全量注销与手机安全存储。没有发送真实邮件或删除真实用户。
- [ ] 后续：账号与 RTC/Space 权属迁移、资料写回、Google OAuth、个人数据与权益接口；不因本批登录成功而开放房主或发布权限。

### 2026-10-22：两人布局、Channel 媒体与会议反馈

- [x] Mobile / Web Phone 两人 Grid 保持半高、Focus 单张副卡保持半宽；名称和状态覆盖媒体，仅保留工具栏占位。
- [x] Native Channel 使用既有摄像头轨道、AVO 动画及居中占位，加入按钮改为常规按钮；隐藏抽屉停止对应媒体视图和动画。
- [x] 更多箭头 16px，设置上方增加反馈；共用反馈表单、沿用 Web 上传/邮件处理，登录邮箱自动带入，失败保留草稿。
- [x] 248 项测试、187 项隔离后端检查、根/API/Mobile/UI 类型、边界、相关 lint、独立标准 API/Web 构建、部署检查和 iOS/Android JS 导出通过；390×844 静态预览已检查。见 [交付说明](docs/phone-meeting-feedback.md)。
- [ ] 新增 document picker 后重建 development build，重启 API；回归真实 Channel 视频/AVO、软键盘、附件选择上传与邮件投递。本次没有发送真实邮件或重启用户服务。

### 2026-10-22：旧 App 缺少 ExpoDocumentPicker 的启动修复

- [x] 去掉启动时的 picker 静态导入；点击附件前检查原生模块，缺失时提示重建，会议和纯文字反馈可继续使用。
- [x] 本机 CocoaPods 已安装 ExpoDocumentPicker 55.0.17 并注册模块；根/Mobile/UI 类型、6 项专项测试、边界和 iOS JS 导出通过。
- [ ] 使用中的设备需重新编译安装 App，之后回归原生文件选择。热更新不能增加原生模块。
- [x] 包含 DocumentPicker 的 arm64 iOS Simulator 原生 Debug 构建通过；未替换设备上已安装的 App。

### 2026-10-22：反馈关闭方式与组件去重

- [x] Native 反馈移除底部取消栏，复用公共弹窗标题的右上角 X；原设置确认弹窗保持原行为。
- [x] Web PC / Phone 反馈统一到公共表单，删除旧反馈 Hook、状态、类型和样式；清理 11 个确认无引用或已替代的文件，以及 Native 旧分页/聚焦状态。详见 [组件清理](docs/component-cleanup.md)。
- [x] 根/Mobile/UI 类型、边界、253 项测试、状态清理后 21 项会议专项、相关 lint、隔离标准生产构建和双端 JS 导出通过。
- [ ] 真机回归反馈弹窗关闭、软键盘滚动及提交按钮可见性。
- [x] 用户明确授权后已恢复本地 Web 开发服务：清理受损构建缓存，首页与会议预览返回 200，健康检查正常；API / 数据库未重启。

### 2026-10-22：Web Phone 设置菜单对齐

- [x] 修复 Web Phone 复用 PC TabItem 导致文字靠右、图标过小的问题；公共导航统一图标槽和文字布局，两端使用共享图标映射，20px 主图标 / 16px 箭头。
- [x] 根 / UI / Mobile 类型、边界、12 项设置回归和相关 lint 通过；390×844 浏览器实测对齐，预览已使用真实 Web Phone 适配器。
- [ ] Native 视觉回归；PC Tabs 与设置草稿生命周期保持原行为。
- [x] 隔离副本标准 Web 生产构建通过，保留已有 Hook / img 警告；未重启或覆盖当前开发服务。

### 2026-10-22：Mobile Hook 目录整理

- [x] 13 个 `useXXX.ts` 移入所属模块的 `hooks/`，覆盖 account、chat、conference、conference/settings 和 settings；更新组件、类型引用、测试及 mock 路径，无旧路径兼容副本。
- [x] 根 / Mobile 类型、边界、253 项现有测试和 iOS / Android JS 导出通过；仅调整文件组织和引用，不改业务逻辑。
- [x] 目录约定补充至 Mobile README，后续新增 Hook 按相同规则放置。

### 2026-10-22：Web Phone 控件样式与触摸修复

- [x] 麦克风 / 摄像头设备菜单按钮左移 8px，向下箭头设为 12px；提高 Phone Tabs 内容区样式优先级，去掉设置竖线；Select 选中且激活时的背景统一为 `#22CCEE`。
- [x] 对照 main 最近四次提交，补回 `64ec057` 的 AVO 触摸隔离：仅在交互头像实际命中时取消默认事件；根据 `a132a8f` 在 Phone 分支禁用外层拖放处理及 LiveKit 内置设置遮罩 / widget 状态回写，继续使用现有公共面板。不增加全局补发 click。
- [x] 257 项测试（含新增 4 项 AVO 触摸 / 监听清理回归）、根类型、边界、相关 lint、隔离标准 Web 生产构建和差异检查通过；保留已有 Hook / img 警告，未重启开发服务。
- [x] 390×844 浏览器预览确认 Select 选中且激活的实际背景为 `rgb(34, 204, 238)`。
- [ ] 手机浏览器真实会议回归：设备菜单、设置滚动 / 关闭和 AVO 触摸；本次没有接入真实会议或采集设备。

### 2026-10-26：邮件验证码与“我的”页面

- [x] 确认并验证“记住我”安全存储行为；未勾选不跨 App 重启保留登录。
- [x] Native 注册加入 6 位 code、发送/重新发送和 60 秒倒计时；找回密码新增 App 内验证码重置页，Web 重置页支持 code 并保留旧链接兼容。API 固定 signup/recovery 用途，邮件共用 60 秒服务端限制。
- [x] 我的页面 UID 改邮箱，移除电竞标签、统计卡和静态版本文案；主房间改为服务端验证后读取的平台 username，不再使用 u-UID。
- [x] 反馈内容和传输抽成公共实现，会议用弹窗、我的用独立页面；关于页面复用会议设置内容，登录邮箱自动填入反馈。
- [x] 269 项测试、187 项隔离后端检查、根/API/Mobile/UI 类型、边界、相关 lint、隔离标准 API/Web 构建、iOS/Android JS 导出通过。详见 [账号交付](docs/supabase-account-auth.md)。
- [ ] Supabase 真实邮件/验证码与原生页面真机回归；本次未发送真实邮件、修改现有账号或上传反馈附件。

### 2026-10-27：用户头像、内容入口与弹窗背景

- [x] 读取旧平台 `user_info.avatar` / Auth metadata 头像；没有图片或加载失败时显示 username 首字（英文字母大写）。个人页与编辑资料复用同一个头像组件。
- [x] 接入头像上传，复用现有文件选择模块及 Supabase avatars 存储；仅凭已验证用户身份更新自身资料，限制 JPG/PNG/WebP/GIF 和小于 2 MB，成功后更新页面与记住我会话。文件选择返回时等待前台会话恢复。
- [x] “我的内容”组件与入口暂时注释，保留以后恢复；公共 Modal / Sheet 背景统一 `#1f1f1f`，同步 Web Modal 与 Phone 设置背景。
- [x] 280 项测试、190 项隔离后端检查、根/API/Mobile/UI 类型、边界、安装检查、相关 Web lint（仅已有警告）、隔离 API/Web 构建及 iOS/Android JS 导出通过。新增大文件请求后连接检查，并修复 413 响应连接复用问题。
- [ ] 真实头像上传、旧账号头像显示及 iOS/Android 文件选择/重启恢复回归。未上传、删除或修改远程真实用户数据；旧 App 如缺少 DocumentPicker 仍需重建 development build。

### 2026-10-27：隐私协议与用户协议

- [x] Web / Native 关于 VoceSpace 增加隐私协议和用户协议入口，使用共享原文与阅读组件；Web 独立路由 / 新标签页，Native 独立阅读页，返回保留原表单与会议连接所有者。
- [x] 登录 / 注册新增默认未勾选的协议 checkbox 和阅读链接；提交及注册发码同时校验，恢复密码不受影响。协议正文与附件逐字一致。
- [x] 284 项测试、根/API/Mobile/UI 类型、边界、相关 lint、隔离标准 API/Web 构建及 iOS/Android JS 导出通过；390×844 浏览器确认正文宽度、滚动及条款锚点。见 [协议页交付](docs/legal-pages.md)。
- [ ] 真机回归 checkbox、软键盘、协议滚动和系统返回、会中打开 / 返回；未提交真实协议同意或注册，未发送邮件。
- [x] 个人关于页协议链接改为底部居中页脚，位于 TabBar 上方，复用现有阅读页；Mobile 类型、边界及协议导航回归通过，真机视觉待回归。

### 2026-10-27：会议 Tab 新设计

- [x] 我的 / 广场顶部切换、头像入口、我的房间列表、三种创建卡片、广场整页预览卡片及静音 / 加入按钮；一起看与教学按用户确认标注即将开放。
- [x] 账号房间列表通过已验证用户 token / owner_id 读取旧平台，分页返回最小数据，隔离跨账号迟到响应；Native 常规创建沿用原流程。
- [x] 自动加入调整为连续有效播放 10 秒；离开 Tab 停止预览和列表刷新，保持会议连接与退出保护。
- [x] 289 项测试、190 项隔离后端检查、根/API/Mobile/UI 类型、边界、部署检查、隔离标准构建和双端 JS 导出通过；390px / 320px 静态布局检查完成。见 [交付说明](docs/meeting-tab-redesign.md)。
- [ ] 更新 API 后真机回归房间列表、创建 / 加入、HLS / 静音 / 滑动 / 自动加入与切页清理；本次没有访问真实账号数据或创建真实会议。
- [x] 后续样式调整：移除会议页 header 两侧 logo / 头像，切换栏居中；背景复用我的 Tab 的 `#191919`，加入 Space 移除左侧图标。Mobile 类型、边界和差异检查通过。

### 2026-10-27：会议更多 / 设置的透明组件底色

- [x] 公共更多卡片、设置身份卡和列表、通用 / 设备设置卡片改为透明；Native 设置输入框、选择框、选项和普通按钮，以及 Web Phone 对应控件同步处理。保留边框、主色按钮、开关、选中状态与图标的语义颜色，弹窗本身仍为 `#1f1f1f`。
- [x] 根 / Mobile / UI 类型、边界、48 项设置及会议回归、相关 Web lint 及隔离标准 API / Web 构建通过（已有 Hook / img 警告保留）；真机视觉待回归。

### 2026-10-27：反馈弹窗滚动区域

- [x] Native SettingsDialog 为反馈弹窗分配明确高度，正文占据标题下的剩余区域并可收缩；固定标题 / 关闭入口，补上底部留白、浅色滚动指示与弹窗内键盘避让。普通确认弹窗保留内容自适应高度。
- [x] 反馈弹窗打开期间暂停会场切换手势，避免与正文滚动竞争。
- [x] Mobile 类型、边界、21 项弹窗 / 共享会议测试及差异检查通过；iOS 18.3 模拟器确认提交按钮完整显示、软键盘出现时弹窗缩小、拖动正文收起键盘。未提交反馈或上传文件。
- [x] 2026-10-27 用户确认反馈弹窗小屏完整滚动已验收；未据此推断全部 Android / 真机型号均已验证。iOS 原生滚动条按系统行为自动隐藏。

### 2026-10-27：昵称、头像安装修复与测试版准备

- [x] 昵称新增 `POST /api/v1/account/profile`：验证账号后仅更新自身 `user_info.nickname`，用户 JWT 遵循原 RLS；不接受 UID / username / 权限字段。成功更新展示与安全存储，失败保留编辑弹窗和草稿。
- [x] 定位头像报错为已安装 App 缺少原生 DocumentPicker；重新编译 iOS Debug 并覆盖安装到本机 iPhone 16 Pro / iOS 18.3 模拟器，使用实际公共 picker 验证系统文件选择器打开与取消。临时验证入口已移除，未选择或上传真实文件；其他设备需要安装重建后的 App，不能仅刷新 Metro。
- [x] 新增 `apps/mobile/eas.json` 的 development / simulator / preview / production 构建方案；屏幕共享插件声明 EAS Broadcast 扩展及 App Group；忽略本地签名凭据，提供根目录 `linux_deploy.md` / `mobile_build.md`，更新安装技能和当前计划。
- [x] 295 项全量单元 / Hook 测试及新增 1 项资料弹窗回归通过；190 项隔离后端检查、根 / API / Mobile / UI 类型、边界、安装检查、Compose 配置解析、隔离副本标准 Web / API 构建、双端 JS 导出及 iOS 原生 Debug 构建通过。Web 保留已有 Hook / img 警告。iOS 首次构建受宿主交叉编译环境影响，去除该次命令的相关变量后通过。
- [ ] 配套 API 部署后，用测试账号回归真实昵称写入 / 重新登录、头像 Storage 上传 / 回显；本批没有改远程账号数据，没有重启现有 Web / API / 数据库。
- [ ] Android 原生构建 / 真机、商店分发签名与上传、Linux 镜像实际启动和服务器部署待发布者执行。本机缺少 Java Runtime / Android SDK，Docker daemon 未运行；JS 导出、Compose 解析与模拟器均不代替这些验收。
- [x] 用户明确决定本批后暂停其他新功能，转入测试版及商店 / Linux 部署准备；不继续个人房间权属、一起看 / 教学或新页面开发。
- [x] 按用户现有 Linux 方式将 `linux_deploy.md` 主流程改为源码 build + PM2 + Caddy：保留 Web 3030、旧服务 3060、LiveKit 7880 和静态首页，新增独立 API 3031，Socket 转发至 API；补充环境 / 数据目录、发布切换及回退步骤。Shell 示例与 PM2 配置语法检查通过；本机无 Caddy，服务器配置验证和实际部署待执行，容器部署为可选项。

### 2026-10-27：Mobile 系统语言与手动切换

- [x] 新增 Expo Localization 读取系统首选语言；当前按语言判断：中文 → zh、俄语 → ru，其余 / 读取失败 / 旧安装包缺少模块 → en，不读取定位或 IP。无手动偏好时回到前台刷新；已有手动偏好优先，异步系统结果 / 存储恢复不会覆盖新选择。
- [x] 抽出 Native `LanguageSelect`，会议设置「常规」与我的「会议浏览偏好」复用；访客和登录用户均可即时切换，沿用同一 AsyncStorage 偏好键，保存失败提示错误。
- [x] 19 项专项测试、根 / Mobile 类型、边界、Expo 配置解析与 iOS / Android JS 导出通过。原根目录 Native i18n 测试移至 `apps/mobile/tests`，避免原生模块全局类型进入 Web / API 类型检查。
- [ ] 新增 `expo-localization` 后需重新构建安装原生 App，并验证系统语言识别、前台刷新和偏好弹窗；本次未执行原生编译或真机验收，步骤已补入 `mobile_build.md`。

### 2026-10-28：TabBar 语言、账号登录与 Web 注销入口

- [x] MobileShell 的 TabBar 使用中英俄词典并订阅当前语言；真实组件回归覆盖三种语言，iOS 模拟器切换英文后显示 Home / Meetings / Me。
- [x] 用户授权账号的登录、读取资料及测试会话退出接口均返回成功；定位旧模拟器包的 Keychain `ERR_KEY_CHAIN` 为未签名构建缺少 entitlement，补充 `ACCOUNT_STORAGE_UNAVAILABLE` 专用错误，不降低会话存储安全性。
- [x] iOS development build 重新启用模拟器签名并覆盖安装，实际 Keychain 写入 / 读取 / 删除诊断值通过，ExpoLocalization 模块存在，原有账号资料正常恢复。更新 `mobile_build.md`，禁止以关闭签名的构建验证账号持久化；其他设备与商店签名包仍需各自回归。
- [x] 新增 Web `/deleteAccount`，提供无需 App 的账号登录、删除范围说明、再次输入密码与显式确认；复用完整账号删除服务。浏览器使用 HttpOnly / SameSite 短期票据、同源校验、限流和原子消费，不向页面返回 Supabase token，不接受客户端 UID。失败不显示删除成功，重试需重新登录。
- [x] 318 项全量测试、190 项隔离后端检查、根 / API / Mobile 类型、边界、相关 lint 与隔离标准 Web / API 构建通过；最后交互调整后 21 项专项测试、根类型和相关 lint 再次通过。390px 浏览器验证布局，真实账号验证登录至确认页和退出，未执行删除或修改远程资料。
- [x] 更新账号架构、Linux 部署及 Mobile 构建说明；本地 API 已加载新路由，Metro 重启恢复加载。服务器部署后商店入口为 `https://vocespace.com/deleteAccount`。
- [ ] 服务器 Web / API 同步部署、独立测试账号完整删除验收、Android / 真机回归与商店提交尚未执行；本地浏览器 / 模拟器结果不代替生产验收。


### 2026-10-28：Supabase 持久化表类型

- [x] 根据用户提供的 SQL 新增独立 `SBTSpaceTb`、`SBTAIAnalysis`、`SBTUserInfo`、`SBTTodos` 完整行类型，保留 nullable、JSON / JSON 数组与时间字符串语义；不改动或混用 Web / Redis 临时会议模型。
- [x] 资料、头像和 Space 的部分查询返回使用表类型的 Pick，写入补丁及删除表 / 列映射具有编译期约束；保留运行时响应校验及客户端 DTO 转换，没有新增远程查询或数据写入。
- [x] 根 / API 类型、边界、55 项当前可用测试、API 构建、部署检查及差异检查通过。当前 checkout 没有根 tests 目录，先前记录的账号专项测试与 318 项历史数量不作为本次验证结果。

### 2026-10-28：会议成员拉黑与举报

- [x] Redis Space 新增 `blacklist: string[]` 并兼容旧数据，不使用 Supabase 表；服务端核对房主 / Space 管理者，保护自己和房主，CAS 保存名单、移除成员并调用 LiveKit 清理，Web / Native 入会与成员访问均拦截，同会话新媒体 ID 不能绕过。
- [x] Web 普通 / 缩略 Tile 与 Native Tile 长按打开成员面板，复用成员列表头像；拉黑需二次确认。举报表单通过 `varient: FebType` 复用问题反馈组件和投递通道，服务端核验目标，中英俄文案同步。
- [x] 77 项全量测试（含独立 Redis）、根 / API / Mobile / UI 类型、边界、相关 lint 与隔离 Web / API 标准构建通过；390px 浏览器实际长按与举报表单展示验证通过。详见 [会议管理交付](docs/meeting-moderation.md)。
- [ ] 真实 LiveKit 移出 / 重入、真机长按及测试邮箱投递待回归；没有拉黑真实成员或发送真实举报。匿名会话更换设备后无同人识别能力；Native Supabase 账号和 RTC 身份绑定不在本批范围。
- [x] 本地 API 已重启加载新构建；healthz 返回 200，Web / Native moderation 路由未登录均返回 401。未重启 Web 或数据库。

### 2026-10-29：Ubuntu 部署支持 root

- [x] 按用户要求，setup / deploy 支持直接使用 root；root 安装系统依赖和创建目录时不依赖 sudo，普通用户仍在需要权限时调用 sudo。所有步骤沿用当前用户的 PM2 环境，保留旧进程归属检查、单 API 写入、备份及失败回退保护。
- [x] 更新 Linux 文档，加入 `/root/vocespace/vocespac-client` → `/var/vocespace/main` 示例；Shell 语法、7 项隔离部署测试与差异检查通过。测试模拟 root / 普通用户的提权分支，不安装系统软件或启动真实 PM2；Ubuntu 服务器执行仍由用户进行。

### 2026-10-29：部署依赖安装可指定 APT 源

- [x] setup 增加 `VOCESPACE_APT_SOURCES`，可仅本次使用已有 Ubuntu `.sources` / `.list` 文件，解决第三方 CrowdSec 源 404 阻断依赖安装的问题；update / install 使用相同源参数，保留签名校验及其他源的配置和缓存索引。
- [x] 源路径无效或 update 失败即停止，不继续安装依赖；默认仍使用全部系统源。Linux 文档补充实际命令及第三方源本身仍需修复的说明。
- [x] 11 项隔离部署测试、Shell 语法与差异检查通过；覆盖 root / 普通用户、默认 / 指定源、缺失源和 update 失败。未连接服务器或修改真实 APT 配置，Ubuntu 实机重试由用户执行。

### 2026-10-29：Linux 部署文档重写

- [x] 按用户要求将 `linux_deploy.md` 重写为“脚本部署”和“源码部署”两部分，每部分按步骤 1–10 排列，统一使用 root、现有源码路径和 `/var/vocespace/main`，明确配置来源、APT 源问题、独立构建、首次迁移、启动验收及升级回退。
- [x] 文档中的 29 个 Shell 示例、PM2 配置语法、步骤连续性和统一路径检查通过；本次仅修改文档，未执行安装、构建、PM2 或 Caddy 切换。

### 2026-10-29：部署配置来源核对与统一

- [x] 核对 Web `getConf()` → `/api/conf` → API `getConfig()`，以及 Native / 预览 / Redis / LiveKit 调用链：会议业务配置来自固定数据目录的 `vocespace.conf.json`；Supabase、公开 origin、进程参数和预览开关仍是独立环境变量。
- [x] Linux 文档及 Ubuntu 环境模板移除重复填写 LiveKit / Redis / hostToken 的要求；新安装直接创建 JSON，旧部署迁移真实 JSON。激活前缺少 JSON 即停止，不再允许用初始化环境变量代替；原启动器的显式初始化兼容入口保留，不覆盖既有文件。
- [x] 修复 Hyperbeam 清空 JSON 密钥后仍回退旧环境变量的问题；移除 SMTP 环境回退并修正报错指向 `smtp.pass`。仅配置过 Hyperbeam 环境变量的部署需将值迁到 JSON。
- [x] 81 项测试（含 4 项配置来源回归）、13 项隔离部署脚本测试、根 / API 类型、API 构建、部署初始化兼容检查、边界和差异检查通过；文档 30 个 Shell 示例语法及两组步骤 1–10 连续性通过。
- [ ] 未执行服务器部署、重启业务服务或真实邮件 / Hyperbeam 请求；本地隔离测试不代替生产验收。

### 2026-10-29：应用配置统一为 vocespace.conf.json（取代上条环境变量保留方案）

- [x] `packages/domain/src/config.ts` 增加 deployment / account / billing / preview / analytics / debug 类型；Node 读取器统一定位、默认值和字段校验。Web/API 启动不再加载 .env，不再用旧业务环境变量覆盖 JSON；删除环境生成 JSON 的旧启动入口。
- [x] Supabase、平台 JWT、Stripe、许可证签名、预览、监听地址/端口、数据及资源目录切换到 JSON。控制台保存原配置时保留新增段，Redis/会议模型和现有持久化不变。
- [x] Web 从服务端白名单投影公开运行配置；子路径从 JSON 构建并在启动时校验。Mobile 用公开生成物及 Expo extra/Constants，不将完整配置或服务端密钥加入客户端。
- [x] Ubuntu init/build/activate、PM2、Docker Compose 和镜像挂载同步调整；新增一次性环境迁移/备份、公开配置导出和 JSON 检查工具。Linux 文档保留脚本/源码两部分，各步骤 1–10；补配置与 Docker 指南，更新 Mobile/统计说明。
- [x] 本机原 JSON 已迁入旧环境文件中尚未支持的配置，保留 0600 权限备份；没有删除原环境文件、重启用户服务或操作远程数据。
- [x] 86 项测试、13 项隔离部署测试、根/API/Mobile 类型、边界、隔离标准 Web/API 构建和 API 生产制品打包通过。隔离 API + standalone Web 验证 JSON 端口、子路径、HTTP/Socket 代理、旧环境无效及运行配置更新；Expo 公开配置、iOS/Android JS 导出和秘密哨兵扫描通过。
- [ ] Docker Compose 语法校验通过；本机 daemon 未启动，容器构建/运行尚未验证。未执行 Ubuntu 生产部署、真实 Supabase/LiveKit/邮件交易或移动端原生签名构建/真机验收。

### 2026-10-30：统一版本为 1.0.0

- [x] 根项目、Web、API、Mobile 和共享包的 12 个 package.json，以及 Expo 对外版本统一为 1.0.0；同步 README 版本徽章和 Mobile 构建文档。
- [x] Web 默认会议设置版本更新为 1.0.0；入会缓存校验引用同一默认版本，移除独立硬编码。沿用原清理范围：旧版/损坏会议设置及平台用户缓存；当前版本设置与无关本机偏好保留。
- [x] 新增 4 项缓存回归；全量 90 项测试、根类型检查、相关 Hook lint、边界及差异检查通过；Expo 动态配置解析确认版本为 1.0.0。
- [ ] 尚未重新构建或发布 Web/API/移动安装包；移动端需按 mobile_build.md 重新生成原生项目并构建安装包，EAS 构建号自动递增策略保持不变。

### 2026-10-30：Ubuntu 部署不再备份 Redis

- [x] 按用户确认，Redis 只存临时数据：移除部署强制快照、复制权限依赖和 REDIS_BACKUP_HOOK；激活/回退不备份、不清空 Redis，仍备份配置和上传文件等 api-data 本地持久数据。
- [x] 首次激活尚未修改受管进程时不再删除进程或保存 PM2；明确手动停止的旧 vocespace 不属于自动恢复范围。脚本和源码部署文档同步移除 Redis 备份步骤。
- [x] 14 项隔离部署测试、Shell/Node 语法和差异检查通过；覆盖 Redis 工具不可用时正常激活、本地文件备份失败恢复及首次失败不改变旧进程。
- [ ] 未连接用户服务器，未执行生产激活。

### 2026-10-30：Caddy 主站路由对齐

- [x] 根 Caddyfile 仅调整 vocespace.com：license 根路径及子路径统一走 3030 → 3031；旧 S3/rooms 保留 3060，原跨域策略限定到这两类旧接口；保留 LiveKit 7880、官网和协议页。
- [x] 其他站点与原文件逐字对比一致，Linux 部署路由表同步更新，差异检查通过。
- [ ] 本机无 Caddy，临时官方校验工具下载超时，未完成 caddy validate；未部署或重载服务器。服务器替换前应使用其已安装的 Caddy 校验完整配置。

### 2026-10-30：Caddyfile 终端转录污染修复

- [x] 根据服务器第 375 行错误定位到 root@ 提示符及其后的整份重复旧配置；删除转录内容，保留已修改的主站和所有 15 个唯一站点。移除前确认两个副本的其他站点配置完全一致。
- [x] 检查无终端提示符、无重复站点、括号平衡及差异空白检查；未修改 3060 服务或启动服务器。
- [ ] 官方 Caddy 校验工具下载再次超时，完整 caddy validate 仍需服务器执行；服务器当前 failed，校验及替换成功后使用 restart，而非 reload。

### 2026-10-30：生产 502 端口错配修复

- [x] 用户服务器输出确认 Web 监听 127.0.0.1:3000、API 监听 0.0.0.0:3001，3030 无监听；主站 Caddy 的三处 Web 上游从 3030 改为 3000，其他站点及 3060 路由不变。
- [x] Linux 文档增加示例端口与实际端口区别，差异检查通过。
- [ ] 等待服务器同步、Caddy 校验/reload 和公网回归；未替用户修改服务器或重启应用进程。

### 2026-10-30：Web / Socket.IO 来源拒绝排查

- [x] 隔离 API 复现 localhost 默认 publicOrigin 对公网 Origin 的用户名 POST / Socket.IO 拒绝；确认 HTTP 和 Socket.IO 共用配置来源，代理头不覆盖该配置。Linux 文档补充实际配置定位、修正及携带 Origin 的探测命令。
- [x] 配置读取统一规范化 publicOrigin，修复尾斜杠、域名大小写及默认端口造成 Socket.IO 与 HTTP 结果不一致；保留不同域名、端口及跨站请求拒绝。
- [x] 93 项 Vitest、3 项独立 API 来源集成测试、根/API 类型检查、模块边界、API 构建及配置部署检查通过。集成命令：`pnpm build:api && node --test scripts/tests/api-origin-smoke.mjs`；覆盖内网 HTTP / 公网 HTTPS、轮询、真实 Upgrade、缺会话拒绝及伪造转发头，使用临时配置并禁用 Redis/worker。
- [x] 用户确认线上使用仓库配置，publicOrigin 为 `http://localhost:3000`，与公网 Origin 不符；已仅将本机 `vocespace.conf.json` 的该字段改为 `https://vocespace.com`，JSON 配置检查通过。该配置未纳入 Git，不能靠 pull 同步。
- [ ] 尚未修改服务器；生产实际配置同步及真实成员/媒体回归待确认。

### 2026-11-03：Mobile 广场与共享会议界面修复

- [x] 广场从业务记录与 LiveKit 活跃房间/实际成员交集生成，过滤无媒体房间及空会议，人数不再统计历史成员；不删除持久化记录。预览只使用实际连接的主会场成员，拒绝用离线记录启动 Egress。
- [x] Mobile / Web Phone Dock 仅保留 Chat，移除可见分页器，底栏使用 flex space-between，tile focus 图标保持展开样式；成员管理入口与滑动翻页逻辑保留。
- [x] 98 项 Vitest、根/API/Mobile/UI 类型、模块边界、API 构建及部署配置检查通过；相关 Web lint 无错误（已有 Hook 警告）。浏览器静态测试页 393px/320px 窄屏检查通过。
- [ ] 未部署或重启服务；真实 Egress/手机播放与原生手势仍待回归。详情见 [本次说明](docs/mobile-meeting-fixes.md)。

### 2026-11-04：广场候选来源纠正

- [x] 按用户要求先读取 LiveKit 当前房间，再逐个读取对应 Redis Space 配置，移除 Redis 全量索引依赖；公开广场只允许 `allowGuest === 'allow'`，取消房主非公开 Space 例外。子 Room 权限及主会场预览隔离保留。
- [x] 8 项发现/预览回归测试、API 类型、模块边界、API 构建、部署配置及差异检查通过；包含历史坏记录、索引不可用及媒体服务失败场景。
- [ ] 尚未部署，真实 Egress 切片生成与手机 HLS 播放未验收；目录出现不等于预览已就绪。

### 2026-11-04：Dashboard 鉴权、SMTP 与统计排查

- [x] 管理列表显式传递凭据，未验证/过期时停止私有读取并提示验证；关闭弹窗保留验证，服务端拒绝后清理失效状态。统一凭据校验并支持浏览器存储受限时的页面内存缓存。
- [x] SMTP 等配置表单先验证并重新读取受保护配置，修复用户/发件人不回填；防止较慢的匿名响应覆盖已验证配置及状态。配置 API 对显式无效管理员凭据返回 403。
- [x] 只读确认线上公开配置的 analytics.enabled 为 false；实际 Umami 脚本配合生产适配器在隔离 VM 内可生成脱敏手动事件，未向真实统计端发送事件。本机开关已变为 true，本次未覆盖；服务器实际 JSON 仍需同步核对。
- [x] 新增 11 项回归，全量 112 项 Vitest、根/API 类型、边界、API 构建、部署配置及差异检查通过；相关 Web lint 无错误（已有警告）。详见 [交付与上线说明](docs/dashboard-auth-analytics-fixes.md)。
- [ ] 未部署或重启服务，未发送真实邮件/埋点；生产表单及统计入库待回归。Redis 历史业务统计不等同于 Umami 事件，不补报历史事件。

### 2026-11-04：纠正 Dashboard 无验证刷新与本机来源

- [x] 按用户要求取消刷新触发全局画质验证弹窗；首次加载/手动/定时刷新使用无需 hostToken 的只读投影接口，完整管理数据及写操作仍验证。混合管理参数不能绕过授权。
- [x] 本机复现同一令牌在 localhost 来源返回 ORIGIN_DENIED、127.0.0.1 来源验证成功；仅将本机 publicOrigin 从 127.0.0.1 对齐到 localhost，未改令牌。拆分来源/网络/令牌/配置读取错误文案。此项取代上一条要求普通刷新先验证的行为。
- [x] 117 项测试、根/API 类型、边界、API 构建、部署配置、差异检查及相关 lint 通过（原有警告）。本机 API 已加载新构建，Web 代理匿名刷新 200、受保护详情 403、正确令牌验证成功；浏览器点击刷新不弹窗。
- [ ] 未部署生产；服务器 publicOrigin 应保留实际公网地址，不能复制本机 localhost 配置。详情见 [Dashboard 修复说明](docs/dashboard-auth-analytics-fixes.md)。


### 2026-11-05：Platform 前端迁入与独立发布

- [x] 原 `vocespace_platform` 的前端迁入 `apps/platform`，工作区 `@vocespace/platform`，保留原 Next 14 / React 18 / Ant Design 5；修正 monorepo 服务端解析与 React 类型隔离，原目录未修改。词典归 `packages/i18n`。
- [x] 新增独立 dev/build/start/typecheck 命令及 `deployment.platform`（默认 3002）；配置仅公开 Supabase URL/publishableKey 和会议 URL。Web 登录/个人中心/AI 历史入口改为读取 Platform Origin。
- [x] 统一 API 验证账号后创建 Space/签发一次性入会 code；公开在线列表复用 LiveKit + Redis；会议待办/AI 历史同步移除旧平台 API 依赖，账号身份、并发合并及失败传播有回归覆盖。
- [x] Deploy 新增 Platform 服务卡片、项目选择及独立版本管理，CLI 支持 `-p platform` / `@vocespace/platform`；旧 Web/API 状态兼容，`all` 保持原义。Platform 激活/失败恢复/回滚不重启其他服务。
- [x] 127 项 Vitest、21 项 Ubuntu 脚本、10 项 Deploy 测试及 1 项真实生产服务启动/代理检查通过；根/API/Platform 类型、边界、Platform/API/Deploy 构建、JSON 部署与差异检查通过。Web 改动模块 lint 无错误（原有警告）；登录页浏览器检查无 hydration 错误。详见 [Platform 迁移说明](docs/platform-migration.md)。
- [ ] 未部署服务器或改生产代理；真实 Supabase OAuth/邮件回调、RLS 与业务读写待部署回归。既有本机 Web/API 未重启；新接口需要重启 API 加载本次构建。未占用运行中 Web 的构建目录进行完整生产构建。

### 2026-11-05：Platform 账号、发现及协议对齐

- [x] 登录/注册/忘记密码与 Mobile 的密码 + 邮箱六位验证码流程对齐，含注册密码锁定、60 秒重发、防重复提交、恢复会话隔离及主动同意协议；浏览器继续使用同一 Supabase 项目。
- [x] 发现页独立加载 Supabase 公开 Space 与 LiveKit/Redis 在线列表，URL 去重并保留介绍及实时人数；支持旧 JSON 字符串/原生 JSONB、超时取消、部分失败提示与重试。
- [x] 两份协议复用既有正文并共享到 i18n；首页/账号入口、Markdown 表格/锚点、terms/旧 teams 路由已补齐。
- [x] 138 项 Vitest、6 项独立 React 18 表单测试、生产启动/代理/协议路由 smoke、Platform 标准构建、相关类型/边界/API 构建/部署检查通过；浏览器真实公开目录显示 330 张卡片。详见 [本次说明](docs/platform-auth-discovery.md)。
- [x] 本机 API 已重启加载新 Platform 路由，在线目录从旧进程的 403 恢复为 200（当前无在线房间）；Web 未重启。
- [ ] 未部署服务器，真实验证码邮件/注册/恢复/OAuth、在线会议与手机真机回归待验收；Supabase 模板需展示六位 `{{ .Token }}`。

- [x] 2026-11-05 补充：按用户要求移除 Platform Google 登录的协议勾选禁用及点击拦截，保留请求期间防重复提交；邮箱登录/注册要求不变。

### 2026-11-05：服务器发布（feature/rebuild）

- [x] 本机及服务器先 fetch，服务器切换并快进到 `feature/rebuild` / `1137ff1`；备份配置、代理及 PM2/版本状态。
- [x] 开启生产 JSON 的 RDS 开关，增加 Platform 的 home.vocespace.com / 3002 配置；其余配置保持原值。
- [x] Web/API 发布到 `web-api-20261105-1137ff1`，Platform 发布到 `platform-20261105-1137ff1-fix1`；Deploy 本机 4848 由 PM2 常驻，旧 Platform 停止，Caddy 新路由和 PM2 保存通过。
- [x] 服务器隔离构建暴露 OAuth 回调预渲染读配置问题，两个账号回调改为动态；修复同步本机/服务器但尚未提交。Platform 启动 smoke、公网 HTTP/Origin/昵称/Dashboard、Socket polling/Upgrade、发现/协议/Google 按钮和 RDS 脚本检查通过。
- [ ] 用户稍后配置 deploy.vocespace.com 的 A 记录；公网 Deploy HTTPS/证书待 DNS 生效后验收。回调补丁需提交并同步后，Deploy 才能使用要求源码干净的“更新发布”。详见 [部署记录](docs/server-deployment-2026-11-05.md)。

### 2026-11-05：iOS / Android 构建图标

- [x] 从共享 SVG 的 logo 生成 iOS 1024×1024 不透明 PNG、Android adaptive 透明前景及 monochrome 图层，接入 app.json；增加 `pnpm generate:mobile-icons` 以便重新生成。
- [x] 本机 Expo prebuild（复用已有原生目录、无 clean / install）通过；iOS 原生图标像素与源 PNG 一致且无 alpha，Android 五种密度图层、背景和 66dp 安全区检查通过；边界检查、frozen lockfile 校验通过。
- [ ] 本次未编译 IPA / APK 或安装真机；桌面最终显示待新包安装后确认。配置和重建方式见 [构建说明](mobile_build.md)。

### 2026-11-05：Mobile Release 构建与配置复核

- [x] 修复旧 Mobile 公开投影覆盖本机最新配置的问题，重新导出线上 API / RDS 设置；本机优先源配置、云端回退公开投影，配置缺失不默认为 localhost。
- [x] iOS Release 模拟器 `.app.zip`、Android ARM64 / ARMv7 Release 测试 APK 均编译成功；两份产物内的 API / RDS 和公开字段白名单检查通过。
- [x] Mobile/UI 类型、边界和配置结构检查通过；iOS 签名验证、APK v2 签名、16 KB ZIP 对齐及 20 个 ARM64 原生库 LOAD 段对齐通过。详见 [本次构建记录](docs/mobile-build-2026-11-05.md)。
- [ ] iPhone IPA 未完成：本机无有效 Apple 签名，EAS 未登录，待提供开发者团队及主 App / Broadcast 签名。Android 为测试签名，非商店发布包；两端真机功能尚未验收。

### 2026-11-09：iOS 发布标识调整

- [x] 主 App Bundle ID 改为 `com.privoce.vocespace`，Broadcast 扩展为 `com.privoce.vocespace.broadcast`；插件支持独立 App Group，主 App / 扩展统一为 `group.com.privoce.vocechatclient`，移除旧生成组。
- [x] iOS prebuild 通过；主 App / 扩展的 entitlements、Info.plist、Debug / Release Bundle ID 以及 EAS 扩展签名元数据均验证一致。
- [ ] 本次未重新编译安装包或配置 Apple 后台；旧构建产物仍使用旧标识，新签名和 IPA 需重新构建。

### 2026-11-09：iOS 真机归档和开发测试 IPA

- [x] 绑定 Privoce 团队，自动取得开发签名及主 App / Broadcast 描述文件；Xcode 27.2 使用最低 iOS 15.1 参数完成真机 Release Archive。
- [x] 开发测试 IPA 导出成功，验证签名、5 台已注册设备范围、两个 Bundle ID / App Group、线上 API / RDS 和配置隔离；产物与日志见 [本次记录](docs/ios-build-2026-11-09.md)。
- [ ] App Store / TestFlight 导出因超时、会话过期及本机缺少分发私钥失败，等待新建分发证书确认或导入已有证书；本次未上传、未做真机安装与功能验收。

### 2026-11-10：iOS 分发 IPA 完成

- [x] 经用户确认，通过 Xcode 新建 Apple Distribution 证书，保留团队已有证书；用户完成本机钥匙串授权后，App Store Connect 分发 IPA 导出成功。
- [x] 最终 IPA 的主 App / Broadcast 分发签名、Store 描述文件、Bundle ID / App Group、版本号及线上 API / RDS 配置验证通过；校验值与产物见 [构建记录](docs/ios-build-2026-11-09.md)。
- [ ] 未上传 App Store Connect、未提交审核、未做真机功能验收。

### 2026-11-10：修复广播扩展上传错误 90362

- [x] 对照 Xcode 官方模板，将 RPBroadcastProcessMode 从 NSExtensionAttributes 移至 NSExtension 直接子项；主 App / 扩展构建号统一升为 2。
- [x] 新增最终 IPA ReplayKit 元数据检查，旧包失败 / 新包通过；修正版 Archive / IPA 导出与分发签名、App Group、API / RDS 检查通过。产物见 [构建记录](docs/ios-build-2026-11-09.md)。
- [ ] 未代用户再次上传；Apple 服务端校验和屏幕共享真机回归待确认。

### 2026-11-11：Platform 手机页面、会议工具和文件入口

- [x] Platform 手机宽度同步广场与底部个人中心，共用 Web Phone 的 767px 断点；浏览器验证手机/桌面边界、个人中心及注册入口。
- [x] Web Phone / Native 共用可按尺寸折叠的工具文件夹；Native 接入图片、HTTPS 网页、HyperBeam、白板与聊天入口，聊天输入行加入上传和会议文件图标。
- [x] 增加已确认入会权限下的 Native 文件/工具接口与 Platform 浏览器预览入口；类型、边界、生产构建、部署配置及回归测试通过。
- [x] 线上 test 的 HLS 列表和切片返回 200，FFmpeg 与 Apple AVPlayer 播放测试通过；确认 Egress / S3 路径一致。详见 [本次交付与证据](docs/mobile-platform-parity-2026-11-11.md)。
- [x] 已连接 iPhone 的现有 1.0.0 (2) 版本播放 test 成功，显示“正在播放”；经用户授权临时关闭自动加入，测试后已恢复并返回首页，未正式入会。原报告的持续无预览本次未复现。
- [ ] 新增 WebView 需要重建 App，工具、文件与跨端白板需真机回归；新代码尚未部署，未替换手机安装包。

### 2026-11-11：iOS 模拟器开发启动修复

- [x] 确认旧 Bundle ID 与新包争用 Expo scheme，启动链接实际打开旧包并崩溃；备份旧包及数据后移除旧模拟器安装，错误 115 消失。
- [x] 更新 Pods 并重新编译安装包含 WebView 的 Debug 模拟器包；Metro 打包成功，当前 Bundle ID 进程正常，开发链接及 Metro 按 `i` 启动通过，界面进入登录页。
- [ ] 此次只更新模拟器开发包，工具/文件/白板真机回归与手机安装包更新仍待完成。

### 2026-11-11：工具卡片尺寸与错误提示

- [x] 去掉工具卡片内部缩小容器，图标直接使用外层 tile；浏览器隔离验证两种尺寸与展开行为。
- [x] 确认线上 Native 工具请求返回 `NATIVE_ENDPOINT_REQUIRED`，需部署新 API；区分列表/操作错误，成功读取后清除列表错误，3 项回归与 Mobile/UI 类型、边界检查通过。
- [ ] 线上 API 更新和实际会议工具互通仍待完成，详见本日 Platform/Mobile 交付说明。
- [x] 按后续反馈移除工具 tile 内所有错误提示，失败保留列表并后台重试；Mobile / Web Phone 聊天输入栏及附件按钮组统一 flex 垂直居中。

### 2026-11-11：广场空态与个人应用面板

- [x] Platform 手机广场没有活跃 Space 时仅显示文字，取消空态图标；接口失败仍显示加载错误，不冒充空目录。
- [x] 提取 `MeetingAppsPanel` 供 Web Phone / Mobile 共用页签、卡片与折叠布局；修正旧 Phone 样式误隐藏团队成员行。
- [x] Mobile 自身应用接入专用读取/写入接口，支持待办增删改、完成历史、公开开关、团队进度、倒计时和计时器控制；保留其他成员只读且只显示原公开投影。
- [x] 173 项测试、Web/Mobile/UI/API/Platform 类型、边界检查和 API 构建通过；iOS JS 导出通过。隔离浏览器验证了三个页签和基本呈现。
- [ ] 新 API 未上线，实际 Web/App 数据互通、Native 键盘及系统分享菜单需设备回归；说明见 [个人应用面板](docs/mobile-widgets-2026-11-11.md)。

### 2026-11-15：Mobile 分步骤打包说明

- [x] 新增 [mobile_deploy.md](mobile_deploy.md)，说明公共配置、iOS 本地 Archive / IPA / TestFlight、Android 本地测试 APK、EAS 云构建及 Play 内部测试；补充构建号、扩展签名、产物与真机验收区别。
- [x] 为原构建说明增加入口，并修正 Mobile README 的旧环境变量配置说明。新指南 18 个 Shell 示例及内嵌 Python 语法检查通过，新增链接目标存在，差异空白检查通过。
- [ ] 本次仅更新文档，未执行新的原生构建、签名上传、服务器部署或真机测试。

### 2026-11-15：Mobile 打包技能

- [x] 整理 `skills/vs-mobile-build/SKILL.md`，提供 `-t ios` / `-t android` / `-a`，兼容 `andorid` 拼写；明确互斥参数、独立产物校验及双端部分失败报告。
- [x] 技能结构检查和 15 项参数行为验证通过；参数脚本只做校验，不执行构建。安装到本机 Codex skills 目录，仓库保留可维护源码。
- [ ] 本次未触发 iOS / Android 实际构建、上传或真机安装。

### 2026-11-15：双端打包（vs-mobile-build -a）

- [x] 共享准备完成：typecheck:mobile / typecheck:ui / check:boundaries / 177 项测试全部通过；`node scripts/config.mjs public` 投影并验证 `mobile.apiUrl = https://vocespace.com`；源码含未提交修改（见 git status），构建号 iOS 2 / Android versionCode 1 未改动。
- [x] Android 本地测试 APK 构建成功：`build/android-20261115-022311/VoceSpace-test.apk`，`com.vocespace.mobile.dev` 1.0.0 (versionCode 1)，ARM64+v7a，debug keystore 测试签名（v2 scheme），apksigner verify 与 zipalign -P 16 通过，SHA-256 记录于产物目录。
- [x] iOS 编译在 agent 环境全部通过；`CodeSign VoceSpaceBroadcast.appex` 因 `errSecInternalComponent`（钥匙串需 GUI 会话授权）失败，归档命令已交操作者在本地终端执行。
- [ ] iOS 归档 / IPA 导出 / `check-ios-broadcast.py` 校验待本地钥匙串授权后完成；两端的真机安装与设备验收未执行。

### 2026-11-16：Android 测试 APK 重打（vs-mobile-build -t android）

- [x] 按 [mobile_deploy.md](mobile_deploy.md) 更新后的规范从 `vocespace.deploy.conf.json` 导出公开配置并验证 `mobile.apiUrl = https://vocespace.com`；typecheck×2 / boundaries / 48 文件 178 用例全部通过。
- [x] 源码基于 `eae2387`（含未提交修改）；发现 gradle 增量构建将 `packageRelease` 误判 UP-TO-DATE 导致 APK 陈旧，删除 outputs 强制重新打包后用 bundle 哈希与 `Cobrowse`/`HyperBeam` 字符串双重确认包含最新代码。
- [x] 新产物 `build/android-20261116-212959/VoceSpace-test.apk`：`com.vocespace.mobile.dev` 1.0.0 (versionCode 1)，ARM64+v7a，debug keystore 测试签名（v2 scheme），apksigner verify 与 zipalign -P 16 通过，SHA-256 `b72ff797929121a92d2fe5466239014397ae6df2adbf9095eb86918e6c77c95a`。
- [ ] 未执行真机安装与设备验收；正式 AAB（Play 签名）未在本请求范围内。

### 2026-11-16：Android 测试 APK 重出（第二次，源码未变）

- [x] 确认上次构建（22:21 产物）后 Mobile/UI 源码与配置零变更，复用同源码状态的检查结果（48 文件 178 用例）；按要求以新时间戳目录重新出包：`build/android-20261116-222136/VoceSpace-test.apk`。
- [x] 校验全部通过：bundle 哈希与源一致、含 `Cobrowse`×2、apksigner v2 签名有效、zipalign -P 16 合规；SHA-256 `3b2856e591963d09b7c425132449dc741bc87e0f5689f4dc7b30eef0f000fa13`（与 21:39 产物内容等价，哈希差异来自 zip 时间戳）。
- [ ] 未执行真机安装与设备验收。

### 2026-11-15：Mobile 部署配置与 Deploy 分支选择

- [x] `.agents/skills/vs-mobile-build`、本机技能及 Expo 构建入口统一读取 `vocespace.deploy.conf.json`，无私有文件时仅回退公开投影；已验证实际 Expo 地址与秘密隔离。
- [x] 创建/更新发布加入 GitHub 分支 select，鉴权查询固定仓库，任务在锁内 fetch 指定分支、reset --hard 到对应 origin 引用后构建激活；保留回滚/删除流程。
- [x] 13 项 Deploy 测试、1 项移动配置测试、9 项 UI/JSON 回归、Deploy 构建、根/Mobile 类型及边界检查通过，包含隔离仓库真实 Git reset 行为验证。
- [ ] 本机部署配置仍有 publicOrigin / account.publicUrl 回环地址，已记录建议；未修改私有配置、未部署服务器或打手机安装包。详见 [配置检查与交付](docs/mobile-deploy-branches-2026-11-15.md)。

### 2026-11-16：Mobile 工具与聊天图片修复

- [x] 确认 RN AbortSignal.any 不可用，工具/widgets 请求改为兼容信号组合与监听清理；工具列表防止迟到响应覆盖创建结果，主动失败使用 Toast。
- [x] 聊天保留安全附件元数据，点击图片走成员短期链接并在 App 内预览；服务端正确返回图片类型/inline，权限与过期校验保留。
- [x] 后台策略补充实时屏幕发布状态检查，保留已有系统选择器保护；全量 191 项测试、根/Mobile/API 类型、边界、API 构建及部署初始化检查通过。
- [ ] Android 共享断联与接收他人屏幕共享尚未真机复现，根因/设备验收未确认；未打包或部署。见 [排查记录](docs/mobile-tools-files-2026-11-16.md)。

## Web 工作模式与 AI 屏幕分析（2026-11-18）

- [x] 修复工作弹窗样式冲突；等待共享授权、复用现有共享；禁止无共享/空截图/旧截图分析，清理补采定时器与迟到结果。见 [修复说明](docs/web-work-analysis-2026-11-18.md)。
- [x] Node 24.12.0 下 5 项采集测试、全项目类型、相关文件 lint、依赖边界和差异检查通过。
- [ ] 真实浏览器共享顺序、取消授权、停止共享、Widget 与弹窗尺寸回归；真实 AI 调用和部署尚未验证。

- [x] 2026-11-18 AI 额度错误：明确返回 `AI_QUOTA_EXHAUSTED`，Web 中英俄提示；避免模型失败后停止流程再次调用总结。9 项相关测试、全项目/API 类型检查通过。
- [ ] 阿里云百炼模型额度/仅免费额度设置待管理员处理；真实 AI 调用恢复尚未验证。

- [x] 2026-11-18 AI 配置刷新：消除路由启动快照，已有服务更新供应商客户端并保留记录；支持 `/responses` 地址及输出 token 上限。10 项相关测试、API 类型检查通过。
- [ ] 新 API 制品需由运行服务加载；火山真实模型调用及账户额度尚未验证。

## Mobile 广场卡片简化（2026-11-19）

- [x] 按用户红框删除重复大标题、介绍、在线人数/Room 数、预览状态文案及底部自动加入/上滑提示；保留名称行和加入按钮。中央占位图改用共享 VoceSpace 渐变 Logo，空列表同步使用该 Logo。
- [x] Mobile 类型检查、依赖边界及差异检查通过；本次仅调整展示，预览播放和自动加入规则保持原有行为。
- [ ] 真机卡片视觉效果待确认。

## Mobile 启动权限与“我的”页面（2026-11-19）

- [x] 启动进入前台时依次申请尚未授权的麦克风/摄像头权限，重复挂载不重复申请，不启动媒体采集；复用系统交互后台保护。
- [x] 注释隐藏一起看/教学房间类型，删除创建提示与底部说明；见 [交付说明](docs/mobile-startup-permissions-2026-11-19.md)。
- [x] Mobile 类型、依赖边界、差异检查及 12 项权限/系统交互测试通过。
- [ ] iOS/Android 真机系统授权弹窗和页面布局待确认。

## Mobile 屏幕共享权限与后台连接（2026-12-01）

- [x] 所有已确认成员可主动共享屏幕，无需主持人邀请；保留会话/成员/RTC 绑定校验，麦克风与摄像头仍按原规则授权，同步更新中英俄提示。
- [x] 共享引起的本次后台访问保留会议连接到返回前台；轨道停止/暂时消失不再直接触发普通后台退会，后台仍暂停麦克风/摄像头。见 [修复与验收说明](docs/mobile-screen-sharing-2026-12-01.md)。
- [x] 全量 61 个测试文件、236 项测试、Mobile/API/全项目类型检查、依赖边界、API 构建、部署初始化及差异检查通过。
- [ ] 新 API 部署与 Android 包重建尚未执行；单 App/整屏共享返回、远端画面和 iOS 真机仍待验证，尚不能认定所有断联原因已排除。

## Native 全员主动开启设备（2026-12-03）

- [x] 按用户最新要求移除麦克风、摄像头及屏幕共享的主持人邀请门槛，保留已确认成员和 RTC 身份校验；控制栏和中英俄说明同步更新。
- [x] 旧 API 返回 MEDIA_INVITATION_REQUIRED 时显示服务需要更新的明确提示，不再将通用设备说明当成失败原因。见 [交付说明](docs/mobile-media-access-2026-12-03.md)。
- [x] 61 个测试文件 / 238 项测试、Mobile/API/全项目类型检查、边界、API 构建、部署初始化及差异检查通过。
- [ ] App 实际连接的 API 部署/重启、新安装包与非主持人三种设备真机回归尚未完成；本地构建不代表线上授权规则已更新。

## Dashboard 日志鉴权（2026-12-03）

- [x] 按用户明确要求，心跳日志/清理记录直接读取；仅主动清空记录要求管理员凭证。服务端精确限定 GET 只读参数组合，防止混入管理动作绕过鉴权；Web 不再对读取设置管理员验证门槛。
- [ ] Web/API 制品部署和线上读取回归尚未执行；后台任务独立于浏览器运行，其线上健康状态需另查 worker 日志。见 [修复说明](docs/dashboard-log-auth-2026-12-03.md)。

- [x] 验证：62 个测试文件 / 243 项测试、全项目/API 类型、相关 Web lint、依赖边界、API 构建、部署初始化及差异检查通过。

### Dashboard 心跳日志 limit=200 修复（2026-12-03）

- [x] 修复实际 GET 处理函数将 Dashboard 默认 200 条请求按普通分页 100 上限拒绝的问题；心跳允许 1–200，其他分页上限不变。
- [x] 补齐真实鉴权 + GET 处理函数回归，模拟存储；全量 62 文件 / 251 项测试、全项目/API 类型、边界、API 构建、部署初始化及差异检查通过。
- [ ] 新 API 制品尚未部署，线上更新前可临时使用 limit=100。

## iOS TestFlight 启动崩溃（2026-12-04）

- [x] 从 1.0.1 (4) 的 iOS 27.2.1 崩溃栈定位到缺少 UIScene 生命周期；新增 CNG 插件，把窗口和 React 启动交给单 Scene，并转发 Expo 生命周期与链接事件。
- [x] IPA 校验新增 Scene 配置检查；插件 3 项回归、3 个隔离 IPA 元数据样例、Mobile 类型检查和依赖边界通过。见 [修复说明](docs/ios-testflight-scene-crash-2026-12-04.md)。
- [x] 重复 prebuild 和 iOS 27.2 模拟器 Release 原生编译通过；冷启动进入登录页及麦克风权限弹窗，切到系统设置再返回后进程保持。
- [ ] 新 TestFlight 构建需使用大于 4 的构建号；本次未签名导出或上传，iPhone 真机启动、后台返回、链接和屏幕广播待回归。

## Mobile 注册、访客设备与后台音频（2026-12-07）

- [x] 注册合并发送验证码/注册主按钮，协议弹窗确认后勾选并继续，取消不发送；保留验证、冷却和重复点击保护。
- [x] 删除启动批量权限申请；访客可开麦和观看远端视频/共享，摄像头与共享发布需登录；API 验证独立账户证明，Native 房主不再默认获摄像头/共享 source。
- [x] 后台保留房间及语音，暂停本地摄像头与远端视频，回前台恢复；后台网络断开可重入原房间，主动退出/移除不重入。Android 本地 Expo 模块提供会中音频前台服务。
- [x] iOS 通过广播首帧确认后才发布共享轨道，取消/超时/退出清理未发布轨道。见 [交付与回归说明](docs/mobile-permissions-background-2026-12-07.md)。
- [x] 65 个测试文件 / 264 项测试、Mobile/UI/API/全项目类型、依赖边界、API 构建与部署初始化通过；iOS 模拟器 Release 编译、Android 模块/应用 Release Kotlin 编译及清单合并通过。模拟器重置授权后启动未弹媒体权限。
- [ ] 尚未部署 API 或生成分发安装包；真实 iOS/Android 后台双向语音、视频恢复、重连、屏幕选择/取消及远端 tile 仍待新包回归。未签名模拟器包有安全存储限制，不能作为真实账号注册/登录验收。

## 2026-12-07 Dashboard 心跳与清理补修

- [x] 当前在线时长改用成员本次开始时间，去除按同名历史累计造成的长时在线误报。
- [x] 心跳区分 LiveKit 连接状态；清理前复查，Redis 房间/历史 CAS 原子更新，保留持久化配置，只记录实际成功的清理。
- [x] 空业务房间清理、结束未完成历史、单房间失败隔离、续租失败后恢复；补充逐房间连接状态和扫描汇总。
- [x] 67 个测试文件 / 279 项测试通过；全项目/API 类型、边界、API 构建、部署检查和 Dashboard lint 通过（已有警告）。详见 docs/dashboard-heartbeat-2026-12-07.md。
- [ ] Web/API 生产部署及线上 LiveKit 对账验收；不将本地模拟与临时 Redis 测试视为线上空房间已清理。

## 2026-12-08 心跳日志跨日不更新补充

- [x] 独立心跳调度与租约，避免预览/文件清理长时间不返回阻断心跳；LiveKit 只读查询增加 15 秒可中止超时。
- [x] 日志响应禁止缓存，Dashboard 超过 15 分钟无新日志提示并显示完整日期，刷新不假装触发清理。
- [x] 67 个文件 / 283 项测试、全项目/API 类型、边界、API 构建及部署检查通过；详见 docs/dashboard-heartbeat-2026-12-07.md 补充章节。
- [ ] 生产 worker 与更新后心跳回归，仍未部署。

## 2026-12-09 iOS 取消共享后再次点击卡住

- [x] 复现 WebRTC iOS socket 清理等待未启动线程的死锁；以 pnpm 补丁修复，保留首帧确认后发布行为。
- [x] 实际 Objective-C 依赖回归：旧实现超时，补丁后连续取消 20 次再连接/关闭通过；JS 取消后重试回归及完整 284 项测试通过，Mobile 类型、边界和 iPhoneOS arm64 语法检查通过。
- [ ] 新 IPA 构建、分发及 iOS 真机 ReplayKit 取消→重试验收；现有 1.0.1 (6) 包不含本次修复。见 docs/ios-screen-share-retry-2026-12-09.md。

## 2026-12-10 Mobile 登录与注册流程调整

- [x] 新增未登录欢迎页，按参考调整导航、卡片及胶囊按钮，保留 VoceSpace Logo 和主题；加入会议连接现有手动入会入口。
- [x] 注册拆分信息/验证码两步；登录和注册主按钮可点击，协议未勾选弹窗确认后自动勾选并继续，保留恢复密码、重发与防重复提交。
- [x] 67 个文件 / 288 项测试、Mobile/全项目类型及边界检查通过；实现说明见 docs/mobile-auth-flow-2026-12-10.md。
- [ ] 新包与真机视觉、键盘和完整登录/注册联调。Google 保留现有未接入提示，本次不含 OAuth 接入。

### 2026-12-10 登录页截图反馈

- [x] 欢迎页背景 #181819，卡片点击/上滑动画展开，动态高度最多 50%；返回箭头、独立深色胶囊入口及协议居中。
- [x] 13 项认证回归、Mobile/全项目类型及导入边界检查通过。
- [ ] 真机动画/小屏/横屏视觉回归，未打新包。

## 2026-12-14 会议交互与重置密码反馈

- [x] 欢迎页去除设置；重置密码拆分新密码/验证码两步，保留返回、失败重试和重发冷却。17 项认证回归通过，见 docs/mobile-auth-flow-2026-12-10.md。
- [x] Web/Native AVO 点击接通同房间事件；恢复 Web AVO 点击，服务端重验 Native 成员并拒绝跨房间目标。
- [x] Web Phone/Native 共享全屏根据宽高自动选择方向，右上角旋转按钮切换横竖显示；旋转不重建视频。
- [x] iOS 白板绘制锁定外层滚动/弹性与分页，结束/取消恢复。
- [x] 73 个文件 / 303 项测试、各端类型、导入边界、API 构建和定向 lint 检查通过；验证说明见 docs/meeting-interactions-2026-12-14.md。
- [ ] API/Web 配套部署、新 App 包及 iOS/Android/Safari 真机交互回归；尚未上线。

## 2026-12-16 广场、HLS 预览与 Mobile 邀请链接

- [x] 广场与预览按 LiveKit 活跃主会场成员过滤，排除子房间和系统成员。
- [x] 预览按房间复用和并发启动，合并同时回源请求，缩短 TS 直播窗口，调整 Mobile 与 Platform 缓冲、追帧及恢复策略。
- [x] Mobile 会中和个人中心复制、系统分享使用可粘贴到首页的邀请链接。
- [x] 312 项自动测试、类型检查、边界检查、Platform 定向 lint、API 构建和部署配置检查通过。详见 docs/preview-plaza-2026-12-16.md。
- [ ] 更新 API、Platform 和 Mobile 后实测冷热首帧、端到端 P95、卡顿率与恢复耗时。

## 2026-12-17 本地预览和配置编辑

- [x] HLS 可选本地共享目录，按租约读取、回收分片和过期任务，限制磁盘用量。录制沿用原存储。见[部署说明](docs/preview-plaza-2026-12-16.md)。
- [x] Dashboard 修改已有配置和 JSON 直接编辑均验证当前管理员令牌，支持密钥保留、版本冲突检查和原子保存。见[配置说明](docs/configuration.md)。
- [x] 319 个测试通过，Web/API 构建、类型、边界、部署检查和针对修改文件的 Web lint 通过。
- [ ] 线上验证 Egress 共享卷、实际首帧、停止回收、预览不再上传云端和录制独立性。

- [x] Dashboard 配置编辑 GET 空请求体修复。旧 Web 携带 JSON 类型头也可读取，保留管理员校验。已通过本地根路径 Web 代理与编译 API 读写回归，320 个测试通过，待线上发布。

- [x] 广场 HLS 合成布局、移动端缓冲与续租调整，新增停止原因日志。325 个测试通过，待 API 发布和移动端真机回归。见[预览回归](docs/preview-plaza-2026-12-16.md)。

## 2026-12-18 广场切换

- [x] 修复滑动停稳判定、旧加载阻塞、请求超时和刷新重试。本地编码名额用满时可回收无人观看的源。330 个测试通过，含临时 Redis 与模拟 Egress 的多观众切换测试。API 构建、部署检查、边界和类型检查通过。
- [ ] 发布后按[广场切换说明](docs/preview-plaza-2026-12-16.md)进行多房间真机回归和首帧计时。

## 2026-12-21 广场 HLS 预加载

- [x] 会议页首个空间静音预热 20 秒，广场按滑动方向预加载相邻空间，轻滑回弹保留播放。活动观看优先，增加首帧、切换耗时和命中统计。335 个测试通过，含临时 Redis 与模拟 Egress。类型检查、边界检查、API 构建和部署检查通过。
- [ ] 先发布 API 再更新 Mobile，按[广场预览说明](docs/preview-plaza-2026-12-16.md)在 iOS 和 Android 真机验证连续滑动、回弹、后台释放、多人观看及首帧耗时。

## 2026-12-22 广场双路编码

- [x] 调整线上 Web Egress 调度成本并部署 API。336 个测试、API 类型检查、构建和架构边界检查通过。线上双路合成画面持续出片，两个公开空间的播放列表、预加载提升和空闲回收通过。见[验证记录](docs/preview-plaza-2026-12-16.md)。
- [ ] 真机测量首帧和连续切换，观察录制并发时的资源占用。下次部署需包含本次工作区的 API 修改。

## 2026-12-22 广场卡片

- [x] 视频等比铺满，移除顶部入会错误栏，保留卡片刷新。337 个测试及 Mobile 类型检查通过。见 [HLS 调优记录](HLS调优.md)。
- [ ] 在不同屏幕比例的 iOS 和 Android 设备上复核画面裁切和回弹。

## Mobile 首页与会议入口调整

- [x] 首页直接显示广场，会议页保留个人房间并嵌入临时房间、房间名和邀请链接表单。欢迎页加入会议进入会议页，个人中心浏览空间进入首页。预览及相邻空间预加载仅在首页运行，原会议页 20 秒静音预热不再触发。本次工作区 270 个测试、Mobile 类型检查和边界检查通过。
- [ ] 真机回归首页自动加入、手动加入、会中滑动返回首页及退出确认。

## Mobile 跨 Tab 预览复用

- [x] 播放器由 App 持有。首页就绪后加载首路，访客从欢迎页直达会议时静音预热首路。离开首页暂停倒计时并释放相邻流，当前流静音保留最多 20 秒。入会、进入后台或打开认证页释放。覆盖上一节关于停止预热的说明。273 项测试及 Mobile 类型检查通过。
- [ ] iOS 和 Android 真机核对跨 Tab 返回首帧、静音、流量及正式入会音频切换。

## Mobile 国际化补漏

- [x] 会议、设备邀请、聊天、广场、设置、权限表及开发预览文案接入中英俄词典。默认访客名称按语言回退，保留已保存的昵称。自动加入提示读取实际倒计时时长。检查 221 个静态翻译键，三套词典均存在。275 个测试、Mobile 类型和架构边界检查通过。
- [ ] 真机切换语言复核邀请弹窗、俄文长按钮、权限表和聊天状态的显示。

## Mobile Google 登录

- [x] 登录与注册入口共用协议确认和 Supabase Google PKCE 流程，原生浏览器回调后复用现有账号存储、刷新与资料读取。282 个测试、类型检查、API 构建、架构检查和 iPad 模拟器 Debug 编译通过。配置中的 Supabase 已启用 Google，授权请求返回至 Google 的 302 跳转。
- [ ] 部署 API，核对 Supabase 回调白名单，使用新 iOS 和 Android 开发包完成真实账号授权、返回、恢复及退出。见 [Mobile 登录说明](apps/mobile/README.md#google-登录)。

## 会议语言回归

- [x] 手动加入与会议连接页共用退出操作翻译，更多操作和成员面板共用人数文案。283 个测试及 Mobile 类型检查通过，清缓存导出的 iOS JS 包不含旧的“人在会议中”文本。
- [ ] 在实际安装包切换语言后核对连接状态按钮和成员人数。

## 移动端状态入口与首页手动加入

- [x] 点击本人参会 Tile 的状态直达通用设置，其他成员状态保持只读。首页删除自动加入、倒计时和个人设置开关，使用居中的普通加入按钮。旧设置不再触发入会。
- [x] 284 个测试通过，Mobile 和 UI 类型检查、依赖边界检查通过。
- [ ] 真机核对状态点击区域、通用设置返回路径，以及长时间预览后手动加入。

## Web 聊天、白板和共享标记

- [x] 聊天面板挂载即定位到最新消息。白板收起工具栏保留笔迹并放行指针。共享画面移入显示标记、移出清除，不依赖发言状态。
- [x] 287 个测试通过，含聊天初始位置、收起后笔迹与指针移出回归。类型和边界检查通过。
- [ ] 双浏览器实会核对静音、发言、同时显示 AVO 与共享画面时的远端标记，以及手机浏览器聊天抽屉。

## Mobile 注册验证码

- [x] API 在发码、重发前检查 Supabase 邮箱验证配置，自动确认或配置未知时不提交注册。292 个测试、API 与全项目类型检查、依赖边界检查通过。
- [ ] 线上开启 Confirm email，核对 Confirm signup 模板包含 {{ .Token }} 和 6 位验证码配置，部署 API 后用新邮箱验收发码、验证和登录。

## Mobile 频道侧栏边界

- [x] 限制空间名宽度并裁剪侧栏溢出内容，收起时禁用内部点击和读屏焦点。Mobile 类型检查、边界检查和 13 个白板及会议工具相关测试通过。
- [ ] 使用反馈设备及原空间名，核对大字体下全屏白板左上角是否还有额外关闭图标，并验证侧栏展开后可关闭。

- [x] 频道抽屉随窗口变化，竖屏全宽、横屏最多 375 个逻辑像素。Mobile 类型检查和 3 个相关测试通过，待真机验证展开时旋转。

## Mobile 访客后台恢复

- [x] 后台和 RTC 未连接时暂停设备状态查询，恢复后重新同步。丢弃旧查询结果，暂时性失败最多重试两次，仅重试读取。保留实际设备授权失败提示。
- [x] 模拟访客后台三分钟后重连、旧请求延迟失败和退出取消重试。149 个 Mobile 测试、类型与依赖边界检查通过。
- [ ] iOS、Android 访客真机后台数分钟后回到会议，核对提示、听音与主动开麦。

### Mobile 成员操作入口

- [x] 成员列表、简版和展开聊天复用 Member actions。按身份区分同名成员，排除本人，历史消息发送者离会后仅提供举报。Mobile 和聊天组件 155 项测试、UI/Mobile 类型及依赖边界检查通过。
- [ ] iOS 和 Android 真机核对弹窗层级、关闭后返回原列表、举报及拉黑确认流程。
