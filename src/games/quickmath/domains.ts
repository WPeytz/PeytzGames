import { generateQuestion } from './questions';
import type {
  Category,
  DomainId,
  Question,
  SeededRandom,
} from './types';

export type DomainDefinition = {
  id: DomainId;
  name: string;
  short: string;
  topics: string[];
};

export const DOMAINS: DomainDefinition[] = [
  {
    id: 'arithmetic',
    name: 'Arithmetic',
    short: 'Speed with numbers',
    topics: [
      'Mixed',
      'Addition',
      'Subtraction',
      'Multiplication',
      'Division',
      'Fractions',
      'Decimals',
      'Percentages',
      'Estimation',
      'Mental math tricks',
    ],
  },
  {
    id: 'algebra',
    name: 'Algebra',
    short: 'Manipulate structure',
    topics: [
      'Mixed',
      'Solve equations',
      'Expand',
      'Factor',
      'Simplify',
      'Quadratics',
      'Systems of equations',
      'Exponents',
      'Logarithms',
      'Inequalities',
    ],
  },
  {
    id: 'calculus',
    name: 'Calculus',
    short: 'Reason about change',
    topics: [
      'Mixed',
      'Derivatives',
      'Integrals',
      'Limits',
      'Optimization',
      'Chain rule',
      'Product rule',
      'Taylor series',
      'Differential equations',
      'Related rates',
    ],
  },
  {
    id: 'statistics',
    name: 'Statistics',
    short: 'Read noisy evidence',
    topics: [
      'Mixed',
      'Mean',
      'Median',
      'Variance',
      'Standard deviation',
      'Correlation',
      'Regression',
      'ANOVA',
      'Hypothesis testing',
      'Confidence intervals',
      'Probability distributions',
    ],
  },
  {
    id: 'probability',
    name: 'Probability',
    short: 'Calibrate intuition',
    topics: [
      'Mixed',
      'Bayes',
      'Expected value',
      'Conditional probability',
      'Permutations',
      'Combinations',
      'Independence',
      'Gambling intuition',
      'Random variables',
    ],
  },
  {
    id: 'linear-algebra',
    name: 'Linear Algebra',
    short: 'Think in vectors',
    topics: [
      'Mixed',
      'Vectors',
      'Matrices',
      'Dot product',
      'Eigenvectors',
      'Transformations',
      'Matrix multiplication',
      'Projections',
      'Determinants',
    ],
  },
  {
    id: 'logic',
    name: 'Logic',
    short: 'Make reasoning exact',
    topics: [
      'Mixed',
      'Truth tables',
      'Deduction',
      'Induction',
      'Counterexamples',
      'Logical fallacies',
      'Proofs',
      'Syllogisms',
    ],
  },
  {
    id: 'patterns',
    name: 'Pattern Recognition',
    short: 'Find the hidden rule',
    topics: [
      'Mixed',
      'Number sequences',
      'Shape sequences',
      'Matrix puzzles',
      'Analogies',
      'Hidden rules',
    ],
  },
  {
    id: 'estimation',
    name: 'Estimation',
    short: 'Get close, fast',
    topics: [
      'Mixed',
      'Fermi problems',
      'Square roots',
      'Squares',
      'Percentages',
      'Products',
    ],
  },
];

const integer = (random: SeededRandom, min: number, max: number) =>
  Math.floor(random() * (max - min + 1)) + min;
const pick = <T>(items: T[], random: SeededRandom): T =>
  items[integer(random, 0, items.length - 1)];
const round = (value: number, places = 2) =>
  Number(value.toFixed(places));
const gcd = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : gcd(b, a % b);

type Draft = Omit<Question, 'id' | 'rating' | 'domain'>;
const draft = (
  prompt: string,
  answer: string | number,
  category: string,
  options: Partial<Draft> = {},
): Draft => ({
  prompt,
  answer,
  category,
  label: category,
  ...options,
});

