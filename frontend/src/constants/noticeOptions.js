export const NOTICE_CATEGORIES = [
  'Academic',
  'Examination',
  'Events',
  'Placement',
  'General',
  'Urgent',
];

export const TARGET_GROUP_OPTIONS = [
  { value: 'ALL', label: 'All Students & Faculty', audienceLabel: 'ALL' },
  { value: 'STUDENTS', label: 'All Students', audienceLabel: 'All Students' },
  { value: 'FIRST_YEAR', label: '1st Year Students', audienceLabel: 'First Year Students' },
  { value: 'SECOND_YEAR', label: '2nd Year Students', audienceLabel: 'Second Year Students' },
  { value: 'THIRD_YEAR', label: '3rd Year Students', audienceLabel: 'Third Year Students' },
  { value: 'FINAL_YEAR', label: 'Final Year Students', audienceLabel: 'Final Year Students' },
  { value: 'THIRD_FINAL_YEAR', label: '3rd & Final Year Students', audienceLabel: 'Third and Final Year Students' },
  { value: 'FACULTY', label: 'Faculty & Staff Only', audienceLabel: 'Faculty & Staff' },
];

export const getCategoryBadgeClass = (category) => {
  switch ((category || '').toLowerCase()) {
    case 'urgent':
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
    case 'examination':
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
    case 'events':
      return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30';
    case 'placement':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
    case 'academic':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  }
};
