/** UI-1: menü ikon kutuları soluk (yarı saydam zemin, renk yalnız ikonda); seçili/üzerine gelince doygun. Sınıflar tam yazılı (Tailwind taraması). */
export const KUTU_RENK: Record<string, { soluk: string; dolgun: string; hover: string }> = {
  "bg-sky-500": { soluk: "text-sky-300 [[data-tema=acik]_&]:text-sky-600", dolgun: "!bg-sky-500 !text-white", hover: "group-hover:!bg-sky-500 group-hover:!text-white" },
  "bg-violet-500": { soluk: "text-violet-300 [[data-tema=acik]_&]:text-violet-600", dolgun: "!bg-violet-500 !text-white", hover: "group-hover:!bg-violet-500 group-hover:!text-white" },
  "bg-emerald-500": { soluk: "text-emerald-300 [[data-tema=acik]_&]:text-emerald-600", dolgun: "!bg-emerald-500 !text-white", hover: "group-hover:!bg-emerald-500 group-hover:!text-white" },
  "bg-amber-500": { soluk: "text-amber-300 [[data-tema=acik]_&]:text-amber-600", dolgun: "!bg-amber-500 !text-white", hover: "group-hover:!bg-amber-500 group-hover:!text-white" },
  "bg-rose-500": { soluk: "text-rose-300 [[data-tema=acik]_&]:text-rose-600", dolgun: "!bg-rose-500 !text-white", hover: "group-hover:!bg-rose-500 group-hover:!text-white" },
  "bg-blue-500": { soluk: "text-blue-300 [[data-tema=acik]_&]:text-blue-600", dolgun: "!bg-blue-500 !text-white", hover: "group-hover:!bg-blue-500 group-hover:!text-white" },
  "bg-indigo-500": { soluk: "text-indigo-300 [[data-tema=acik]_&]:text-indigo-600", dolgun: "!bg-indigo-500 !text-white", hover: "group-hover:!bg-indigo-500 group-hover:!text-white" },
  "bg-slate-500": { soluk: "text-slate-300 [[data-tema=acik]_&]:text-slate-600", dolgun: "!bg-slate-500 !text-white", hover: "group-hover:!bg-slate-500 group-hover:!text-white" },
};
export const rozetMetni = (n: number) => (n > 99 ? "99+" : String(n));
