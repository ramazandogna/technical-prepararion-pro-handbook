//! Ziyaretçi defteri: uğrayan bir satır bırakır, yalnızca son on satır görünür.
//! Saklama ve ağ burada yoktur. Hangi sunucuya konursa konsun kurallar aynı kalır.
mod suzgec;
pub use suzgec::kotu_mu;

use serde::{Deserialize, Serialize};

pub const GORUNEN: usize = 10;
pub const EN_UZUN: usize = 140;
/// Aynı kişi iki satır arasında bekler
pub const BEKLEME_SN: u64 = 60;
/// Bu kadar fazla beğenmeme alan satır görünmez
const GIZLE: i64 = -5;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Satir {
    pub no: u64,
    pub ad: String,
    pub metin: String,
    pub zaman: u64,
    pub begeni: u32,
    pub begenmeme: u32,
}
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Ret {
    Bos,
    Uzun,
    KotuSoz,
    Baglanti,
    Bekle,
}
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Oy {
    Begen,
    Begenme,
    Geri,
}

/// Gönderilen satırı denetler, boşlukları toplar. `son`: bu kişinin önceki satırının zamanı.
pub fn denetle(ad: &str, metin: &str, son: Option<u64>, simdi: u64) -> Result<(String, String), Ret> {
    let topla = |s: &str| {
        s.split_whitespace()
            .collect::<Vec<_>>()
            .join(" ")
            .chars()
            .filter(|c| !c.is_control() && !gizli(*c))
            .collect::<String>()
    };
    let (ad, metin) = (topla(ad), topla(metin));
    if metin.chars().filter(|c| c.is_alphanumeric()).count() < 2 {
        return Err(Ret::Bos);
    }
    if metin.chars().count() > EN_UZUN || ad.chars().count() > 15 {
        return Err(Ret::Uzun);
    }
    if kotu_mu(&metin) || kotu_mu(&ad) {
        return Err(Ret::KotuSoz);
    }
    let m = metin.to_lowercase();
    if ["http:", "https:", "www.", "t.me/", ".com", ".net", ".xyz"].iter().any(|x| m.contains(x)) {
        return Err(Ret::Baglanti);
    }
    if son.is_some_and(|s| simdi.saturating_sub(s) < BEKLEME_SN) {
        return Err(Ret::Bekle);
    }
    Ok((ad, metin))
}
/// Yazı yönünü çeviren ya da görünmeyen karakterler
fn gizli(c: char) -> bool {
    matches!(c, '\u{200b}'..='\u{200f}' | '\u{202a}'..='\u{202e}' | '\u{2060}'..='\u{206f}' | '\u{feff}')
}
/// Bir kişinin oyu değişince sayılar. Aynı oya ikinci kez basmak sayıyı değiştirmez.
pub fn oyla(s: &mut Satir, onceki: Oy, yeni: Oy) {
    let mut isle = |o: Oy, ekle: bool| {
        let n = match o {
            Oy::Begen => &mut s.begeni,
            Oy::Begenme => &mut s.begenmeme,
            Oy::Geri => return,
        };
        *n = if ekle { n.saturating_add(1) } else { n.saturating_sub(1) };
    };
    isle(onceki, false);
    isle(yeni, true);
}
/// Ekranda görünen satırlar, en yeni sonda
pub fn gorunen(hepsi: &[Satir]) -> Vec<&Satir> {
    let mut l: Vec<_> = hepsi
        .iter()
        .rev()
        .filter(|s| i64::from(s.begeni) - i64::from(s.begenmeme) > GIZLE)
        .take(GORUNEN)
        .collect();
    l.reverse();
    l
}

#[cfg(test)]
mod testler {
    use super::*;
    fn s(no: u64) -> Satir {
        Satir {
            no,
            ad: "Ada".into(),
            metin: "selam".into(),
            zaman: no,
            begeni: 0,
            begenmeme: 0,
        }
    }
    #[test]
    fn satir_denetlenir() {
        assert_eq!(denetle(" Ada ", "  selam \n dünya ", None, 9), Ok(("Ada".into(), "selam dünya".into())));
        assert_eq!(denetle("", "!!", None, 9), Err(Ret::Bos));
        assert_eq!(denetle("", &"a".repeat(141), None, 9), Err(Ret::Uzun));
        assert_eq!(denetle("amk", "selam", None, 9), Err(Ret::KotuSoz));
        assert_eq!(denetle("", "si\u{200b}ktir", None, 9), Err(Ret::KotuSoz));
        assert_eq!(denetle("", "gel www.ornek.com", None, 9), Err(Ret::Baglanti));
        assert_eq!(denetle("", "selam", Some(100), 130), Err(Ret::Bekle));
        assert!(denetle("", "selam", Some(100), 160).is_ok());
    }
    #[test]
    fn son_on_satir_ve_gizlenen() {
        let mut l: Vec<_> = (0..14).map(s).collect();
        l[12].begenmeme = 5;
        let g = gorunen(&l);
        assert_eq!((g.len(), g[0].no, g[9].no), (GORUNEN, 3, 13));
        assert!(g.iter().all(|x| x.no != 12));
    }
    #[test]
    fn oy_tektir() {
        let mut x = s(1);
        oyla(&mut x, Oy::Geri, Oy::Begen);
        oyla(&mut x, Oy::Begen, Oy::Begen);
        assert_eq!((x.begeni, x.begenmeme), (1, 0));
        oyla(&mut x, Oy::Begen, Oy::Begenme);
        assert_eq!((x.begeni, x.begenmeme), (0, 1));
        oyla(&mut x, Oy::Begenme, Oy::Geri);
        assert_eq!((x.begeni, x.begenmeme), (0, 0));
    }
}
