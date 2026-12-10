import type { Lang, Situation } from '../content/types';

export interface Scenario {
  id: string;
  lang: Lang;
  title: string;
  role: string;
  goal: string;
  situation: Situation;
}

/** Free models come and go; the user can change this in Settings. */
export const DEFAULT_MODEL: Record<Lang, string> = {
  vi: 'google/gemma-4-31b-it:free',
  zh: 'google/gemma-4-31b-it:free',
};

export const SCENARIOS: Scenario[] = [
  { id: 'pho-stall', lang: 'vi', situation: 'food', title: 'Order phở at a street stall', role: 'a friendly woman running a phở stall on a Hanoi street', goal: 'order a bowl of phở, ask for it not spicy, and pay' },
  { id: 'dong-xuan-haggle', lang: 'vi', situation: 'shopping', title: 'Haggle at Đồng Xuân market', role: 'a stall seller at Đồng Xuân market selling T-shirts and souvenirs', goal: 'ask the price, bargain it down, and buy' },
  { id: 'grab-to-old-quarter', lang: 'vi', situation: 'transport', title: 'Grab bike to the Old Quarter', role: 'a Grab motorbike driver picking up a tourist', goal: 'confirm the destination (Old Quarter), give directions, and get off at the right place' },
  { id: 'hanoi-hotel-checkin', lang: 'vi', situation: 'hotel', title: 'Check in at a Hanoi hotel', role: 'a hotel receptionist in Hanoi', goal: 'check in with a reservation, ask about breakfast and the wifi password' },
  { id: 'bia-hoi-chat', lang: 'vi', situation: 'smalltalk', title: 'Chat at a bia hơi corner', role: 'a friendly local at a bia hơi (draught beer) corner', goal: 'make small talk: where you are from, how long you stay, what you like in Vietnam' },
  { id: 'lost-near-lake', lang: 'vi', situation: 'transport', title: 'Lost near Hoàn Kiếm Lake', role: 'a passer-by near Hoàn Kiếm Lake', goal: 'ask how to get back to your hotel and understand simple directions' },
  { id: 'pharmacy-vi', lang: 'vi', situation: 'emergency', title: 'At a pharmacy', role: 'a pharmacist in Hanoi', goal: 'explain a stomach ache and ask how to take the medicine' },
  { id: 'dumpling-shop', lang: 'zh', situation: 'food', title: 'Order at a dumpling shop', role: 'a busy server at a small dumpling (饺子) shop', goal: 'order dumplings, ask for no coriander, and pay with Alipay' },
  { id: 'didi-to-hotel', lang: 'zh', situation: 'transport', title: 'Didi ride to your hotel', role: 'a Didi driver picking up a tourist', goal: 'confirm the hotel, ask how long it takes, and get off at the right place' },
  { id: 'market-haggle-zh', lang: 'zh', situation: 'shopping', title: 'Bargain at a market', role: 'a stall seller at a souvenir market', goal: 'ask the price, bargain it down, and buy' },
  { id: 'metro-directions', lang: 'zh', situation: 'transport', title: 'Find the metro', role: 'a helpful passer-by on the street', goal: 'ask where the metro station is and which line to take' },
  { id: 'hotel-checkin-zh', lang: 'zh', situation: 'hotel', title: 'Check in at a hotel', role: 'a hotel front-desk clerk', goal: 'check in with a reservation, ask about the deposit and breakfast' },
  { id: 'tea-chat-zh', lang: 'zh', situation: 'smalltalk', title: 'Small talk at a tea house', role: 'a friendly local at a tea house', goal: 'make small talk: where you are from, how long you stay, what you like in China' },
  { id: 'pharmacy-zh', lang: 'zh', situation: 'emergency', title: 'At a pharmacy', role: 'a pharmacist', goal: 'explain a headache and fever and ask how to take the medicine' },
];
