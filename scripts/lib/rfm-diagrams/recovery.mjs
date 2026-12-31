/** 图 1 · 主进程退出后看守进程的判定与错误页。 */
const spec = {
  name: 'recovery',
  width: 880,
  height: 476,
  nodes: [
    {
      id: 'lane-main', type: 'container', x: 16, y: 16, w: 256, h: 444,
      title: { zh: '主进程 · RFM.exe', en: 'Main process · RFM.exe' },
    },
    {
      id: 'start', type: 'box', x: 30, y: 60, w: 228, h: 64, kind: 'blue',
      title: { zh: '主进程 · 启动', en: 'Main process · starts' },
      sub: { zh: '打开服务后派生看守进程', en: 'spawns the guard at startup' },
    },
    {
      id: 'e1', type: 'box', x: 30, y: 196, w: 228, h: 56, kind: 'grey',
      title: { zh: '正常退出 · 退出码 0', en: 'Normal exit · code 0' },
    },
    {
      id: 'e2', type: 'box', x: 30, y: 276, w: 228, h: 72, kind: 'purple',
      title: { zh: 'panic · 退出码 101', en: 'panic · exit code 101' },
      sub: { zh: '钩子写 crash.json', en: 'hook writes crash.json' },
    },
    {
      id: 'e3', type: 'box', x: 30, y: 372, w: 228, h: 72, kind: 'grey',
      title: { zh: '硬崩溃 · NTSTATUS', en: 'Hard crash · NTSTATUS' },
      sub: { zh: '如 0xC0000005', en: 'e.g. 0xC0000005' },
    },
    {
      id: 'lane-guard', type: 'container', x: 288, y: 16, w: 316, h: 444,
      title: { zh: '看守进程 · 不加载 GPUI', en: 'Crash guard · no GPUI' },
    },
    {
      id: 'b0', type: 'box', x: 302, y: 60, w: 288, h: 72, kind: 'blue',
      title: { zh: '等待主进程退出', en: 'Wait for main to exit' },
      sub: {
        zh: 'RFM.exe --crash-guard <pid>\n阻塞等待主进程退出',
        en: 'RFM.exe --crash-guard <pid>\nblocks on the main process',
      },
    },
    {
      id: 'b1', type: 'box', x: 302, y: 196, w: 288, h: 60, kind: 'grey',
      title: { zh: '退出码 0 / 进程打不开', en: 'Exit 0 / cannot open' },
      sub: { zh: '静默退出，不显示窗口', en: 'exits silently, no window' },
    },
    {
      id: 'b2', type: 'box', x: 302, y: 288, w: 288, h: 132, kind: 'purple',
      title: { zh: '非零退出 → 构造 CrashReport', en: 'Non-zero exit → CrashReport' },
      sub: {
        zh: 'crash.json 匹配 → 意外错误\n否则 → 异常退出（退出码 0x…）',
        en: 'crash.json match → unexpected error\nelse → abnormal exit (code 0x…)',
      },
    },
    {
      id: 'lane-page', type: 'container', x: 620, y: 16, w: 244, h: 444,
      title: { zh: '全窗口错误页', en: 'Full-window error page' },
    },
    {
      id: 'c1', type: 'box', x: 634, y: 248, w: 216, h: 100, kind: 'purple',
      title: { zh: '程序遇到意外错误', en: 'Unexpected error' },
      sub: {
        zh: '错误类型 · 时间 · 日志文件\n已保存配置与设置不受影响\n传输不会自动恢复',
        en: 'type · time · log file\nprofiles & settings intact\ntransfers do not resume',
      },
    },
    {
      id: 'c2', type: 'box', x: 634, y: 368, w: 216, h: 80, kind: 'blue',
      title: { zh: '四个操作', en: 'Four actions' },
      sub: {
        zh: '打开日志文件夹 · 复制错误信息\n退出程序 · 重新启动',
        en: 'Open log folder · Copy info\nQuit · Restart',
      },
    },
  ],
  edges: [
    { id: 'x-spawn', from: 'start', fromSide: 'right', to: 'b0', toSide: 'left', y: 92 },
    { id: 'x-e1', from: 'e1', fromSide: 'right', to: 'b1', toSide: 'left', y: 224 },
    { id: 'x-e2', from: 'e2', fromSide: 'right', to: 'b2', toSide: 'left', y: 312 },
    { id: 'x-e3', from: 'e3', fromSide: 'right', to: 'b2', toSide: 'left', y: 408 },
    { id: 'x-page', from: 'b2', fromSide: 'right', to: 'c1', toSide: 'left', y: 298 },
    { id: 'x-ops', from: 'c1', fromSide: 'bottom', to: 'c2', toSide: 'top', x: 742 },
  ],
};
export default spec;
