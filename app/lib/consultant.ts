export type ConsultantState = {
  language: "ro" | "ru";
  category?: "sofa" | "bed" | "table" | "wardrobe";
  maxWidthCm?: number;
  budgetMdl?: number;
  city?: string;
};
export type ConsultantReply = { state: ConsultantState; message: string; intent: string };

const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
export function respond(message: string, previous: ConsultantState = { language: "ro" }): ConsultantReply {
  const t = normalize(message).slice(0, 500);
  const ru = /[а-яё]/i.test(message) || previous.language === "ru" && !/[ăâîșț]/i.test(message);
  const state: ConsultantState = { ...previous, language: ru ? "ru" : "ro" };
  if (/canapea|canapele|sofa|диван/.test(t)) state.category = "sofa";
  else if (/\bpat\b|paturi|кровать|кроват/.test(t)) state.category = "bed";
  else if (/masa|mese|стол/.test(t)) state.category = "table";
  else if (/dulap|шкаф/.test(t)) state.category = "wardrobe";
  const width = t.match(/(?:latime|latimea|ширин|width)?\s*(\d+(?:[.,]\d+)?)\s*(metri|metru|meter|м(?:етр(?:а|ов)?)?|cm|см)\b/);
  if (width) {
    const n = Number(width[1].replace(",", "."));
    const cm = /^(cm|см)$/.test(width[2]) ? n : n * 100;
    if (cm >= 40 && cm <= 600) state.maxWidthCm = Math.round(cm);
  }
  const budget = t.match(/(?:buget|pana la|maximum|maxim|бюджет|до)\s*(\d[\d\s.,]*)\s*(?:lei|mdl|л(?:ей|ея)?)/);
  if (budget) {
    const n = Number(budget[1].replace(/[\s.,]/g, ""));
    if (n >= 100 && n <= 1000000) state.budgetMdl = n;
  }
  const names = { sofa: ru ? "диван" : "canapea", bed: ru ? "кровать" : "pat", table: ru ? "стол" : "masă", wardrobe: ru ? "шкаф" : "dulap" };
  if (!state.category) return { state, intent: "category", message: ru ? "Какую мебель вы ищете: диван, кровать, стол или шкаф?" : "Ce mobilier căutați: canapea, pat, masă sau dulap?" };
  const item = names[state.category];
  if (!state.maxWidthCm) return { state, intent: "width", message: ru ? `Понял, ищете ${item}. Какая максимальная ширина в сантиметрах?` : `Am înțeles, căutați o ${item}. Ce lățime maximă aveți disponibilă, în centimetri?` };
  if (!state.budgetMdl) return { state, intent: "budget", message: ru ? `Ищем ${item} шириной до ${state.maxWidthCm} см. Какой бюджет в леях?` : `Căutăm ${item} cu lățimea de maximum ${state.maxWidthCm} cm. Ce buget aveți în lei?` };
  return { state, intent: "catalog_search", message: ru ? `Ищем ${item} до ${state.maxWidthCm} см и ${state.budgetMdl} леев. Подбор моделей будет выполнен только по подтверждённым данным каталога.` : `Căutăm ${item} de maximum ${state.maxWidthCm} cm, până la ${state.budgetMdl} MDL. Recomandările vor fi afișate numai din datele confirmate ale catalogului.` };
}
