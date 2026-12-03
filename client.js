window.__ModuleLoader__.load({
  id: 'dsh-ssh-remote',
  factory: function (require) {
    var React = require('react')
    var h = React.createElement

    var NS = 'dsh-ssh-remote'
    var SECTION_ID = 'ssh-remote'
    var RPC_CHANNEL = '/api'
    var RPC_PREFIX = 'dsh-ssh-remote'

    var DICT = {
      zh: {
        sectionLabel: '远程连接',
        title: '远程连接',
        subtitle: '在这里保存多台 SSH 服务器。只有你在会话里明确指定某台服务器后，我才会操作它。',
        add: '添加连接',
        refresh: '刷新',
        emptyTitle: '还没有远程连接',
        emptyHint: '点击「添加连接」保存第一台服务器。',
        hintTitle: '会话中如何选择服务器',
        hintBody: '发送 /ssh <名称> 选择服务器；发送 /ssh off 取消选择。也可以直接说“连接 <名称>”。',
        connectionsCount: '共 {count} 台',
        connectionLimit: '最多保存 50 台连接。',
        statusLabel: '状态',
        hostLabel: '地址',
        authLabel: '认证',
        lastError: '错误',
        unknownError: '请求失败',
        loadFailed: '加载失败',
        loading: '加载中…',
        idle: '未连接',
        connected: '已连接',
        connecting: '连接中',
        reconnecting: '重连中',
        disconnected: '已断开',
        error: '连接失败',
        connect: '连接',
        disconnect: '断开',
        test: '测试',
        testing: '测试中…',
        rename: '重命名',
        edit: '编辑',
        delete: '删除',
        save: '保存',
        saving: '保存中…',
        saveConnect: '保存并连接',
        savingConnect: '保存并连接中…',
        savedConnecting: '已保存，正在连接…',
        savedConnected: '已保存并连接成功',
        savedConnectFailed: '已保存，但连接失败',
        systemLabel: '系统',
        kernelLabel: '内核',
        archLabel: '架构',
        hostnameLabel: '主机名',
        testOkForm: '连接成功，耗时 {ms} ms（未保存）',
        cancel: '取消',
        confirm: '删除',
        confirmDelete: '确定删除「{name}」？保存的密码也会一并删除。',
        name: '名称',
        namePlaceholder: '例如：生产服务器',
        host: '主机',
        hostPlaceholder: '例如：192.168.1.10 或 example.com',
        port: '端口',
        username: '用户名',
        authType: '认证方式',
        authPassword: '密码',
        authKey: '私钥',
        password: '密码',
        passwordPlaceholder: '登录密码',
        passwordKeep: '留空保持不变',
        privateKeyPath: '私钥文件路径',
        privateKeyPathPlaceholder: '例如：C:\\Users\\me\\.ssh\\id_ed25519',
        privateKeyContent: '私钥内容',
        privateKeyContentPlaceholder: '可选：直接粘贴私钥；留空则使用上面的文件路径',
        passphrase: '私钥密码短语',
        passphrasePlaceholder: '没有可留空',
        secretSaved: '已保存密钥，留空保持不变',
        authHint: '密码和私钥只保存在本机凭据库中，不会显示在页面上。',
        required: '必填',
        addTitle: '添加 SSH 连接',
        editTitle: '编辑 SSH 连接',
        nameRequired: '请填写名称',
        hostRequired: '请填写主机',
        portInvalid: '端口需在 1–65535 之间',
        usernameRequired: '请填写用户名',
        passwordRequired: '请填写密码',
        keyRequired: '请填写私钥文件路径或粘贴私钥内容',
        saved: '已保存',
        deleted: '已删除',
        testOk: '连接成功，耗时 {ms} ms',
        renameHint: '输入新名称后按回车保存',
        noServerTitle: '尚未选择服务器',
        noServerBody: '当前还没有授权任何服务器。先在会话里明确指定要操作哪一台。',
        authorized: '当前会话可用',
        actions: '操作',
      },
      en: {
        sectionLabel: 'Remote Connections',
        title: 'Remote Connections',
        subtitle: 'Save SSH servers here. I only operate one after you explicitly name it in the conversation.',
        add: 'Add connection',
        refresh: 'Refresh',
        emptyTitle: 'No remote connections yet',
        emptyHint: 'Click “Add connection” to save your first server.',
        hintTitle: 'How to select a server',
        hintBody: 'Send /ssh <name> to select a server, or /ssh off to clear it. You can also say “connect to <name>”.',
        connectionsCount: '{count} saved',
        connectionLimit: 'Up to 50 connections.',
        statusLabel: 'Status',
        hostLabel: 'Address',
        authLabel: 'Auth',
        lastError: 'Error',
        unknownError: 'Request failed',
        loadFailed: 'Failed to load',
        loading: 'Loading…',
        idle: 'Not connected',
        connected: 'Connected',
        connecting: 'Connecting',
        reconnecting: 'Reconnecting',
        disconnected: 'Disconnected',
        error: 'Connection failed',
        connect: 'Connect',
        disconnect: 'Disconnect',
        test: 'Test',
        testing: 'Testing…',
        rename: 'Rename',
        edit: 'Edit',
        delete: 'Delete',
        save: 'Save',
        saving: 'Saving…',
        saveConnect: 'Save & connect',
        savingConnect: 'Saving & connecting…',
        savedConnecting: 'Saved, connecting…',
        savedConnected: 'Saved and connected',
        savedConnectFailed: 'Saved, but connection failed',
        systemLabel: 'System',
        kernelLabel: 'Kernel',
        archLabel: 'Arch',
        hostnameLabel: 'Hostname',
        testOkForm: 'Connected in {ms} ms (not saved)',
        cancel: 'Cancel',
        confirm: 'Delete',
        confirmDelete: 'Delete “{name}”? The saved password will be removed too.',
        name: 'Name',
        namePlaceholder: 'e.g. Production',
        host: 'Host',
        hostPlaceholder: 'e.g. 192.168.1.10 or example.com',
        port: 'Port',
        username: 'Username',
        authType: 'Authentication',
        authPassword: 'Password',
        authKey: 'Private key',
        password: 'Password',
        passwordPlaceholder: 'Login password',
        passwordKeep: 'Leave blank to keep current',
        privateKeyPath: 'Private key file',
        privateKeyPathPlaceholder: 'e.g. C:\\Users\\me\\.ssh\\id_ed25519',
        privateKeyContent: 'Private key content',
        privateKeyContentPlaceholder: 'Optional: paste the key; leave blank to use the file above',
        passphrase: 'Key passphrase',
        passphrasePlaceholder: 'Leave blank if none',
        secretSaved: 'A secret is saved; leave blank to keep it',
        authHint: 'Passwords and keys are stored only in the local credential store and are never shown on this page.',
        required: 'Required',
        addTitle: 'Add SSH connection',
        editTitle: 'Edit SSH connection',
        nameRequired: 'Name is required',
        hostRequired: 'Host is required',
        portInvalid: 'Port must be between 1 and 65535',
        usernameRequired: 'Username is required',
        passwordRequired: 'Password is required',
        keyRequired: 'Provide a private key file or paste a key',
        saved: 'Saved',
        deleted: 'Deleted',
        testOk: 'Connected in {ms} ms',
        renameHint: 'Press Enter to save the new name',
        noServerTitle: 'No server selected',
        noServerBody: 'No server is authorized yet. Explicitly name one in the conversation first.',
        authorized: 'Available in this session',
        actions: 'Actions',
      },
    }

    var CSS = [
      '.sshset-page{display:flex;flex-direction:column;gap:18px;max-width:780px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.55}',
      '.sshset-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}',
      '.sshset-head__text{display:flex;flex-direction:column;gap:6px;min-width:0}',
      '.sshset-title{margin:0;font-size:16px;font-weight:600;letter-spacing:.01em}',
      '.sshset-subtitle{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;max-width:60ch}',
      '.sshset-head__actions{display:flex;align-items:center;gap:8px;flex:none}',
      '.sshset-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:30px;padding:0 12px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s,color .15s}',
      '.sshset-btn:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,var(--dsw-alias-border-l1))}',
      '.sshset-btn:focus-visible{outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,transparent);outline-offset:1px}',
      '.sshset-btn[disabled]{opacity:.55;cursor:default}',
      '.sshset-btn--primary{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 42%,var(--dsw-alias-border-l1));font-weight:600}',
      '.sshset-btn--danger{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 38%,var(--dsw-alias-border-l1))}',
      '.sshset-btn--danger:hover{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent);border-color:var(--dsw-alias-state-error-primary)}',
      '.sshset-btn--ghost{border-color:transparent;padding:0 8px;color:var(--dsw-alias-label-secondary)}',
      '.sshset-btn--sm{height:26px;padding:0 9px;font-size:12px}',
      '.sshset-hint{display:flex;flex-direction:column;gap:3px;padding:11px 13px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1)}',
      '.sshset-hint__title{font-size:12px;font-weight:600}',
      '.sshset-hint__body{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px}',
      '.sshset-list{display:flex;flex-direction:column;gap:10px}',
      '.sshset-list__meta{display:flex;align-items:center;justify-content:space-between;gap:12px;color:var(--dsw-alias-label-tertiary);font-size:11px}',
      '.sshset-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:30px 20px;border:1px dashed var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);text-align:center}',
      '.sshset-empty__title{font-size:13px;font-weight:600}',
      '.sshset-empty__hint{color:var(--dsw-alias-label-secondary);font-size:12px}',
      '.sshset-card{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:13px 15px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}',
      '.sshset-card__main{display:flex;flex-direction:column;gap:7px;min-width:0;flex:1}',
      '.sshset-card__top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.sshset-dot{width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-state-idle-primary);flex:none}',
      '.sshset-dot[data-state=connected]{background:var(--dsw-alias-state-success-primary)}',
      '.sshset-dot[data-state=connecting],.sshset-dot[data-state=reconnecting]{background:var(--dsw-alias-state-warn-primary);animation:sshset-pulse 1.3s ease-in-out infinite}',
      '.sshset-dot[data-state=error]{background:var(--dsw-alias-state-error-primary)}',
      '.sshset-card__name{font-size:13px;font-weight:600;overflow-wrap:anywhere}',
      '.sshset-name-input{font:inherit;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-brand-primary);border-radius:6px;padding:2px 6px;min-width:180px}',
      '.sshset-badge{display:inline-flex;align-items:center;height:19px;padding:0 7px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:10px;letter-spacing:.02em;white-space:nowrap}',
      '.sshset-badge--ok{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,var(--dsw-alias-border-l1))}',
      '.sshset-badge--warn{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,var(--dsw-alias-border-l1))}',
      '.sshset-badge--error{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,var(--dsw-alias-border-l1))}',
      '.sshset-meta{display:flex;align-items:center;gap:12px;flex-wrap:wrap;color:var(--dsw-alias-label-secondary);font-size:11px;font-variant-numeric:tabular-nums}',
      '.sshset-meta span{display:inline-flex;align-items:center;gap:4px;min-width:0;overflow-wrap:anywhere}',
      '.sshset-meta__label{color:var(--dsw-alias-label-tertiary)}',
      '.sshset-system{display:flex;align-items:center;gap:12px;flex-wrap:wrap;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.5}',
      '.sshset-system span{display:inline-flex;align-items:center;gap:4px;min-width:0;overflow-wrap:anywhere}',
      '.sshset-system .sshset-meta__label{color:var(--dsw-alias-label-tertiary)}',
      '.sshset-error{margin:0;color:var(--dsw-alias-state-error-primary);font-size:11px;overflow-wrap:anywhere}',
      '.sshset-rename-hint{color:var(--dsw-alias-label-tertiary);font-size:11px}',
      '.sshset-card__actions{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;flex:none;max-width:300px}',
      '.sshset-confirm{display:flex;flex-direction:column;align-items:flex-end;gap:6px;max-width:280px}',
      '.sshset-confirm__text{font-size:11px;color:var(--dsw-alias-label-secondary);text-align:right}',
      '.sshset-form{display:flex;flex-direction:column;gap:14px;padding:16px 17px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}',
      '.sshset-form__head{display:flex;align-items:center;justify-content:space-between;gap:12px}',
      '.sshset-form__title{font-size:13px;font-weight:600}',
      '.sshset-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px}',
      '.sshset-field{display:flex;flex-direction:column;gap:5px;min-width:0}',
      '.sshset-field--wide{grid-column:1/-1}',
      '.sshset-field--port{max-width:150px}',
      '.sshset-label{display:flex;align-items:center;gap:4px;color:var(--dsw-alias-label-secondary);font-size:11px}',
      '.sshset-label__req{color:var(--dsw-alias-state-error-primary);font-style:normal}',
      '.sshset-input,.sshset-select,.sshset-textarea{font:inherit;font-size:12px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:6px 8px;min-width:0;width:100%;box-sizing:border-box}',
      '.sshset-input:focus,.sshset-select:focus,.sshset-textarea:focus{outline:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,transparent);outline-offset:1px;border-color:var(--dsw-alias-brand-primary)}',
      '.sshset-textarea{min-height:88px;resize:vertical;font-family:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;font-size:11px;line-height:1.45}',
      '.sshset-form__note{grid-column:1/-1;margin:0;color:var(--dsw-alias-label-tertiary);font-size:11px}',
      '.sshset-form__foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding-top:2px}',
      '.sshset-notice{display:flex;align-items:flex-start;gap:7px;padding:8px 11px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);font-size:12px}',
      '.sshset-notice[data-kind=ok]{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 8%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 26%,var(--dsw-alias-border-l1))}',
      '.sshset-notice[data-kind=error]{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 26%,var(--dsw-alias-border-l1))}',
      '.sshset-loading{color:var(--dsw-alias-label-tertiary);font-size:12px;padding:20px 0}',
      '.sshset-icon{display:block;color:currentColor;opacity:.72}',
      '@keyframes sshset-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.82)}}',
      '@media (max-width:620px){.sshset-page{max-width:none}.sshset-head{flex-direction:column}.sshset-grid{grid-template-columns:1fr}.sshset-field--wide{grid-column:auto}.sshset-card{flex-direction:column}.sshset-card__actions{max-width:none;justify-content:flex-start}.sshset-confirm{align-items:flex-start;max-width:none}.sshset-confirm__text{text-align:left}.sshset-field--port{max-width:none}}',
      '@media (prefers-reduced-motion:reduce){.sshset-dot{animation:none!important}.sshset-btn{transition:none!important}}',
    ].join('\n')

    function format(template, params) {
      if (!params) return template
      var output = template
      Object.keys(params).forEach(function (key) {
        output = output.split('{' + key + '}').join(String(params[key]))
      })
      return output
    }

    function normalizeError(result) {
      if (result && result.error && result.error.message) return String(result.error.message)
      if (result && typeof result.error === 'string') return result.error
      return ''
    }

    function blankForm() {
      return {
        editing: false,
        id: '',
        name: '',
        host: '',
        port: '22',
        username: '',
        authType: 'password',
        keyPath: '',
        password: '',
        privateKey: '',
        passphrase: '',
        hasPassword: false,
        hasKey: false,
      }
    }

    function formFrom(connection) {
      return {
        editing: true,
        id: connection.id,
        name: connection.name,
        host: connection.host,
        port: String(connection.port),
        username: connection.username,
        authType: connection.authType,
        keyPath: connection.keyPath || '',
        password: '',
        privateKey: '',
        passphrase: '',
        hasPassword: !!connection.hasPassword,
        hasKey: !!connection.hasKey,
      }
    }

    function statusMeta(state, t) {
      if (state === 'connected') return { text: t('connected'), dot: 'connected', badge: 'sshset-badge--ok' }
      if (state === 'connecting') return { text: t('connecting'), dot: 'connecting', badge: 'sshset-badge--warn' }
      if (state === 'reconnecting') return { text: t('reconnecting'), dot: 'reconnecting', badge: 'sshset-badge--warn' }
      if (state === 'error') return { text: t('error'), dot: 'error', badge: 'sshset-badge--error' }
      if (state === 'disconnected') return { text: t('disconnected'), dot: 'idle', badge: '' }
      return { text: t('idle'), dot: 'idle', badge: '' }
    }

    function Field(props) {
      return h(
        'label',
        { className: 'sshset-field' + (props.wide ? ' sshset-field--wide' : '') + (props.port ? ' sshset-field--port' : '') },
        h(
          'span',
          { className: 'sshset-label' },
          props.label,
          props.required ? h('i', { className: 'sshset-label__req', 'aria-hidden': 'true' }, '*') : null,
        ),
        props.children,
      )
    }

    function Icon(props) {
      var size = props && Number(props.size) ? Number(props.size) : 16
      return h(
        'svg',
        {
          className: 'sshset-icon',
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('rect', { x: 3, y: 3.5, width: 18, height: 7, rx: 2 }),
        h('rect', { x: 3, y: 13.5, width: 18, height: 7, rx: 2 }),
        h('circle', { cx: 7, cy: 7, r: 0.9, fill: 'currentColor', stroke: 'none' }),
        h('circle', { cx: 7, cy: 17, r: 0.9, fill: 'currentColor', stroke: 'none' }),
        h('path', { d: 'M11 7h6M11 17h6' }),
      )
    }

    return {
      inject: ['slots', 'connection', 'locale'],
      apply: function (ctx) {
        function registerDicts() {
          var cleanups = []
          try {
            cleanups.push(ctx.locale.register(NS, 'zh', DICT.zh))
          } catch (error) {
            // A hot reload can re-apply this module before the previous locale
            // registration was disposed. The existing dictionary is equivalent,
            // so keep going instead of aborting the whole client half.
          }
          try {
            cleanups.push(ctx.locale.register(NS, 'en', DICT.en))
          } catch (error) {
            // See above: duplicate registration during hot reload is harmless.
          }
          return function () {
            for (var i = cleanups.length - 1; i >= 0; i -= 1) {
              try {
                cleanups[i]()
              } catch (error) {
                // Disposal is best-effort; a stale namespace must not break reloads.
              }
            }
          }
        }

        if (typeof ctx.effect === 'function') {
          ctx.effect(registerDicts)
        } else {
          registerDicts()
        }

        var t = ctx.locale.bind(NS)

        function tr(key, params) {
          var value = t(key)
          return format(value === undefined || value === null ? key : value, params)
        }

        function call(endpoint, payload) {
          return ctx.connection.rpc
            .call(RPC_CHANNEL, RPC_PREFIX + '/' + endpoint, payload || {})
            .then(function (result) {
              if (result && typeof result === 'object') return result
              return { ok: false, error: { message: String(result) } }
            })
            .catch(function (error) {
              return { ok: false, error: { message: String((error && error.message) || error) } }
            })
        }

        if (typeof ctx.effect === 'function') {
          ctx.effect(function () {
            var style = document.createElement('style')
            style.dataset.dshPlugin = 'dsh-ssh-remote'
            style.textContent = CSS
            document.head.appendChild(style)
            return function () {
              style.remove()
            }
          })
        }

        function Page() {
          var [snap, setSnap] = React.useState(null)
          var [loading, setLoading] = React.useState(true)
          var [busy, setBusy] = React.useState('')
          var [notice, setNotice] = React.useState(null)
          var [form, setForm] = React.useState(null)
          var [rename, setRename] = React.useState(null)
          var [deleteId, setDeleteId] = React.useState('')
          var aliveRef = React.useRef(true)

          function refresh() {
            if (!aliveRef.current) return Promise.resolve()
            return call('snapshot', {}).then(function (result) {
              if (!aliveRef.current) return
              if (result.ok) {
                setSnap(result.value)
                setLoading(false)
              } else {
                setLoading(false)
                setNotice({ kind: 'error', text: normalizeError(result) || tr('loadFailed') })
              }
            })
          }

          React.useEffect(function () {
            aliveRef.current = true
            refresh()
            var timer = setInterval(refresh, 2500)
            return function () {
              aliveRef.current = false
              clearInterval(timer)
            }
          }, [])

          function setField(key, value) {
            setForm(function (current) {
              if (!current) return current
              var next = Object.assign({}, current)
              next[key] = value
              return next
            })
          }

          function startCreate() {
            setNotice(null)
            setDeleteId('')
            setRename(null)
            setForm(blankForm())
          }

          function startEdit(connection) {
            setNotice(null)
            setDeleteId('')
            setRename(null)
            setForm(formFrom(connection))
          }

          function cancelForm() {
            setForm(null)
            setNotice(null)
          }

          function formPayload() {
            if (!form) return null
            var name = String(form.name || '').trim()
            var host = String(form.host || '').trim()
            var username = String(form.username || '').trim()
            var port = Number.parseInt(String(form.port || ''), 10)
            if (!name) {
              setNotice({ kind: 'error', text: tr('nameRequired') })
              return null
            }
            if (!host) {
              setNotice({ kind: 'error', text: tr('hostRequired') })
              return null
            }
            if (!Number.isInteger(port) || port < 1 || port > 65535) {
              setNotice({ kind: 'error', text: tr('portInvalid') })
              return null
            }
            if (!username) {
              setNotice({ kind: 'error', text: tr('usernameRequired') })
              return null
            }
            if (form.authType === 'password' && !form.password && !form.hasPassword) {
              setNotice({ kind: 'error', text: tr('passwordRequired') })
              return null
            }
            if (form.authType === 'privateKey' && !String(form.keyPath || '').trim() && !form.privateKey && !form.hasKey) {
              setNotice({ kind: 'error', text: tr('keyRequired') })
              return null
            }
            return {
              id: form.id,
              name: name,
              host: host,
              port: port,
              username: username,
              authType: form.authType,
              keyPath: String(form.keyPath || '').trim(),
              password: form.password,
              privateKey: form.privateKey,
              passphrase: form.passphrase,
            }
          }

          function saveForm() {
            if (!form || busy) return
            var payload = formPayload()
            if (!payload) return
            var wasEditing = !!form.editing
            var formId = form.id
            var endpoint = wasEditing ? 'update' : 'create'
            setBusy('save')
            setNotice(null)
            call(endpoint, payload).then(function (result) {
              if (!result.ok) {
                setBusy('')
                setNotice({ kind: 'error', text: normalizeError(result) || tr('unknownError') })
                return
              }
              var savedId =
                (result.value && result.value.connection && result.value.connection.id) || (wasEditing ? formId : '')
              setForm(null)
              if (!savedId) {
                setBusy('')
                setNotice({ kind: 'ok', text: tr('saved') })
                refresh()
                return
              }
              setNotice({ kind: 'ok', text: tr('savedConnecting') })
              setBusy(savedId + ':saveconnect')
              refresh()
              call('connect', { id: savedId }).then(function (connectResult) {
                setBusy('')
                if (!connectResult.ok) {
                  setNotice({
                    kind: 'error',
                    text: tr('savedConnectFailed') + ': ' + (normalizeError(connectResult) || tr('unknownError')),
                  })
                } else {
                  setNotice({ kind: 'ok', text: tr('savedConnected') })
                }
                refresh()
              })
            })
          }

          function testForm() {
            if (!form || busy) return
            var payload = formPayload()
            if (!payload) return
            setBusy('testdraft')
            setNotice(null)
            call('testDraft', { connection: payload }).then(function (result) {
              setBusy('')
              if (!result.ok) {
                setNotice({ kind: 'error', text: normalizeError(result) || tr('unknownError') })
                return
              }
              var latency = result.value && result.value.latencyMs
              setNotice({ kind: 'ok', text: tr('testOkForm', { ms: latency }) })
            })
          }

          function submitRename(connection) {
            if (!rename || rename.busy) return
            var name = String(rename.value || '').trim()
            if (!name) {
              setNotice({ kind: 'error', text: tr('nameRequired') })
              return
            }
            var payload = {
              id: connection.id,
              name: name,
              host: connection.host,
              port: connection.port,
              username: connection.username,
              authType: connection.authType,
              keyPath: connection.keyPath || '',
            }
            setRename({ id: connection.id, value: name, busy: true })
            call('update', payload).then(function (result) {
              setRename(null)
              if (!result.ok) {
                setNotice({ kind: 'error', text: normalizeError(result) || tr('unknownError') })
                return
              }
              setNotice({ kind: 'ok', text: tr('saved') })
              refresh()
            })
          }

          function act(connection, action) {
            if (busy) return
            setBusy(connection.id + ':' + action)
            setNotice(null)
            setDeleteId('')
            call(action, { id: connection.id }).then(function (result) {
              setBusy('')
              if (!result.ok) {
                setNotice({ kind: 'error', text: normalizeError(result) || tr('unknownError') })
              } else if (action === 'test') {
                var latency = result.value && result.value.latencyMs
                setNotice({ kind: 'ok', text: tr('testOk', { ms: latency }) })
              }
              refresh()
            })
          }

          function removeConnection(connection) {
            setBusy(connection.id + ':remove')
            call('remove', { id: connection.id }).then(function (result) {
              setBusy('')
              setDeleteId('')
              if (!result.ok) {
                setNotice({ kind: 'error', text: normalizeError(result) || tr('unknownError') })
                return
              }
              setNotice({ kind: 'ok', text: tr('deleted') })
              refresh()
            })
          }

          var connections = snap && Array.isArray(snap.connections) ? snap.connections : []
          var pageChildren = []

          pageChildren.push(
            h(
              'header',
              { className: 'sshset-head', key: 'head' },
              h(
                'div',
                { className: 'sshset-head__text' },
                h('h2', { className: 'sshset-title' }, tr('title')),
                h('p', { className: 'sshset-subtitle' }, tr('subtitle')),
              ),
              h(
                'div',
                { className: 'sshset-head__actions' },
                snap
                  ? h('span', { className: 'sshset-list__meta' }, tr('connectionsCount', { count: connections.length }))
                  : null,
                h(
                  'button',
                  { type: 'button', className: 'sshset-btn', onClick: refresh, disabled: loading, title: tr('refresh') },
                  tr('refresh'),
                ),
                h(
                  'button',
                  { type: 'button', className: 'sshset-btn sshset-btn--primary', onClick: startCreate, disabled: !!form },
                  tr('add'),
                ),
              ),
            ),
          )

          pageChildren.push(
            h(
              'div',
              { className: 'sshset-hint', key: 'hint' },
              h('span', { className: 'sshset-hint__title' }, tr('hintTitle')),
              h('p', { className: 'sshset-hint__body' }, tr('hintBody')),
            ),
          )

          if (notice) {
            pageChildren.push(
              h('div', { className: 'sshset-notice', key: 'notice', 'data-kind': notice.kind, role: 'status' }, notice.text),
            )
          }

          if (form) {
            var passwordPlaceholder = form.editing && form.hasPassword ? tr('passwordKeep') : tr('passwordPlaceholder')
            var keyPlaceholder = form.editing && form.hasKey ? tr('secretSaved') : tr('privateKeyContentPlaceholder')
            var formChildren = [
              h(
                'div',
                { className: 'sshset-form__head', key: 'fhead' },
                h('span', { className: 'sshset-form__title' }, form.editing ? tr('editTitle') : tr('addTitle')),
                h('span', { className: 'sshset-list__meta' }, tr('connectionLimit')),
              ),
              h(
                'div',
                { className: 'sshset-grid', key: 'fgrid' },
                h(
                  Field,
                  { label: tr('name'), required: true },
                  h('input', {
                    className: 'sshset-input',
                    value: form.name,
                    autoFocus: true,
                    placeholder: tr('namePlaceholder'),
                    onChange: function (event) {
                      setField('name', event.target.value)
                    },
                  }),
                ),
                h(
                  Field,
                  { label: tr('host'), required: true },
                  h('input', {
                    className: 'sshset-input',
                    value: form.host,
                    placeholder: tr('hostPlaceholder'),
                    spellCheck: false,
                    autoCapitalize: 'off',
                    onChange: function (event) {
                      setField('host', event.target.value)
                    },
                  }),
                ),
                h(
                  Field,
                  { label: tr('port'), port: true },
                  h('input', {
                    className: 'sshset-input',
                    type: 'number',
                    min: 1,
                    max: 65535,
                    value: form.port,
                    onChange: function (event) {
                      setField('port', event.target.value)
                    },
                  }),
                ),
                h(
                  Field,
                  { label: tr('username'), required: true },
                  h('input', {
                    className: 'sshset-input',
                    value: form.username,
                    spellCheck: false,
                    autoCapitalize: 'off',
                    onChange: function (event) {
                      setField('username', event.target.value)
                    },
                  }),
                ),
                h(
                  Field,
                  { label: tr('authType') },
                  h(
                    'select',
                    {
                      className: 'sshset-select',
                      value: form.authType,
                      onChange: function (event) {
                        setField('authType', event.target.value)
                      },
                    },
                    h('option', { value: 'password' }, tr('authPassword')),
                    h('option', { value: 'privateKey' }, tr('authKey')),
                  ),
                ),
                form.authType === 'password'
                  ? h(
                      Field,
                      { label: tr('password') },
                      h('input', {
                        className: 'sshset-input',
                        type: 'password',
                        value: form.password,
                        placeholder: passwordPlaceholder,
                        autoComplete: 'new-password',
                        onChange: function (event) {
                          setField('password', event.target.value)
                        },
                      }),
                    )
                  : h(
                      Field,
                      { label: tr('privateKeyPath') },
                      h('input', {
                        className: 'sshset-input',
                        value: form.keyPath,
                        placeholder: tr('privateKeyPathPlaceholder'),
                        spellCheck: false,
                        onChange: function (event) {
                          setField('keyPath', event.target.value)
                        },
                      }),
                    ),
                form.authType === 'privateKey'
                  ? h(
                      Field,
                      { label: tr('privateKeyContent'), wide: true },
                      h('textarea', {
                        className: 'sshset-textarea',
                        value: form.privateKey,
                        placeholder: keyPlaceholder,
                        spellCheck: false,
                        onChange: function (event) {
                          setField('privateKey', event.target.value)
                        },
                      }),
                    )
                  : null,
                form.authType === 'privateKey'
                  ? h(
                      Field,
                      { label: tr('passphrase') },
                      h('input', {
                        className: 'sshset-input',
                        type: 'password',
                        value: form.passphrase,
                        placeholder: tr('passphrasePlaceholder'),
                        autoComplete: 'new-password',
                        onChange: function (event) {
                          setField('passphrase', event.target.value)
                        },
                      }),
                    )
                  : null,
                h('p', { className: 'sshset-form__note' }, tr('authHint')),
              ),
              h(
                'div',
                { className: 'sshset-form__foot', key: 'ffoot' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'sshset-btn',
                    onClick: testForm,
                    disabled: !!busy,
                    style: { marginRight: 'auto' },
                  },
                  busy === 'testdraft' ? tr('testing') : tr('test'),
                ),
                h(
                  'button',
                  { type: 'button', className: 'sshset-btn', onClick: cancelForm, disabled: !!busy },
                  tr('cancel'),
                ),
                h(
                  'button',
                  { type: 'button', className: 'sshset-btn sshset-btn--primary', onClick: saveForm, disabled: !!busy },
                  busy === 'save' ? tr('savingConnect') : tr('saveConnect'),
                ),
              ),
            ]
            pageChildren.push(h('section', { className: 'sshset-form', key: 'form' }, formChildren))
          }

          if (loading && !snap) {
            pageChildren.push(h('div', { className: 'sshset-loading', key: 'loading' }, tr('loading')))
          } else if (connections.length === 0) {
            pageChildren.push(
              h(
                'div',
                { className: 'sshset-empty', key: 'empty' },
                h('span', { className: 'sshset-empty__title' }, tr('emptyTitle')),
                h('span', { className: 'sshset-empty__hint' }, tr('emptyHint')),
                h(
                  'button',
                  { type: 'button', className: 'sshset-btn sshset-btn--primary', onClick: startCreate, disabled: !!form },
                  tr('add'),
                ),
              ),
            )
          } else {
            var cards = []
            connections.forEach(function (connection) {
              var status = connection.status || { state: 'idle', lastError: '', attempt: 0 }
              var meta = statusMeta(status.state, tr)
              var isBusy = busy && busy.indexOf(connection.id + ':') === 0
              var renaming = rename && rename.id === connection.id
              var titleRow = [
                h('span', { className: 'sshset-dot', 'data-state': meta.dot, key: 'dot' }),
                renaming
                  ? h('input', {
                      key: 'rename',
                      className: 'sshset-name-input',
                      value: rename.value,
                      autoFocus: true,
                      'aria-label': tr('rename'),
                      onChange: function (event) {
                        setRename({ id: connection.id, value: event.target.value, busy: false })
                      },
                      onKeyDown: function (event) {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          submitRename(connection)
                        } else if (event.key === 'Escape') {
                          event.preventDefault()
                          setRename(null)
                        }
                      },
                      onBlur: function () {
                        if (!rename || !rename.busy) setRename(null)
                      },
                    })
                  : h(
                      'span',
                      {
                        className: 'sshset-card__name',
                        key: 'name',
                        title: tr('renameHint'),
                        onDoubleClick: function () {
                          if (!busy) setRename({ id: connection.id, value: connection.name, busy: false })
                        },
                      },
                      connection.name,
                    ),
                h('span', { className: 'sshset-badge ' + meta.badge, key: 'status' }, meta.text),
                connection.authType === 'privateKey'
                  ? h('span', { className: 'sshset-badge', key: 'auth' }, tr('authKey'))
                  : h('span', { className: 'sshset-badge', key: 'auth' }, tr('authPassword')),
                connection.hasSecret ? h('span', { className: 'sshset-badge', key: 'secret', title: tr('authHint') }, '✓') : null,
              ]

              var actions
              if (deleteId === connection.id) {
                actions = h(
                  'div',
                  { className: 'sshset-confirm' },
                  h('span', { className: 'sshset-confirm__text' }, tr('confirmDelete', { name: connection.name })),
                  h(
                    'div',
                    { className: 'sshset-card__actions' },
                    h(
                      'button',
                      { type: 'button', className: 'sshset-btn sshset-btn--sm', onClick: function () { setDeleteId('') } },
                      tr('cancel'),
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'sshset-btn sshset-btn--sm sshset-btn--danger',
                        onClick: function () {
                          removeConnection(connection)
                        },
                        disabled: !!isBusy,
                      },
                      tr('confirm'),
                    ),
                  ),
                )
              } else {
                var connectedish = status.state === 'connected' || status.state === 'connecting' || status.state === 'reconnecting'
                actions = h(
                  'div',
                  { className: 'sshset-card__actions' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'sshset-btn sshset-btn--sm' + (connectedish ? '' : ' sshset-btn--primary'),
                      onClick: function () {
                        act(connection, connectedish ? 'disconnect' : 'connect')
                      },
                      disabled: !!isBusy,
                    },
                    connectedish ? tr('disconnect') : tr('connect'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'sshset-btn sshset-btn--sm',
                      onClick: function () {
                        act(connection, 'test')
                      },
                      disabled: !!isBusy,
                    },
                    busy === connection.id + ':test' ? tr('testing') : tr('test'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'sshset-btn sshset-btn--sm',
                      onClick: function () {
                        startEdit(connection)
                      },
                      disabled: !!isBusy,
                    },
                    tr('edit'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'sshset-btn sshset-btn--sm sshset-btn--ghost',
                      onClick: function () {
                        setDeleteId(connection.id)
                        setNotice(null)
                      },
                      disabled: !!isBusy,
                      'aria-label': tr('delete') + ' ' + connection.name,
                    },
                    tr('delete'),
                  ),
                )
              }

              var main = h(
                'div',
                { className: 'sshset-card__main' },
                h('div', { className: 'sshset-card__top' }, titleRow),
                h(
                  'div',
                  { className: 'sshset-meta' },
                  h(
                    'span',
                    null,
                    h('span', { className: 'sshset-meta__label' }, tr('hostLabel')),
                    connection.username + '@' + connection.host + ':' + connection.port,
                  ),
                  status.attempt > 0 ? h('span', null, '#' + status.attempt) : null,
                ),
                status.state === 'connected' && status.system
                  ? h(
                      'div',
                      { className: 'sshset-system' },
                      status.system.os
                        ? h(
                            'span',
                            { key: 'os' },
                            h('span', { className: 'sshset-meta__label' }, tr('systemLabel')),
                            status.system.os,
                          )
                        : null,
                      status.system.kernel
                        ? h(
                            'span',
                            { key: 'kernel' },
                            h('span', { className: 'sshset-meta__label' }, tr('kernelLabel')),
                            status.system.kernel,
                          )
                        : null,
                      status.system.arch
                        ? h(
                            'span',
                            { key: 'arch' },
                            h('span', { className: 'sshset-meta__label' }, tr('archLabel')),
                            status.system.arch,
                          )
                        : null,
                      status.system.hostname
                        ? h(
                            'span',
                            { key: 'hostname' },
                            h('span', { className: 'sshset-meta__label' }, tr('hostnameLabel')),
                            status.system.hostname,
                          )
                        : null,
                    )
                  : null,
                renaming ? h('span', { className: 'sshset-rename-hint' }, tr('renameHint')) : null,
                status.lastError ? h('p', { className: 'sshset-error' }, tr('lastError') + ': ' + status.lastError) : null,
              )

              cards.push(h('article', { className: 'sshset-card', key: connection.id }, main, actions))
            })

            pageChildren.push(
              h(
                'section',
                { className: 'sshset-list', key: 'list' },
                h('div', { className: 'sshset-list__meta' }, h('span', null), h('span', null, tr('connectionLimit'))),
                h('div', { className: 'sshset-list' }, cards),
              ),
            )
          }

          return h('div', { className: 'sshset-page' }, pageChildren)
        }

        ctx.slots.inject('settings.section', function () {
          return ctx.slots.register(
            { name: 'settings.section', id: SECTION_ID, order: 40, label: function () { return tr('sectionLabel') } },
            Page,
          )
        })
        ctx.slots.inject('settings.section.icon', function () {
          return ctx.slots.register({ name: 'settings.section.icon', id: SECTION_ID }, Icon)
        })
      },
    }
  },
})
