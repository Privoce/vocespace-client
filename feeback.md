# VoceSpace · iOS 审核补充材料（Guideline 2.1）

仅复制下方英文正文到 App Store Connect 的审核回复和 App Review Information → Notes。两处都要填，并在 Sign-In Information 中填写有效的审核账号和密码。录屏清单和提交前核对项供内部使用。

**先补齐方括号内容。** 本稿依据当前仓库，尚未核对被拒的实际构建、线上配置和运营授权。请按送审包修订，尤其核实 Google 登录、Cobrowse、AI、地区和付费情况。密码只填在 App Store Connect，不写进仓库。

## 英文正文开始

Hello App Review Team,

Thank you for reviewing VoceSpace.

1. Physical device recording

[Recording URL or attachment filename]
Device and software — [device model], [iOS/iPadOS version], VoceSpace [version and build number].

2. Purpose and audience

VoceSpace is for friends, study groups and teams who want to talk and work together remotely. A Space combines live audio and video, chat, file sharing and a shared whiteboard. People can sketch ideas without leaving the call. Anyone can join without an employer invitation.

3. Access and walkthrough

- Tap Login and use the email and password in Sign-In Information. Accept the terms when prompted. No Google account or sample files are needed.
- Open Meetings and scroll below My rooms. Select New Space and tap Join. Complete the pre-join prompts. You can start an empty Space even when Home has no live previews. Allow microphone and camera access when testing those controls. Guests can use Join a meeting for voice participation. Sign in to publish camera video or share your screen.
- For a two-person test, use the share icon to copy the Space name. On a second device, choose Join a meeting, select Space Name, enter the same name and tap Join. Use a different display name. The creator is the owner. The second participant can join as a guest.
- Send a chat message. Tap + beside the chat field to open Whiteboard and draw, or share a test image or file. Tap screen share, confirm the iOS broadcast and stop it after testing.
- To report content, long-press the other participant’s tile, choose Report member, select a reason, describe the content or conduct, supply a contact email if needed and tap Submit report. To block, long-press the guest’s tile on the owner device, tap Block and confirm. This removes the guest and prevents re-entry with the blocked identity in that Space. Reporting is available to participants. Blocking is a Space-level control for owners and managers, not a personal global block.
- Test deletion with a separate disposable account. Choose Register, enter an accessible email and a password of at least eight characters, accept the terms and privacy policy, enter the six-digit email code and complete registration. Sign in if prompted. Leave the meeting, open Me, scroll to Delete account, enter the current password and tap Permanently delete.

4. Services and platforms

- VoceSpace API and Redis manage meeting access, room state and participant permissions.
- Supabase provides account authentication and account data. Email delivery supports verification and password recovery. Google is an optional sign-in provider.
- LiveKit and WebRTC carry real-time media. Apple ReplayKit supports screen broadcasting. LiveKit Egress and S3-compatible storage support live previews where enabled.
- Hyperbeam provides the shared browser for Cobrowse.
- [AI provider and purpose, or confirm AI is disabled.]

5. Regional availability

Features are the same across regions. Live Spaces depend on which users are online and which rooms allow visitors. External websites may have their own availability restrictions.

6. Regulated services and third-party content

VoceSpace provides general communication and collaboration tools. It does not provide regulated professional services or distribute a licensed media catalog. Participants supply the material they share and choose the websites they visit. No special industry credentials or third-party content licenses are required for the demonstrated workflow.

7. Purchases

This iOS build offers no In-App Purchases, subscriptions or paid content. No payment is required.

VoceSpace Team

## 英文正文结束

## 真机录屏清单

### 开录前

