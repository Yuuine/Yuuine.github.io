import type { Metadata } from 'next';
import RfmFeaturesView from '@/views/rfm/RfmFeaturesView';
import { rfmMetadata } from '@/views/rfm/meta';

export const metadata: Metadata = rfmMetadata('en', 'features');

export default function RfmEnFeaturesPage() {
  return <RfmFeaturesView locale="en" />;
}
