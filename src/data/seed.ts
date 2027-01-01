import type {
  BoardData,
  Card,
  ChecklistItem,
  Label,
  Member,
  Priority,
} from '../types';
import { addDaysKey, toDateKey } from '../core/dates';

export const BOARD_VERSION = 1;

const LABELS: Label[] = [
  { id: 'l-research', name: 'Research', color: 'sky' },
  { id: 'l-design', name: 'Design', color: 'violet' },
  { id: 'l-copy', name: 'Copy', color: 'rose' },
  { id: 'l-eng', name: 'Engineering', color: 'teal' },
  { id: 'l-growth', name: 'Growth', color: 'amber' },
  { id: 'l-bugs', name: 'Bugs', color: 'coral' },
];

const MEMBERS: Member[] = [
  { id: 'm-maya', name: 'Maya Chen', role: 'Product Lead', color: '#C85A3B', initials: 'MC' },
  { id: 'm-jonas', name: 'Jonas Reed', role: 'Brand & Product Design', color: '#3E7C6B', initials: 'JR' },
  { id: 'm-priya', name: 'Priya Nair', role: 'Engineering', color: '#6A5AA8', initials: 'PN' },
  { id: 'm-theo', name: 'Theo Martins', role: 'Growth & Content', color: '#A8762A', initials: 'TM' },
];

interface SeedCardInput {
  id: string;
  title: string;
  description: string;
  labels: string[];
  priority: Priority;
  dueInDays: number | null;
  assignee: string;
  checklist?: Array<[string, boolean]>;
  createdDaysAgo: number;
}

function makeCard(input: SeedCardInput, now: Date): Card {
  const checklist: ChecklistItem[] = (input.checklist ?? []).map(([text, done], index) => ({
    id: `${input.id}-step-${index + 1}`,
    text,
    done,
  }));
  return {
    id: input.id,
    title: input.title,
    description: input.description,
    labelIds: input.labels,
    priority: input.priority,
    dueDate: input.dueInDays === null ? null : addDaysKey(input.dueInDays, now),
    assigneeId: input.assignee,
    checklist,
    createdAt: new Date(
      now.getTime() - input.createdDaysAgo * 24 * 60 * 60 * 1000,
    ).toISOString(),
  };
}

