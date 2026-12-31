import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import RfmDocsFigure, { type RfmDocsFigureLabels } from './RfmDocsFigure';

const LOCAL_SVG = /^\/rfm\/docs\/[a-z0-9.-]+\.svg$/;

export interface RfmDocsDiagramProps {
  id?: string;
  src: string;
  alt: string;
  caption: string;
}

/**
 * MDX 正文里的图组件（在 .mdx 里直接写 <RfmDocsDiagram ... />，由 RfmDocsView 通过 MDX components 传入）。
 * 服务端构建期把 public/rfm/docs/ 下的图 SVG（scripts/rfm-diagrams.mjs 生成）内联进 HTML（图源仍是 public 下的 SVG 文件），
 * 只接受这个目录里的本地 SVG 路径；读取失败时退回普通 <img>。
 * 交互（点击放大、缩放、拖拽平移）与样式由客户端组件 RfmDocsFigure 负责；
 * labels 由 RfmDocsView 按当前语言传入。
 * id 挂在 <figure> 上，供右侧目录的图子锚点跳转。
 */
export default async function RfmDocsDiagram({
  id,
  src,
  alt,
  caption,
  labels,
}: RfmDocsDiagramProps & { labels: RfmDocsFigureLabels }) {
  let svg: string | null = null;
  if (LOCAL_SVG.test(src)) {
    try {
      svg = await readFile(join(process.cwd(), 'public', src), 'utf8');
    } catch {
      svg = null;
    }
  }

  return <RfmDocsFigure id={id} html={svg} src={src} alt={alt} caption={caption} labels={labels} />;
}
