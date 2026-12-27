export type AIModelConfig = {
  outline: string;
  article: string;
  cta: string;
  links: string;
  metadata: string;
  humanization: string;
  proofreading: string;
};

export type TokenUsage = {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
};

export type AIGenerationResult<T> = {
  data: T;
  model: string;
  usage?: TokenUsage;
};
