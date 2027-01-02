//! Kötü söz süzgeci. Harf değiştirme, araya nokta koyma ve harf uzatma numaralarını da görür.

/// Sözcüğün başında aranan kökler. Türkçe ekle uzar, o yüzden sonu serbesttir.
const KOK: &[&str] = &[
    "amcik",
    "aminako",
    "amk",
    "amq",
    "bok",
    "dalyarak",
    "dangalak",
    "gavat",
    "gerizekal",
    "gotver",
    "hasiktir",
    "hassiktir",
    "ibne",
    "kahpe",
    "kaltak",
    "kancik",
    "orospu",
    "oruspu",
    "pezeven",
    "salak",
    "serefsiz",
    "sik",
    "siktir",
    "surtuk",
    "yarrak",
    "yavsak",
    "asshole",
    "bastard",
    "bitch",
    "bullshit",
    "cunt",
    "dickhead",
    "faggot",
    "fuck",
    "motherfuck",
    "nigga",
    "nigger",
    "retard",
    "shit",
    "slut",
    "whore",
];
/// Türkçe harfiyle yazılınca küfür, harfsiz yazılınca temiz olabilenler: "got it", "pic", "Amina"
const HARFIYLE: &[&str] = &["göt", "piç", "amına"];
/// Kökle başlayan temiz sözcükler
const TEMIZ: &[&str] = &[
    "boks", "bokeh", "shitake", "sikinti", "sikca", "siklik", "sikildi", "sikilma", "sikma", "sikayet", "sikke", "sikh", "salaka",
];
fn sade(c: char) -> Option<char> {
    Some(match c {
        'ç' | 'Ç' => 'c',
        'ğ' | 'Ğ' => 'g',
        'ı' | 'İ' | 'I' | '1' | '!' | '|' | 'î' => 'i',
        'ö' | 'Ö' | '0' => 'o',
        'ş' | 'Ş' | '$' | '5' => 's',
        'ü' | 'Ü' | 'û' => 'u',
        'â' | '@' | '4' => 'a',
        '3' => 'e',
        '7' => 't',
        c if c.is_alphabetic() => c.to_lowercase().next()?,
        _ => return None,
    })
}
/// Aynı harfin `en_az` ve daha uzun tekrarı teke iner: "siiiktir" ile "siktir" aynıdır
fn tekle(s: &str, en_az: usize) -> String {
    let h: Vec<char> = s.chars().collect();
    h.chunk_by(|a, b| a == b)
        .flat_map(|d| if d.len() >= en_az { &d[..1] } else { d })
        .collect()
}
fn kotu_sozcuk(ham: &str) -> bool {
    let kucuk = ham.to_lowercase();
    if HARFIYLE.iter().any(|k| kucuk.starts_with(k)) && !kucuk.starts_with("götür") {
        return true;
    }
    let s: String = ham.chars().filter_map(sade).collect();
    // "sıkıntı", "SIKI" ve "şık": ı ya da ş ile yazılınca başka sözcüktür
    let mut harfler = ham.chars().filter(|c| c.is_alphabetic());
    let baska = matches!((harfler.next(), harfler.next()), (Some('ş' | 'Ş'), _) | (_, Some('ı' | 'I')));
    let (uzun, tek) = (tekle(&s, 3), tekle(&s, 2));
    KOK.iter().any(|k| {
        if k.starts_with("sik") && baska {
            return *k == "siktir" && s.starts_with(k) && !ham.contains('ı');
        }
        // "book" ile "bok" karışmasın diye çift harf yalnızca uzun köklerde teke iner
        (s.starts_with(k) || uzun.starts_with(k) || (k.len() > 3 && tek.starts_with(k))) && !TEMIZ.iter().any(|t| s.starts_with(t))
    })
}
/// Metinde kötü söz var mı
pub fn kotu_mu(metin: &str) -> bool {
    let sozcukler: Vec<&str> = metin.split_whitespace().collect();
    let parca = |s: &str| s.split(|c: char| !c.is_alphanumeric() && !"!@$|".contains(c)).any(kotu_sozcuk);
    if sozcukler.iter().any(|s| kotu_sozcuk(s) || parca(s)) || sozcukler.windows(2).any(|c| kotu_sozcuk(&c.concat()) && c[0].chars().count() > 3) {
        return true;
    }
    // "s i k t i r": tek harfli sözcükler yan yana okunur
    sozcukler
        .chunk_by(|a, b| tek_harf(a) && tek_harf(b))
        .any(|d| d.len() > 2 && kotu_sozcuk(&d.concat()))
}
fn tek_harf(s: &str) -> bool {
    s.chars().filter_map(sade).count() == 1
}

#[cfg(test)]
mod testler {
    use super::*;
    #[test]
    fn kotu_soz_her_kiligiyla_yakalanir() {
        for m in [
            "siktir git",
            "S.İ.K.T.İ.R",
            "s i k t i r",
            "siiiktir",
            "$iktir",
            "0r0spu",
            "amk ya",
            "bu ne AMK",
            "orospuçocuğu",
            "fuuuck",
            "sh1t",
            "salak mısın",
            "şerefsizler",
            "göt",
            "merhaba,siktir",
            "geri zekalı",
            "hassiktir",
            "piçler",
            "SIKTIR",
        ] {
            assert!(kotu_mu(m), "{m}");
        }
    }
    #[test]
    fn temiz_soz_gecer() {
        for m in [
            "Mülakatım sıkıntılı geçti ama öğrendim",
            "Sıkça soruyorlar",
            "Sıkıldım ama devam",
            "Anne ve babama selam",
            "Götürdüm bile",
            "gotik yazı tipi",
            "a b c d",
            "Picture this",
            "I picked Rust",
            "Assassin's class pass",
            "Event loop'u sonunda anladım!",
            "pick one",
            "Boks maçı",
            "Bugün 3 soru çözdüm",
            "Sıkı çalış",
            "analiz et",
            "klasik bir soru",
            "müzik dinle",
            "fiziksel",
            "I got it",
            "great book",
            "Bu pic güzel",
            "night mode",
            "SIKI ÇALIŞ",
            "şık çözüm",
            "sikinti yok",
            "şikayetim yok",
            "geri döndüm",
            "class fuse",
        ] {
            assert!(!kotu_mu(m), "{m}");
        }
    }
}
