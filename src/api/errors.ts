interface ApiError {
  response?: {
    data?: {
      message?: string;
    } | string;
  };
}

export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  const data = (error as ApiError).response?.data;
  if (typeof data === 'string') return data;
  return data?.message || fallback;
};
