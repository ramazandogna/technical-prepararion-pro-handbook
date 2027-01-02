//! Başlık ve özetin Türkçesi. Model, aynı makinede çalışan llama-server'dır: anahtar, ücret ve dış servis yoktur.
//! Çeviri bir iyileştirmedir, olmazsa haber özgün diliyle yayınlanır.
use crate::haber::Haber;
use serde::Deserialize;
use std::{
    collections::HashMap,
    time::{Duration, Instant},
};

#[derive(Deserialize)]
struct Cevap {
    content: String,
}
/// Çeviri modelinin beklediği istek. Ürün adları ve terimler burada sabitlenir, yoksa Spring "ilkbahar", agent "temsilci" olur.
const YONERGE: &str = "You are a professional English (en) to Turkish (tr) translator for a software developer news site. Your goal is to accurately convey the meaning of the original text in short, natural Turkish news style, adhering to Turkish grammar. Never reverse or soften the meaning.
Keep product, company, project and programming language names unchanged (Spring, Rust, React, Show HN). Use these terms: agent = ajan, hallucinate = halüsinasyon görmek, formally verified = biçimsel olarak doğrulanmış, release = sürüm, remote = uzaktan, open source = açık kaynak.
Produce only the Turkish translation, without any additional explanations or commentary. Please translate the following English text into Turkish:";
fn istek(metin: &str) -> String {
    format!("<start_of_turn>user\n{YONERGE}\n\n\n{metin}<end_of_turn>\n<start_of_turn>model\n")
}
fn sor(ag: &ureq::Agent, sunucu: &str, metin: &str) -> Option<String> {
    let govde = serde_json::json!({
        "prompt": istek(metin), "temperature": 0, "n_predict": 40 + metin.len(), "stop": ["<end_of_turn>"], "cache_prompt": true
    });
    let c: Cevap = ag
        .post(format!("{sunucu}/completion"))
        .send_json(govde)
        .ok()?
        .body_mut()
        .read_json()
        .ok()?;
    kabul(metin, &c.content)
}
fn sayilar(s: &str) -> Vec<&str> {
    let mut l: Vec<_> = s.split(|c: char| !c.is_ascii_digit()).filter(|x| !x.is_empty()).collect();
    l.sort_unstable();
    l
}
/// Asıl metinde olmayan bir olumsuzluk anlamı ters çevirir: "gönderir" yerine "göndermez" gibi
fn ters_mi(asil: &str, ceviri: &str) -> bool {
    const YOK: &[&str] = &[
        "not",
        "no",
        "never",
        "without",
        "nobody",
        "none",
        "nothing",
        "stop",
        "stops",
        "refuse",
        "refuses",
        "fail",
        "fails",
        "cannot",
        "avoid",
        "lost",
        "less",
        "ban",
        "bans",
        "end",
        "ends",
        "dead",
        "drop",
        "drops",
        "impossible",
        "missing",
        "zero",
        "deny",
        "denies",
        "against",
        "only",
        "until",
        "isn",
        "don",
        "doesn",
        "won",
        "can",
        "aren",
        "didn",
        "hasn",
        "wasn",
        "shouldn",
        "wouldn",
    ];
    const SON: &[&str] = &[
        "maz", "mez", "mıyor", "miyor", "muyor", "müyor", "madı", "medi", "mamış", "memiş", "mayın", "meyin", "değil",
    ];
    let asil = asil.to_lowercase();
    let var = asil
        .split(|c: char| !c.is_alphabetic())
        .any(|s| YOK.contains(&s) || (s.starts_with("un") && s.len() > 5));
    !var && ceviri
        .to_lowercase()
        .split(|c: char| !c.is_alphabetic())
        .any(|s| SON.iter().any(|x| s.ends_with(x)))
}
/// Bütün cümleyi saran tırnak ve başlıkta olmayan son nokta atılır
fn sadelestir<'a>(asil: &str, ceviri: &'a str) -> &'a str {
    let c = ceviri.trim();
    let c = c
        .strip_prefix('"')
        .and_then(|x| x.strip_suffix('"'))
        .filter(|x| !x.contains('"'))
        .unwrap_or(c)
        .trim();
    if asil.ends_with('.') || c.ends_with("..") {
        c
    } else {
        c.strip_suffix('.').unwrap_or(c)
    }
}
/// Modelin yazdığı denetlenmeden yayına çıkmaz: tek satır, makul uzunlukta ve sayıları aynı olmalı.
/// Karşılaştırmalarda ("more than") kimin önde olduğu karışabiliyor, onlar özgün dilinde kalır.
pub fn kabul(asil: &str, ceviri: &str) -> Option<String> {
    let c = sadelestir(asil, ceviri);
    let (a, b) = (asil.chars().count(), c.chars().count());
    if c.matches('"').count() % 2 == 1 || asil.to_lowercase().contains(" than ") {
        return None;
    }
    let bicim = b > 2 && !c.contains(['\n', '<', '>']) && b <= a * 2 + 20 && b * 3 >= a;
    (bicim && sayilar(asil) == sayilar(c) && !ters_mi(asil, c)).then(|| c.to_owned())
}
/// Önceki listede çevrilmiş haber yeniden çevrilmez
pub fn tasi(yeni: &mut [Haber], eski: &[Haber]) {
    let eski: HashMap<_, _> = eski.iter().map(|h| (h.adres.as_str(), h)).collect();
    for h in yeni {
        let Some(e) = eski.get(h.adres.as_str()) else { continue };
        if h.baslik == e.baslik {
            h.tr = h.tr.take().or_else(|| e.tr.clone());
        }
        h.ozet = h.ozet.take().or_else(|| e.ozet.clone());
        if h.ozet == e.ozet {
            h.ozet_tr = h.ozet_tr.take().or_else(|| e.ozet_tr.clone());
        }
    }
}
/// Eksikleri süre dolana kadar çevirir. Önce başlıklar, çünkü ekranda onlar durur. Kalan, sonraki çalışmada tamamlanır.
pub fn cevir(l: &mut [Haber], sunucu: &str, sure: Duration) -> usize {
    let ag: ureq::Agent = ureq::Agent::config_builder().timeout_global(Some(Duration::from_secs(90))).build().into();
    let (bas, mut n) = (Instant::now(), 0);
    for h in l.iter_mut().filter(|h| h.tr.is_none()) {
        if bas.elapsed() > sure {
            return n;
        }
        h.tr = sor(&ag, sunucu, &h.baslik);
        n += usize::from(h.tr.is_some());
    }
    for h in l.iter_mut().filter(|h| h.ozet_tr.is_none()) {
        let Some(o) = &h.ozet else { continue };
        if bas.elapsed() > sure {
            return n;
        }
        h.ozet_tr = sor(&ag, sunucu, o);
        n += usize::from(h.ozet_tr.is_some());
    }
    n
}

