//! haber <dosya.json> [llama-server adresi]: kaynakları yan yana okur, eskilerle birleştirir,
//! adres verildiyse eksik çevirileri tamamlar ve dosyayı geri yazar.
mod cevir;
mod haber;
mod kaynak;

use chrono::{DateTime, Duration, Utc};
use haber::{Dosya, Haber, birlestir, ozetle, temizle};
use kaynak::{KAYNAKLAR, Kaynak};
use serde::Deserialize;
use std::{error::Error, fs, process::ExitCode, thread};

type Sonuc<T> = Result<T, Box<dyn Error + Send + Sync>>;

fn akis(ag: &ureq::Agent, k: &Kaynak) -> Sonuc<Vec<Haber>> {
    let govde = ag.get(k.adres).call()?.body_mut().with_config().limit(12 << 20).read_to_vec()?;
    let akis = feed_rs::parser::parse(&govde[..])?;
    Ok(akis
        .entries
        .into_iter()
        .filter_map(|e| {
            let adres = e
                .links
                .iter()
                .find(|l| l.rel.as_deref() != Some("self"))
                .or(e.links.first())?
                .href
                .clone();
            let ozet = e.summary.as_ref().and_then(|o| ozetle(&o.content));
            let h = temizle(&e.title?.content, &adres, k.ad, k.konu, e.published.or(e.updated)?, None)?;
            // Başlığı yineleyen özet bir şey katmaz
            Some(Haber {
                ozet: ozet.filter(|o| !o.starts_with(&h.baslik)),
                ..h
            })
        })
        .collect())
}

#[derive(Deserialize)]
struct Hn {
    hits: Vec<HnHaber>,
}
#[derive(Deserialize)]
struct HnHaber {
    title: Option<String>,
    url: Option<String>,
    #[serde(rename = "objectID")]
    no: String,
    points: Option<u32>,
    created_at: DateTime<Utc>,
}
/// Son bir haftanın çok oy alan haberleri, yalnızca konularımıza uyanlar
fn hacker_news(ag: &ureq::Agent) -> Sonuc<Vec<Haber>> {
    let bas = (Utc::now() - Duration::days(7)).timestamp();
    let adres = format!("https://hn.algolia.com/api/v1/search_by_date?tags=story&hitsPerPage=300&numericFilters=points%3E200,created_at_i%3E{bas}");
    let y: Hn = ag.get(&adres).call()?.body_mut().read_json()?;
    Ok(y.hits
        .into_iter()
        .filter_map(|x| {
            let adres = x
                .url
                .filter(|u| !u.is_empty())
                .unwrap_or_else(|| format!("https://news.ycombinator.com/item?id={}", x.no));
            temizle(&x.title?, &adres, "Hacker News", None, x.created_at, x.points)
        })
        .collect())
}

/// Bir çalışmada çeviriye ayrılan süre
const CEVIRI: std::time::Duration = std::time::Duration::from_secs(25 * 60);

fn calis(yol: &str, sunucu: Option<&str>) -> Sonuc<()> {
    let eski: Dosya = match fs::read_to_string(yol) {
        Ok(m) => serde_json::from_str(&m)?,
        Err(_) => Dosya::default(),
    };
    let ag: ureq::Agent = ureq::Agent::config_builder()
        .timeout_global(Some(std::time::Duration::from_secs(20)))
        .user_agent("temrin-haber/0.1 (rss)")
        .build()
        .into();
    let mut yeni = Vec::new();
    let mut calisan = 0;
    thread::scope(|s| {
        let isler: Vec<_> = KAYNAKLAR
            .iter()
            .map(|k| (k.ad, s.spawn(|| akis(&ag, k))))
            .chain([("Hacker News", s.spawn(|| hacker_news(&ag)))])
            .collect();
        for (ad, is) in isler {
            match is.join().unwrap_or_else(|_| Err("çöktü".into())) {
                Ok(l) => {
                    eprintln!("{ad}: {}", l.len());
                    calisan += 1;
                    yeni.extend(l);
                }
                // Bir kaynağın susması öbürlerini durdurmaz, eski haberleri listede kalır
                Err(e) => eprintln!("::warning::{ad} okunamadı: {e}"),
            }
        }
    });
    if calisan < KAYNAKLAR.len() / 2 {
        return Err(format!("yalnızca {calisan} kaynak okundu, dosya değişmedi").into());
    }
    let simdi = Utc::now();
    let mut haberler = birlestir(yeni, eski.haberler.clone(), simdi);
    cevir::tasi(&mut haberler, &eski.haberler);
    if let Some(s) = sunucu {
        let n = cevir::cevir(&mut haberler, s, CEVIRI);
        let kalan = haberler.iter().filter(|h| h.tr.is_none()).count();
        eprintln!("{n} metin çevrildi, {kalan} başlık özgün kaldı");
    }
    let d = Dosya { guncel: simdi, haberler };
    fs::write(yol, serde_json::to_string(&d)?)?;
    eprintln!("{} haber yazıldı, {calisan} kaynak", d.haberler.len());
    Ok(())
}

fn main() -> ExitCode {
    let Some(yol) = std::env::args().nth(1) else {
        eprintln!("kullanım: haber <dosya.json> [çeviri sunucusu]");
        return ExitCode::from(2);
    };
    match calis(&yol, std::env::args().nth(2).as_deref()) {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => {
            eprintln!("{e}");
            ExitCode::FAILURE
        }
    }
}
