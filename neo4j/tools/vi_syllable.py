"""Vietnamese syllable check (structure only: onset + rhyme + at most one tone)."""
import unicodedata

TONE_MARKS = {"̀", "́", "̉", "̃", "̣"}
ONSETS = ["ngh", "ng", "nh", "ch", "gh", "gi", "kh", "ph", "qu", "th", "tr",
          "b", "c", "d", "đ", "g", "h", "k", "l", "m", "n", "p", "r", "s", "t", "v", "x", ""]
RHYMES = set("""
a ac ach ai am an ang anh ao ap at au ay
ăc ăm ăn ăng ăp ăt
âc âm ân âng âp ât âu ây
e ec em en eng eo ep et
ê êch êm ên ênh êp êt êu
i ia ich iêc iêm iên iêng iêp iêt iêu im in inh ip it iu
o oa oac oach oai oam oan oang oanh oao oap oat oay oăc oăm oăn oăng oăt oc oe oen oeo oet oi om on ong ooc oong op ot
ô ôc ôi ôm ôn ông ôp ôt
ơ ơi ơm ơn ơp ơt
u ua uân uâng uât uây uc uê uêch uênh ui um un ung uơ uôc uôi uôm uôn uông uôt up ut uy uya uych uyên uyêt uynh uyt uyu
ư ưa ưc ưi ưm ưn ưng ưt ưu ươc ươi ươm ươn ương ươp ươt ươu
y yêm yên yêng yêt yêu
""".split())


def strip_tone(s: str):
    d = unicodedata.normalize("NFD", s)
    tones = sum(1 for ch in d if ch in TONE_MARKS)
    base = unicodedata.normalize("NFC", "".join(ch for ch in d if ch not in TONE_MARKS))
    return base, tones


def is_syllable(word: str) -> bool:
    base, tones = strip_tone(word.lower())
    if tones > 1 or not base:
        return False
    for on in ONSETS:
        if not base.startswith(on):
            continue
        rhyme = base[len(on):]
        if rhyme in RHYMES:
            # c/k/q and g/gh, ng/ngh spelling rules are loose on purpose
            return True
        if on == "gi" and (rhyme == "" or ("i" + rhyme) in RHYMES):
            return True
        if on == "qu" and rhyme == "":
            return False
    return False
