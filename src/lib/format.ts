// Date formatting for screen text. Money lives with Price, because the currency
// and the tabular numerals travel together.

export const dateTime = (iso: string) => {
  const parsed = new Date(iso);

  if (Number.isNaN(parsed.getTime())) return '';

  return parsed.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const currentMonthLabel = () => {
  const month = new Date().toLocaleDateString('pt-BR', { month: 'long' });

  return month.charAt(0).toUpperCase() + month.slice(1);
};
