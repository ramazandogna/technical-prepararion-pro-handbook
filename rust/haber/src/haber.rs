//! Haberlerin ayıklanması ve birleştirilmesi. Ağ bilmez, bu yüzden tamamı testten geçer.
use crate::kaynak::{Konu, konular};
use chrono::{DateTime, Duration, Utc};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

/// Saklanan haber sayısı: yenisi gelince en eskisi düşer
pub const EN_COK: usize = 100;
/// Tek kaynak listeyi doldurmasın
const KAYNAK_BASINA: usize = 14;
/// Yalnızca yapay zekâyı anlatan haberlerin payı. Gündem ondan ibaretken bile öbür konulara yer kalır.
const AI_PAYI: usize = 40;
/// Özetin en uzun hali, balonda üç dört satır
const OZET: usize = 220;
/// Az yazan resmî kaynakların haberi uzun kalır, bundan eskisi hiç alınmaz
const EN_ESKI_GUN: i64 = 90;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Haber {
    pub baslik: String,
    pub adres: String,
    pub kaynak: String,
    pub konu: Vec<Konu>,
    pub tarih: DateTime<Utc>,
    /// Hacker News puanı
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub puan: Option<u32>,
    /// Akıştaki açıklamanın ilk cümleleri
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ozet: Option<String>,
    /// Başlığın ve özetin Türkçesi
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tr: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ozet_tr: Option<String>,
}
#[derive(Debug, Default, Serialize, Deserialize)]
pub struct Dosya {
    pub guncel: DateTime<Utc>,
    pub haberler: Vec<Haber>,
}

/// Ham başlık ve adresten temiz haber. Boş, bağlantısı güvensiz ya da konusuz olan alınmaz.
pub fn temizle(baslik: &str, adres: &str, kaynak: &str, varsayilan: Option<Konu>, tarih: DateTime<Utc>, puan: Option<u32>) -> Option<Haber> {
    let baslik = baslik.split_whitespace().collect::<Vec<_>>().join(" ");
    let mut adres = url::Url::parse(adres.trim())
        .ok()
        .filter(|u| u.scheme() == "https" && u.username().is_empty())?;
    // İzleme parçaları atılır, aynı haber iki kez görünmez
    let kalan: Vec<(String, String)> = adres
        .query_pairs()
        .filter(|(k, _)| !k.starts_with("utm_") && k != "ref")
        .map(|(k, v)| (k.into_owned(), v.into_owned()))
        .collect();
    adres.set_query(None);
    if !kalan.is_empty() {
        adres.query_pairs_mut().extend_pairs(kalan);
    }
    // Deneme sürümleri ve okur sohbetleri haber değildir
    let k = baslik.to_lowercase();
    if ["ask hn", "tell hn", "show hn"].iter().any(|x| k.starts_with(x)) || ["alpha", "nightly", "canary"].iter().any(|x| k.contains(x)) {
        return None;
    }
    // "v2.1.0" tek başına bir şey anlatmaz
    let baslik = if k.starts_with(|c: char| c == 'v' || c.is_ascii_digit())
        && k[1..].starts_with(|c: char| c == '.' || c.is_ascii_digit())
        && !k.contains(' ')
    {
        format!("{kaynak} {baslik}")
    } else {
        baslik
    };
    let mut konu = konular(&baslik);
    if konu.is_empty() {
        konu.extend(varsayilan);
    }
    if baslik.chars().count() < 4 || konu.is_empty() {
        return None;
    }
    let baslik = if baslik.chars().count() > 160 {
        baslik.chars().take(159).chain(['…']).collect()
    } else {
        baslik
    };
    Some(Haber {
        baslik,
        adres: adres.into(),
        kaynak: kaynak.into(),
        konu,
        tarih,
        puan,
        ozet: None,
        tr: None,
        ozet_tr: None,
    })
}

