import type { Metadata } from 'next';
import RfmView from '@/views/rfm/RfmView';
import { rfmMetadata } from '@/views/rfm/meta';

export const metadata: Metadata = rfmMetadata('zh');

export default function RfmPage() {
  return <RfmView locale="zh" />;
}
