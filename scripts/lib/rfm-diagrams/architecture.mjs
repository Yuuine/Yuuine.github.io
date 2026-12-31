/** 图 1 · RFM 整体架构：两个执行域、三个常驻服务、外部依赖与本机数据、看守进程。 */
const spec = {
  name: 'architecture',
  width: 880,
  height: 446,
  nodes: [
    {
      id: 'proc', type: 'container', x: 16, y: 16, w: 560, h: 320,
      title: { zh: 'RFM.exe · 主进程', en: 'RFM.exe · main process' }, titleSize: 16,
    },
    {
      id: 'ui', type: 'box', x: 32, y: 132, w: 160, h: 112, kind: 'blue',
      title: { zh: 'UI 线程', en: 'UI thread' },
      sub: {
        zh: 'GPUI 主线程\nAppShell · 视图层\n每 25 ms 排空事件',
        en: 'GPUI main thread\nAppShell · views\n25 ms event drain',
      },
    },
    {
      id: 'eng', type: 'container', x: 264, y: 60, w: 296, h: 238,
      title: { zh: 'rfm-ssh 线程 · 1 个 tokio worker', en: 'rfm-ssh thread · 1 tokio worker' },
      titleSize: 15,
    },
    {
      id: 'ssh', type: 'box', x: 280, y: 102, w: 264, h: 56, kind: 'blue',
      title: 'SshService',
      sub: { zh: '连接 · 认证 · known_hosts', en: 'connect · auth · known_hosts' },
    },
    {
      id: 'fs', type: 'box', x: 280, y: 168, w: 264, h: 56, kind: 'blue',
      title: 'FsService',
      sub: { zh: '控制通道 · 浏览、搜索与操作', en: 'control channel · browse & search' },
    },
    {
      id: 'xfer', type: 'box', x: 280, y: 234, w: 264, h: 56, kind: 'blue',
      title: 'TransferService',
      sub: { zh: '上传 / 下载专用通道', en: 'upload / download channel' },
    },
    {
      id: 'server', type: 'box', x: 656, y: 78, w: 208, h: 56, kind: 'grey',
      title: { zh: 'SSH / SFTP 服务器', en: 'SSH / SFTP server' },
      sub: { zh: 'russh · 远程 Linux 主机', en: 'russh · remote Linux' },
    },
    {
      id: 'keyring', type: 'box', x: 656, y: 148, w: 208, h: 56, kind: 'purple',
      title: { zh: 'Windows 凭据管理器', en: 'Credential Manager' },
      sub: { zh: 'keyring · 凭据存储', en: 'Windows · keyring' },
    },
    {
      id: 'data', type: 'box', x: 656, y: 218, w: 208, h: 56, kind: 'purple',
      title: { zh: '本机数据', en: 'Local data' },
      sub: { zh: '配置 · known_hosts · 日志', en: 'config · known_hosts · logs' },
    },
    {
      id: 'guard', type: 'box', x: 16, y: 372, w: 848, h: 58, kind: 'red', dashed: true,
      title: { zh: '看守进程 · RFM.exe --crash-guard', en: 'Crash guard · RFM.exe --crash-guard' },
      sub: {
        zh: '不加载 GPUI；主进程非零退出时显示全屏错误页',
        en: 'no GPUI; shows a full-window error page on a non-zero exit',
      },
    },
  ],
  edges: [
    { id: 'cmd', from: 'ui', fromSide: 'right', to: 'eng', toSide: 'left', y: 156, label: 'Command', lx: 228, ly: 147 },
    { id: 'evt', from: 'eng', fromSide: 'left', to: 'ui', toSide: 'right', y: 214, label: 'Event', lx: 228, ly: 205 },
    {
      id: 'ssh-link', from: 'proc', fromSide: 'right', to: 'server', toSide: 'left', y: 106,
      label: { zh: 'SSH / SFTP', en: 'SSH / SFTP' }, lx: 616, ly: 97,
    },
    {
      id: 'key-link', from: 'proc', fromSide: 'right', to: 'keyring', toSide: 'left', y: 176,
      label: { zh: '凭据', en: 'credentials' }, lx: 616, ly: 167,
    },
    {
      id: 'data-link', from: 'proc', fromSide: 'right', to: 'data', toSide: 'left', y: 246,
      label: { zh: '读写', en: 'read/write' }, lx: 616, ly: 237,
    },
    {
      id: 'guard-link', from: 'proc', fromSide: 'bottom', to: 'guard', toSide: 'top', x: 72,
      label: { zh: '启动时派生', en: 'spawned at startup' }, lx: 84, ly: 361, lanchor: 'start',
    },
  ],
  texts: [
    {
      text: { zh: '每个标签：3 个任务共用这条线程', en: 'Per tab: 3 tasks share this thread' },
      x: 280, y: 322, size: 14.5, fill: '#5a626e',
    },
  ],
};
export default spec;
