import {
  Banknote,
  Building2,
  ChartNoAxesCombined,
  House,
  Landmark,
  ReceiptText,
} from "@/components/peylo-icons";

export type Lesson = {
  id: string;
  title: string;
  subtitle: string;
  xp: number;
  kind: "lesson" | "review" | "checkpoint";
  isReady?: boolean;
};

export type Unit = {
  id: string;
  number: number;
  title: string;
  description: string;
  color: string;
  icon: typeof Banknote;
  lessons: Lesson[];
};

const unitThemes = [
  { color: "#98C379", icon: Banknote },
  { color: "#61AFEF", icon: Landmark },
  { color: "#C678DD", icon: ChartNoAxesCombined },
  { color: "#E5C07B", icon: ReceiptText },
  { color: "#56B6C2", icon: Building2 },
  { color: "#E06C75", icon: House },
] as const;

export function getUnitTheme(index: number) {
  return unitThemes[index % unitThemes.length];
}

export const units: Unit[] = [
  {
    id: "foundations",
    number: 1,
    title: "Money Foundations",
    description: "Understand money, spending, saving, and simple budgets.",
    color: "#98C379",
    icon: Banknote,
    lessons: [
      { id: "money", title: "What is money?", subtitle: "Learn why money works", xp: 10, kind: "lesson" },
      { id: "needs", title: "Needs vs. wants", subtitle: "Make smarter tradeoffs", xp: 10, kind: "lesson" },
      { id: "saving", title: "Saving basics", subtitle: "Pay your future self", xp: 15, kind: "lesson" },
      { id: "budgeting", title: "Budgeting", subtitle: "Give every dollar a job", xp: 15, kind: "lesson" },
      { id: "foundations-review", title: "Unit review", subtitle: "Strengthen your skills", xp: 20, kind: "review" },
      { id: "foundations-checkpoint", title: "Foundations checkpoint", subtitle: "Prove your mastery", xp: 30, kind: "checkpoint" },
    ],
  },
  {
    id: "banking",
    number: 2,
    title: "Banking Basics",
    description: "Use accounts and cards with confidence.",
    color: "#61AFEF",
    icon: Landmark,
    lessons: [
      { id: "debit", title: "Debit cards", subtitle: "Spend what you have", xp: 10, kind: "lesson" },
      { id: "credit", title: "Credit cards", subtitle: "Borrow responsibly", xp: 15, kind: "lesson" },
      { id: "interest", title: "Interest", subtitle: "The cost of borrowing", xp: 15, kind: "lesson" },
      { id: "credit-score", title: "Credit scores", subtitle: "Build financial trust", xp: 20, kind: "lesson" },
    ],
  },
  {
    id: "investing",
    number: 3,
    title: "Start Investing",
    description: "Grow wealth slowly and understand risk.",
    color: "#C678DD",
    icon: ChartNoAxesCombined,
    lessons: [
      { id: "stocks", title: "Stocks", subtitle: "Own a piece of a company", xp: 15, kind: "lesson" },
      { id: "etfs", title: "ETFs", subtitle: "A basket of investments", xp: 15, kind: "lesson" },
      { id: "index-funds", title: "Index funds", subtitle: "Keep investing simple", xp: 20, kind: "lesson" },
      { id: "diversification", title: "Diversification", subtitle: "Don't bet on one thing", xp: 20, kind: "lesson" },
    ],
  },
  {
    id: "taxes",
    number: 4,
    title: "Taxes Made Simple",
    description: "Know what you pay and why.",
    color: "#E5C07B",
    icon: ReceiptText,
    lessons: [
      { id: "income-tax", title: "Income tax", subtitle: "Reading your pay stub", xp: 15, kind: "lesson" },
      { id: "sales-tax", title: "Sales tax", subtitle: "The price after the price", xp: 15, kind: "lesson" },
      { id: "returns", title: "Tax returns", subtitle: "File without the fear", xp: 20, kind: "lesson" },
    ],
  },
  {
    id: "business",
    number: 5,
    title: "Entrepreneurship",
    description: "Learn how a healthy business handles money.",
    color: "#56B6C2",
    icon: Building2,
    lessons: [
      { id: "revenue", title: "Revenue", subtitle: "Money coming in", xp: 15, kind: "lesson" },
      { id: "profit", title: "Profit", subtitle: "What the business keeps", xp: 15, kind: "lesson" },
      { id: "cash-flow", title: "Cash flow", subtitle: "Timing matters", xp: 20, kind: "lesson" },
    ],
  },
  {
    id: "real-life",
    number: 6,
    title: "Real Life Money",
    description: "Prepare for life's biggest financial choices.",
    color: "#E06C75",
    icon: House,
    lessons: [
      { id: "renting", title: "Renting", subtitle: "Understand the real cost", xp: 15, kind: "lesson" },
      { id: "mortgages", title: "Mortgages", subtitle: "Borrowing for a home", xp: 20, kind: "lesson" },
      { id: "insurance", title: "Insurance", subtitle: "Protect against big risks", xp: 20, kind: "lesson" },
      { id: "retirement", title: "Retirement", subtitle: "Start before you're ready", xp: 25, kind: "lesson" },
    ],
  },
];
