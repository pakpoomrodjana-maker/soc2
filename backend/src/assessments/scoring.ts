export type ScoringQuestion = {
  id: string;
  category: string;
  correctOption: string;
};

export type ScoringAnswer = {
  questionId: string;
  selectedOption: string;
};

export type ScoringSettings = {
  minOverallPercentage: number;
  minCategoryPercentage: number;
};

export type CategoryResult = {
  category: string;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
};

export type CalculatedAssessment = {
  score: number;
  total: number;
  percentage: number;
  isPassed: boolean;
  categories: CategoryResult[];
  answers: Array<{ questionId: string; isCorrect: boolean }>;
};

export function roundPercentage(value: number, total: number): number {
  if (total === 0) {
    return 0;
  }
  return Math.round((value / total) * 10_000) / 100;
}

export function calculateAssessment(
  questions: ScoringQuestion[],
  answers: ScoringAnswer[],
  settings: ScoringSettings,
): CalculatedAssessment {
  const answerByQuestion = new Map(
    answers.map((answer) => [answer.questionId, answer.selectedOption]),
  );

  const categories = new Map<string, { score: number; total: number }>();
  const checkedAnswers: Array<{ questionId: string; isCorrect: boolean }> = [];
  let score = 0;

  for (const question of questions) {
    const selectedOption = answerByQuestion.get(question.id);
    const isCorrect = selectedOption === question.correctOption;
    checkedAnswers.push({ questionId: question.id, isCorrect });

    const category = categories.get(question.category) ?? { score: 0, total: 0 };
    category.total += 1;
    if (isCorrect) {
      score += 1;
      category.score += 1;
    }
    categories.set(question.category, category);
  }

  const total = questions.length;
  const percentage = roundPercentage(score, total);
  const categoryResults = [...categories.entries()].map(([category, result]) => ({
    category,
    score: result.score,
    total: result.total,
    percentage: roundPercentage(result.score, result.total),
    passed: result.score * 100 >= settings.minCategoryPercentage * result.total,
  }));

  const overallPassed = score * 100 >= settings.minOverallPercentage * total;
  const categoriesPassed = categoryResults.every((category) => category.passed);

  return {
    score,
    total,
    percentage,
    isPassed: overallPassed && categoriesPassed,
    categories: categoryResults,
    answers: checkedAnswers,
  };
}
