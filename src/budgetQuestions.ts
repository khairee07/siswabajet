export interface BudgetQuestion {
  id: string;
  category: 'personal' | 'daily' | 'weekly' | 'allowance' | 'savings' | 'food' | 'emergency' | 'planning';
  en: string;
  bm: string;
}

export const BUDGET_QUESTIONS: BudgetQuestion[] = [
  // Personal Budget
  { id: 'q1', category: 'personal', en: 'I have RM50 left. Can I survive for two weeks?', bm: 'Saya ada baki RM50. Bolehkah saya bertahan selama dua minggu?' },
  { id: 'q2', category: 'personal', en: 'I receive RM500 monthly. Help me manage it.', bm: 'Saya terima RM500 sebulan. Bantu saya menguruskannya.' },
  { id: 'q3', category: 'personal', en: 'I have RM30. Create a weekly budget.', bm: 'Saya ada RM30. Cipta bajet mingguan.' },
  { id: 'q4', category: 'personal', en: 'Can I afford a RM25 dinner tonight?', bm: 'Mampu tak saya makan malam RM25 malam ni?' },
  { id: 'q5', category: 'personal', en: 'How can I reduce my campus expenses?', bm: 'Bagaimanakah saya boleh kurangkan perbelanjaan kampus?' },
  { id: 'q6', category: 'personal', en: 'How much money do I need for next month?', bm: 'Berapa banyak duit yang saya perlukan untuk bulan depan?' },

  // Daily Spending
  { id: 'q7', category: 'daily', en: 'What should my daily spending limit be?', bm: 'Berapakah had perbelanjaan harian saya?' },
  { id: 'q8', category: 'daily', en: 'I only have RM10 left until my next allowance.', bm: 'Saya hanya ada RM10 lagi sehingga elaun seterusnya.' },
  { id: 'q9', category: 'daily', en: 'How much did I spend on average per day this week?', bm: 'Berapa purata saya belanja sehari minggu ini?' },
  { id: 'q10', category: 'daily', en: 'Can I spend RM15 today without breaking my budget?', bm: 'Bolehkah saya belanja RM15 hari ini tanpa merosakkan bajet?' },
  { id: 'q11', category: 'daily', en: 'How to stop impulse buying on daily drinks?', bm: 'Bagaimana nak hentikan tabiat beli air manis setiap hari?' },

  // Weekly Budget
  { id: 'q12', category: 'weekly', en: 'If I spend RM5 per week, how long will my money last?', bm: 'Jika saya belanja RM5 seminggu, berapa lama duit saya akan bertahan?' },
  { id: 'q13', category: 'weekly', en: 'How much can I spend each week this month?', bm: 'Berapa banyak saya boleh belanja setiap minggu bulan ini?' },
  { id: 'q14', category: 'weekly', en: 'Create a strict RM60 weekly student budget.', bm: 'Cipta bajet pelajar mingguan RM60 yang ketat.' },
  { id: 'q15', category: 'weekly', en: 'How do I handle fluctuating weekly expenses?', bm: 'Bagaimanakah saya uruskan perbelanjaan mingguan yang tidak menentu?' },
  { id: 'q16', category: 'weekly', en: 'Am I spending too fast this week?', bm: 'Adakah saya berbelanja terlalu cepat minggu ini?' },

  // Monthly Allowance
  { id: 'q17', category: 'allowance', en: 'How do I stretch my PTPTN allowance for 4 months?', bm: 'Bagaimanakah saya regangkan elaun PTPTN untuk 4 bulan?' },
  { id: 'q18', category: 'allowance', en: 'How much should I set aside for fixed commitments?', bm: 'Berapa patut saya asingkan untuk komitmen tetap?' },
  { id: 'q19', category: 'allowance', en: 'My allowance is late. How do I survive this week?', bm: 'Elaun saya lambat masuk. Bagaimana nak bertahan minggu ini?' },
  { id: 'q20', category: 'allowance', en: 'How to split my monthly allowance into 4 weekly pots?', bm: 'Bagaimana nak bahagikan elaun bulanan kepada 4 tabung minggu?' },

  // Savings Goals
  { id: 'q21', category: 'savings', en: 'How much should I save every month?', bm: 'Berapa banyak yang patut saya simpan setiap bulan?' },
  { id: 'q22', category: 'savings', en: 'How long to save RM200 for emergency fund?', bm: 'Berapa lama masa untuk simpan RM200 dana kecemasan?' },
  { id: 'q23', category: 'savings', en: 'Can I save RM50 this month with my current balance?', bm: 'Bolehkah saya simpan RM50 bulan ini dengan baki semasa?' },
  { id: 'q24', category: 'savings', en: 'Tips for building a student savings habit in Malaysia.', bm: 'Tip membina tabiat menabung pelajar di Malaysia.' },

  // Food Expenses
  { id: 'q25', category: 'food', en: 'How to keep my food budget under RM150 a month?', bm: 'Bagaimana kekalkan bajet makanan bawah RM150 sebulan?' },
  { id: 'q26', category: 'food', en: 'Is cooking at home cheaper than campus cafeteria?', bm: 'Adakah masak di rumah lebih murah daripada kafe kampus?' },
  { id: 'q27', category: 'food', en: 'How to save money on GrabFood and food deliveries?', bm: 'Bagaimana jimat duit untuk GrabFood dan penghantaran makanan?' },

  // Emergency Budget
  { id: 'q28', category: 'emergency', en: 'What should I do if my laptop breaks down right now?', bm: 'Apa patut saya buat jika laptop rosak sekarang?' },
  { id: 'q29', category: 'emergency', en: 'How much emergency cash should a university student keep?', bm: 'Berapa banyak tunai kecemasan yang pelajar universiti patut simpan?' },

  // Student Financial Planning
  { id: 'q30', category: 'planning', en: 'How to split housemate utility bills fairly without awkwardness?', bm: 'Bagaimana bahagi bil utiliti rumah sewa secara adil tanpa rasa janggal?' },
  { id: 'q31', category: 'planning', en: 'What is the best way to track my daily e-wallet spending?', bm: 'Apakah cara terbaik menjejak perbelanjaan e-dompet harian saya?' },
  { id: 'q32', category: 'planning', en: 'How to balance study time with a part-time campus job?', bm: 'Bagaimana imbangi masa belajar dengan kerja sambilan kampus?' },
];
