/** 图 1 · 每个标签的线程与通道拓扑：UI 25 ms 轮询排空三路队列，三个 worker 与子任务共用 rfm-ssh 线程。 */
const rows = [64, 142, 220];
const spec = {
  name: 'threads',
  width: 880,
  height: 402,
  nodes: [
    {
      id: 'frame', type: 'frame', x: 250, y: 10, w: 614, h: 312,
      title: {
        zh: 'rfm-ssh 线程 · tokio（1 个 worker）· 三个服务与子任务共用',
        en: 'rfm-ssh thread · tokio (1 worker) · services and subtasks share it',
      },
      titleSize: 14.5, titleY: 22,
    },
    {
      id: 'ui', type: 'container', x: 16, y: 16, w: 164, h: 286,
      title: { zh: 'UI 线程', en: 'UI thread' },
    },
    {
      id: 'timer', type: 'box', x: 28, y: 116, w: 140, h: 112, kind: 'blue',
      title: { zh: 'GPUI 定时器', en: 'GPUI timer' },
      sub: {
        zh: 'GPUI 主线程\n每 25 ms\npoll_engine()\n排空三路队列',
        en: 'GPUI main thread\nevery 25 ms\npoll_engine()\ndrains 3 queues',
      },
    },
    {
      id: 'ssh', type: 'box', x: 268, y: rows[0], w: 196, h: 66, kind: 'blue',
      title: 'SshService worker',
      sub: { zh: '连接 · 认证', en: 'connect · auth' },
    },
    {
      id: 'fs', type: 'box', x: 268, y: rows[1], w: 196, h: 66, kind: 'blue',
      title: 'FsService worker',
      sub: { zh: '浏览 · 搜索 · 并发', en: 'browse · search · spawn' },
    },
    {
      id: 'xfer', type: 'box', x: 268, y: rows[2], w: 196, h: 66, kind: 'blue',
      title: 'TransferService worker', titleSize: 15,
      sub: { zh: '队列 · 100 ms tick', en: 'queue · 100 ms tick' },
    },
    {
      id: 'block', type: 'box', x: 516, y: rows[0], w: 336, h: 66, kind: 'grey',
      title: { zh: 'spawn_blocking 线程池', en: 'spawn_blocking pool' },
      sub: { zh: '私钥解密 · 凭据读取', en: 'key decrypt · keyring read' },
    },
    {
      id: 'ops', type: 'box', x: 516, y: rows[1], w: 336, h: 66, kind: 'grey',
      title: { zh: '命令与搜索子任务', en: 'Command & search subtasks' },
      sub: {
        zh: '每条命令各自 spawn；搜索另配 watch 取消',
        en: 'commands spawn; search has a watch cancel',
      },
    },
    {
      id: 'subs', type: 'box', x: 516, y: rows[2], w: 336, h: 66, kind: 'grey',
      title: { zh: '传输子任务', en: 'Transfer subtasks' },
      sub: {
        zh: '扫描与 pipeline，经 WorkerMsg 回传',
        en: 'scan & pipeline report via WorkerMsg',
      },
    },
    {
      id: 'note', type: 'note', x: 16, y: 330, w: 848, h: 56,
      sub: {
        zh: '通道：每个服务一对无界 mpsc（命令 / 事件），UI 每 25 ms 轮询取走\n范围：每标签一套，最多 12 个标签；worker 与子任务都是 tokio task，共用 rfm-ssh 线程',
        en: 'Channels: one unbounded mpsc pair per service (command / event), drained by the UI every 25 ms\nScope: one set per tab, up to 12 tabs · workers and subtasks are tokio tasks on the one rfm-ssh thread',
      },
    },
  ],
  edges: [
    // UI ↔ 三个 worker
    { id: 'ssh-cmd', from: 'ui', fromSide: 'right', to: 'ssh', toSide: 'left', y: rows[0] + 22, label: 'Command', lx: 224, ly: rows[0] + 15 },
    { id: 'ssh-evt', from: 'ssh', fromSide: 'left', to: 'ui', toSide: 'right', y: rows[0] + 44, label: 'Event', lx: 224, ly: rows[0] + 37 },
    { id: 'fs-cmd', from: 'ui', fromSide: 'right', to: 'fs', toSide: 'left', y: rows[1] + 22, label: 'FsCommand', lx: 224, ly: rows[1] + 15 },
    { id: 'fs-evt', from: 'fs', fromSide: 'left', to: 'ui', toSide: 'right', y: rows[1] + 44, label: 'FsEvent', lx: 224, ly: rows[1] + 37 },
    { id: 'xfer-cmd', from: 'ui', fromSide: 'right', to: 'xfer', toSide: 'left', y: rows[2] + 22, label: 'Command', lx: 224, ly: rows[2] + 15 },
    { id: 'xfer-evt', from: 'xfer', fromSide: 'left', to: 'ui', toSide: 'right', y: rows[2] + 44, label: 'Snapshot', lx: 224, ly: rows[2] + 37 },
    // worker → 子任务
    { id: 'e-block', from: 'ssh', fromSide: 'right', to: 'block', toSide: 'left', y: rows[0] + 33 },
    { id: 'e-ops', from: 'fs', fromSide: 'right', to: 'ops', toSide: 'left', y: rows[1] + 33 },
    { id: 'e-subs', from: 'xfer', fromSide: 'right', to: 'subs', toSide: 'left', y: rows[2] + 33 },
  ],
};
export default spec;
