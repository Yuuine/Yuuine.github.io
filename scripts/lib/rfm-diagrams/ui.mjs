/** 图 1 · RFM 窗口结构与弹层叠加顺序。 */
const overlayRows = [
  { id: 'ov1', kind: 'blue', title: { zh: '底部抽屉（传输 / 日志）', en: 'Bottom drawer (Transfer / Log)' } },
  { id: 'ov2', kind: 'blue', title: { zh: '文件拖入高亮层', en: 'File drop highlight' } },
  { id: 'ov3', kind: 'blue', title: { zh: 'Toast 通知（右下角，最多 4 条）', en: 'Toast notifications (bottom-right, max 4)' } },
  { id: 'ov4', kind: 'blue', title: { zh: '右键菜单 · 新建 ▾ · 面包屑省略下拉', en: 'Context menu · New ▾ · breadcrumb overflow' } },
  { id: 'ov5', kind: 'blue', title: { zh: '日志筛选下拉', en: 'Log filter dropdown' } },
  { id: 'ov6', kind: 'purple', title: { zh: '连接对话框（560 px）', en: 'Connection dialog (560 px)' } },
  { id: 'ov7', kind: 'purple', title: { zh: '主机指纹弹窗（首次 / 变更）', en: 'Host-key modal (first connect / change)' } },
  { id: 'ov8', kind: 'purple', title: { zh: '删除 · 粘贴 · 断开确认', en: 'Delete · Paste · Disconnect confirm' } },
  { id: 'ov9', kind: 'purple', title: { zh: '冲突对话框 · 更新确认 · 字体选择', en: 'Conflict · Update confirm · Font picker' } },
];
const spec = {
  name: 'ui',
  width: 880,
  height: 466,
  nodes: [
    {
      id: 'win', type: 'container', x: 16, y: 16, w: 430, h: 434,
      title: { zh: '窗口结构 · 1120×720', en: 'Window structure · 1120×720' },
    },
    {
      id: 'tabbar', type: 'box', x: 28, y: 58, w: 406, h: 40, kind: 'blue',
      title: { zh: '标题 / 标签栏 · 46 px', en: 'Title / tab bar · 46 px' }, titleSize: 15,
    },
    {
      id: 'topbar', type: 'box', x: 28, y: 106, w: 406, h: 40, kind: 'blue',
      title: { zh: '远程顶栏 · 48 px · 胶囊 / 路径 / 搜索', en: 'Remote top bar · 48 px · pill / path / search' }, titleSize: 15,
    },
    {
      id: 'nav', type: 'box', x: 28, y: 154, w: 84, h: 192, kind: 'blue',
      title: { zh: '左侧导航', en: 'Left nav' }, titleSize: 15,
      sub: { zh: '208 px', en: '208 px' },
    },
    {
      id: 'card', type: 'box', x: 120, y: 146, w: 314, h: 200, kind: 'plain', rx: 8,
    },
    {
      id: 'toolbar', type: 'box', x: 128, y: 154, w: 298, h: 40, kind: 'blue',
      title: { zh: '工具栏 · 52 px', en: 'Toolbar · 52 px' }, titleSize: 15,
    },
    {
      id: 'thead', type: 'box', x: 128, y: 202, w: 298, h: 32, kind: 'blue',
      title: { zh: '表头 · 30 px', en: 'List header · 30 px' }, titleSize: 15,
    },
    {
      id: 'list', type: 'box', x: 128, y: 242, w: 298, h: 96, kind: 'blue',
      title: { zh: '虚拟文件列表', en: 'Virtual file list' },
      sub: { zh: '行高 30 px · uniform_list', en: 'rows 30 px · uniform_list' },
    },
    {
      id: 'drawer', type: 'box', x: 28, y: 354, w: 406, h: 44, kind: 'blue', dashed: true,
      title: { zh: '底部抽屉（浮层）· 传输 / 日志 · 280 px', en: 'Bottom drawer (overlay) · Transfer / Log · 280 px' },
      titleSize: 15,
    },
    {
      id: 'statusbar', type: 'box', x: 28, y: 406, w: 406, h: 28, kind: 'grey',
      title: { zh: '全局状态栏 · 24 px · 搜索进度胶囊', en: 'Status bar · 24 px · search progress pill' }, titleSize: 14.5,
    },
    {
      id: 'stack', type: 'container', x: 462, y: 16, w: 402, h: 434,
      title: { zh: '弹层叠加顺序（自下而上）', en: 'Overlay stacking order (bottom → top)' },
    },
    ...overlayRows.map((r, i) => ({
      id: r.id, type: 'box', x: 478, y: 58 + i * 37, w: 370, h: 32, kind: r.kind,
      title: r.title, titleSize: 15, align: 'left',
    })),
    {
      id: 'legend', type: 'note', x: 478, y: 396, w: 370, h: 48,
      sub: {
        zh: '蓝：非模态浮层（1–5）· 紫：模态弹窗（6–9）\n模态层拦截背后点击；对话框宽 560 px',
        en: 'Blue: non-modal (1–5) · Purple: modal (6–9)\nblocks clicks behind; dialogs 560 px wide',
      },
    },
  ],
  edges: [],
};
export default spec;
