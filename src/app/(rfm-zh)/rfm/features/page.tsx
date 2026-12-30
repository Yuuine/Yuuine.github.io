import type { Metadata } from 'next';
import RfmDocsView from '@/views/rfm/RfmDocsView';
import { rfmMetadata } from '@/views/rfm/meta';

export const metadata: Metadata = rfmMetadata('zh', 'features');

export default function RfmFeaturesPage() {
  return <RfmDocsView locale="zh" slug="architecture" />;
}
