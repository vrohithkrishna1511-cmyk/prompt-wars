import { DashboardLayout } from '../components/layout/DashboardLayout';
import { ExploreItemsPage } from './ExploreItemsPage';

export function BrowseDashboardPage() {
  return (
    <DashboardLayout
      title="Browse Lost & Found Inventory"
      subtitle="Search, filter by category, location, or sort chronologically across all redacted reports"
    >
      <ExploreItemsPage embedded />
    </DashboardLayout>
  );
}