- [ ] 用最新正式系统的实体 iPhone 安装与送审版本号、构建号一致的包。另用实体 iPad 回归受支持的界面和功能。记录设备型号、系统版本、构建号。
- [ ] 准备三个独立身份。A 为录屏时新注册、最后注销的临时账号，B 为第二台设备的测试访客，C 为留给 Apple 的已验证审核账号。先确认 C 能直接登录，无需访问你的邮箱。
- [ ] 准备自制示例图片、短文档及可公开演示的网页。关闭私人通知，清理最近文件，避免录入密码、验证码、真实客户资料和无关人员。使用英文界面方便审核员对照。
- [ ] 先完整试跑一次，确认邮件送达、登录、权限弹窗返回、文件选择后仍在会中、举报送达、拉黑生效及注销成功。正式录制使用新的测试身份，避免之前的拉黑记录影响复测。

### 按顺序录制

- [ ] **从桌面启动**。先开始录屏，再从系统主屏幕点击 VoceSpace 图标，展示冷启动和欢迎页。
- [ ] **注册和登录**。用 A 展示注册、协议确认、邮箱验证码输入及成功结果。若自动登录，先退出账号，再从 Login 用邮箱密码登录，展示 Me 中的登录状态。遮挡敏感值，保留操作和结果。
- [ ] **创建和加入**。A 进入 Meetings → New Space → Join，完成入会预览，复制邀请。B 用 Space Name 加入，展示两个成员同时在线。若要展示首页预览，提前准备允许访客的活跃测试房间。
- [ ] **日常使用和用户内容**。开关麦克风、摄像头，展示双方互动。让 B 发一条可识别的测试消息。A 回复，点聊天框旁的 +，上传并查看测试文件，画一笔白板。若开放 Cobrowse，展示双方看到同一网页。
- [ ] **屏幕共享**。演示发起、系统确认、接收端看到画面和停止共享。若系统录屏与广播冲突，用另一台设备拍摄真机操作和接收效果，作为补充片段，保留从启动开始的主录屏。
- [ ] **先举报**。A 长按 B 的成员画面 → 举报用户 → 选择原因，填写联系邮箱和具体内容，注明审核演示、测试消息及时间 → 提交，停留展示成功反馈。仅使用受控测试成员。
- [ ] **再拉黑**。A 以房主身份长按 B → 拉黑 → 确认。展示 B 被移出，再用 B 原设备、原会话重进同一 Space，录下被拒结果。可补录 B 端画面。
- [ ] **付费功能（如有）**。若该包有付费内容，展示入口、价格、测试购买、解锁及适用的恢复购买流程，同步改写英文第 7 项。没有则跳过。
- [ ] **注销收尾**。A 离开会议 → 我的 → 滚到底部 → 注销账号 → 输入当前密码 → 确认永久注销。展示成功反馈和退出状态，再验证旧账号无法登录。不要注销审核账号 C。
- [ ] **交付视频**。回看确认首帧、字幕、关键点击和结果清楚。用未登录的浏览器验证链接能直接打开且审核期间有效，或上传附件并在两处英文材料中写明文件名。

## 提交前核对（内部）

- [ ] 对照被拒包检查入口。当前代码仅房主或管理员能拉黑非房主，普通成员没有个人拉黑入口。若送审包缺少举报、阻止骚扰或注销能力，先补齐并重新测试，不要把计划中的功能写成已上线。
- [ ] 核对 Google 登录和仅通过 Google 注册的账号能否完成注销。当前注销弹窗要求输入密码，不能仅凭邮箱账号的成功录像认定其他登录方式也可注销。
- [ ] 核对实际启用的服务，删除未上线项目，补充实际 AI 服务商、用途及入口。按运营情况确认地区差异、第三方素材授权和付费项目。如涉及授权，附证明文件名、适用范围及审核访问方式。
- [ ] 如有不同账号类型，在 Notes 分别提供有效测试凭据及角色说明。核实审核账号、服务器、媒体连接和演示资源在审核期间持续可用。
- [ ] 商店截图展示实际会中操作。若有内购，核对商品已随版本提交。确认面向公众发行的描述与实际用户范围一致。
- [ ] 删除所有占位提示，将填好的英文正文同时放入审核回复和 Notes。录屏链接、版本、账号信息与实际提交保持一致。
