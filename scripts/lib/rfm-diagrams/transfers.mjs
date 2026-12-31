/** 图 1 · 根任务状态与流转。 */
const spec = {
  name: 'transfers',
  width: 880,
  height: 364,
  nodes: [
    {
      id: 'queued', type: 'box', x: 16, y: 44, w: 120, h: 58, kind: 'blue',
      title: 'Queued', sub: { zh: '等待调度', en: 'waiting' },
    },
    {
      id: 'preparing', type: 'box', x: 216, y: 44, w: 176, h: 58, kind: 'blue',
      title: 'Preparing', sub: { zh: '扫描根任务', en: 'scanning root task' },
    },
    {
      id: 'running', type: 'box', x: 460, y: 44, w: 176, h: 58, kind: 'blue',
      title: 'Running', sub: { zh: '串行执行条目', en: 'one item at a time' },
    },
    {
      id: 'done', type: 'box', x: 728, y: 44, w: 136, h: 58, kind: 'grey',
      title: 'Done', sub: { zh: '全部完成', en: 'all completed' },
    },
    {
      id: 'conflict', type: 'box', x: 460, y: 150, w: 176, h: 58, kind: 'purple',
      title: 'ConflictPending', sub: { zh: '等待冲突选择', en: 'waiting for choice' },
    },
    {
      id: 'waiting', type: 'box', x: 460, y: 256, w: 176, h: 58, kind: 'purple',
      title: 'WaitingReconnect', sub: { zh: '等待重连', en: 'waiting to reconnect' },
    },
    {
      id: 'canceled', type: 'box', x: 728, y: 150, w: 136, h: 58, kind: 'grey',
      title: 'Canceled', sub: { zh: '用户取消', en: 'user cancelled' },
    },
    {
      id: 'failed', type: 'box', x: 728, y: 256, w: 136, h: 58, kind: 'red',
      title: 'Failed', sub: { zh: '任一条目失败', en: 'any item failed' },
    },
    {
      id: 'note', type: 'note', x: 96, y: 170, w: 184, h: 88,
      sub: {
        zh: '每个标签同一时刻\n只有一个活动条目\n扫描失败直接 Failed',
        en: 'One active item per tab\nScan failure → Failed',
      },
    },
  ],
  edges: [
    {
      id: 'e1', from: 'queued', fromSide: 'right', to: 'preparing', toSide: 'left', y: 73,
      label: { zh: '开始扫描', en: 'start scan' }, lx: 176, ly: 64,
    },
    {
      id: 'e2', from: 'preparing', fromSide: 'right', to: 'running', toSide: 'left', y: 73,
      label: { zh: '扫描完成', en: 'scanned' }, lx: 426, ly: 64,
    },
    {
      id: 'e3', from: 'running', fromSide: 'right', to: 'done', toSide: 'left', y: 58,
      label: { zh: '全部成功', en: 'all done' }, lx: 682, ly: 49,
    },
    {
      id: 'e4', from: 'running', fromSide: 'bottom', to: 'conflict', toSide: 'top', x: 520,
      label: { zh: '同名目标', en: 'target exists' }, lx: 510, ly: 130, lanchor: 'end',
    },
    {
      id: 'e5', from: 'conflict', fromSide: 'top', to: 'running', toSide: 'bottom', x: 576,
      label: { zh: '冲突已选', en: 'conflict choice' }, lx: 586, ly: 120, lanchor: 'start',
    },
    {
      id: 'e6', from: 'running', fromSide: 'left', to: 'waiting', toSide: 'left', y: 84,
      via: [[428, 84], [428, 285]], toOpt: { y: 285 },
      label: { zh: '连接丢失', en: 'connection lost' }, lx: 418, ly: 180, lanchor: 'end',
    },
    {
      id: 'e7', from: 'waiting', fromSide: 'right', to: 'running', toSide: 'right', y: 268,
      via: [[684, 268], [684, 80]], toOpt: { y: 80 },
      label: { zh: '同一配置重连', en: 'reconnected' }, lx: 690, ly: 224, lbg: true,
    },
    {
      id: 'e8', from: 'running', fromSide: 'right', to: 'failed', toSide: 'left', y: 90,
      via: [[668, 90], [668, 299]], toOpt: { y: 299 },
      label: { zh: '任一条目失败', en: 'any item failed' }, lx: 658, ly: 142, lanchor: 'end', lbg: true,
    },
    {
      id: 'e9', from: 'running', fromSide: 'right', to: 'canceled', toSide: 'left', y: 68,
      via: [[696, 68], [696, 179]], toOpt: { y: 179 },
      label: { zh: '取消根任务', en: 'cancel root' }, lx: 706, ly: 140, lanchor: 'start',
    },
    {
      id: 'e10', from: 'waiting', fromSide: 'right', to: 'failed', toSide: 'left', y: 285,
      label: { zh: '会话被关闭 / 换配置', en: 'session closed / profile changed' }, lx: 682, ly: 248, lbg: true,
    },
    {
      id: 'e11', from: 'failed', fromSide: 'bottom', to: 'queued', toSide: 'bottom', x: 796,
      via: [[796, 332], [76, 332]], toOpt: { x: 76 }, style: 'dashed',
      label: { zh: '手动重试 retry_root / retry_item', en: 'manual retry retry_root / retry_item' },
      lx: 440, ly: 352,
    },
  ],
};
export default spec;