const SEED_CARDS: Record<string, SeedCardInput[]> = {
  backlog: [
    {
      id: 'c-pillars',
      title: 'Define launch messaging pillars',
      description: 'Turn the positioning work into three crisp pillars the whole launch can rally behind.',
      labels: ['l-copy', 'l-growth'],
      priority: 'medium',
      dueInDays: 6,
      assignee: 'm-theo',
      checklist: [
        ['Audit competitor messages', true],
        ['Draft the three pillars', false],
        ['Pressure-test with sales', false],
      ],
      createdDaysAgo: 12,
    },
    {
      id: 'c-beta',
      title: 'Plan beta tester invite flow',
      description: 'Map the invite, onboarding and feedback loop for the first 50 beta testers.',
      labels: ['l-research', 'l-design'],
      priority: 'low',
      dueInDays: 9,
      assignee: 'm-jonas',
      checklist: [
        ['Outline invite touchpoints', false],
        ['Sketch the welcome email', false],
      ],
      createdDaysAgo: 10,
    },
    {
      id: 'c-pricing',
      title: 'Draft pricing FAQ',
      description: 'Answer the five questions prospects keep asking about plans and switching.',
      labels: ['l-copy'],
      priority: 'low',
      dueInDays: null,
      assignee: 'm-maya',
      createdDaysAgo: 8,
    },
    {
      id: 'c-partners',
      title: 'Explore launch-week partnerships',
      description: 'Shortlist five complementary tools for a co-marketing swap in launch week.',
      labels: ['l-growth'],
      priority: 'medium',
      dueInDays: 12,
      assignee: 'm-theo',
      checklist: [['Longlist ten potential partners', false]],
      createdDaysAgo: 6,
    },
  ],
  progress: [
    {
      id: 'c-onboarding',
      title: 'Refine onboarding copy',
      description: 'Tighten the first-run experience so a new team reaches its first board in under two minutes.',
      labels: ['l-copy', 'l-design'],
      priority: 'high',
      dueInDays: 0,
      assignee: 'm-maya',
      checklist: [
        ['Map the current onboarding steps', true],
        ['Rewrite the welcome screen', true],
        ['Edit empty-state microcopy', false],
        ['Review with support team', false],
      ],
      createdDaysAgo: 14,
    },
    {
      id: 'c-tour',
      title: 'Build interactive product tour',
      description: 'A four-step tour that shows drag-and-drop, filtering and sharing in context.',
      labels: ['l-eng', 'l-design'],
      priority: 'urgent',
      dueInDays: 2,
      assignee: 'm-priya',
      checklist: [
        ['Finalize tour script', true],
        ['Implement step anchors', false],
        ['Add keyboard navigation', false],
        ['Polish transitions', false],
      ],
      createdDaysAgo: 9,
    },
    {
      id: 'c-email',
      title: 'Design launch email series',
      description: 'Three-email sequence for the waitlist: teaser, invite and launch-day reminder.',
      labels: ['l-design', 'l-copy'],
      priority: 'high',
      dueInDays: 3,
      assignee: 'm-jonas',
      checklist: [
        ['Wireframe email one', false],
        ['Illustrate the header art', false],
        ['Hand off to lifecycle', false],
      ],
      createdDaysAgo: 7,
    },
  ],
  review: [
    {
      id: 'c-hero',
      title: 'Landing page hero section',
      description: 'New headline, product still and social proof strip. Ready for a final copy and design pass.',
      labels: ['l-design', 'l-copy'],
      priority: 'high',
      dueInDays: 1,
      assignee: 'm-jonas',
      checklist: [
        ['Hero headline options', true],
        ['Desktop and mobile layouts', true],
        ['Social proof strip', true],
        ['Final accessibility check', false],
      ],
      createdDaysAgo: 11,
    },
    {
      id: 'c-analytics',
      title: 'Set up launch analytics events',
      description: 'Track activation, invite opens and board creation without adding noise to the dashboard.',
      labels: ['l-eng'],
      priority: 'medium',
      dueInDays: 4,
      assignee: 'm-priya',
      checklist: [
        ['Define event taxonomy', true],
        ['Instrument signup flow', true],
        ['Validate dashboards', false],
      ],
      createdDaysAgo: 8,
    },
    {
      id: 'c-partner-post',
      title: 'Partner announcement post',
      description: 'Co-authored blog post with Northwind to introduce the integration.',
      labels: ['l-copy', 'l-growth'],
      priority: 'medium',
      dueInDays: 5,
      assignee: 'm-theo',
      checklist: [
        ['Collect quotes from Northwind', true],
        ['Legal review', false],
      ],
      createdDaysAgo: 5,
    },
    {
      id: 'c-qa',
      title: 'QA pass on signup flow',
      description: 'Check every validation state, error message and edge case before the tour ships.',
      labels: ['l-eng', 'l-bugs'],
      priority: 'urgent',
      dueInDays: 0,
      assignee: 'm-priya',
      checklist: [
        ['Test email validation', true],
        ['Verify error states', false],
        ['Check mobile browsers', false],
        ['Sign off with product', false],
      ],
      createdDaysAgo: 4,
    },
  ],
  done: [
    {
      id: 'c-goals',
      title: 'Lock launch date and goals',
      description: 'Align leadership on the date, primary metric and the non-goals for launch.',
      labels: ['l-research'],
      priority: 'medium',
      dueInDays: -3,
      assignee: 'm-maya',
      checklist: [
        ['Interview five stakeholders', true],
        ['Draft launch goals', true],
        ['Get final sign-off', true],
      ],
      createdDaysAgo: 21,
    },
    {
      id: 'c-brand',
      title: 'Create brand asset pack',
      description: 'Logos, color tokens and social templates packaged for partners and press.',
      labels: ['l-design'],
      priority: 'low',
      dueInDays: -1,
      assignee: 'm-jonas',
      checklist: [
        ['Export logo variations', true],
        ['Prepare social templates', true],
      ],
      createdDaysAgo: 16,
    },
    {
      id: 'c-feedback-tool',
      title: 'Choose beta feedback tool',
      description: 'Compared three tools against security, pricing and in-app survey needs.',
      labels: ['l-research', 'l-eng'],
      priority: 'low',
      dueInDays: -4,
      assignee: 'm-priya',
      createdDaysAgo: 18,
    },
    {
      id: 'c-waitlist',
      title: 'Confirm waitlist incentive',
      description: 'Early-access teams get three months of the Growth plan. Copy is approved.',
      labels: ['l-growth', 'l-copy'],
      priority: 'medium',
      dueInDays: -2,
      assignee: 'm-theo',
      checklist: [['Draft incentive options', true], ['Confirm with finance', true]],
      createdDaysAgo: 13,
    },
  ],
};

/** Build a fresh copy of the sample board, with dates relative to `now`. */
export function createSeedBoard(now: Date = new Date()): BoardData {
  const cards: Record<string, Card> = {};
  const columnOrder = ['backlog', 'progress', 'review', 'done'];

  for (const columnId of columnOrder) {
    for (const input of SEED_CARDS[columnId]) {
      cards[input.id] = makeCard(input, now);
    }
  }

  return {
    title: 'Product Launch',
    description: 'Everything we need to take Tandem from waitlist to launch day.',
    columns: [
      {
        id: 'backlog',
        title: 'Backlog',
        accent: 'slate',
        cardIds: SEED_CARDS.backlog.map((item) => item.id),
      },
      {
        id: 'progress',
        title: 'In Progress',
        accent: 'amber',
        cardIds: SEED_CARDS.progress.map((item) => item.id),
      },
      {
        id: 'review',
        title: 'In Review',
        accent: 'violet',
        cardIds: SEED_CARDS.review.map((item) => item.id),
      },
      {
        id: 'done',
        title: 'Done',
        accent: 'green',
        cardIds: SEED_CARDS.done.map((item) => item.id),
      },
    ],
    cards,
    labels: LABELS.map((label) => ({ ...label })),
    members: MEMBERS.map((member) => ({ ...member })),
  };
}

/** ISO timestamp helper re-exported for convenience in tests and mocks. */
export function nowIso(now: Date = new Date()): string {
  return now.toISOString();
}

/** Expose the calendar key for the seed day (handy for debugging due dates). */
export function seedToday(now: Date = new Date()): string {
  return toDateKey(now);
}
