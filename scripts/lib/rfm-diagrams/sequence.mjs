/** 图 2 · 一次连接的消息往返：两条阶段、五条生命线、十二步消息。 */
const UI = 76;
const SSH = 236;
const FS = 396;
const XFER = 576;
const SRV = 784;
const P = (x, y) => [x, y];
const msg = (id, x1, x2, y, label, extra = {}) => ({
  id, fromPoint: P(x1, y), toPoint: P(x2, y), label, lx: (x1 + x2) / 2, ly: y - 7, lbg: true, ...extra,
});
const spec = {
  name: 'sequence',
  width: 880,
  height: 606,
  nodes: [
    {
      id: 'band', type: 'frame', x: 166, y: 6, w: 496, h: 574,
      title: {
        zh: 'rfm-ssh 线程 · tokio（1 个 worker）· 三个常驻任务共用',
        en: 'rfm-ssh thread · tokio (1 worker) · 3 tasks share this thread',
      },
      titleSize: 14.5, titleAlign: 'middle', titleY: 26, titleWeight: 600,
    },
    {
      id: 'ui', type: 'box', x: 16, y: 44, w: 120, h: 56, kind: 'blue',
      title: { zh: 'UI 线程', en: 'UI thread' }, titleSize: 15.5,
      sub: { zh: '25 ms 轮询', en: '25 ms poll' },
    },
    {
      id: 'ssh', type: 'box', x: 176, y: 44, w: 120, h: 56, kind: 'blue',
      title: 'SshService', titleSize: 15.5,
      sub: { zh: '连接 · 认证', en: 'connect · auth' },
    },
    {
      id: 'fs', type: 'box', x: 336, y: 44, w: 120, h: 56, kind: 'blue',
      title: 'FsService', titleSize: 15.5,
      sub: { zh: '控制通道', en: 'control channel' },
    },
    {
      id: 'xfer', type: 'box', x: 500, y: 44, w: 152, h: 56, kind: 'blue',
      title: 'TransferService', titleSize: 15,
      sub: { zh: '传输通道', en: 'transfer channel' },
    },
    {
      id: 'server', type: 'box', x: 704, y: 44, w: 160, h: 56, kind: 'grey',
      title: { zh: 'SSH / SFTP 服务器', en: 'SSH / SFTP server' }, titleSize: 15,
      sub: { zh: 'russh · 远程主机', en: 'russh · remote host' },
    },
  ],
  edges: [
    { id: 'life-ui', bareLine: true, fromPoint: P(UI, 100), toPoint: P(UI, 570), style: 'dashed' },
    { id: 'life-ssh', bareLine: true, fromPoint: P(SSH, 100), toPoint: P(SSH, 570), style: 'dashed' },
    { id: 'life-fs', bareLine: true, fromPoint: P(FS, 100), toPoint: P(FS, 570), style: 'dashed' },
    { id: 'life-xfer', bareLine: true, fromPoint: P(XFER, 100), toPoint: P(XFER, 570), style: 'dashed' },
    { id: 'life-srv', bareLine: true, fromPoint: P(SRV, 100), toPoint: P(SRV, 570), style: 'dashed' },

    msg('m1', UI, SSH, 150, 'Command::Connect'),
    msg('m2', SSH, SRV, 184, {
      zh: '握手与认证（首次确认主机指纹）',
      en: 'Handshake & auth (confirm host key on first connect)',
    }),
    msg('m3', SSH, UI, 218, {
      zh: 'Event::Connected（进队列）',
      en: 'Event::Connected (queued)',
    }, { style: 'dashed' }),
    msg('m4', UI, SSH, 252, 'Command::OpenTransferSftp'),
    msg('m5', SSH, SRV, 286, {
      zh: '同一连接再开一条 SFTP 通道',
      en: 'open a second SFTP channel on it',
    }),
    msg('m6', SSH, XFER, 320, 'oneshot → RawSftpSession', { style: 'dotted' }),

    msg('m7', UI, FS, 382, 'FsCommand::ListDir { request_id: 7 }'),
    msg('m8', FS, SRV, 416, {
      zh: 'SFTP ListDir（控制通道）',
      en: 'SFTP ListDir (control channel)',
    }),
    msg('m9', FS, UI, 450, 'FsEvent::Listed { request_id: 7 }', { style: 'dashed' }),
    msg('m10', UI, XFER, 484, {
      zh: 'enqueue_uploads 命令',
      en: 'enqueue_uploads command',
    }),
    msg('m11', XFER, SRV, 518, {
      zh: 'SFTP 上传（传输通道）',
      en: 'SFTP upload (transfer channel)',
    }),
    msg('m12', XFER, UI, 552, 'TransferEvent::Snapshot ≈ 10 Hz', { style: 'dashed' }),
  ],
  texts: [
    {
      text: { zh: '① 连接与开通道', en: '① Connect and open the transfer channel' },
      x: 16, y: 126, size: 15.5, weight: 600, bg: true,
    },
    {
      text: { zh: '② 浏览与上传并行', en: '② Browsing and uploads in parallel' },
      x: 16, y: 350, size: 15.5, weight: 600, bg: true,
    },
    {
      text: {
        zh: '实线：Command / 通道操作　虚线：Event 队列　点线：oneshot 回值　·　过期 request_id 直接丢弃',
        en: 'Solid: Command / channel op · dashed: Event queue · dotted: oneshot reply · stale request_ids dropped',
      },
      x: 16, y: 592, size: 14.5, fill: '#5a626e',
    },
  ],
};
export default spec;
