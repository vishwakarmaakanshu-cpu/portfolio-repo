import { RASHIS, type PanchangDay } from './calc';

export type Focus = 'career' | 'money' | 'mind';

export type DailyCard = {
  rashi: string;
  index: number;
  prediction: [string, string];
  focus: Focus;
  line: [string, string];
};

const FOCUSES: Focus[] = ['career', 'money', 'mind'];

const PREDICTIONS: [string, string][] = [
  ['A steady pace works better than a sudden push.', 'आज धीरे चलना अचानक जोर लगाने से बेहतर है।'],
  ['A talk you have been avoiding can clear the air.', 'जिसे आप टाल रहे थे, वह बात आज साफ हो सकती है।'],
  ['Finish one task before you open the next.', 'एक काम खत्म करके ही दूसरा शुरू करें।'],
  ['Someone close needs a calm answer, not a quick one.', 'अपनों को जल्दी जवाब नहीं, शांत जवाब चाहिए।'],
  ['Use a delay to check the details once more.', 'देरी को विवरण जाँचने का मौका मानें।'],
  ['A direct question is more useful than a guess.', 'अनुमान से अच्छा है सीधा सवाल पूछना।'],
  ['Rest is part of the work today.', 'आराम भी आज के काम का हिस्सा है।'],
  ['Look again at an old idea before you spend.', 'खर्च से पहले पुराने विचार को फिर देखें।'],
  ['A short outing can lift the mood.', 'छोटा भ्रमण मन को हल्का कर सकता है।'],
  ['Stay with what you know, and skip a new gamble.', 'जाना-पहचाना रखें, नया दाँव न लगाएँ।'],
  ['Write it down so the meaning stays clear.', 'लिखकर रखें, तो मतलब साफ रहेगा।'],
  ['Help given freely returns in a practical way.', 'बिना माँगे दी मदद व्यावहारिक रूप से लौटती है।'],
  ['The morning is clearer than the evening for a decision.', 'फैसला सुबह ज्यादा साफ है, शाम को नहीं।'],
  ['Let one trusted person look at the plan.', 'योजना एक बार किसी भरोसेमंद को दिखा दें।'],
  ['Count twice before money changes hands.', 'पैसे का लेन-देन दो बार गिनकर करें।'],
  ['Listen for the one useful fact, then stop.', 'एक काम की बात सुनें, फिर रुक जाएँ।']
];

const LINES: Record<Focus, [string, string][]> = {
  career: [
    ['Finish the pending file before a new one.', 'नया काम शुरू करने से पहले रुका हुआ काम पूरा करें।'],
    ['A short update to the person you report to is enough.', 'जिसे आप जवाब देते हैं, उन्हें छोटा संदेश काफी है।'],
    ['Use the skill you already have.', 'जो कौशल पहले से है, उसी पर रहें।'],
    ['Do not promise a time you cannot keep.', 'जो समय न निभा सकें, वह वचन न दें।']
  ],
  money: [
    ['Pay the due you already know about.', 'जो देनदारी पता है, उसे चुकाएँ।'],
    ['A small saving beats a large plan today.', 'आज बड़ी योजना से छोटी बचत बेहतर है।'],
    ['Wait a day before a purchase you do not need.', 'गैरज़रूरी खरीद से एक दिन रुकें।'],
    ['Read the total before you agree.', 'हाँ कहने से पहले जोड़ देख लें।']
  ],
  mind: [
    ['Leave an argument that can wait.', 'जो बहस रुक सकती है, उसे अभी छोड़ें।'],
    ['A walk or a quiet hour steadies you.', 'टहलना या थोड़ी शांति मन को थामेगी।'],
    ['Do not stretch one remark into a whole story.', 'एक बात का अधिक अर्थ न निकालें।'],
    ['Sleep on time; a tired mind talks too much.', 'समय पर सोएँ; थकान में मन ज्यादा बोलता है।']
  ]
};

export function dailyCards(day: PanchangDay): DailyCard[] {
  const sun = Math.max(0, RASHIS.indexOf(day.sunRashi));
  const moon = Math.max(0, RASHIS.indexOf(day.moonRashi));
  const dateNum = day.year * 372 + day.month * 31 + day.day;
  return RASHIS.map((rashi, index) => {
    const n = dateNum + index * 13 + sun * 5 + moon * 7 + day.tithiIndex * 3;
    const focus = FOCUSES[(n + index) % FOCUSES.length];
    const lines = LINES[focus];
    return {
      rashi,
      index,
      prediction: PREDICTIONS[Math.abs(n) % PREDICTIONS.length],
      focus,
      line: lines[Math.abs(n + index * 3) % lines.length]
    };
  });
}
