// Subset untuk data sintetis. Rujukan: https://icd.who.int/browse10/2010/en
export const ICD10: Readonly<Record<string, string>> = {
  "E11.9": "Diabetes melitus tipe 2 tanpa komplikasi",
  "H25.9": "Katarak senilis",
  I10: "Hipertensi esensial",
  "J06.9": "Infeksi saluran napas atas akut",
  "J18.9": "Pneumonia",
  "J20.9": "Bronkitis akut",
  "K30": "Dispepsia",
  "K35.8": "Apendisitis akut",
  "K80.2": "Batu kandung empedu tanpa kolesistitis",
  "M54.5": "Nyeri punggung bawah",
  "N20.0": "Batu ginjal",
  "N39.0": "Infeksi saluran kemih",
};

export const ICD_CODES: ReadonlySet<string> = new Set(Object.keys(ICD10));
