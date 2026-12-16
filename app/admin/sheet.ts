import Papa from "papaparse";
export async function sheet(file: File) {
  if (file.size > 10 * 1024 * 1024) throw Error("Limita este de 10 MB.");
  if (!/\.xlsx$/i.test(file.name)) return file;
  const read = (await import("read-excel-file")).default;
  const rows = await read(file);
  if (rows.length < 2 || rows.length > 5001 || rows[0].length > 64)
    throw Error(
      "Prima foaie trebuie să aibă antet și 1–5.000 de rânduri, maximum 64 de coloane.",
    );
  const headers = rows[0].map((v) =>
    String(v ?? "")
      .trim()
      .toLowerCase(),
  );
  if (headers.includes("") || new Set(headers).size !== headers.length)
    throw Error("Antet gol sau duplicat.");
  return new File([Papa.unparse(rows)], file.name.replace(/\.xlsx$/i, ".csv"), {
    type: "text/csv",
  });
}