#[cfg(test)]
mod testler {
    use super::*;
    use crate::haber::temizle;
    #[test]
    fn bozuk_ceviri_yayina_cikmaz() {
        assert_eq!(
            kabul("Rust 1.92 is out", " \"Rust 1.92 yayınlandı\" ").as_deref(),
            Some("Rust 1.92 yayınlandı")
        );
        for kotu in [
            "",
            "Rust 1.29 yayınlandı",
            "Rust yayınlandı",
            "İşte çeviri:\nRust 1.92 yayınlandı",
            "<b>Rust 1.92</b> çıktı",
        ] {
            assert_eq!(kabul("Rust 1.92 is out", kotu), None, "{kotu}");
        }
        let asil = "Codex sends raw diffs with analytics disabled";
        assert_eq!(kabul(asil, "Codex, analitik kapalıyken ham farkları göndermez"), None);
        assert!(kabul(asil, "Codex, analitik kapalıyken ham farkları gönderir").is_some());
        assert!(kabul("Agents Don’t Hallucinate", "Ajanlar halüsinasyon görmez").is_some());
        assert_eq!(kabul("Rust", &"uzun ".repeat(20)), None);
    }
    #[test]
    fn ceviri_yalnizca_ayni_basliga_tasinir() {
        let h = |b: &str| temizle(b, "https://a.dev/1", "A", None, chrono::Utc::now(), None).unwrap();
        let eski = Haber {
            tr: Some("Rust çıktı".into()),
            ..h("Rust is out")
        };
        let mut ayni = [h("Rust is out")];
        let mut degisen = [h("Rust is in")];
        tasi(&mut ayni, std::slice::from_ref(&eski));
        tasi(&mut degisen, &[eski]);
        assert_eq!((ayni[0].tr.as_deref(), degisen[0].tr.as_deref()), (Some("Rust çıktı"), None));
    }
    #[test]
    fn tirnak_nokta_ve_karsilastirma() {
        let k = |a, c| kabul(a, c);
        assert_eq!(
            k("Show HN in the AI age", "\"Show HN\" yapay zeka çağında.").as_deref(),
            Some("\"Show HN\" yapay zeka çağında")
        );
        assert_eq!(k("Agents lie", "\"Ajanlar yalan söyler\"").as_deref(), Some("Ajanlar yalan söyler"));
        assert_eq!(k("Good enough inference", "Yeterince iyi\" çıkarım"), None);
        assert_eq!(k("A lost more money than B", "B, A'dan çok para kaybetti"), None);
    }
}
