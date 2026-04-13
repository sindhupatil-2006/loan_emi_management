// EMI calculation utility
export const calculateEMI = (amount, interest, tenure) => {
  const monthlyRate = interest / 12 / 100;
  const emi = (amount * monthlyRate * Math.pow(1 + monthlyRate, tenure)) /
              (Math.pow(1 + monthlyRate, tenure) - 1);
  return Math.round(emi * 100) / 100;
};