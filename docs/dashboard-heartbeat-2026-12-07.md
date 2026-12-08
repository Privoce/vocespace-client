# Dashboard 心跳与房间清理修复（2026-12-07）

## 已确认的问题

- 当前用户列表将按昵称累计的历史参会时长显示成“在线时长”。同名用户、重复参会和未结束的历史记录都会叠加；截图中的 97 小时不能据此认定为本次连续在线。
- 旧心跳仅比较 Redis / LiveKit 的 identity，不区分 LiveKit DISCONNECTED。两侧 ID 相同时，即使连接已经断开，也会显示“状态正常”。
- LiveKit 中仍存在的空房间没有独立清理路径；非持久化幽灵房间删除时传入当前时间作为房间开始时间，可能无法关闭原有历史记录。
- 旧门面删除方法返回 false / success:false 时，心跳仍记录清理成功；单房间 RPC 失败会中止剩余房间扫描。
- worker 续租失败把全局 stopped 设为 true，后续不会再恢复；原心跳排在预览任务后，预览失败也会阻断当轮心跳。

日志末尾总是同一个房间，可以由稳定的遍历顺序解释，本身不能证明扫描卡住。本次未使用线上会话或连接生产 Redis / LiveKit，无法确认截图中具体 identity 的实时连接状态。

## 实现

- 纯决策位于 `packages/server-core/src/space-heartbeat.ts`；LiveKit / Redis 适配位于 `services/api/lib/server/space-heartbeat.ts` 和 `heartbeat-storage.ts`。原 handler 保留兼容导出，只有 API worker 调度任务。
- 识别连接状态：保留 JOINING / JOINED / ACTIVE，清理确认缺失或 DISCONNECTED 的旧成员；新业务成员有 60 秒入会宽限。不会按在线时长、是否发布轨道或 Socket 是否在线来踢出真实 RTC 成员。
- 清理前再次读取 LiveKit；查询失败不解释为空。更新采用 Redis Lua 比较房间和历史原始快照，并原子更新；并发加入、设置修改、历史变更均使本轮写入取消，下轮重试。
- 持久化空间保留配置；已认证离线成员保留为 offline，访客移除。已经离线且保留的成员不重复产生清理记录。非持久化空业务房间即使仍在 LiveKit 列表也可以清理；不强制调用 LiveKit deleteRoom。
- 清理同步移除子房间成员、结束未完成的使用记录、失效 preview epoch；非持久化房间删除时移除列表索引和 chat。只统计成功保存的清理。历史结束时间为发现离线的时间，不能还原过去真实离线时刻。
- 保留原 Redis keys：`space:<name>`、`space:list:`、`space:date:records:<name>`、`chat:<name>`、`v1:preview:epoch:<name>`；没有增加第二份在线状态存储。心跳和清理日志仍使用原 keys 与保留数量。后台对账不删除本地 uploads 目录，避免同名房间重建时异步目录删除误伤新上传文件；文件保留策略不以 RTC 快照判断。
- 非标准/隐藏/录制参与者不发送 Web re-init；Native identity 不发送其无法处理的 Web re-init。每房间日志包含 LiveKit 连接状态，汇总包含检查数、失败数、并发变化数、实际清理数。
- worker 租约失效只取消当轮，后续重新竞争租约；退出进程才永久 stopped。维护任务先于预览执行，保持启动后执行、约每 5 分钟维护的节奏。
- Dashboard DTO 新增可选 joinedAt，使用当前业务成员 startAt，不再使用同名历史累计。离线或缺少有效开始时间显示“—”；历史统计仍在原历史区域，不擅自重写过去已结束记录。

## 验证和上线范围

- `pnpm test`：67 个文件、279 项通过。新增隔离 Unix socket 临时 Redis 测试，未连接用户 Redis。
- 覆盖 DISCONNECTED 残留、空业务房间、持久化配置、离线幂等、RPC 失败隔离、重连复查、CAS 并发冲突、入会宽限、系统参与者、在线标记恢复、租约恢复和时长投影。
- 全项目 / API TypeScript、导入边界、API 构建、部署检查、`git diff --check` 通过。
- Dashboard 目录 lint 无错误；已有 License 组件 Hook / img 警告未在本次扩展处理。
- 未部署生产、未执行生产数据清理、未进行浏览器生产页面验收或完整 Web 生产构建。

更新时需要同时部署 Web 和 API。API 启动后观察一轮心跳：汇总应显示检查数与失败数，残留成员应出现清理记录。若用户确认已离开而日志仍显示 ACTIVE，说明该 identity 仍由 LiveKit 报告为活跃，需要进一步核对实际 LiveKit 实例、客户端连接及服务端 RTC 日志；本次不凭旧累计时长强制删除它们。

## 2026-12-08：用户确认跨日仍是同一批旧日志

用户补充最后日志的时间也停在 23:03:11，跨日刷新不变。这与“每轮扫描末尾房间顺序相同”不同：页面未取得新的心跳结果，不能用旧日志内三个相同 identity 判断当前 RTC 状态。线上仍未更新本次代码。

进一步加固：

- 心跳使用原 `v1:worker:lease` 独立定时循环，预览/封禁/文件任务使用 `v1:worker:auxiliary:lease`；辅助任务即使一直不返回，也不再占住心跳的 busy 标志。单 API 部署约束不变，升级需停止旧 API 进程，不能同时运行新旧 worker。
- Redis 客户端获取移到 try/finally，初始化失败也会复位 busy。租约释放失败仍允许下一轮重试；显式停机终止两个循环。
- 本地安装的 LiveKit SDK 请求实现没有超时选项。心跳读请求保留 SDK 的签名与协议解析，使用带 AbortController 的 fetch，15 秒内无法完成（包括读取响应正文）即中止，失败不转换为空房间。
- 日志与清理记录响应标记 Cache-Control: no-store；Dashboard 超过 15 分钟没有新日志会提示检查 API worker，并显示最后记录的完整日期与时间。点击刷新只读取日志，不触发后台清理，也不需要 hostToken。
- 新测试覆盖长期不返回的预览/文件任务不阻断下一轮心跳、LiveKit 请求超时中止、刷新旧日志不消除告警。完整测试更新为 67 个文件 / 283 项通过；全项目/API 类型、边界、API 构建与部署检查通过，Dashboard lint 只有原有警告。

尚未连接生产环境定位 workerEnabled、进程/租约或真实网络状态，也未上线；上述是代码中已确认的故障路径与本地修复，不代表已确定生产停跑的唯一原因。