function arithmeticDraft(topic: string, random: SeededRandom): Draft {
  if (topic === 'Fractions') {
    const b = integer(random, 3, 12);
    const d = integer(random, 3, 12);
    const a = integer(random, 1, b - 1);
    const c = integer(random, 1, d - 1);
    const numerator = a * d + c * b;
    const denominator = b * d;
    const factor = gcd(numerator, denominator);
    return draft(
      `${a}/${b} + ${c}/${d}`,
      `${numerator / factor}/${denominator / factor}`,
      'Fractions',
      { context: 'Give the simplified fraction' },
    );
  }
  if (topic === 'Decimals') {
    const a = integer(random, 12, 999) / 10;
    const b = integer(random, 12, 999) / 10;
    return draft(`${a} + ${b}`, round(a + b, 1), 'Decimals', { tolerance: 0.01 });
  }
  if (topic === 'Percentages') {
    const percent = pick([5, 10, 12.5, 15, 20, 25, 30, 40, 75], random);
    const base = integer(random, 2, 40) * 20;
    return draft(`${percent}% of ${base}`, round((percent / 100) * base), 'Percentages');
  }
  if (topic === 'Estimation') {
    const a = integer(random, 41, 99);
    const b = integer(random, 41, 99);
    const exact = a * b;
    return draft(`Estimate ${a} × ${b}`, Math.round(exact / 100) * 100, 'Arithmetic estimation', {
      tolerance: Math.max(30, exact * 0.08),
      context: 'Within 8% counts',
    });
  }
  const near = integer(random, 11, 49) * 10 - 1;
  const add = integer(random, 12, 98);
  return draft(`${near} + ${add}`, near + add, 'Mental math tricks', {
    context: 'Compensate, then correct',
  });
}

function algebraDraft(topic: string, random: SeededRandom): Draft {
  const x = integer(random, 2, 12);
  const a = integer(random, 2, 8);
  const b = integer(random, 1, 15);
  const chosen = topic === 'Mixed'
    ? pick(DOMAINS[1].topics.slice(1), random)
    : topic;
  switch (chosen) {
    case 'Solve equations':
      return draft(`${a}x + ${b} = ${a * x + b}`, x, chosen, { context: 'Solve for x' });
    case 'Expand':
      return draft(`${a}(x + ${b})`, `${a}x+${a * b}`, chosen, {
        aliases: [`${a}x + ${a * b}`],
        context: 'Expand',
      });
    case 'Factor':
      return draft(`x² + ${a + b}x + ${a * b}`, `(x+${a})(x+${b})`, chosen, {
        aliases: [`(x+${b})(x+${a})`],
        context: 'Factor completely',
      });
    case 'Simplify':
      return draft(`${a}x + ${b}x − x`, `${a + b - 1}x`, chosen);
    case 'Quadratics':
      return draft(`x² − ${a + b}x + ${a * b} = 0`, `${a},${b}`, chosen, {
        aliases: [`${b},${a}`, `${a} and ${b}`, `${b} and ${a}`],
        context: 'Give both roots',
      });
    case 'Systems of equations':
      return draft(`x + y = ${x + b}; x − y = ${x - b}`, `${x},${b}`, chosen, {
        aliases: [`x=${x},y=${b}`],
        context: 'Give x,y',
      });
    case 'Exponents':
      return draft(`${a}³ ÷ ${a}¹`, a ** 2, chosen);
    case 'Logarithms':
      return draft(`log₂(${2 ** x})`, x, chosen);
    default:
      return draft(`${a}x + ${b} > ${a * x + b - a}`, `x>${x - 1}`, 'Inequalities', {
        aliases: [`x > ${x - 1}`],
        context: 'Solve the inequality',
      });
  }
}

