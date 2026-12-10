export function formatDate(dateStr?: string) {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(dateStr?: string) {
  if (!dateStr) return '';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.max(1, Math.round(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export function confidenceColorClasses(level: string) {
  switch (level) {
    case 'High':
      return 'bg-[#C7F464] text-[#202020] border-[#202020]';
    case 'Medium':
      return 'bg-[#FFD6C2] text-[#202020] border-[#FF6B35]';
    default:
      return 'bg-[#F0445E]/15 text-[#F0445E] border-[#F0445E]';
  }
}

export function engineLabel(source?: string) {
  if (source === 'gemini-ai' || source === 'gemini') return 'Gemini Multimodal AI';
  if (source === 'demo-precomputed' || source === 'simulated-demo' || source === 'seeded') {
    return 'Simulated Demo AI';
  }
  return 'Deterministic Fallback AI';
}

export const CAMPUS_PRESET_LOCATIONS = [
  { name: 'Main Science Library', building: 'Level 3 Study Pods', lat: 37.4278, lng: -122.1704 },
  { name: 'Student Union Plaza', building: 'North Espresso Bar', lat: 37.4249, lng: -122.1709 },
  { name: 'Engineering Quad', building: 'Nvidia Auditorium', lat: 37.4285, lng: -122.1735 },
  { name: 'Gates Computer Science', building: 'Room B03', lat: 37.4301, lng: -122.1731 },
  { name: 'Bioengineering Center', building: 'West Bike Racks', lat: 37.4292, lng: -122.1748 },
  { name: 'Arrillaga Recreation Center', building: 'Main Gym Lobby', lat: 37.4264, lng: -122.1639 },
  { name: 'Medical Sciences Pavilion', building: 'Atrium Cafeteria', lat: 37.4311, lng: -122.1752 },
  { name: 'Memorial Auditorium', building: 'East Steps', lat: 37.4281, lng: -122.1665 },
];