/// Akıştaki HTML açıklamadan düz ve kısa özet. Cümle ortasında kesilirse üç nokta alır.
pub fn ozetle(ham: &str) -> Option<String> {
    let (mut duz, mut etiket) = (String::new(), false);
    for c in ham.chars() {
        match c {
            '<' => etiket = true,
            '>' if etiket => {
                etiket = false;
                duz.push(' ');
            }
            c if !etiket => duz.push(c),
            _ => {}
        }
    }
    for (a, b) in [
        ("&nbsp;", " "),
        ("&lt;", "<"),
        ("&gt;", ">"),
        ("&quot;", "\""),
        ("&#39;", "'"),
        ("&#8217;", "’"),
        ("&#8230;", "…"),
        ("&amp;", "&"),
    ] {
        duz = duz.replace(a, b);
    }
    let duz = duz.split_whitespace().collect::<Vec<_>>().join(" ").replace(" .", ".").replace(" ,", ",");
    // Çözülememiş kod, bağlantı ya da tek sözcük özet sayılmaz
    if duz.chars().count() < 40 || duz.contains("&#") || duz.contains(['<', '>']) || duz.starts_with("http") {
        return None;
    }
    if duz.chars().count() <= OZET {
        return Some(duz);
    }
    let bas: String = duz.chars().take(OZET).collect();
    if let Some(i) = bas.rfind(". ").filter(|i| *i > 60) {
        return Some(bas[..=i].to_owned());
    }
    Some(format!("{}…", bas[..bas.rfind(' ')?].trim_end_matches([',', '.', ':', ';'])))
}

fn anahtar(h: &Haber) -> String {
    h.adres
        .trim_end_matches('/')
        .trim_start_matches("https://")
        .trim_start_matches("www.")
        .to_lowercase()
}
fn baslik_anahtari(h: &Haber) -> String {
    h.baslik.chars().filter(|c| c.is_alphanumeric()).flat_map(char::to_lowercase).collect()
}

/// Yeni gelenler eskilerle birleşir: en yeni üstte, tekrarsız, en çok `EN_COK`.
pub fn birlestir(yeni: Vec<Haber>, eski: Vec<Haber>, simdi: DateTime<Utc>) -> Vec<Haber> {
    let mut hepsi: Vec<Haber> = yeni
        .into_iter()
        .chain(eski)
        .filter(|h| h.tarih > simdi - Duration::days(EN_ESKI_GUN))
        // Saati ileri yazılmış haber listenin başına çakılmasın
        .map(|mut h| {
            h.tarih = h.tarih.min(simdi);
            h
        })
        .collect();
    // Sıralama kararlıdır: aynı tarihte yeni gelen önce kalır
    hepsi.sort_by_key(|h| std::cmp::Reverse(h.tarih));
    let (mut gorulen, mut sayi, mut ai) = (HashSet::new(), HashMap::<String, usize>::new(), 0);
    hepsi.retain(|h| {
        if gorulen.contains(&anahtar(h)) || gorulen.contains(&baslik_anahtari(h)) {
            return false;
        }
        gorulen.extend([anahtar(h), baslik_anahtari(h)]);
        let (n, yalniz_ai) = (sayi.entry(h.kaynak.clone()).or_default(), h.konu == [Konu::Ai]);
        // Hacker News seçkisi birçok siteden gelir, payı büyüktür
        if *n >= if h.kaynak == "Hacker News" { KAYNAK_BASINA * 2 } else { KAYNAK_BASINA } || (yalniz_ai && ai >= AI_PAYI) {
            return false;
        }
        *n += 1;
        ai += usize::from(yalniz_ai);
        true
    });
    hepsi.truncate(EN_COK);
    hepsi
}

