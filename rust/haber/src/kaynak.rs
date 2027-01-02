//! Haber kaynakları ve konu ayrımı. Yeni kaynak eklemek için listeye bir satır yeter.
use serde::{Deserialize, Serialize};

/// Uygulamadaki süzgeçlerin karşılığı
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Konu {
    Ai,
    Dil,
    Cerceve,
    Arac,
}
use Konu::*;

pub struct Kaynak {
    pub ad: &'static str,
    pub adres: &'static str,
    /// Başlıktan konu çıkmazsa bu kullanılır. `None`: genel kaynak, konusuz haber alınmaz.
    pub konu: Option<Konu>,
}
const fn k(ad: &'static str, adres: &'static str, konu: Option<Konu>) -> Kaynak {
    Kaynak { ad, adres, konu }
}
pub const KAYNAKLAR: &[Kaynak] = &[
    k("OpenAI", "https://openai.com/news/rss.xml", Some(Ai)),
    k("Hugging Face", "https://huggingface.co/blog/feed.xml", Some(Ai)),
    k("Google AI", "https://blog.google/technology/ai/rss/", Some(Ai)),
    k("Simon Willison", "https://simonwillison.net/atom/entries/", Some(Ai)),
    k("Claude Code", "https://github.com/anthropics/claude-code/releases.atom", Some(Ai)),
    k("Rust", "https://blog.rust-lang.org/feed.xml", Some(Dil)),
    k("This Week in Rust", "https://this-week-in-rust.org/rss.xml", Some(Dil)),
    k("TypeScript", "https://devblogs.microsoft.com/typescript/feed/", Some(Dil)),
    k("Go", "https://go.dev/blog/feed.atom", Some(Dil)),
    k("React", "https://react.dev/rss.xml", Some(Cerceve)),
    k("Next.js", "https://nextjs.org/feed.xml", Some(Cerceve)),
    k("Vue", "https://blog.vuejs.org/feed.rss", Some(Cerceve)),
    k("Spring", "https://spring.io/blog.atom", Some(Cerceve)),
    k("Node.js", "https://nodejs.org/en/feed/blog.xml", Some(Arac)),
    k("web.dev", "https://web.dev/static/blog/feed.xml", Some(Arac)),
    k("GitHub", "https://github.blog/changelog/feed/", Some(Arac)),
    k("Lobsters", "https://lobste.rs/rss", None),
];

const SOZCUKLER: &[(Konu, &[&str])] = &[
    (
        Ai,
        &[
            "ai",
            "llm",
            "llms",
            "gpt",
            "claude",
            "gemini",
            "openai",
            "anthropic",
            "mistral",
            "llama",
            "qwen",
            "deepseek",
            "agent",
            "agents",
            "agentic",
            "mcp",
            "rag",
            "copilot",
            "codex",
            "transformer",
            "inference",
            "embeddings",
            "diffusion",
            "machine learning",
            "fine-tuning",
            "prompt injection",
        ],
    ),
    (
        Dil,
        &[
            "rust",
            "python",
            "typescript",
            "javascript",
            "java",
            "golang",
            "kotlin",
            "swift",
            "zig",
            "elixir",
            "haskell",
            "ruby",
            "php",
            "c++",
            "c#",
            "ocaml",
            "scala",
            "gleam",
            "ecmascript",
            "webassembly",
            "wasm",
            "compiler",
            "borrow checker",
        ],
    ),
    (
        Cerceve,
        &[
            "react",
            "vue",
            "svelte",
            "angular",
            "next.js",
            "nextjs",
            "nuxt",
            "astro",
            "solidjs",
            "remix",
            "tailwind",
            "spring boot",
            "django",
            "rails",
            "laravel",
            "nestjs",
            "fastapi",
            "htmx",
            "flutter",
            "react native",
            "tauri",
            "electron",
        ],
    ),
    (
        Arac,
        &[
            "postgres",
            "postgresql",
            "sqlite",
            "redis",
            "mongodb",
            "mysql",
            "kafka",
            "docker",
            "kubernetes",
            "linux",
            "git",
            "github",
            "node.js",
            "deno",
            "bun",
            "vite",
            "npm",
            "pnpm",
            "nginx",
            "css",
            "chrome",
            "firefox",
            "webkit",
            "browser",
            "vscode",
            "vs code",
            "neovim",
            "terraform",
            "cloudflare",
            "aws",
            "http/3",
            "graphql",
            "devtools",
            "database",
            "security vulnerability",
            "supply chain",
        ],
    ),
];

/// Başlıktaki konular. Sözcük bütün olarak aranır: "paint" içindeki "ai" sayılmaz.
pub fn konular(baslik: &str) -> Vec<Konu> {
    let b = baslik.to_lowercase();
    let harf = |c: Option<char>| c.is_some_and(char::is_alphanumeric);
    let gecer = |s: &str| {
        b.match_indices(s).any(|(i, _)| {
            // "c++29" gibi: simgeyle biten adın ardından rakam gelebilir
            !harf(b[..i].chars().next_back()) && (!harf(s.chars().next_back()) || !harf(b[i + s.len()..].chars().next()))
        })
    };
    SOZCUKLER.iter().filter(|(_, l)| l.iter().any(|s| gecer(s))).map(|(k, _)| *k).collect()
}

#[cfg(test)]
mod testler {
    use super::*;
    #[test]
    fn konu_butun_sozcukten_cikar() {
        assert_eq!(konular("Building an AI agent in Rust"), [Ai, Dil]);
        assert_eq!(konular("React 20 is out"), [Cerceve]);
        assert!(konular("How to paint a chair").is_empty());
        assert!(konular("The reactor restarts").is_empty());
        assert_eq!(konular("What’s new in C++29"), [Dil]);
    }
    #[test]
    fn adresler_guvenli_ve_tek() {
        let mut a: Vec<_> = KAYNAKLAR.iter().map(|k| k.adres).collect();
        assert!(a.iter().all(|x| x.starts_with("https://")));
        a.sort();
        a.dedup();
        assert_eq!(a.len(), KAYNAKLAR.len());
    }
}