function calculusDraft(topic: string, random: SeededRandom): Draft {
  const n = integer(random, 2, 6);
  const a = integer(random, 2, 7);
  const chosen = topic === 'Mixed'
    ? pick(DOMAINS[2].topics.slice(1), random)
    : topic;
  switch (chosen) {
    case 'Derivatives':
      return draft(`d/dx (${a}x^${n})`, `${a * n}x^${n - 1}`, chosen);
    case 'Integrals':
      return draft(`∫ ${a * n}x^${n - 1} dx`, `${a}x^${n}+C`, chosen);
    case 'Limits':
      return draft(`lim x→${a} (x² − ${a ** 2})/(x − ${a})`, 2 * a, chosen);
    case 'Optimization':
      return draft(`Max of −x² + ${2 * a}x + 3 occurs at x = ?`, a, chosen);
    case 'Chain rule':
      return draft(`d/dx (${a}x + 1)^${n}`, `${a * n}(${a}x+1)^${n - 1}`, chosen);
    case 'Product rule':
      return draft(`d/dx (x² · x^${n})`, `${n + 2}x^${n + 1}`, chosen);
    case 'Taylor series':
      return draft(`Coefficient of x² in eˣ`, '1/2', chosen, { aliases: ['0.5'] });
    case 'Differential equations':
      return draft(`dy/dx = ${a}y, y(0)=1`, `e^(${a}x)`, chosen, {
        aliases: [`e^${a}x`, `e^{${a}x}`],
      });
    default:
      return draft(`Circle radius grows ${a} cm/s. At r=${n}, dA/dt = ?π`, 2 * n * a, 'Related rates', {
        context: 'Enter the coefficient of π',
      });
  }
}

function statisticsDraft(topic: string, random: SeededRandom): Draft {
  const chosen = topic === 'Mixed'
    ? pick(DOMAINS[3].topics.slice(1), random)
    : topic;
  const a = integer(random, 2, 7);
  const values = [a, a + 2, a + 4, a + 6, a + 8];
  switch (chosen) {
    case 'Mean':
      return draft(`Mean of ${values.join(', ')}`, a + 4, chosen);
    case 'Median':
      return draft(`Median of ${[a + 8, a, a + 6, a + 2, a + 4].join(', ')}`, a + 4, chosen);
    case 'Variance':
      return draft(`Population variance of 2, 4, 6`, round(8 / 3, 2), chosen, { tolerance: 0.02 });
    case 'Standard deviation':
      return draft(`Population SD if variance = ${a ** 2}`, a, chosen);
    case 'Correlation':
      return draft('If every x increase matches a proportional y increase, r = ?', 1, chosen);
    case 'Regression':
      return draft(`ŷ = ${a} + ${a + 1}x. Predict at x=3`, a + (a + 1) * 3, chosen);
    case 'ANOVA':
      return draft('ANOVA primarily compares…', 'group means', chosen, {
        choices: ['Group means', 'Two medians', 'Sample sizes', 'Correlations'],
      });
    case 'Hypothesis testing':
      return draft('p = 0.03, α = 0.05. Decision?', 'reject h0', chosen, {
        aliases: ['reject', 'reject null'],
        choices: ['Reject H0', 'Fail to reject H0'],
      });
    case 'Confidence intervals':
      return draft('A 95% CI excludes 0. Significant at 5%?', 'yes', chosen, {
        choices: ['Yes', 'No'],
      });
    default:
      return draft('Which distribution models successes in n trials?', 'binomial', 'Probability distributions', {
        choices: ['Binomial', 'Normal', 'Uniform', 'Exponential'],
      });
  }
}

function probabilityDraft(topic: string, random: SeededRandom): Draft {
  const chosen = topic === 'Mixed'
    ? pick(DOMAINS[4].topics.slice(1), random)
    : topic;
  const n = integer(random, 5, 9);
  const r = integer(random, 2, Math.min(4, n - 1));
  const factorial = (value: number) =>
    Array.from({ length: value }, (_, index) => index + 1).reduce((a, b) => a * b, 1);
  switch (chosen) {
    case 'Bayes':
      return draft('P(A)=0.2, P(B|A)=0.5, P(B)=0.25. P(A|B)?', 0.4, chosen, { tolerance: 0.01 });
    case 'Expected value':
      return draft('50% win £10, 50% lose £4. Expected value?', 3, chosen);
    case 'Conditional probability':
      return draft('P(A∩B)=0.18 and P(B)=0.6. P(A|B)?', 0.3, chosen, { tolerance: 0.01 });
    case 'Permutations':
      return draft(`${n}P${r}`, factorial(n) / factorial(n - r), chosen);
    case 'Combinations':
      return draft(`${n}C${r}`, factorial(n) / (factorial(r) * factorial(n - r)), chosen);
    case 'Independence':
      return draft('P(A)=.4, P(B)=.5, P(A∩B)=.2. Independent?', 'yes', chosen, {
        choices: ['Yes', 'No'],
      });
    case 'Gambling intuition':
      return draft('Roulette lands red 6 times. Next spin is more likely black?', 'no', chosen, {
        choices: ['No', 'Yes'],
        context: 'Assume a fair wheel',
      });
    default:
      return draft('X is 0 or 1 with equal chance. E[X]?', 0.5, 'Random variables', { tolerance: 0.01 });
  }
}

