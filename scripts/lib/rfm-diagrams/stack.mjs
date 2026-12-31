/** 图 1 · crate 模块与分层：入口、界面层、引擎层、支撑层与独立模块。 */
const spec = {
  name: 'stack',
  width: 880,
  height: 520,
  nodes: [
    {
      id: 'entry', type: 'box', x: 16, y: 16, w: 588, h: 58, kind: 'blue',
      title: { zh: '入口 · src/main.rs', en: 'Entry · src/main.rs' },
      sub: { zh: '参数解析 · 打开服务 · 启动窗口', en: 'parse args · open services · launch window' },
    },
    {
      id: 'ui', type: 'container', x: 16, y: 118, w: 588, h: 98,
      title: { zh: '界面层 · GPUI 主线程', en: 'UI layer · GPUI main thread' },
    },
    {
      id: 'app', type: 'box', x: 28, y: 158, w: 120, h: 52, kind: 'blue',
      title: 'app.rs', sub: { zh: '多标签外壳', en: 'multi-tab shell' },
    },
    {
      id: 'ui-dir', type: 'box', x: 156, y: 158, w: 116, h: 52, kind: 'blue',
      title: 'ui/', sub: { zh: '视图 · 对话框', en: 'views · dialogs' },
    },
    {
      id: 'theme', type: 'box', x: 280, y: 158, w: 116, h: 52, kind: 'blue',
      title: 'theme.rs', sub: { zh: '主题 · 字体', en: 'theme · fonts' },
    },
    {
      id: 'assets', type: 'box', x: 404, y: 158, w: 188, h: 52, kind: 'blue',
      title: 'assets.rs · icons/', sub: { zh: '内嵌图标资源', en: 'embedded icons' },
    },
    {
      id: 'eng', type: 'container', x: 16, y: 262, w: 588, h: 98,
      title: { zh: '引擎层 · rfm-ssh 线程', en: 'Engine layer · rfm-ssh thread' },
    },
    {
      id: 'ssh', type: 'box', x: 28, y: 302, w: 182, h: 52, kind: 'blue',
      title: 'ssh/', sub: { zh: '连接 · 认证 · exec', en: 'connect · auth · exec' },
    },
    {
      id: 'sftp', type: 'box', x: 218, y: 302, w: 182, h: 52, kind: 'blue',
      title: 'sftp/', sub: { zh: '浏览 · 操作 · 搜索', en: 'browse · edit · search' },
    },
    {
      id: 'transfer', type: 'box', x: 408, y: 302, w: 182, h: 52, kind: 'blue',
      title: 'transfer/', sub: { zh: '上传 / 下载队列', en: 'upload / download queue' },
    },
    {
      id: 'sup', type: 'container', x: 16, y: 406, w: 588, h: 98,
      title: { zh: '支撑层 · 界面层与引擎层共用', en: 'Support layer · shared by UI and engine' },
    },
    {
      id: 'config', type: 'box', x: 28, y: 446, w: 116, h: 52, kind: 'purple',
      title: 'config/', sub: { zh: '配置存储', en: 'config store' },
    },
    {
      id: 'credentials', type: 'box', x: 152, y: 446, w: 152, h: 52, kind: 'purple',
      title: 'credentials.rs', sub: { zh: '凭据 trait', en: 'credential trait' },
    },
    {
      id: 'logging', type: 'box', x: 312, y: 446, w: 140, h: 52, kind: 'purple',
      title: 'logging.rs', sub: { zh: '日志 · panic 钩子', en: 'logs · panic hook' },
    },
    {
      id: 'launch', type: 'box', x: 460, y: 446, w: 132, h: 52, kind: 'purple',
      title: 'launch.rs', sub: { zh: '启动参数', en: 'launch args' },
    },
    {
      id: 'indep', type: 'container', x: 628, y: 118, w: 236, h: 198,
      title: { zh: '独立模块', en: 'Standalone modules' },
    },
    {
      id: 'guard', type: 'box', x: 644, y: 162, w: 204, h: 64, kind: 'red', dashed: true,
      title: 'crash_guard.rs',
      sub: { zh: '看守进程 · 启动时派生', en: 'crash guard · at startup' },
    },
    {
      id: 'update', type: 'box', x: 644, y: 240, w: 204, h: 64, kind: 'grey',
      title: 'update/', sub: { zh: '应用内更新', en: 'in-app updates' },
    },
  ],
  edges: [
    {
      id: 'e-start', from: 'entry', fromSide: 'bottom', to: 'ui', toSide: 'top', x: 90,
      label: { zh: '启动', en: 'startup' }, lx: 100, ly: 101, lanchor: 'start',
    },
    {
      id: 'e-cmd', from: 'ui', fromSide: 'bottom', to: 'eng', toSide: 'top', x: 90,
      startArrow: true, label: 'Command / Event', lx: 100, ly: 244, lanchor: 'start',
    },
    {
      id: 'e-sup', from: 'eng', fromSide: 'bottom', to: 'sup', toSide: 'top', x: 90,
      label: { zh: '读写配置 · 凭据 · 日志', en: 'reads/writes config · credentials · logs' },
      lx: 100, ly: 389, lanchor: 'start',
    },
    {
      id: 'e-guard', from: 'entry', fromSide: 'right', to: 'guard', toSide: 'left', y: 45,
      via: [[616, 45], [616, 194]], toOpt: { y: 194 },
    },
  ],
};
export default spec;
