export type UserRole = "user" | "admin";

export type Profile = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
};

export type QuestionOption = {
  key: string;
  text: string;
};

export type PublicQuestion = {
  id: string;
  controlCode: string;
  category: string;
  questionText: string;
  options: QuestionOption[];
};

export type AdminQuestion = PublicQuestion & {
  correctOption: string;
  explanation: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AssessmentSummary = {
  id: string;
  userId: string;
  score: number;
  total: number;
  percentage: number;
  isPassed: boolean;
  submittedAt: string | null;
};

export type CategoryResult = {
  category: string;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
};

export type AssessmentDetail = AssessmentSummary & {
  appliedMinOverall: number;
  appliedMinCategory: number;
  userName: string;
  userEmail: string;
  categories: CategoryResult[];
  answers: Array<{
    id: string;
    questionId: string;
    selectedOption: string;
    isCorrect: boolean;
    adminComment: string | null;
    question: {
      id: string;
      controlCode: string;
      category: string;
      questionText: string;
      options: QuestionOption[];
      correctOption: string;
      explanation: string;
    };
  }>;
};

export type AdminAssessment = AssessmentSummary & {
  userName: string;
  userEmail: string;
};

export type AssessmentSettings = {
  id: number | null;
  minOverallPercentage: number;
  minCategoryPercentage: number;
  updatedAt: string | null;
  updatedBy: string | null;
};

export type AdminStats = {
  totalUsers: number;
  totalAdmins: number;
  totalAssessments: number;
  totalParticipants: number;
  averageScorePercentage: number | null;
  passedAssessments: number;
  passRate: number | null;
  scoreBuckets: Array<{ label: string; count: number }>;
  categoryPerformance: Array<{
    category: string;
    correct: number;
    total: number;
    averagePercentage: number;
  }>;
  settings: {
    minOverallPercentage: number;
    minCategoryPercentage: number;
    updatedAt: string | null;
  };
};
