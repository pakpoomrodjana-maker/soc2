import { calculateAssessment, roundPercentage } from './scoring.js';

const settings = { minOverallPercentage: 50, minCategoryPercentage: 50 };

describe('calculateAssessment', () => {
  const questions = [
    { id: 'q1', category: 'Security', correctOption: 'B' },
    { id: 'q2', category: 'Security', correctOption: 'A' },
    { id: 'q3', category: 'Availability', correctOption: 'C' },
    { id: 'q4', category: 'Availability', correctOption: 'D' },
  ];

  it('passes only when overall and every category meet the thresholds', () => {
    const result = calculateAssessment(
      questions,
      [
        { questionId: 'q1', selectedOption: 'B' },
        { questionId: 'q2', selectedOption: 'A' },
        { questionId: 'q3', selectedOption: 'C' },
        { questionId: 'q4', selectedOption: 'A' },
      ],
      settings,
    );

    expect(result.score).toBe(3);
    expect(result.percentage).toBe(75);
    expect(result.isPassed).toBe(true);
    expect(result.categories).toEqual([
      { category: 'Security', score: 2, total: 2, percentage: 100, passed: true },
      {
        category: 'Availability',
        score: 1,
        total: 2,
        percentage: 50,
        passed: true,
      },
    ]);
  });

  it('fails when the overall score passes but a category does not', () => {
    const result = calculateAssessment(
      questions,
      [
        { questionId: 'q1', selectedOption: 'B' },
        { questionId: 'q2', selectedOption: 'A' },
        { questionId: 'q3', selectedOption: 'A' },
        { questionId: 'q4', selectedOption: 'A' },
      ],
      settings,
    );

    expect(result.percentage).toBe(50);
    expect(result.isPassed).toBe(false);
    expect(result.categories.find((item) => item.category === 'Availability')).toEqual({
      category: 'Availability',
      score: 0,
      total: 2,
      percentage: 0,
      passed: false,
    });
  });

  it('fails when a category passes but the overall score does not', () => {
    const result = calculateAssessment(
      questions,
      [
        { questionId: 'q1', selectedOption: 'A' },
        { questionId: 'q2', selectedOption: 'A' },
        { questionId: 'q3', selectedOption: 'C' },
        { questionId: 'q4', selectedOption: 'A' },
      ],
      { minOverallPercentage: 60, minCategoryPercentage: 40 },
    );

    expect(result.percentage).toBe(50);
    expect(result.isPassed).toBe(false);
  });

  it('rounds percentages to two decimals', () => {
    expect(roundPercentage(1, 3)).toBe(33.33);
    expect(roundPercentage(2, 3)).toBe(66.67);
    expect(roundPercentage(0, 0)).toBe(0);
  });
});
