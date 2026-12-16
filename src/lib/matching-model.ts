export const modelId = "Xenova/multilingual-e5-small";
export const modelRevision = "761b726dd34fb83930e26aab4e9ac3899aa1fa78";
export const modelVersion = `${modelId}@${modelRevision}:q8:v1`;
export const validVector = (input: unknown): input is number[] =>
  Array.isArray(input) && input.length === 384 && input.every(Number.isFinite);
