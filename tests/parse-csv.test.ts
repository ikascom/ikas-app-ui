import { expect, it } from "vitest"
import { parseCsv } from "@/lib/parse-csv"

it.each(["\n", "\r", "\r\n"])("detects separators across quoted header breaks %j", (eol) => {
  const header = '"Ürün' + eol + '""adı""; stok; kod",Fiyat'
  expect(parseCsv(header + eol + "Çanta,350")).toEqual({
    separator: ",", unclosedQuote: null, rows: [['Ürün' + eol + '"adı"; stok; kod', "Fiyat"], ["Çanta", "350"]],
  })
})
it("keeps physical error lines after a BOM, Excel hint, escaped quotes and multiline cells", () => {
  expect(parseCsv('\uFEFFsep=;\r\nAd;Not\r\nA;"x\r\ny"\r\nB;"a""b')).toEqual({
    separator: ";", unclosedQuote: 5, rows: [["Ad", "Not"], ["A", "x\r\ny"], ["B", 'a"b']],
  })
})
it("keeps blank rows, inch marks, trailing cells and tabs", () => {
  expect(parseCsv('\nBoy\tAd\tFiyat\n5" çap\t"A,B"\t\n')).toEqual({
    separator: "\t", unclosedQuote: null, rows: [[""], ["Boy", "Ad", "Fiyat"], ['5" çap', "A,B", ""]],
  })
})