function linearAlgebraDraft(topic: string, random: SeededRandom): Draft {
  const chosen = topic === 'Mixed'
    ? pick(DOMAINS[5].topics.slice(1), random)
    : topic;
  const a = integer(random, 2, 6);
  const b = integer(random, 2, 6);
  switch (chosen) {
    case 'Vectors':
      return draft(`Magnitude of (${a}, ${b})`, round(Math.hypot(a, b), 2), chosen, { tolerance: 0.02 });
    case 'Matrices':
      return draft('A 3×2 matrix has how many entries?', 6, chosen);
    case 'Dot product':
      return draft(`(${a}, ${b}) · (${b}, ${a})`, 2 * a * b, chosen);
    case 'Eigenvectors':
      return draft('For diagonal matrix diag(2,3), eigenvector for λ=2?', '(1,0)', chosen, {
        aliases: ['1,0', '[1,0]'],
      });
    case 'Transformations':
      return draft('90° CCW rotation sends (1,0) to…', '(0,1)', chosen, {
        aliases: ['0,1', '[0,1]'],
      });
    case 'Matrix multiplication':
      return draft(`[[${a},${b}]] · [[2],[3]]`, 2 * a + 3 * b, chosen);
    case 'Projections':
      return draft(`Projection of (${a},${b}) onto x-axis`, `(${a},0)`, chosen, {
        aliases: [`${a},0`, `[${a},0]`],
      });
    default:
      return draft(`det [[${a},${b}],[1,2]]`, 2 * a - b, 'Determinants');
  }
}

function logicDraft(topic: string, random: SeededRandom): Draft {
  const chosen = topic === 'Mixed'
    ? pick(DOMAINS[6].topics.slice(1), random)
    : topic;
  const questions: Record<string, Draft> = {
    'Truth tables': draft('P=true, Q=false. P AND (NOT Q)?', 'true', chosen, {
      choices: ['True', 'False'],
    }),
    Deduction: draft('All A are B. No B are C. Can any A be C?', 'no', chosen, {
      choices: ['No', 'Yes', 'Not enough information'],
    }),
    Induction: draft('1+3+…+(2n−1)=n². Next inductive step adds…', '2n+1', chosen),
    Counterexamples: draft('Counterexample to “all primes are odd”', 2, chosen),
    'Logical fallacies': draft('“After X, therefore because of X” is…', 'post hoc', chosen, {
      choices: ['Post hoc', 'Straw man', 'Ad hominem', 'False dilemma'],
    }),
    Proofs: draft('If n is even, n² is…', 'even', chosen, {
      choices: ['Even', 'Odd', 'Prime'],
    }),
    Syllogisms: draft('All coders think. Ada codes. Therefore Ada…', 'thinks', chosen, {
      choices: ['Thinks', 'Does not think', 'Might not think'],
    }),
  };
  return questions[chosen];
}

function patternDraft(topic: string, random: SeededRandom): Draft {
  const chosen = topic === 'Mixed'
    ? pick(DOMAINS[7].topics.slice(1), random)
    : topic;
  const n = integer(random, 2, 6);
  switch (chosen) {
    case 'Number sequences':
      return draft(`${n}, ${n * 2}, ${n * 4}, ${n * 8}, ?`, n * 16, chosen);
    case 'Shape sequences':
      return draft('○ △ □ ○ △ ?', 'square', chosen, {
        choices: ['Square', 'Circle', 'Triangle', 'Diamond'],
      });
    case 'Matrix puzzles':
      return draft(`2  3  6\n4  5  20\n${n}  7  ?`, n * 7, chosen, {
        context: 'Each row follows the same rule',
      });
    case 'Analogies':
      return draft('Bird : flock :: fish : ?', 'school', chosen, {
        choices: ['School', 'Pack', 'Swarm', 'Herd'],
      });
    default:
      return draft('2→6, 3→12, 4→20, 5→?', 30, 'Hidden rules');
  }
}

