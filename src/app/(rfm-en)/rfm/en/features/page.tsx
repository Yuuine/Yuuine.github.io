import type { Metadata } from 'next';
import RfmDocsView from '@/views/rfm/RfmDocsView';
import { rfmMetadata } from '@/views/rfm/meta';

export const metadata: Metadata = rfmMetadata('en', 'features');

export default function RfmEnFeaturesPage() {
  return <RfmDocsView locale="en" slug="architecture" />;
}
