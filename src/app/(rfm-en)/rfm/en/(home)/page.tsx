import type { Metadata } from 'next';
import RfmView from '@/views/rfm/RfmView';
import { rfmMetadata } from '@/views/rfm/meta';

export const metadata: Metadata = rfmMetadata('en');

export default function RfmEnPage() {
  return <RfmView locale="en" />;
}
