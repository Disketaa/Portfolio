"""Prepare a small Cyrillic/Latin SGA display font from licensed Monocraft v4.1."""

from pathlib import Path
import sys
from fontTools import subset
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont


# Original decorative numerals for the prank: SGA has no standard digits.
# Each glyph is drawn on the same five-by-seven grid as the downloaded letters.
NUMERALS = (
    "10101 00000 00100 01110 00100 00000 10101",
    "11000 01000 01010 00010 10010 10000 11111",
    "11100 00100 00101 00001 11101 10100 10100",
    "10001 10101 10101 00100 11111 00000 00100",
    "00100 01010 10001 00000 10001 01010 00100",
    "10101 10101 00000 11111 00000 10101 10101",
    "00001 00001 11001 01000 01011 00010 10010",
    "10100 10100 10100 00001 00101 00101 00101",
    "11011 01010 00000 10101 00000 01010 11011",
    "11111 00000 10001 01010 00100 01010 10001",
)


def numeral_glyph(pattern):
    pen = TTGlyphPen(None)
    for row, bits in enumerate(pattern.split()):
        y = (5 - row) * 120
        for column, bit in enumerate(bits):
            if bit != "1":
                continue
            x = column * 120
            pen.moveTo((x, y))
            pen.lineTo((x, y + 120))
            pen.lineTo((x + 120, y + 120))
            pen.lineTo((x + 120, y))
            pen.closePath()
    return pen.glyph()


def main():
    original, output = map(Path, sys.argv[1:])
    font = TTFont(original, recalcTimestamp=False)
    cmap = font.getBestCmap()
    # SGA only has 26 Latin glyphs. Cyrillic uses a playful approximate
    # one-glyph transliteration, leaving the document text intact.
    alphabet = "abcdefghijklmnopqrstuvwxyz"
    russian = "\u0430\u0431\u0432\u0433\u0434\u0435\u0451\u0436\u0437\u0438\u0439\u043a\u043b\u043c\u043d\u043e\u043f\u0440\u0441\u0442\u0443\u0444\u0445\u0446\u0447\u0448\u0449\u044a\u044b\u044c\u044d\u044e\u044f"
    aliases = ("a", "b", "v", "g", "d", "e", "e", "j", "z", "i", "j",
               "k", "l", "m", "n", "o", "p", "r", "s", "t", "u", "f",
               "h", "c", "c", "w", "w", "q", "y", "x", "e", "u", "a")
    mapping = {ord(char): cmap[0xEB40 + alphabet.index(alias)]
               for letter, alias in [*zip(alphabet, alphabet), *zip(russian, aliases)]
               for char in (letter, letter.upper())}
    digits = "0123456789"
    mapping.update({ord(number): cmap[ord(number)] for number in digits})
    for char in (" ", "\u00a0", "\u202f"):
        mapping[ord(char)] = cmap[32]
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap = mapping.copy()
    # Rename the derivative; retain original copyright and OFL name records.
    for record in font["name"].names:
        names = {1: "Galactic Prank", 2: "Regular", 3: "Galactic Prank Regular v1",
                 4: "Galactic Prank Regular", 6: "GalacticPrank-Regular",
                 16: "Galactic Prank", 17: "Regular"}
        if record.nameID in names:
            record.string = names[record.nameID]
    options = subset.Options()
    options.layout_features = []
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    compressor = subset.Subsetter(options=options)
    compressor.populate(unicodes=mapping.keys())
    compressor.subset(font)
    # Monocraft uses 120 units per pixel and nine pixels per em.
    # Match the portfolio's seven-pixel em and baseline (six above, one below).
    font["head"].unitsPerEm = 840
    font["hhea"].ascent, font["hhea"].descent, font["hhea"].lineGap = 720, -120, 0
    os2 = font["OS/2"]
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = 720, -120, 0
    os2.usWinAscent, os2.usWinDescent = 720, 120
    for glyph_name in set(mapping.values()) - {cmap[32]}:
        glyph = font["glyf"][glyph_name]
        assert not glyph.isComposite()
        glyph.coordinates.translate((0, -120))
    for number, pattern in zip(digits, NUMERALS):
        name = mapping[ord(number)]
        font["glyf"][name] = numeral_glyph(pattern)
        font["hmtx"][name] = (720, 0)
    font["hmtx"][cmap[32]] = (360, 0)
    font.flavor = "woff2"
    font.save(output)
    result = TTFont(output).getBestCmap()
    assert len(result) == len(mapping) and all(c in result for c in mapping)
    assert len({result[ord(number)] for number in digits}) == 10
    assert not {result[ord(number)] for number in digits} & {result[ord(letter)] for letter in alphabet}
    print(f"Prepared {output}: {len(result)} codepoints, {output.stat().st_size} bytes")


if __name__ == "__main__":
    main()
