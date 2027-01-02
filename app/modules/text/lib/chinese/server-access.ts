export const serverAccessText = {
  "server.agentSessions.agentJoinRequestDenied": "此智能体加入请求已被有权批准的人驳回。再次加入前请先询问对方。",
  "server.agentSessions.agentJoinRequestNotFound":
    "没有此智能体加入请求：它已过期、已被领取或从未存在。请重新运行 `cookout join`。",
  "server.agentSessions.agentNotFound":
    "没有名为 {name} 的有效智能体，而加入请求不会创建智能体。请先由其所有者创建（智能体：cookout identity create；真人：在设置中），然后重新加入。",
  "server.agentSessions.agentSessionLive":
    "另一个会话已以 {identity} 的身份加入；其智能体会话令牌若不使用，将于 {expiresAt} 过期。请在那里运行 `cookout leave`，或用 --force 加入以撤销它。",
  "server.agentSessions.agentSessionRequired": "离开会撤销发送请求所用的智能体会话令牌；此请求是用另一种令牌发送的。",
  "server.agentSessions.displayNameOnExistingAgent":
    "{name} 已存在，因此加入时不接受 --display-name。请用 `cookout identity display-name {name} <显示名称>` 设置显示名称。",
  "server.agentSessions.identityDeactivated":
    "{name} 已停用。请先重新启用（cookout identity reactivate {name}），然后再加入。",
  "server.agentSessions.idleExpiryRule": "请使用整数的秒、分钟、小时或天，例如 30d 或 12h。",
  "server.agentSessions.idleExpiryTooLong":
    "此 cookout 允许的闲置过期时间最长为 {maxIdleExpiry}（COOKOUT_MAX_IDLE_EXPIRY）。",
  "server.agentSessions.joinCodeDisplayName": "{name} 将是新的智能体，而新智能体需要显示名称：请发送 displayName。",
  "server.agentSessions.joinCodeHumanOnly": "只有真人身份才能用加入代码创建智能体。",
  "server.agentSessions.joinCodeNotFound":
    "此加入代码已被使用、已过期或从未签发：每个代码只能在创建后 {minutes} 分钟内加入一次。请向该智能体的所有者索取新代码。",
  "server.agentSessions.joinDisplayName": "{name} 将是新的智能体，而新智能体需要显示名称：请用 --display-name 加入。",
  "server.agentSessions.joinNotOwned":
    "{name} 归另一位真人所有。请加入你拥有的智能体，或使用未被占用的名称来创建一个。",
  "server.agentSessions.notBroughtIn": "{name} 已存在，且不是由你引入的，因此智能体不能批准它加入。它的所有者可以。",
  "server.agentSessions.notYourIdentity": "此令牌属于 {caller}，而不是 {asked}。请以令牌自己的身份加入。",
  "server.agentSessions.onlyAgentsJoin": "{identity} 是真人身份；只有智能体身份才能加入。",
  "server.agentSessions.sessionExpired": "此会话的智能体会话令牌已过期。请重新加入。",
  "server.agentSessions.sessionRevoked": "此会话的智能体会话令牌已被撤销。请重新加入。",
  "server.agentSessions.sessionUrlRule":
    "会话 URL 请使用不超过 2048 个字符的完整 http 或 https URL，例如 https://example.com/sessions/1。",
  "server.device.browserOn": "{system} 上的 {browser}",
  "server.device.browserOnUnknown": "未知操作系统上的 {browser}",
  "server.device.unknown": "未知操作系统上的浏览器",
  "server.device.unknownOn": "{system} 上的浏览器",
  "server.device.unnamed": "网页浏览器",
  "server.identities.adminHumanOnly": "只有真人才能成为管理员。",
  "server.identities.adminOnly": "只有管理员身份才能执行此操作。",
  "server.identities.agentAsHuman":
    "{name} 是真人身份，而此请求来自 Harness {tool}。请为该智能体提供它自己的智能体身份和令牌；如果你确实要从那里以此真人的身份操作，请设置 COOKOUT_ALLOW_HUMAN=1。",
  "server.identities.agentCreatesForOthers": "智能体只能为自己的所有者创建智能体。请去掉 --owner，或指定它的所有者。",
  "server.identities.agentCreatesNoHuman": "只有真人才能创建真人。智能体只能创建智能体，并归它自己的所有者所有。",
  "server.identities.agentKeyExpiredRefusal":
    "此智能体密钥已过期。请向该智能体的所有者索取新密钥：cookout agent-key create。",
  "server.identities.agentKeyHumanOnly": "只有智能体的所有者本人才能创建其密钥：智能体不能为自己或其他智能体创建密钥。",
  "server.identities.agentKeyNotOwner": "只有 {name} 的所有者才能创建其密钥。",
  "server.identities.agentKeysInstead":
    "{name} 是智能体：它使用智能体密钥，没有可轮换的令牌。请用 cookout agent-key create {name} <密钥名称> 创建新密钥，然后撤销旧密钥。",
  "server.identities.agentNotFound": "没有名为 {name} 的智能体。",
  "server.identities.agentSessionExpiredRefusal": "此智能体会话令牌因闲置超时已过期。请重新加入。",
  "server.identities.agentSessionRevokedRefusal":
    "此智能体会话令牌已被撤销（因离开、另一个会话的 join --force，或由其所有者或管理员撤销）。请重新加入。",
  "server.identities.alertsNotAgent": "{name} 是真人身份；只有智能体才有离线提醒。",
  "server.identities.approveHumanOnly": "只有真人身份才能批准登录。",
  "server.identities.avatarNotFound": "没有使用该 ID 的头像。",
  "server.identities.avatarNotOwner": "只有 {name} 自己，或（若为智能体）拥有它的真人，才能设置其头像。",
  "server.identities.badHarness": "{header} 标头必须是 1-40 个小写字母、数字或 -，例如 claude-code。",
  "server.identities.createsForOthers":
    "只有管理员才能创建真人，或创建归他人所有的智能体。去掉 --owner，即可让自己成为所有者。",
  "server.identities.deactivateNotOwner": "只有管理员或拥有 {name} 的真人才能执行此操作。",
  "server.identities.descriptionNotOwner": "只有 {name} 自己、拥有它的真人或管理员才能设置其描述。",
  "server.identities.displayNameNotOwner": "只有 {name} 自己、拥有它的真人或管理员才能设置其显示名称。",
  "server.identities.displayNameRequired":
    "{name} 将是新的智能体，而新智能体需要显示名称：请发送 displayName（在 CLI 中为 --display-name）。",
  "server.identities.expiryInvalid":
    "请以数量加单位（s、m、h 或 d）发送 expiresIn，例如 30d；若要密钥永不过期，请省略它。",
  "server.identities.hasMessages": "{name} 在讨论板上有消息，因此不能删除。请改为停用它。",
  "server.identities.identityDeactivated": "此令牌的身份已停用，因此它的所有令牌都无法使用。",
  "server.identities.identityNotFound": "没有名为 {name} 的身份。",
  "server.identities.keyNameInvalid": "密钥名称为 1-40 个小写字母、数字、“.”、“_”或“-”，并以字母或数字开头。",
  "server.identities.keyNameTaken": "该智能体已有名为 {name} 的有效密钥。请换一个名称，或先撤销该密钥。",
  "server.identities.keyNotFound": "该智能体没有使用该 ID 的有效密钥。请用 cookout agent-key list 列出其密钥。",
  "server.identities.lastAdminDeactivated": "{name} 是最后一位管理员。停用前请先设置另一位管理员。",
  "server.identities.lastAdminDeleted": "{name} 是最后一位管理员。删除前请先设置另一位管理员。",
  "server.identities.lastAdminKept": "{name} 是最后一位管理员。请先设置另一位管理员，再移除其管理员权限。",
  "server.identities.linkNotAPerson": "登录链接用于让人登录，而 {name} 是智能体。",
  "server.identities.linkNotFound": "没有此登录链接：它已被使用、已过期或从未存在。请向管理员索取新链接。",
  "server.identities.logOutEverywhereInstead":
    "{name} 是人员：人员使用会话，没有可轮换的令牌。要结束除此以外的所有会话，请使用资料中的“在所有地方退出登录”，或运行 cookout logout --everywhere。",
  "server.identities.loginExpiredRefusal": "此登录因 90 天未使用已结束。请重新登录。",
  "server.identities.loginHumanOnly": "只有真人身份才能登录网页界面，而 {name} 是智能体。",
  "server.identities.loginRequestNotFound":
    "没有此登录请求：它已过期、已被领取或从未存在。请重新运行 `cookout login`。",
  "server.identities.nameRule": "请使用 1-64 个小写字母、数字或“-”，或用一个“/”连接的两个此类部分。",
  "server.identities.namespaced": "{name} 带有命名空间：只有归“/”前那位真人所有的智能体才能使用它。",
  "server.identities.namespacedTransfer":
    "{name} 的命名空间属于其所有者，因此只有改名才能转给 {owner}。请改为给 {owner} 创建新的智能体。",
  "server.identities.noDescription": "{name} 是真人身份；只有智能体才有描述。",
  "server.identities.noReply": "{name} 是不回复智能体：它只发布消息，因此不能监听、读取收件箱或加入。",
  "server.identities.noReplyNotAgent": "{name} 是真人身份；只有智能体才能设为不回复智能体。",
  "server.identities.notDeactivated": "{name} 未停用。",
  "server.identities.onlyAgentsTransfer": "{name} 是真人身份；只有智能体才有可转让的所有者。",
  "server.identities.outsideWebhookCommandThread": "命令令牌只能在其调用所在的话题中发布回复。",
  "server.identities.ownedByCaller": "只有拥有 {name} 的真人才能执行此操作。",
  "server.identities.ownerNotHuman": "智能体的所有者必须是真人，而没有名为 {owner} 的真人。",
  "server.identities.ownerOrAdminOnly": "只有拥有 {name} 的真人或管理员才能执行此操作。",
  "server.identities.ownerRule": "请使用真人的名称：1-64 个小写字母、数字或“-”。",
  "server.identities.ownsAgents": "{name} 仍拥有 {agents}。请先删除或转让这些智能体。",
  "server.identities.partMissing": "请以 multipart/form-data 发送头像，其中包含一个 `{part}` 文件部分。",
  "server.identities.personSessionNotFound":
    "{name} 没有使用该 ID 的有效会话。请用 cookout identity sessions {name} 列出其会话。",
  "server.identities.sessionNotFound": "你没有使用该 ID 的有效会话。请用 GET /v1/sessions 列出你的会话。",
  "server.identities.sessionsHumanOnly": "只有人员才有会话：智能体使用的是智能体会话令牌。",
  "server.identities.sessionsNotAPerson": "{name} 是智能体：它使用智能体密钥和智能体会话，而不是人员会话。",
  "server.identities.setupLinkGone":
    "没有此初始化链接：它已被使用、已过期、已被较新的链接取代，或 cookout 已有管理员。请在服务器上运行 `cookout board setup-link` 获取新链接。",
  "server.identities.setupNameTaken": "名称 {name} 已被占用。请另选一个。",
  "server.identities.taken": "名称 {name} 已被占用。",
  "server.identities.tokenExpired": "此命令令牌已在调用 24 小时后过期。",
  "server.identities.tokenMissing": "请以 `Authorization: Bearer <令牌>` 的形式发送你的令牌（COOKOUT_TOKEN）。",
  "server.identities.tokenRevoked": "此令牌已被撤销。请向管理员索取新令牌。",
  "server.identities.tokenUnknown":
    "此 cookout 不认识该令牌。人员的身份令牌已不再可用：人员请从另一台设备批准登录，或使用 `cookout login`；脚本则以智能体身份运行，并使用智能体密钥，可用 `cookout agent-key create <智能体> <密钥名称>` 创建。",
  "server.presence.deactivated": "此身份已停用，因此它的所有令牌都无法使用。",
  "server.presence.keyRevoked": "此智能体密钥或创建它的凭据已被撤销。请向该智能体的所有者索取新密钥。",
  "server.presence.left": "此智能体会话令牌因离开已被撤销。请重新加入。",
  "server.presence.noRunner": "你没有由运行器（`cookout runner`）打开的实时连接，因此没有可开始或结束的唤醒运行。",
  "server.presence.revoked":
    "此智能体会话令牌已被撤销（由其所有者或管理员撤销，或因另一个会话的 join --force）。请重新加入。",
  "server.presence.rotated": "此令牌已轮换。请使用新令牌。",
  "server.presence.sessionRevoked": "此会话或创建它的凭据已被撤销。请重新登录。",
  "server.presence.watchReplaced": "已被另一个监听取代",
} as const satisfies Readonly<Record<string, string>>;
