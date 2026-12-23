import { expect, it } from "vitest";
import { verifyQuote } from "./s01";

const source = "Rontgen toraks:\n tidak tampak infiltrat.";
it("menerima kutipan yang ada di sumber", () =>
  expect(verifyQuote({ supported: "NO", quote: "Tidak tampak  infiltrat", reason: "" }, source).supported).toBe("NO"));
it.each(["", ".", "tampak infiltrat luas", "tampak infiltrat", "ntgen toraks"])("menurunkan kutipan tidak sah %j menjadi UNSURE", (quote) =>
  expect(verifyQuote({ supported: "YES", quote, reason: "" }, source).supported).toBe("UNSURE"));