function estimationDraft(topic: string, random: SeededRandom): Draft {
  const chosen = topic === 'Mixed'
    ? pick(DOMAINS[8].topics.slice(1), random)
    : topic;
  switch (chosen) {
    case 'Fermi problems':
      return draft('Piano tuners in London?', 100, chosen, {
        tolerance: 80,
        context: 'Order-of-magnitude answer · 20–180 accepted',
      });
    case 'Square roots': {
      const n = integer(random, 30, 90);
      return draft(`Estimate √${n} to 1 decimal`, round(Math.sqrt(n), 1), chosen, { tolerance: 0.11 });
    }
    case 'Squares': {
      const n = integer(random, 13, 39);
      return draft(`Estimate ${n}²`, n ** 2, chosen, { tolerance: n ** 2 * 0.05, context: 'Within 5% counts' });
    }
    case 'Percentages': {
      const p = integer(random, 7, 19);
      const n = integer(random, 20, 90) * 10;
      return draft(`Estimate ${p}% of ${n}`, round((p / 100) * n), chosen, { tolerance: n * 0.025 });
    }
    default: {
      const a = integer(random, 41, 59);
      const b = integer(random, 41, 59);
      return draft(`Estimate ${a} × ${b}`, a * b, 'Products', {
        tolerance: a * b * 0.08,
        context: 'Within 8% counts',
      });
    }
  }
}

export function generateDomainQuestion(
  domain: DomainId,
  topic: string,
  playerRating: number,
  random: SeededRandom,
  recentPrompts: string[],
): Question {
  if (
    domain === 'arithmetic' &&
    ['Mixed', 'Addition', 'Subtraction', 'Multiplication', 'Division'].includes(topic)
  ) {
    const category = topic.toLowerCase() as Category;
    return generateQuestion(playerRating, category, random, recentPrompts);
  }

  const makers: Record<DomainId, (topic: string, random: SeededRandom) => Draft> = {
    arithmetic: arithmeticDraft,
    algebra: algebraDraft,
    calculus: calculusDraft,
    statistics: statisticsDraft,
    probability: probabilityDraft,
    'linear-algebra': linearAlgebraDraft,
    logic: logicDraft,
    patterns: patternDraft,
    estimation: estimationDraft,
  };
  let result = makers[domain](topic, random);
  for (let attempt = 0; attempt < 6 && recentPrompts.includes(result.prompt); attempt += 1) {
    result = makers[domain](topic, random);
  }
  const level = Math.max(0, Math.min(8, Math.floor((playerRating - 700) / 175)));
  return {
    ...result,
    id: `${Date.now()}-${Math.floor(random() * 1_000_000)}`,
    domain,
    rating: 780 + level * 160 + integer(random, -40, 40),
  };
}

export function isCorrectAnswer(question: Question, submitted: string): boolean {
  const normalize = (value: string | number) =>
    String(value)
      .trim()
      .toLowerCase()
      .replace(/[−–—]/g, '-')
      .replace(/[×·]/g, '*')
      .replace(/\s+/g, '')
      .replace(/^\+/, '');
  const normalized = normalize(submitted);
  const accepted = [question.answer, ...(question.aliases ?? [])].map(normalize);
  if (accepted.includes(normalized)) return true;
  const numericSubmitted = Number(normalized.replace(/,/g, ''));
  const numericAnswer = Number(question.answer);
  return (
    Number.isFinite(numericSubmitted) &&
    Number.isFinite(numericAnswer) &&
    Math.abs(numericSubmitted - numericAnswer) <= (question.tolerance ?? 0.000001)
  );
}
