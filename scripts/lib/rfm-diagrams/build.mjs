/** 图 1 · 从发布流水线到应用内更新。 */
const spec = {
  name: 'build',
  width: 880,
  height: 606,
  nodes: [
    {
      id: 'pipe', type: 'container', x: 16, y: 16, w: 848, h: 168,
      title: { zh: '发布流水线 · .github/workflows/release-plz.yml', en: 'Release pipeline · .github/workflows/release-plz.yml' },
    },
    {
      id: 'b1', type: 'box', x: 28, y: 76, w: 156, h: 54, kind: 'blue',
      title: 'push main', sub: { zh: '触发 workflow', en: 'triggers workflow' },
    },
    {
      id: 'b2', type: 'box', x: 204, y: 76, w: 176, h: 54, kind: 'blue',
      title: 'release job', sub: { zh: '打 tag · 草稿 Release', en: 'tag · draft release' },
    },
    {
      id: 'b3', type: 'box', x: 468, y: 120, w: 380, h: 48, kind: 'blue',
      title: 'package job', sub: { zh: 'released=true · 打包、上传、发布', en: 'released=true · pack, upload, publish' },
    },
    {
      id: 'b4', type: 'box', x: 468, y: 58, w: 380, h: 48, kind: 'blue',
      title: 'release-pr job', sub: { zh: 'released!=true · 更新版本、开 PR', en: 'released!=true · bump version, open PR' },
    },
    {
      id: 'rel', type: 'container', x: 16, y: 212, w: 848, h: 104,
      title: { zh: 'GitHub Releases · vX.Y.Z', en: 'GitHub Releases · latest vX.Y.Z' },
    },
    {
      id: 'a1', type: 'box', x: 28, y: 254, w: 266, h: 52, kind: 'grey',
      title: 'RFM.exe', sub: { zh: '便携版 · 单文件', en: 'portable · single file' },
    },
    {
      id: 'a2', type: 'box', x: 307, y: 254, w: 266, h: 52, kind: 'grey',
      title: 'RFM-Setup.exe', sub: { zh: 'Inno Setup 安装包', en: 'Inno Setup installer' },
    },
    {
      id: 'a3', type: 'box', x: 586, y: 254, w: 266, h: 52, kind: 'purple',
      title: 'latest.json', sub: { zh: '版本 · 大小 · SHA-256', en: 'version · size · SHA-256' },
    },
    {
      id: 'app', type: 'container', x: 16, y: 356, w: 848, h: 234,
      title: { zh: '应用内更新 · 设置 → 关于与更新', en: 'In-app update · Settings → About & updates' },
    },
    {
      id: 'u1', type: 'box', x: 28, y: 416, w: 160, h: 78, kind: 'blue',
      title: { zh: '检查更新', en: 'Check for updates' },
      sub: { zh: '读取 latest.json\n比较版本', en: 'fetch latest.json\ncompare versions' },
    },
    {
      id: 'u2', type: 'box', x: 209, y: 416, w: 156, h: 78, kind: 'blue',
      title: { zh: '发现新版本', en: 'Update available' },
      sub: { zh: '版本高于当前\n状态 Available', en: 'newer than current\nstate: Available' },
    },
    {
      id: 'u3', type: 'box', x: 386, y: 416, w: 244, h: 78, kind: 'blue',
      title: { zh: '安装版 · 下载与校验', en: 'Installed · download' },
      sub: {
        zh: '下载并校验 SHA-256\n大小与哈希均匹配才落盘',
        en: 'download & verify SHA-256\nsize & hash must match',
      },
    },
    {
      id: 'u5', type: 'box', x: 651, y: 416, w: 200, h: 78, kind: 'blue',
      title: { zh: '安装并重启', en: 'Install & restart' },
      sub: {
        zh: '以 runas 静默安装\n成功后本进程退出',
        en: 'runas silent installer\napp exits on success',
      },
    },
    {
      id: 'u4', type: 'box', x: 209, y: 510, w: 244, h: 64, kind: 'grey', dashed: true,
      title: { zh: '便携版 · 不下载安装包', en: 'Portable · no download' },
      sub: { zh: '浏览器打开 Releases 页面', en: 'opens Releases in the browser' },
    },
  ],
  edges: [
    { id: 'e-b1', from: 'b1', fromSide: 'right', to: 'b2', toSide: 'left', y: 103 },
    {
      id: 'e-b2', from: 'b2', fromSide: 'right', to: 'b4', toSide: 'left', y: 94,
      via: [[432, 94], [432, 82]], toOpt: { y: 82 },
    },
    {
      id: 'e-b3', from: 'b2', fromSide: 'right', to: 'b3', toSide: 'left', y: 112,
      via: [[432, 112], [432, 144]], toOpt: { y: 144 },
    },
    {
      id: 'e-pub', from: 'b3', fromSide: 'bottom', to: 'rel', toSide: 'top', x: 755,
      label: { zh: '上传 3 个产物 · --latest', en: 'upload 3 assets · --latest' },
      lx: 745, ly: 202, lanchor: 'end',
    },
    {
      id: 'e-fetch', from: 'a3', fromSide: 'bottom', to: 'u1', toSide: 'top', x: 719,
      via: [[719, 404], [108, 404]], toOpt: { x: 108 },
      label: 'GET latest.json', lx: 709, ly: 332, lanchor: 'end',
    },
    { id: 'e-next', from: 'u1', fromSide: 'right', to: 'u2', toSide: 'left', y: 455 },
    { id: 'e-inst', from: 'u2', fromSide: 'right', to: 'u3', toSide: 'left', y: 455 },
    { id: 'e-run', from: 'u3', fromSide: 'right', to: 'u5', toSide: 'left', y: 455 },
    { id: 'e-port', from: 'u2', fromSide: 'bottom', to: 'u4', toSide: 'top', x: 287, style: 'dashed' },
  ],
};
export default spec;