#[cfg(test)]
mod testler {
    use super::*;
    fn an(gun: i64) -> DateTime<Utc> {
        DateTime::from_timestamp(1_790_000_000, 0).unwrap() - Duration::days(gun)
    }
    fn h(i: usize, kaynak: &str, gun: i64) -> Haber {
        temizle(&format!("Rust notu {i}"), &format!("https://a.dev/{i}"), kaynak, None, an(gun), None).unwrap()
    }
    #[test]
    fn baslik_ve_adres_temizlenir() {
        let x = temizle("  Rust\n 2.0 ", "https://a.dev/x?utm_source=rss&id=3#ust", "A", None, an(0), None).unwrap();
        assert_eq!((x.baslik.as_str(), x.adres.as_str()), ("Rust 2.0", "https://a.dev/x?id=3#ust"));
        for kotu in ["http://a.dev", "javascript:alert(1)", "https://a@b.dev", "bozuk"] {
            assert!(temizle("Rust 2.0", kotu, "A", None, an(0), None).is_none(), "{kotu}");
        }
        assert_eq!(
            temizle("v2.1.0", "https://a.dev", "Claude Code", None, an(0), None).unwrap().baslik,
            "Claude Code v2.1.0"
        );
        for kotu in ["Ask HN: Which AI?", "Node.js 27.0.0-alpha.1"] {
            assert!(temizle(kotu, "https://a.dev", "A", None, an(0), None).is_none(), "{kotu}");
        }
        assert!(temizle("Bahçe işleri", "https://a.dev", "A", None, an(0), None).is_none());
    }
    #[test]
    fn ozet_duz_ve_kisadir() {
        assert_eq!(
            ozetle("<p>Rust 2.0 is <b>here</b>.</p>\n<p>It brings &amp; fixes many things</p>").as_deref(),
            Some("Rust 2.0 is here. It brings & fixes many things")
        );
        for kotu in [
            "",
            "Comments",
            "https://a.dev/uzun-bir-adres-ve-devami-burada-duruyor",
            "&#1234; cozulmeyen kod iceren oldukca uzun bir aciklama",
        ] {
            assert_eq!(ozetle(kotu), None, "{kotu}");
        }
        let uzun = ozetle(&"kelime, ".repeat(60)).unwrap();
        assert!(uzun.ends_with("kelime…") && uzun.chars().count() <= OZET);
        assert!(ozetle(&format!("{}. {}", "a".repeat(80), "b ".repeat(100))).unwrap().ends_with("a."));
    }
    #[test]
    fn eskiler_duser_yuz_haber_kalir() {
        let eski: Vec<_> = (0..90).map(|i| h(i, &format!("K{}", i % 20), 5)).collect();
        let yeni: Vec<_> = (200..230).map(|i| h(i, &format!("K{}", i % 20), 1)).collect();
        let l = birlestir(yeni, eski, an(0));
        assert_eq!(l.len(), EN_COK);
        assert!(l[..30].iter().all(|x| x.tarih == an(1)));
    }
    #[test]
    fn yapay_zeka_listeyi_kaplamaz() {
        let l = (0..90).map(|i| {
            temizle(
                &format!("New LLM {i}"),
                &format!("https://b.dev/{i}"),
                &format!("K{}", i % 9),
                None,
                an(0),
                None,
            )
            .unwrap()
        });
        assert_eq!(birlestir(l.collect(), vec![h(1, "A", 9)], an(0)).len(), AI_PAYI + 1);
    }
    #[test]
    fn tekrar_ve_tasma_ayiklanir() {
        let mut ayni = h(1, "B", 2);
        ayni.adres = "https://www.a.dev/1/".into();
        assert_eq!(birlestir(vec![h(1, "A", 1)], vec![ayni], an(0)).len(), 1);
        assert_eq!(birlestir((0..40).map(|i| h(i, "A", 1)).collect(), vec![], an(0)).len(), KAYNAK_BASINA);
        assert!(birlestir(vec![h(1, "A", 120)], vec![], an(0)).is_empty());
        assert_eq!(birlestir(vec![h(1, "A", -3)], vec![], an(0))[0].tarih, an(0));
    }
}
