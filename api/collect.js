// api/_src/collect.ts
import { handleSchedule } from "@vercel/schedules";

// shared/constants.ts
var APP_CONSTANTS = {
  SITE_NAME: "TechPulse AI",
  SITE_TAGLINE: "Real-time AI, Technology & Hardware Intelligence",
  DEFAULT_PAGE_SIZE: 24,
  MAX_PAGE_SIZE: 60,
  AUTO_REFRESH_SECONDS_DEFAULT: 45,
  AUTO_REFRESH_SECONDS_MIN: 30,
  AUTO_REFRESH_SECONDS_MAX: 120,
  MAX_EXCERPT_LENGTH: 360,
  MAX_HEADLINE_LENGTH: 280,
  MAX_FEED_BYTES: 15e5,
  DEFAULT_FEED_TIMEOUT_MS: 8e3,
  DEFAULT_MAX_SOURCES_PER_RUN: 6,
  DEFAULT_MAX_ARTICLES_PER_SOURCE: 20,
  DEFAULT_ARTICLE_RETENTION_DAYS: 45,
  DEFAULT_LOG_RETENTION_DAYS: 14,
  MAX_REDIRECTS: 3,
  SESSION_COOKIE_NAME: "tp_admin_session",
  SESSION_TTL_SECONDS: 60 * 60 * 12,
  // 12 hours
  DUPLICATE_WINDOW_HOURS: 48,
  CLUSTER_SIMILARITY_THRESHOLD: 0.56,
  BREAKING_MAX_AGE_HOURS: 6,
  BREAKING_MIN_SOURCES_OR_RELIABILITY: 2,
  API_VERSION: "v1"
};

// shared/categories.ts
var CATEGORY_SEEDS = [
  // Top-level pillars
  {
    slug: "artificial-intelligence",
    name: "AI",
    parentSlug: null,
    groupSlug: "artificial-intelligence",
    description: "Latest breakthroughs in artificial intelligence, models, tools, and research.",
    color: "#2563EB",
    sortOrder: 1,
    showInNav: true,
    keywords: ["artificial intelligence", " ai ", "ai model", "ai system", "frontier ai", "ai-powered"]
  },
  {
    slug: "technology",
    name: "Technology",
    parentSlug: null,
    groupSlug: "technology",
    description: "General technology, software engineering, cloud, startups, and industry news.",
    color: "#0F766E",
    sortOrder: 6,
    showInNav: true,
    keywords: ["technology", "tech industry", "software", "platform", "digital"]
  },
  {
    slug: "hardware-electronics",
    name: "Electronics",
    parentSlug: null,
    groupSlug: "hardware-electronics",
    description: "Consumer electronics, gadgets, hardware launches, and buying guides.",
    color: "#7C3AED",
    sortOrder: 10,
    showInNav: true,
    keywords: ["gadget", "consumer electronics", "device", "hardware"]
  },
  // --- Artificial Intelligence Subcategories (20) ---
  {
    slug: "machine-learning",
    name: "Machine Learning",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Supervised, unsupervised, and statistical machine learning news.",
    color: "#2563EB",
    sortOrder: 2,
    showInNav: true,
    keywords: ["machine learning", "ml model", "scikit", "xgboost", "training data", "gradient boosting", "feature engineering"]
  },
  {
    slug: "deep-learning",
    name: "Deep Learning",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Neural networks, transformers, diffusion architectures, and training techniques.",
    color: "#1D4ED8",
    sortOrder: 3,
    showInNav: true,
    keywords: ["deep learning", "neural network", "transformer", "backpropagation", "cnn", "rnn", "diffusion model"]
  },
  {
    slug: "generative-ai",
    name: "Generative AI",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Text, image, audio, and video generation models and creative AI tools.",
    color: "#3B82F6",
    sortOrder: 4,
    showInNav: true,
    keywords: ["generative ai", "genai", "text-to-image", "text-to-video", "sora", "midjourney", "stable diffusion", "flux", "image generation", "video generation"]
  },
  {
    slug: "llms",
    name: "Large Language Models",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Frontier and open-weights LLMs, benchmarks, reasoning, and context windows.",
    color: "#2563EB",
    sortOrder: 20,
    showInNav: false,
    keywords: ["llm", "large language model", "gpt-4", "gpt-5", "claude", "gemini", "llama", "mistral", "deepseek", "qwen", "token", "reasoning model", "context window"]
  },
  {
    slug: "slms",
    name: "Small Language Models",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Compact, on-device, and edge-efficient language models.",
    color: "#2563EB",
    sortOrder: 21,
    showInNav: false,
    keywords: ["small language model", "slm", "on-device ai", "phi-3", "phi-4", "gemma", "quantized", "distilled model", "edge llm"]
  },
  {
    slug: "agentic-ai",
    name: "Agentic AI",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Autonomous planning, tool-using workflows, and multi-agent architectures.",
    color: "#2563EB",
    sortOrder: 22,
    showInNav: false,
    keywords: ["agentic", "autonomous agent", "multi-agent", "mcp", "model context protocol", "computer use", "tool calling"]
  },
  {
    slug: "ai-agents",
    name: "AI Agents",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Coding agents, browser agents, enterprise copilots, and workflow assistants.",
    color: "#2563EB",
    sortOrder: 23,
    showInNav: false,
    keywords: ["ai agent", "coding agent", "copilot", "browser agent", "workflow agent", "assistant"]
  },
  {
    slug: "agi",
    name: "AGI",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Artificial General Intelligence research, debates, and safety milestones.",
    color: "#1E40AF",
    sortOrder: 24,
    showInNav: false,
    keywords: ["agi", "artificial general intelligence", "superintelligence", "asi"]
  },
  {
    slug: "nlp",
    name: "NLP",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Natural language processing, translation, speech, and summarization.",
    color: "#2563EB",
    sortOrder: 25,
    showInNav: false,
    keywords: ["nlp", "natural language", "speech recognition", "tts", "text-to-speech", "whisper", "translation model", "embedding", "rag"]
  },
  {
    slug: "computer-vision",
    name: "Computer Vision",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Image recognition, segmentation, 3D vision, and video understanding.",
    color: "#2563EB",
    sortOrder: 26,
    showInNav: false,
    keywords: ["computer vision", "object detection", "image segmentation", "ocr", "vision model", "lidar", "3d reconstruction"]
  },
  {
    slug: "reinforcement-learning",
    name: "Reinforcement Learning",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "RL, RLHF, GRPO, policy optimization, and game-playing AI.",
    color: "#2563EB",
    sortOrder: 27,
    showInNav: false,
    keywords: ["reinforcement learning", "rlhf", "grpo", "ppo", "reward model", "policy gradient", "alphazero"]
  },
  {
    slug: "robotics",
    name: "Robotics",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Humanoid robots, embodied AI, autonomous vehicles, and drones.",
    color: "#2563EB",
    sortOrder: 28,
    showInNav: false,
    keywords: ["robot", "robotics", "humanoid", "boston dynamics", "optimus", "embodied ai", "autonomous vehicle", "robotaxi", "waymo", "drone"]
  },
  {
    slug: "ai-research",
    name: "Research",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Peer-reviewed papers, arXiv preprints, benchmarks, and lab findings.",
    color: "#1E3A8A",
    sortOrder: 12,
    showInNav: true,
    keywords: ["arxiv", "research paper", "preprint", "benchmark", "study finds", "researchers", "deepmind", "paper", "neurips", "icml", "iclr", "cvpr"]
  },
  {
    slug: "ai-tools",
    name: "AI Tools & Apps",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Practical AI apps, productivity tools, coding assistants, and APIs.",
    color: "#2563EB",
    sortOrder: 29,
    showInNav: false,
    keywords: ["ai tool", "ai app", "chatgpt", "perplexity", "cursor", "claude code", "notebooklm", "prompt", "ai plugin"]
  },
  {
    slug: "ai-model-releases",
    name: "AI Model Releases",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "New model launches, checkpoints, weights, and benchmark comparisons.",
    color: "#2563EB",
    sortOrder: 30,
    showInNav: false,
    keywords: ["releases", "model release", "open weights", "new model", "unveils", "launches", "weights on hugging face", "parameter"]
  },
  {
    slug: "open-source-ai",
    name: "Open-Source AI",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Open-weight models, Hugging Face ecosystems, and local inference.",
    color: "#2563EB",
    sortOrder: 31,
    showInNav: false,
    keywords: ["open-source ai", "open source ai", "open-weight", "open weights", "hugging face", "ollama", "vllm", "llama.cpp", "apache 2.0"]
  },
  {
    slug: "ai-ethics-safety",
    name: "AI Ethics & Safety",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "AI regulation, alignment, deepfakes, copyright, and governance.",
    color: "#1D4ED8",
    sortOrder: 32,
    showInNav: false,
    keywords: ["ai safety", "ai ethics", "ai regulation", "eu ai act", "alignment", "deepfake", "copyright", "hallucination", "guardrail", "red teaming"]
  },
  {
    slug: "ai-automation",
    name: "AI Automation",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Enterprise automation, robotic process automation, and AI workflows.",
    color: "#2563EB",
    sortOrder: 33,
    showInNav: false,
    keywords: ["ai automation", "workflow automation", "rpa", "enterprise ai", "automate"]
  },
  {
    slug: "multimodal-ai",
    name: "Multimodal AI",
    parentSlug: "artificial-intelligence",
    groupSlug: "artificial-intelligence",
    description: "Models combining text, vision, audio, code, and video understanding.",
    color: "#2563EB",
    sortOrder: 34,
    showInNav: false,
    keywords: ["multimodal", "vision-language", "vlm", "omni", "audio-visual", "native voice"]
  },
  // --- Technology Subcategories (22) ---
  {
    slug: "emerging-tech",
    name: "Emerging Technologies",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Frontier science, biotech, batteries, fusion, and next-gen computing.",
    color: "#0F766E",
    sortOrder: 40,
    showInNav: false,
    keywords: ["emerging tech", "breakthrough", "solid-state battery", "fusion", "nanotech", "biotech"]
  },
  {
    slug: "information-technology",
    name: "Information Technology",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Enterprise IT, SaaS platforms, digital transformation, and infrastructure.",
    color: "#0F766E",
    sortOrder: 41,
    showInNav: false,
    keywords: ["enterprise", "saas", "it infrastructure", "data center", "sysadmin", "erp"]
  },
  {
    slug: "software-development",
    name: "Software Development",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Engineering practices, architecture, web development, and releases.",
    color: "#0F766E",
    sortOrder: 42,
    showInNav: false,
    keywords: ["software development", "developer", "framework", "api", "backend", "frontend", "react", "kubernetes", "docker"]
  },
  {
    slug: "programming-languages",
    name: "Programming Languages",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Python, TypeScript, Rust, Go, C++, Java, and language tooling.",
    color: "#0F766E",
    sortOrder: 43,
    showInNav: false,
    keywords: ["python", "typescript", "javascript", "rust ", "golang", "c++", "java ", "swift ", "kotlin", "compiler"]
  },
  {
    slug: "open-source",
    name: "Open-Source Software",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Linux, OSS communities, licensing, and GitHub ecosystems.",
    color: "#0F766E",
    sortOrder: 44,
    showInNav: false,
    keywords: ["open source", "open-source", "linux", "ubuntu", "debian", "github", "kernel", "apache", "bsd", "mit license"]
  },
  {
    slug: "developer-tools",
    name: "Developer Tools",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "IDEs, CLI tools, CI/CD, observability, and testing platforms.",
    color: "#0F766E",
    sortOrder: 45,
    showInNav: false,
    keywords: ["vs code", "ide", "ci/cd", "devtools", "cli", "debugger", "git ", "terraform", "observability"]
  },
  {
    slug: "cloud-computing",
    name: "Cloud Computing",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "AWS, Google Cloud, Azure, Cloudflare, serverless, and databases.",
    color: "#0F766E",
    sortOrder: 46,
    showInNav: false,
    keywords: ["cloud", "aws", "azure", "google cloud", "gcp", "cloudflare", "serverless", "kubernetes", "database"]
  },
  {
    slug: "edge-computing",
    name: "Edge Computing",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Low-latency edge networks, CDNs, and distributed compute.",
    color: "#0F766E",
    sortOrder: 47,
    showInNav: false,
    keywords: ["edge computing", "cdn", "edge network", "cloudflare workers", "latency", "edge node"]
  },
  {
    slug: "data-science",
    name: "Data Science & Analytics",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Analytics, BI, SQL warehouses, vector stores, and visualization.",
    color: "#0F766E",
    sortOrder: 48,
    showInNav: false,
    keywords: ["data science", "analytics", "snowflake", "databricks", "bigquery", "duckdb", "vector database"]
  },
  {
    slug: "big-data",
    name: "Big Data",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Streaming pipelines, petabyte storage, and distributed analytics.",
    color: "#0F766E",
    sortOrder: 49,
    showInNav: false,
    keywords: ["big data", "kafka", "spark", "iceberg", "data lake", "etl"]
  },
  {
    slug: "cybersecurity",
    name: "Cybersecurity",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Vulnerabilities, ransomware, breaches, CISA alerts, and defense.",
    color: "#DC2626",
    sortOrder: 11,
    showInNav: true,
    keywords: ["cybersecurity", "vulnerability", "cve-", "zero-day", "ransomware", "malware", "phishing", "data breach", "hackers", "exploit", "patch", "cisa", "botnet", "encryption"]
  },
  {
    slug: "networking",
    name: "Networking",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Wi-Fi 7, routers, fiber, DNS, BGP, and enterprise networking.",
    color: "#0F766E",
    sortOrder: 50,
    showInNav: false,
    keywords: ["wi-fi 7", "wifi", "router", "ethernet", "dns", "bgp", "ipv6", "networking", "fiber broadband"]
  },
  {
    slug: "iot",
    name: "IoT",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Connected sensors, embedded systems, Raspberry Pi, and industrial IoT.",
    color: "#0F766E",
    sortOrder: 51,
    showInNav: false,
    keywords: ["iot", "internet of things", "raspberry pi", "esp32", "embedded", "sensor", "matter standard"]
  },
  {
    slug: "blockchain-web3",
    name: "Blockchain & Web3",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Distributed ledgers, cryptography protocols, and Web3 developments.",
    color: "#0F766E",
    sortOrder: 52,
    showInNav: false,
    keywords: ["blockchain", "web3", "ethereum", "bitcoin", "crypto", "smart contract", "defi"]
  },
  {
    slug: "quantum-computing",
    name: "Quantum Computing",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Qubits, error correction, quantum supremacy, and post-quantum crypto.",
    color: "#0F766E",
    sortOrder: 53,
    showInNav: false,
    keywords: ["quantum computing", "qubit", "quantum processor", "quantum error", "post-quantum"]
  },
  {
    slug: "ar-vr-xr",
    name: "AR, VR & XR",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Headsets, smart glasses, spatial computing, and mixed reality.",
    color: "#0F766E",
    sortOrder: 54,
    showInNav: false,
    keywords: ["vision pro", "meta quest", "smart glasses", "virtual reality", "augmented reality", "mixed reality", "spatial computing", " xr "]
  },
  {
    slug: "space-tech",
    name: "Space Technology",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Satellites, Starlink, SpaceX, ISRO, rockets, and orbital tech.",
    color: "#0F766E",
    sortOrder: 55,
    showInNav: false,
    keywords: ["spacex", "starship", "starlink", "isro", "nasa", "satellite", "rocket", "orbital", "space tech"]
  },
  {
    slug: "telecommunications",
    name: "Telecommunications",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "5G, 6G, carriers, spectrum auctions, and mobile networks.",
    color: "#0F766E",
    sortOrder: 56,
    showInNav: false,
    keywords: ["5g", "6g", "telecom", "airtel", "jio", "verizon", "t-mobile", "esim", "spectrum"]
  },
  {
    slug: "semiconductors",
    name: "Semiconductors",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Foundries, TSMC, ASML, EUV lithography, wafers, and chip policy.",
    color: "#0F766E",
    sortOrder: 57,
    showInNav: false,
    keywords: ["semiconductor", "tsmc", "asml", "foundry", "lithography", "2nm", "3nm", "wafer", "fab ", "chipmaker", "chip export"]
  },
  {
    slug: "startups",
    name: "Technology Startups",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Early-stage companies, founders, accelerators, and product debuts.",
    color: "#0F766E",
    sortOrder: 58,
    showInNav: false,
    keywords: ["startup", "y combinator", "founder", "seed round", "series a", "series b", "unicorn"]
  },
  {
    slug: "tech-business",
    name: "Tech Business & Funding",
    parentSlug: "technology",
    groupSlug: "technology",
    description: "Earnings, acquisitions, IPOs, venture funding, and tech policy.",
    color: "#0F766E",
    sortOrder: 59,
    showInNav: false,
    keywords: ["funding", "acquisition", "acquires", "ipo", "valuation", "earnings", "revenue", "layoffs", "antitrust", "venture capital"]
  },
  // --- Consumer Electronics & Hardware Subcategories (23) ---
  {
    slug: "smartphones",
    name: "Mobiles",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "iPhone, Android, Pixel, Galaxy, OnePlus, and foldable phone news.",
    color: "#7C3AED",
    sortOrder: 7,
    showInNav: true,
    keywords: ["smartphone", "iphone", "android", "pixel ", "galaxy s", "oneplus", "xiaomi", "foldable", "snapdragon", "ios "]
  },
  {
    slug: "tablets",
    name: "Tablets",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "iPad, Android tablets, e-readers, and stylus hardware.",
    color: "#7C3AED",
    sortOrder: 60,
    showInNav: false,
    keywords: ["tablet", "ipad", "galaxy tab", "kindle", "e-reader", "surface pro"]
  },
  {
    slug: "laptops",
    name: "Laptops",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "MacBook, Windows ultrabooks, gaming laptops, and Chromebook news.",
    color: "#7C3AED",
    sortOrder: 8,
    showInNav: true,
    keywords: ["laptop", "macbook", "thinkpad", "ultrabook", "chromebook", "gaming laptop", "notebook", "xps"]
  },
  {
    slug: "desktops",
    name: "Desktop Computers",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Mac Mini, mini PCs, workstations, and prebuilt desktop systems.",
    color: "#7C3AED",
    sortOrder: 61,
    showInNav: false,
    keywords: ["desktop", "mac mini", "mac studio", "mini pc", "workstation", "imac"]
  },
  {
    slug: "pc-hardware",
    name: "PC & Hardware",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "CPUs, GPUs, motherboards, SSDs, cooling, and PC building news.",
    color: "#7C3AED",
    sortOrder: 9,
    showInNav: true,
    keywords: ["pc hardware", "motherboard", "ddr5", "nvme", "ssd", "pc build", "power supply", "cpu cooler", "benchmark"]
  },
  {
    slug: "processors-cpus",
    name: "Processors & CPUs",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Intel Core, AMD Ryzen, Apple Silicon, Qualcomm, and Arm CPUs.",
    color: "#7C3AED",
    sortOrder: 62,
    showInNav: false,
    keywords: ["cpu", "processor", "ryzen", "intel core", "apple m4", "apple m5", "epyc", "xeon", "arm cortex", "risc-v"]
  },
  {
    slug: "gpus",
    name: "Graphics Cards & GPUs",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "NVIDIA GeForce RTX, AMD Radeon, Intel Arc, and data center GPUs.",
    color: "#7C3AED",
    sortOrder: 63,
    showInNav: false,
    keywords: ["gpu", "graphics card", "geforce", "rtx ", "radeon", "intel arc", "vram", "ray tracing", "dlss"]
  },
  {
    slug: "npus-accelerators",
    name: "NPUs & AI Accelerators",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "AI chips, TPUs, BlackWell, Hopper, HBM memory, and neural engines.",
    color: "#7C3AED",
    sortOrder: 64,
    showInNav: false,
    keywords: ["npu", "ai accelerator", "ai chip", "blackwell", "tpu", "hbm3", "hbm4", "neural engine", "tops", "cerebras", "groq"]
  },
  {
    slug: "motherboards",
    name: "Motherboards",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Chipsets, ATX/ITX boards, BIOS updates, and PCIe standards.",
    color: "#7C3AED",
    sortOrder: 65,
    showInNav: false,
    keywords: ["motherboard", "chipset", "pcie", "bios", "am5", "lga"]
  },
  {
    slug: "ram-storage",
    name: "RAM & Storage",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Memory modules, NVMe SSDs, hard drives, NAS, and flash storage.",
    color: "#7C3AED",
    sortOrder: 66,
    showInNav: false,
    keywords: ["ram ", "ddr5", "lpddr", "ssd", "nvme", "hard drive", "nas ", "sd card", "flash memory"]
  },
  {
    slug: "monitors-displays",
    name: "Monitors & Displays",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "OLED, Mini-LED, high-refresh monitors, and panel technology.",
    color: "#7C3AED",
    sortOrder: 67,
    showInNav: false,
    keywords: ["monitor", "oled display", "qd-oled", "mini-led", "refresh rate", "displayport", "micro-led"]
  },
  {
    slug: "gaming-consoles",
    name: "Gaming Consoles",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "PlayStation, Xbox, Nintendo Switch, Steam Deck, and handheld PCs.",
    color: "#7C3AED",
    sortOrder: 68,
    showInNav: false,
    keywords: ["playstation", "ps5", "xbox", "nintendo", "switch 2", "steam deck", "rog ally", "handheld gaming", "console"]
  },
  {
    slug: "gaming-accessories",
    name: "Gaming Accessories",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Controllers, mechanical keyboards, mice, and gaming headsets.",
    color: "#7C3AED",
    sortOrder: 69,
    showInNav: false,
    keywords: ["gaming mouse", "mechanical keyboard", "controller", "gaming headset", "gamepad"]
  },
  {
    slug: "smartwatches",
    name: "Smartwatches",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Apple Watch, Wear OS, Garmin, and fitness tracking watches.",
    color: "#7C3AED",
    sortOrder: 70,
    showInNav: false,
    keywords: ["smartwatch", "apple watch", "wear os", "galaxy watch", "garmin", "pixel watch"]
  },
  {
    slug: "wearables",
    name: "Wearable Technology",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Smart rings, fitness bands, health sensors, and connected apparel.",
    color: "#7C3AED",
    sortOrder: 71,
    showInNav: false,
    keywords: ["wearable", "smart ring", "oura", "fitness tracker", "health sensor", "fitbit"]
  },
  {
    slug: "audio-devices",
    name: "Audio Devices",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Earbuds, ANC headphones, speakers, microphones, and spatial audio.",
    color: "#7C3AED",
    sortOrder: 72,
    showInNav: false,
    keywords: ["earbuds", "airpods", "headphones", "speaker", "soundbar", "anc ", "bluetooth audio", "dac"]
  },
  {
    slug: "cameras",
    name: "Cameras",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Mirrorless cameras, lenses, action cams, and computational photography.",
    color: "#7C3AED",
    sortOrder: 73,
    showInNav: false,
    keywords: ["camera", "mirrorless", "sony alpha", "canon eos", "nikon", "gopro", "dji", "camera sensor"]
  },
  {
    slug: "smart-tvs",
    name: "Smart TVs",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "4K/8K OLED TVs, projectors, streaming boxes, and display tech.",
    color: "#7C3AED",
    sortOrder: 74,
    showInNav: false,
    keywords: ["smart tv", "oled tv", "qled", "8k tv", "apple tv", "projector", "google tv"]
  },
  {
    slug: "smart-home",
    name: "Smart Home Devices",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Smart speakers, locks, thermostats, cameras, and home automation.",
    color: "#7C3AED",
    sortOrder: 75,
    showInNav: false,
    keywords: ["smart home", "homekit", "home assistant", "robot vacuum", "smart lock", "thermostat", "alexa"]
  },
  {
    slug: "product-launches",
    name: "Product Launches",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Newly announced hardware, keynotes, release dates, and pricing.",
    color: "#7C3AED",
    sortOrder: 76,
    showInNav: false,
    keywords: ["launched", "unveiled", "announced", "keynote", "price in india", "availability", "pre-order"]
  },
  {
    slug: "product-reviews",
    name: "Product Reviews",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Hands-on testing, benchmarks, verdicts, and buying recommendations.",
    color: "#7C3AED",
    sortOrder: 77,
    showInNav: false,
    keywords: ["review:", "hands-on", "tested", "verdict", "worth buying", "our review"]
  },
  {
    slug: "comparisons",
    name: "Comparisons",
    parentSlug: "hardware-electronics",
    groupSlug: "hardware-electronics",
    description: "Side-by-side comparisons of phones, laptops, chips, and AI models.",
    color: "#7C3AED",
    sortOrder: 78,
    showInNav: false,
    keywords: [" vs ", " vs. ", "compared", "comparison", "which should you buy", "face-off"]
  }
];

// shared/entities.ts
var ENTITY_DICTIONARY = [
  { name: "OpenAI", slug: "openai", aliases: ["openai", "open ai"], type: "company" },
  { name: "ChatGPT", slug: "chatgpt", aliases: ["chatgpt", "chat gpt", "gpt-4", "gpt-4o", "gpt-5", "o3-mini"], type: "product" },
  { name: "Anthropic", slug: "anthropic", aliases: ["anthropic"], type: "company" },
  { name: "Claude", slug: "claude", aliases: ["claude 3", "claude 4", "claude code", "claude sonnet", "claude opus", "claude"], type: "model" },
  { name: "Google", slug: "google", aliases: ["google ", "alphabet", "deepmind", "google deepmind"], type: "company" },
  { name: "Google Gemini", slug: "gemini", aliases: ["gemini 2", "gemini 3", "gemini pro", "gemini flash", "google gemini", "gemini"], type: "model" },
  { name: "DeepSeek", slug: "deepseek", aliases: ["deepseek", "deepseek-r1", "deepseek-v3"], type: "model" },
  { name: "Meta", slug: "meta", aliases: ["meta ai", "meta platforms", "meta "], type: "company" },
  { name: "Llama", slug: "llama", aliases: ["llama 3", "llama 4", "llama.cpp"], type: "model" },
  { name: "Microsoft", slug: "microsoft", aliases: ["microsoft", "msft", "azure ai", "copilot"], type: "company" },
  { name: "Apple", slug: "apple", aliases: ["apple", "cupertino", "apple intelligence", "iphone", "macbook", "ipad"], type: "company" },
  { name: "Samsung", slug: "samsung", aliases: ["samsung", "galaxy s", "galaxy z", "exynos"], type: "company" },
  { name: "NVIDIA", slug: "nvidia", aliases: ["nvidia", "geforce", "cuda", "blackwell", "rtx "], type: "company" },
  { name: "AMD", slug: "amd", aliases: [" amd ", "ryzen", "radeon", "epyc", "instinct mi"], type: "company" },
  { name: "Intel", slug: "intel", aliases: ["intel ", "xeon", "core ultra", "intel foundry"], type: "company" },
  { name: "Qualcomm", slug: "qualcomm", aliases: ["qualcomm", "snapdragon"], type: "company" },
  { name: "TSMC", slug: "tsmc", aliases: ["tsmc"], type: "company" },
  { name: "Hugging Face", slug: "hugging-face", aliases: ["hugging face", "huggingface"], type: "platform" },
  { name: "GitHub", slug: "github", aliases: ["github"], type: "platform" },
  { name: "Cloudflare", slug: "cloudflare", aliases: ["cloudflare"], type: "company" },
  { name: "AWS", slug: "aws", aliases: ["amazon web services", " aws ", "bedrock"], type: "platform" },
  { name: "Linux", slug: "linux", aliases: ["linux", "ubuntu", "fedora", "debian", "kernel"], type: "platform" },
  { name: "Android", slug: "android", aliases: ["android"], type: "platform" },
  { name: "iOS", slug: "ios", aliases: [" ios ", "ios 18", "ios 19", "ios 26"], type: "platform" },
  { name: "Windows", slug: "windows", aliases: ["windows 11", "windows 12", "windows "], type: "platform" },
  { name: "Mistral AI", slug: "mistral", aliases: ["mistral ai", "mistral "], type: "company" },
  { name: "xAI", slug: "xai", aliases: ["xai", "grok "], type: "company" },
  { name: "Perplexity", slug: "perplexity", aliases: ["perplexity ai", "perplexity"], type: "company" },
  { name: "OnePlus", slug: "oneplus", aliases: ["oneplus"], type: "company" },
  { name: "Xiaomi", slug: "xiaomi", aliases: ["xiaomi", "redmi", "poco "], type: "company" },
  { name: "CISA", slug: "cisa", aliases: ["cisa"], type: "organization" },
  { name: "ISRO", slug: "isro", aliases: ["isro"], type: "organization" },
  { name: "SpaceX", slug: "spacex", aliases: ["spacex", "starlink", "starship"], type: "company" }
];

// worker/classifier.ts
var DEFAULT_RULES = CATEGORY_SEEDS.map((c) => ({
  slug: c.slug,
  name: c.name,
  parentSlug: c.parentSlug,
  keywords: c.keywords
}));
function detectContentType(title, excerpt, publisherSlug, defaultCategorySlug) {
  const hay = ` ${title} ${excerpt} `.toLowerCase();
  if (publisherSlug === "cisa-alerts" || /\b(cve-\d{4}-\d+|security advisory|zero-day|actively exploited|critical vulnerability)\b/i.test(hay)) {
    return "security_advisory";
  }
  if (publisherSlug === "arxiv-cs-ai" || defaultCategorySlug === "ai-research" || /\b(arxiv|preprint|peer-reviewed|research paper|ablation|benchmark study)\b/i.test(hay)) {
    return "research";
  }
  if (/\b(review:|our review|hands-on|verdict|tested:|buying guide)\b/i.test(hay)) {
    return "review";
  }
  if (/\b(launches|launched|unveils|unveiled|announces|announced|introduces|price in india|released today)\b/i.test(hay)) {
    return "launch";
  }
  if (/\b(analysis|deep dive|explainer|opinion:|column:|how .* works)\b/i.test(hay)) {
    return "analysis";
  }
  if (["openai-news", "google-deepmind", "google-research", "hugging-face", "microsoft-research", "aws-ml-blog"].includes(
    publisherSlug
  )) {
    return "blog";
  }
  return "news";
}
function extractEntities(title, excerpt) {
  const hay = ` ${title} ${excerpt} `.toLowerCase();
  const matched = [];
  for (const entity of ENTITY_DICTIONARY) {
    if (entity.aliases.some((alias) => hay.includes(alias.toLowerCase()))) {
      matched.push(entity.name);
    }
    if (matched.length >= 6) break;
  }
  return matched;
}
function classifyArticle(input) {
  const rules = input.rules && input.rules.length > 0 ? input.rules : DEFAULT_RULES;
  const titleHay = ` ${input.title.toLowerCase()} `;
  const excerptHay = ` ${input.excerpt.toLowerCase()} `;
  const feedCatHay = ` ${(input.feedCategories ?? []).join(" ").toLowerCase()} `;
  const scores = /* @__PURE__ */ new Map();
  for (const rule of rules) {
    let score = 0;
    for (const rawKw of rule.keywords) {
      const kw = rawKw.toLowerCase();
      if (!kw.trim()) continue;
      if (titleHay.includes(kw)) score += 4;
      if (feedCatHay.includes(kw)) score += 3;
      if (excerptHay.includes(kw)) score += 1.5;
    }
    if (rule.slug === input.defaultCategorySlug) {
      score += 2;
    }
    if (score > 0) {
      scores.set(rule.slug, score);
    }
  }
  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]).map(([slug]) => slug);
  const primaryCategory = ranked[0] ?? input.defaultCategorySlug;
  const secondarySet = /* @__PURE__ */ new Set();
  const primaryRule = rules.find((r) => r.slug === primaryCategory);
  if (primaryRule?.parentSlug) {
    secondarySet.add(primaryRule.parentSlug);
  }
  for (const slug of ranked.slice(1, 5)) {
    if (slug !== primaryCategory && (scores.get(slug) ?? 0) >= 3) {
      secondarySet.add(slug);
    }
    if (secondarySet.size >= 4) break;
  }
  const entities = extractEntities(input.title, input.excerpt);
  const tagSet = /* @__PURE__ */ new Set();
  for (const entity of entities.slice(0, 4)) {
    tagSet.add(entity);
  }
  for (const rawCat of input.feedCategories ?? []) {
    const trimmed = rawCat.trim();
    if (trimmed.length >= 2 && trimmed.length <= 28 && !/^\d+$/.test(trimmed)) {
      tagSet.add(trimmed);
    }
    if (tagSet.size >= 7) break;
  }
  if (tagSet.size < 4) {
    for (const slug of [primaryCategory, ...secondarySet]) {
      const rule = rules.find((r) => r.slug === slug);
      if (rule) tagSet.add(rule.name);
      if (tagSet.size >= 6) break;
    }
  }
  const contentType = detectContentType(
    input.title,
    input.excerpt,
    input.publisherSlug,
    input.defaultCategorySlug
  );
  return {
    primaryCategory,
    secondaryCategories: [...secondarySet],
    tags: [...tagSet].slice(0, 6),
    entities,
    contentType
  };
}

// worker/sanitizer.ts
var HTML_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "\u2013",
  mdash: "\u2014",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201C",
  rdquo: "\u201D",
  hellip: "\u2026",
  copy: "\xA9",
  reg: "\xAE",
  trade: "\u2122"
};
function decodeEntities(input) {
  return input.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
    const code = Number.parseInt(hex, 16);
    return Number.isFinite(code) && code > 0 && code < 1114112 ? String.fromCodePoint(code) : "";
  }).replace(/&#(\d+);/g, (_, dec) => {
    const code = Number.parseInt(dec, 10);
    return Number.isFinite(code) && code > 0 && code < 1114112 ? String.fromCodePoint(code) : "";
  }).replace(/&([a-zA-Z]+);/g, (full, name) => {
    return HTML_ENTITIES[name.toLowerCase()] ?? full;
  });
}
function stripHtmlToText(input) {
  if (!input || typeof input !== "string") return "";
  let cleaned = input.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<(script|style|iframe|object|embed|noscript|svg|math)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ");
  cleaned = decodeEntities(cleaned);
  cleaned = cleaned.replace(/[<>]/g, "");
  return cleaned.replace(/[\u0000-\u001F\u007F]+/g, " ").replace(/\s+/g, " ").trim();
}
function cleanHeadline(input) {
  const text = stripHtmlToText(input);
  if (text.length <= APP_CONSTANTS.MAX_HEADLINE_LENGTH) return text;
  return text.slice(0, APP_CONSTANTS.MAX_HEADLINE_LENGTH - 1).trimEnd() + "\u2026";
}
function cleanExcerpt(input, maxLen = APP_CONSTANTS.MAX_EXCERPT_LENGTH) {
  let text = stripHtmlToText(input);
  text = text.replace(/\s*(Read more|Continue reading|The post .*? appeared first on .*?\.?|Comments)\s*$/i, "").trim();
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(" ");
  return (lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced).trimEnd() + "\u2026";
}
function normalizeTextForMatch(input) {
  return stripHtmlToText(input).toLowerCase().replace(/['’"`]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function extractFirstImageFromHtml(html) {
  if (!html) return null;
  const match = /<img[^>]+src\s*=\s*["'](https:\/\/[^"']+)["']/i.exec(html);
  return match ? decodeEntities(match[1]) : null;
}

// worker/deduplicator.ts
var STOPWORDS = /* @__PURE__ */ new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "but",
  "in",
  "on",
  "at",
  "to",
  "for",
  "of",
  "with",
  "by",
  "from",
  "as",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "could",
  "should",
  "may",
  "might",
  "can",
  "this",
  "that",
  "these",
  "those",
  "it",
  "its",
  "new",
  "now",
  "how",
  "why",
  "what",
  "when",
  "who",
  "after",
  "over",
  "into",
  "out",
  "up",
  "about",
  "more",
  "just",
  "here",
  "report",
  "says",
  "said",
  "could",
  "gets",
  "getting",
  "makes",
  "making"
]);
function normalizeHeadline(headline) {
  return normalizeTextForMatch(headline);
}
function tokenizeHeadline(headline) {
  const normalized = normalizeHeadline(headline);
  const tokens = normalized.split(" ").filter((t) => t.length >= 2 && !STOPWORDS.has(t));
  return new Set(tokens);
}
function jaccardSimilarity(a, b) {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}
function matchAgainstRecentArticles(incomingHeadline, incomingPublisherSlug, incomingPublishedAt, recent) {
  const incomingNorm = normalizeHeadline(incomingHeadline);
  const incomingTokens = tokenizeHeadline(incomingHeadline);
  const incomingTs = Date.parse(incomingPublishedAt) || Date.now();
  const windowMs = APP_CONSTANTS.DUPLICATE_WINDOW_HOURS * 60 * 60 * 1e3;
  let bestScore = 0;
  let bestCandidate = null;
  for (const candidate of recent) {
    const candTs = Date.parse(candidate.publishedAt) || 0;
    if (Math.abs(incomingTs - candTs) > windowMs) continue;
    if (candidate.normalizedHeadline === incomingNorm && incomingNorm.length >= 12) {
      if (candidate.publisherSlug === incomingPublisherSlug) {
        return {
          isDuplicate: true,
          matchedClusterId: candidate.clusterId,
          matchedArticleId: candidate.id,
          similarity: 1
        };
      }
      return {
        isDuplicate: false,
        matchedClusterId: candidate.clusterId,
        matchedArticleId: candidate.id,
        similarity: 1
      };
    }
    const sim = jaccardSimilarity(incomingTokens, tokenizeHeadline(candidate.headline));
    if (sim > bestScore) {
      bestScore = sim;
      bestCandidate = candidate;
    }
  }
  if (bestCandidate && bestScore >= 0.85 && bestCandidate.publisherSlug === incomingPublisherSlug) {
    return {
      isDuplicate: true,
      matchedClusterId: bestCandidate.clusterId,
      matchedArticleId: bestCandidate.id,
      similarity: bestScore
    };
  }
  if (bestCandidate && bestScore >= APP_CONSTANTS.CLUSTER_SIMILARITY_THRESHOLD) {
    return {
      isDuplicate: false,
      matchedClusterId: bestCandidate.clusterId,
      matchedArticleId: bestCandidate.id,
      similarity: bestScore
    };
  }
  return {
    isDuplicate: false,
    matchedClusterId: null,
    matchedArticleId: null,
    similarity: bestScore
  };
}

// worker/env.ts
function getIntVar(val, fallback, min, max) {
  const parsed = Number.parseInt(val ?? "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

// worker/ranking.ts
function computeTrendingScore(input) {
  const nowMs = input.nowMs ?? Date.now();
  const pubMs = Date.parse(input.publishedAt);
  const ageHours = Number.isFinite(pubMs) ? Math.max(0.1, (nowMs - pubMs) / 36e5) : 48;
  const reliabilityFactor = 0.5 + Math.max(0, Math.min(100, input.sourceReliability)) / 100;
  const coverageBoost = Math.max(1, input.clusterSize) * 1.45;
  const engagement = Math.log1p(Math.max(0, input.clicks) + Math.max(0, input.bookmarks) * 3) * 1.6;
  const editorialBonus = input.isEditorsPick ? 1.5 : 0;
  const numerator = reliabilityFactor * 2.2 + coverageBoost + engagement + editorialBonus;
  const score = numerator / Math.pow(ageHours + 2, 1.35);
  return Math.round(score * 1e3) / 1e3;
}
var BREAKING_KEYWORDS = /\b(breaking|urgent|emergency|zero-day|actively exploited|acquired|acquires|launches|unveils|announces|outage|breach|cisa)\b/i;
function evaluateBreakingNews(input) {
  const nowMs = input.nowMs ?? Date.now();
  const pubMs = Date.parse(input.publishedAt);
  if (!Number.isFinite(pubMs)) return false;
  const ageHours = (nowMs - pubMs) / 36e5;
  if (ageHours > 6 || ageHours < -2) return false;
  if (input.contentType === "security_advisory" && input.sourceReliability >= 92) {
    return true;
  }
  if (input.clusterSize >= 2 && input.sourceReliability >= 85) {
    return true;
  }
  if (input.sourceReliability >= 94 && BREAKING_KEYWORDS.test(input.headline)) {
    return true;
  }
  return false;
}

// worker/retention.ts
async function runRetentionCleanup(env) {
  const articleDays = getIntVar(env.ARTICLE_RETENTION_DAYS, APP_CONSTANTS.DEFAULT_ARTICLE_RETENTION_DAYS, 7, 365);
  const logDays = getIntVar(env.LOG_RETENTION_DAYS, APP_CONSTANTS.DEFAULT_LOG_RETENTION_DAYS, 3, 90);
  const now = Date.now();
  const articleCutoff = new Date(now - articleDays * 864e5).toISOString();
  const logCutoff = new Date(now - logDays * 864e5).toISOString();
  const rateLimitCutoff = Math.floor(now / 1e3) - 3600;
  const [artRes, logRes, rateRes] = await env.DB.batch([
    env.DB.prepare(
      `DELETE FROM articles
       WHERE published_at < ?
         AND is_featured = 0
         AND is_editors_pick = 0`
    ).bind(articleCutoff),
    env.DB.prepare("DELETE FROM collection_logs WHERE created_at < ?").bind(logCutoff),
    env.DB.prepare("DELETE FROM rate_limits WHERE window_start < ?").bind(rateLimitCutoff),
    env.DB.prepare(
      `DELETE FROM story_clusters
       WHERE id NOT IN (SELECT DISTINCT cluster_id FROM articles WHERE cluster_id IS NOT NULL)`
    )
  ]);
  return {
    deletedArticles: artRes.meta?.changes ?? 0,
    deletedLogs: logRes.meta?.changes ?? 0,
    deletedRateLimits: rateRes.meta?.changes ?? 0
  };
}

// worker/urlUtils.ts
var TRACKING_PARAMS = /* @__PURE__ */ new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "utm_id",
  "utm_name",
  "utm_reader",
  "fbclid",
  "gclid",
  "dclid",
  "msclkid",
  "yclid",
  "mc_cid",
  "mc_eid",
  "ref",
  "ref_src",
  "ref_url",
  "rss",
  "source",
  "taid",
  "ncid",
  "ocid",
  "cmpid",
  "smid",
  "guccounter",
  "guce_referrer",
  "guce_referrer_sig",
  "s_kwcid",
  "igshid"
]);
var PRIVATE_HOSTNAMES = /* @__PURE__ */ new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata"
]);
function isPrivateOrBlockedHostname(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (PRIVATE_HOSTNAMES.has(host)) return true;
  if (host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
  }
  if (host.includes(":")) {
    if (host === "::1" || host === "::" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80") || host.startsWith("ff") || host.startsWith("::ffff:127.") || host.startsWith("::ffff:10.") || host.startsWith("::ffff:192.168.") || host.startsWith("::ffff:169.254.")) {
      return true;
    }
  }
  return false;
}
function validateExternalHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) return null;
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }
  if (parsed.username || parsed.password) {
    return null;
  }
  if (isPrivateOrBlockedHostname(parsed.hostname)) {
    return null;
  }
  return parsed.toString();
}
function validateFeedUrl(rawUrl) {
  const safe = validateExternalHttpUrl(rawUrl);
  if (!safe) return null;
  const parsed = new URL(safe);
  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
    return null;
  }
  return safe;
}
function canonicalizeUrl(rawUrl) {
  const safe = validateExternalHttpUrl(rawUrl);
  if (!safe) return null;
  const parsed = new URL(safe);
  parsed.hash = "";
  parsed.hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const kept = [];
  parsed.searchParams.forEach((value, key) => {
    const lk = key.toLowerCase();
    if (!TRACKING_PARAMS.has(lk) && !lk.startsWith("utm_")) {
      kept.push([lk, value]);
    }
  });
  kept.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
  parsed.search = "";
  for (const [k, v] of kept) {
    parsed.searchParams.append(k, v);
  }
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
    parsed.pathname = parsed.pathname.slice(0, -1);
  }
  if (parsed.protocol === "http:") {
    parsed.protocol = "https:";
  }
  return parsed.toString();
}
async function sha256Hex(input) {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(digest);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}
function validateImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("https://")) return null;
  const safe = validateExternalHttpUrl(trimmed);
  if (!safe) return null;
  if (/1x1|pixel|spacer|blank\.gif|feedburner|doubleclick|googlesyndication/i.test(safe)) {
    return null;
  }
  return safe;
}

// worker/xmlParser.ts
var MAX_ITEMS = 60;
function stripXmlDeclarations(xml) {
  return xml.replace(/^\uFEFF/, "").replace(/<\?xml[\s\S]*?\?>/gi, "").replace(/<!DOCTYPE[\s\S]*?(?:\]>|>)/gi, "").replace(/<!ENTITY[\s\S]*?>/gi, "");
}
function unwrapCdata(raw) {
  return raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
}
function getTagBlocks(source, tagName) {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, "gi");
  const results = [];
  let match;
  while ((match = re.exec(source)) !== null) {
    results.push(match[1]);
    if (results.length >= MAX_ITEMS + 5) break;
  }
  return results;
}
function getFirstTagContent(source, tagNames) {
  for (const tagName of tagNames) {
    const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, "i");
    const match = re.exec(source);
    if (match && match[1]) {
      return unwrapCdata(match[1]).trim();
    }
  }
  return "";
}
function getAttr(tagFragment, attrName) {
  const re = new RegExp(`${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i");
  const match = re.exec(tagFragment);
  const val = match?.[1] ?? match?.[2];
  return val ? decodeEntities(val.trim()) : null;
}
function extractAtomLink(entryXml) {
  const linkTags = entryXml.match(/<link\b[^>]*\/?>/gi) ?? [];
  let fallback = "";
  for (const tag of linkTags) {
    const href = getAttr(tag, "href");
    if (!href) continue;
    const rel = (getAttr(tag, "rel") ?? "alternate").toLowerCase();
    const type = (getAttr(tag, "type") ?? "").toLowerCase();
    if (rel === "alternate" && (!type || type.includes("html"))) {
      return href;
    }
    if (!fallback && rel !== "self" && rel !== "enclosure" && !type.startsWith("image/")) {
      fallback = href;
    }
  }
  return fallback;
}
function extractThumbnail(itemXml, rawDescription) {
  const mediaTags = itemXml.match(/<media:(?:content|thumbnail)\b[^>]*\/?>/gi) ?? [];
  for (const tag of mediaTags) {
    const url = getAttr(tag, "url");
    const medium = (getAttr(tag, "medium") ?? "").toLowerCase();
    const type = (getAttr(tag, "type") ?? "").toLowerCase();
    if (url && (medium === "image" || type.startsWith("image/") || !type)) {
      const safe = validateImageUrl(url);
      if (safe) return safe;
    }
  }
  const enclosures = itemXml.match(/<enclosure\b[^>]*\/?>/gi) ?? [];
  for (const tag of enclosures) {
    const type = (getAttr(tag, "type") ?? "").toLowerCase();
    const url = getAttr(tag, "url");
    if (url && type.startsWith("image/")) {
      const safe = validateImageUrl(url);
      if (safe) return safe;
    }
  }
  const links = itemXml.match(/<link\b[^>]*\/?>/gi) ?? [];
  for (const tag of links) {
    const rel = (getAttr(tag, "rel") ?? "").toLowerCase();
    const type = (getAttr(tag, "type") ?? "").toLowerCase();
    const href = getAttr(tag, "href");
    if (href && rel === "enclosure" && type.startsWith("image/")) {
      const safe = validateImageUrl(href);
      if (safe) return safe;
    }
  }
  const imgFromHtml = extractFirstImageFromHtml(rawDescription);
  return validateImageUrl(imgFromHtml);
}
function extractCategories(itemXml) {
  const out = [];
  const re = /<category\b([^>]*?)(?:\/>|>([\s\S]*?)<\/category>)/gi;
  let match;
  while ((match = re.exec(itemXml)) !== null) {
    const attrs = match[1] ?? "";
    const inner = match[2] ? unwrapCdata(match[2]) : "";
    const label = getAttr(attrs, "label") || getAttr(attrs, "term") || stripHtmlToText(inner);
    if (label && label.length <= 60) {
      out.push(label.trim());
    }
    if (out.length >= 8) break;
  }
  return out;
}
function parseFeedDate(raw) {
  if (!raw) return null;
  const cleaned = stripHtmlToText(raw).trim();
  if (!cleaned) return null;
  const timestamp = Date.parse(cleaned);
  if (!Number.isFinite(timestamp)) return null;
  const now = Date.now();
  const safeTs = timestamp > now + 1e3 * 60 * 60 * 48 ? now : timestamp;
  if (safeTs < Date.UTC(2e3, 0, 1)) return null;
  return new Date(safeTs).toISOString();
}
function parseFeedXml(rawXml) {
  if (!rawXml || typeof rawXml !== "string") {
    return { format: "unknown", title: "", items: [] };
  }
  const xml = stripXmlDeclarations(rawXml);
  const lowerHead = xml.slice(0, 1200).toLowerCase();
  if (lowerHead.includes("<feed") && (lowerHead.includes("<entry") || xml.toLowerCase().includes("<entry"))) {
    const feedTitle2 = stripHtmlToText(getFirstTagContent(xml, ["title"]));
    const entries = getTagBlocks(xml, "entry").slice(0, MAX_ITEMS);
    const items2 = [];
    for (const entry of entries) {
      const title = stripHtmlToText(getFirstTagContent(entry, ["title"]));
      const link = extractAtomLink(entry);
      const rawDesc = getFirstTagContent(entry, ["summary", "content"]);
      const authorBlock = getFirstTagContent(entry, ["author"]);
      const author = stripHtmlToText(getFirstTagContent(authorBlock, ["name"])) || stripHtmlToText(authorBlock) || null;
      const publishedAt = parseFeedDate(getFirstTagContent(entry, ["published", "updated"]));
      const updatedAt = parseFeedDate(getFirstTagContent(entry, ["updated"]));
      const guid = stripHtmlToText(getFirstTagContent(entry, ["id"])) || null;
      const categories = extractCategories(entry);
      const thumbnailUrl = extractThumbnail(entry, rawDesc);
      if (title && link) {
        items2.push({
          title,
          link: decodeEntities(link).trim(),
          description: rawDesc,
          author: author ? author.slice(0, 120) : null,
          publishedAt,
          updatedAt,
          categories,
          thumbnailUrl,
          guid
        });
      }
    }
    return { format: "atom", title: feedTitle2, items: items2 };
  }
  const isRdf = lowerHead.includes("<rdf:rdf");
  const format = isRdf ? "rdf" : lowerHead.includes("<rss") || lowerHead.includes("<channel") ? "rss" : "unknown";
  if (format === "unknown") {
    return { format: "unknown", title: "", items: [] };
  }
  const channelBlock = getFirstTagContent(xml, ["channel"]) || xml;
  const feedTitle = stripHtmlToText(getFirstTagContent(channelBlock, ["title"]));
  const rawItems = getTagBlocks(xml, "item").slice(0, MAX_ITEMS);
  const items = [];
  for (const item of rawItems) {
    const title = stripHtmlToText(getFirstTagContent(item, ["title"]));
    let link = decodeEntities(getFirstTagContent(item, ["link"])).trim();
    if (!link) {
      const guidCandidate = decodeEntities(getFirstTagContent(item, ["guid"])).trim();
      if (/^https?:\/\//i.test(guidCandidate)) {
        link = guidCandidate;
      }
    }
    const rawDesc = getFirstTagContent(item, ["description", "content:encoded", "summary"]);
    const author = stripHtmlToText(getFirstTagContent(item, ["dc:creator", "author", "creator"])) || null;
    const publishedAt = parseFeedDate(
      getFirstTagContent(item, ["pubDate", "dc:date", "published", "updated"])
    );
    const updatedAt = parseFeedDate(getFirstTagContent(item, ["atom:updated", "updated"]));
    const guid = stripHtmlToText(getFirstTagContent(item, ["guid", "id"])) || null;
    const categories = extractCategories(item);
    const thumbnailUrl = extractThumbnail(item, rawDesc);
    if (title && link) {
      items.push({
        title,
        link,
        description: rawDesc,
        author: author ? author.slice(0, 120) : null,
        publishedAt,
        updatedAt,
        categories,
        thumbnailUrl,
        guid
      });
    }
  }
  return { format, title: feedTitle, items };
}

// worker/collector.ts
async function fetchWithSafeRedirects(initialUrl, headers, timeoutMs, maxBytes) {
  let currentUrl = validateFeedUrl(initialUrl);
  if (!currentUrl) {
    throw new Error("Blocked unsafe or invalid feed URL");
  }
  for (let hop = 0; hop <= APP_CONSTANTS.MAX_REDIRECTS; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      response = await fetch(currentUrl, {
        method: "GET",
        headers,
        redirect: "manual",
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("Location");
      if (!location) {
        throw new Error(`HTTP ${response.status} redirect missing Location header`);
      }
      const resolved = new URL(location, currentUrl).toString();
      const safeNext = validateFeedUrl(resolved);
      if (!safeNext) {
        throw new Error("Blocked redirect to unsafe or private destination");
      }
      currentUrl = safeNext;
      continue;
    }
    if (response.status === 304) {
      return {
        status: 304,
        body: "",
        etag: response.headers.get("ETag"),
        lastModified: response.headers.get("Last-Modified"),
        notModified: true
      };
    }
    if (!response.ok) {
      throw new Error(`Feed responded with HTTP ${response.status}`);
    }
    const contentLengthHeader = response.headers.get("Content-Length");
    if (contentLengthHeader) {
      const len = Number.parseInt(contentLengthHeader, 10);
      if (Number.isFinite(len) && len > maxBytes) {
        throw new Error(`Feed exceeds max size limit (${len} bytes)`);
      }
    }
    const buf = await response.arrayBuffer();
    if (buf.byteLength > maxBytes) {
      throw new Error(`Feed exceeds max size limit (${buf.byteLength} bytes)`);
    }
    const text = new TextDecoder("utf-8").decode(buf);
    return {
      status: response.status,
      body: text,
      etag: response.headers.get("ETag"),
      lastModified: response.headers.get("Last-Modified"),
      notModified: false
    };
  }
  throw new Error("Exceeded maximum redirect hops");
}
function computeNextPollIso(intervalMinutes, consecutiveFailures) {
  const multiplier = consecutiveFailures > 0 ? Math.min(12, Math.pow(2, consecutiveFailures - 1)) : 1;
  const delayMin = Math.min(360, intervalMinutes * multiplier);
  return new Date(Date.now() + delayMin * 6e4).toISOString();
}
async function loadCategoryRules(db) {
  try {
    const res = await db.prepare(
      `SELECT c.slug, c.name, p.slug AS parent_slug, c.keywords_json
         FROM categories c
         LEFT JOIN categories p ON p.id = c.parent_id`
    ).all();
    return (res.results ?? []).map((r) => {
      let keywords = [];
      try {
        const parsed = JSON.parse(r.keywords_json);
        if (Array.isArray(parsed)) keywords = parsed.filter((k) => typeof k === "string");
      } catch {
        keywords = [];
      }
      return {
        slug: r.slug,
        name: r.name,
        parentSlug: r.parent_slug,
        keywords
      };
    });
  } catch {
    return [];
  }
}
async function runFeedCollection(env, options) {
  const runStart = Date.now();
  const runId = crypto.randomUUID().slice(0, 12);
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const maxSources = options?.maxSources ?? getIntVar(env.MAX_SOURCES_PER_RUN, APP_CONSTANTS.DEFAULT_MAX_SOURCES_PER_RUN, 1, 15);
  const maxArticlesPerSource = getIntVar(
    env.MAX_ARTICLES_PER_SOURCE,
    APP_CONSTANTS.DEFAULT_MAX_ARTICLES_PER_SOURCE,
    1,
    40
  );
  const timeoutMs = getIntVar(
    env.FEED_FETCH_TIMEOUT_MS,
    APP_CONSTANTS.DEFAULT_FEED_TIMEOUT_MS,
    2e3,
    15e3
  );
  const maxBytes = getIntVar(env.FEED_MAX_BYTES, APP_CONSTANTS.MAX_FEED_BYTES, 1e5, 3e6);
  const sourcesRes = options?.sourceId ? await env.DB.prepare(
    `SELECT id, slug, name, website_url, feed_url, default_category_slug, language, region,
                reliability_score, priority, poll_interval_minutes, etag, last_modified,
                consecutive_failures, articles_collected, avg_latency_ms
         FROM sources WHERE id = ? LIMIT 1`
  ).bind(options.sourceId).all() : await env.DB.prepare(
    `SELECT id, slug, name, website_url, feed_url, default_category_slug, language, region,
                reliability_score, priority, poll_interval_minutes, etag, last_modified,
                consecutive_failures, articles_collected, avg_latency_ms
         FROM sources
         WHERE enabled = 1 AND (next_poll_at IS NULL OR next_poll_at <= ?)
         ORDER BY priority ASC, COALESCE(next_poll_at, '1970-01-01') ASC
         LIMIT ?`
  ).bind(nowIso, maxSources).all();
  const dueSources = sourcesRes.results ?? [];
  if (dueSources.length === 0) {
    return {
      runId,
      sourcesPolled: 0,
      insertedTotal: 0,
      duplicatesTotal: 0,
      errorsTotal: 0,
      durationMs: Date.now() - runStart,
      results: []
    };
  }
  const [rules, recentRes] = await Promise.all([
    loadCategoryRules(env.DB),
    env.DB.prepare(
      `SELECT id, cluster_id, headline, normalized_headline, publisher_slug, published_at
       FROM articles
       WHERE published_at >= ?
       ORDER BY published_at DESC
       LIMIT 250`
    ).bind(new Date(Date.now() - APP_CONSTANTS.DUPLICATE_WINDOW_HOURS * 36e5).toISOString()).all()
  ]);
  const recentPool = (recentRes.results ?? []).map((r) => ({
    id: r.id,
    clusterId: r.cluster_id,
    headline: r.headline,
    normalizedHeadline: r.normalized_headline,
    publisherSlug: r.publisher_slug,
    publishedAt: r.published_at
  }));
  const fetchSettled = await Promise.allSettled(
    dueSources.map(async (source) => {
      const start = Date.now();
      const reqHeaders = {
        "User-Agent": "TechPulseAI/1.0 (+https://techpulse-ai.workers.dev; automated RSS aggregator)",
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5"
      };
      if (!options?.sourceId) {
        if (source.etag) reqHeaders["If-None-Match"] = source.etag;
        if (source.last_modified) reqHeaders["If-Modified-Since"] = source.last_modified;
      }
      const fetched = await fetchWithSafeRedirects(source.feed_url, reqHeaders, timeoutMs, maxBytes);
      return { source, fetched, durationMs: Date.now() - start };
    })
  );
  const statements = [];
  const results = [];
  let insertedTotal = 0;
  let duplicatesTotal = 0;
  let errorsTotal = 0;
  const seenUrlHashesInRun = /* @__PURE__ */ new Set();
  for (let i = 0; i < fetchSettled.length; i++) {
    const outcome = fetchSettled[i];
    const source = dueSources[i];
    if (outcome.status === "rejected") {
      errorsTotal++;
      const message = String(outcome.reason instanceof Error ? outcome.reason.message : outcome.reason).slice(0, 300);
      const nextFailures = source.consecutive_failures + 1;
      const nextPollAt2 = computeNextPollIso(source.poll_interval_minutes, nextFailures);
      statements.push(
        env.DB.prepare(
          `UPDATE sources
           SET last_fetched_at = ?, last_error = ?, consecutive_failures = ?, next_poll_at = ?, updated_at = ?
           WHERE id = ?`
        ).bind(nowIso, message, nextFailures, nextPollAt2, nowIso, source.id),
        env.DB.prepare(
          `INSERT INTO collection_logs
           (run_id, source_id, source_name, status, fetched_count, inserted_count, duplicate_count, duration_ms, error_message, created_at)
           VALUES (?, ?, ?, 'error', 0, 0, 0, 0, ?, ?)`
        ).bind(runId, source.id, source.name, message, nowIso)
      );
      results.push({
        sourceId: source.id,
        sourceName: source.name,
        status: "error",
        fetchedCount: 0,
        insertedCount: 0,
        duplicateCount: 0,
        durationMs: 0,
        httpStatus: null,
        errorMessage: message
      });
      continue;
    }
    const { fetched, durationMs } = outcome.value;
    const avgLatency = source.avg_latency_ms ? Math.round(source.avg_latency_ms * 0.7 + durationMs * 0.3) : durationMs;
    const nextPollAt = computeNextPollIso(source.poll_interval_minutes, 0);
    if (fetched.notModified) {
      statements.push(
        env.DB.prepare(
          `UPDATE sources
           SET last_fetched_at = ?, last_success_at = ?, last_error = NULL, consecutive_failures = 0,
               next_poll_at = ?, avg_latency_ms = ?, updated_at = ?
           WHERE id = ?`
        ).bind(nowIso, nowIso, nextPollAt, avgLatency, nowIso, source.id),
        env.DB.prepare(
          `INSERT INTO collection_logs
           (run_id, source_id, source_name, status, fetched_count, inserted_count, duplicate_count, duration_ms, http_status, created_at)
           VALUES (?, ?, ?, 'not_modified', 0, 0, 0, ?, 304, ?)`
        ).bind(runId, source.id, source.name, durationMs, nowIso)
      );
      results.push({
        sourceId: source.id,
        sourceName: source.name,
        status: "not_modified",
        fetchedCount: 0,
        insertedCount: 0,
        duplicateCount: 0,
        durationMs,
        httpStatus: 304,
        errorMessage: null
      });
      continue;
    }
    const parsed = parseFeedXml(fetched.body);
    if (parsed.format === "unknown") {
      errorsTotal++;
      const message = "Invalid or unsupported RSS/Atom XML format";
      const nextFailures = source.consecutive_failures + 1;
      statements.push(
        env.DB.prepare(
          `UPDATE sources
           SET last_fetched_at = ?, last_error = ?, consecutive_failures = ?, next_poll_at = ?, updated_at = ?
           WHERE id = ?`
        ).bind(nowIso, message, nextFailures, computeNextPollIso(source.poll_interval_minutes, nextFailures), nowIso, source.id),
        env.DB.prepare(
          `INSERT INTO collection_logs
           (run_id, source_id, source_name, status, fetched_count, inserted_count, duplicate_count, duration_ms, http_status, error_message, created_at)
           VALUES (?, ?, ?, 'error', 0, 0, 0, ?, ?, ?, ?)`
        ).bind(runId, source.id, source.name, durationMs, fetched.status, message, nowIso)
      );
      results.push({
        sourceId: source.id,
        sourceName: source.name,
        status: "error",
        fetchedCount: 0,
        insertedCount: 0,
        duplicateCount: 0,
        durationMs,
        httpStatus: fetched.status,
        errorMessage: message
      });
      continue;
    }
    const candidateItems = parsed.items.slice(0, maxArticlesPerSource);
    let insertedForSource = 0;
    let duplicatesForSource = 0;
    for (const item of candidateItems) {
      const canonicalUrl = canonicalizeUrl(item.link);
      if (!canonicalUrl) continue;
      const urlHash = await sha256Hex(canonicalUrl);
      if (seenUrlHashesInRun.has(urlHash)) {
        duplicatesForSource++;
        continue;
      }
      seenUrlHashesInRun.add(urlHash);
      const headline = cleanHeadline(item.title);
      if (headline.length < 8) continue;
      const excerpt = cleanExcerpt(item.description);
      const publishedAt = item.publishedAt ?? nowIso;
      const normHeadline = normalizeHeadline(headline);
      const match = matchAgainstRecentArticles(headline, source.slug, publishedAt, recentPool);
      if (match.isDuplicate) {
        duplicatesForSource++;
        continue;
      }
      const classification = classifyArticle({
        title: headline,
        excerpt,
        feedCategories: item.categories,
        defaultCategorySlug: source.default_category_slug,
        publisherSlug: source.slug,
        rules
      });
      const articleId = urlHash.slice(0, 16);
      let clusterId = match.matchedClusterId;
      let clusterSize = 1;
      if (match.matchedArticleId && !clusterId) {
        clusterId = `cls_${match.matchedArticleId.slice(0, 10)}`;
        clusterSize = 2;
        statements.push(
          env.DB.prepare(
            `INSERT OR IGNORE INTO story_clusters
             (id, title, normalized_title, primary_category, article_count, source_count, first_published_at, last_published_at, trending_score)
             VALUES (?, ?, ?, ?, 2, 2, ?, ?, ?)`
          ).bind(
            clusterId,
            headline,
            normHeadline,
            classification.primaryCategory,
            publishedAt,
            publishedAt,
            computeTrendingScore({
              publishedAt,
              sourceReliability: source.reliability_score,
              clusterSize: 2,
              clicks: 0,
              bookmarks: 0
            })
          ),
          env.DB.prepare("UPDATE articles SET cluster_id = ? WHERE id = ? AND cluster_id IS NULL").bind(
            clusterId,
            match.matchedArticleId
          )
        );
      } else if (clusterId) {
        clusterSize = 2;
        statements.push(
          env.DB.prepare(
            `UPDATE story_clusters
             SET article_count = article_count + 1,
                 source_count = source_count + 1,
                 last_published_at = MAX(last_published_at, ?),
                 updated_at = ?
             WHERE id = ?`
          ).bind(publishedAt, nowIso, clusterId)
        );
      }
      const trendingScore = computeTrendingScore({
        publishedAt,
        sourceReliability: source.reliability_score,
        clusterSize,
        clicks: 0,
        bookmarks: 0
      });
      const isBreaking = evaluateBreakingNews({
        headline,
        publishedAt,
        sourceReliability: source.reliability_score,
        clusterSize,
        contentType: classification.contentType
      }) ? 1 : 0;
      statements.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO articles
           (id, source_id, publisher_name, publisher_slug, publisher_website, headline, normalized_headline,
            excerpt, original_url, canonical_url, url_hash, author, published_at, updated_at, collected_at,
            primary_category, secondary_categories_json, tags_json, entities_json, language, region,
            content_type, thumbnail_url, source_reliability, trending_score, is_breaking, cluster_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          articleId,
          source.id,
          source.name,
          source.slug,
          source.website_url,
          headline,
          normHeadline,
          excerpt,
          item.link,
          canonicalUrl,
          urlHash,
          item.author,
          publishedAt,
          item.updatedAt,
          nowIso,
          classification.primaryCategory,
          JSON.stringify(classification.secondaryCategories),
          JSON.stringify(classification.tags),
          JSON.stringify(classification.entities),
          source.language,
          source.region,
          classification.contentType,
          item.thumbnailUrl,
          source.reliability_score,
          trendingScore,
          isBreaking,
          clusterId
        )
      );
      const catSlugs = [classification.primaryCategory, ...classification.secondaryCategories];
      for (let ci = 0; ci < catSlugs.length; ci++) {
        statements.push(
          env.DB.prepare(
            `INSERT OR IGNORE INTO article_categories (article_id, category_slug, is_primary)
             VALUES (?, ?, ?)`
          ).bind(articleId, catSlugs[ci], ci === 0 ? 1 : 0)
        );
      }
      recentPool.unshift({
        id: articleId,
        clusterId,
        headline,
        normalizedHeadline: normHeadline,
        publisherSlug: source.slug,
        publishedAt
      });
      insertedForSource++;
    }
    insertedTotal += insertedForSource;
    duplicatesTotal += duplicatesForSource;
    statements.push(
      env.DB.prepare(
        `UPDATE sources
         SET etag = COALESCE(?, etag),
             last_modified = COALESCE(?, last_modified),
             last_fetched_at = ?,
             last_success_at = ?,
             last_error = NULL,
             consecutive_failures = 0,
             next_poll_at = ?,
             articles_collected = articles_collected + ?,
             avg_latency_ms = ?,
             updated_at = ?
         WHERE id = ?`
      ).bind(
        fetched.etag,
        fetched.lastModified,
        nowIso,
        nowIso,
        nextPollAt,
        insertedForSource,
        avgLatency,
        nowIso,
        source.id
      ),
      env.DB.prepare(
        `INSERT INTO collection_logs
         (run_id, source_id, source_name, status, fetched_count, inserted_count, duplicate_count, duration_ms, http_status, created_at)
         VALUES (?, ?, ?, 'success', ?, ?, ?, ?, ?, ?)`
      ).bind(runId, source.id, source.name, candidateItems.length, insertedForSource, duplicatesForSource, durationMs, fetched.status, nowIso)
    );
    results.push({
      sourceId: source.id,
      sourceName: source.name,
      status: "success",
      fetchedCount: candidateItems.length,
      insertedCount: insertedForSource,
      duplicateCount: duplicatesForSource,
      durationMs,
      httpStatus: fetched.status,
      errorMessage: null
    });
  }
  const todayKey = nowIso.slice(0, 10);
  statements.push(
    env.DB.prepare(
      `INSERT INTO daily_metrics (day, articles_collected, duplicates_skipped, collection_runs, feed_errors)
       VALUES (?, ?, ?, 1, ?)
       ON CONFLICT(day) DO UPDATE SET
         articles_collected = daily_metrics.articles_collected + excluded.articles_collected,
         duplicates_skipped = daily_metrics.duplicates_skipped + excluded.duplicates_skipped,
         collection_runs = daily_metrics.collection_runs + 1,
         feed_errors = daily_metrics.feed_errors + excluded.feed_errors`
    ).bind(todayKey, insertedTotal, duplicatesTotal, errorsTotal)
  );
  const chunkSize = 40;
  for (let offset = 0; offset < statements.length; offset += chunkSize) {
    const slice = statements.slice(offset, offset + chunkSize);
    if (slice.length > 0) {
      await env.DB.batch(slice);
    }
  }
  const nowDate = /* @__PURE__ */ new Date();
  if (options?.trigger === "cron" && nowDate.getUTCHours() === 3 && nowDate.getUTCMinutes() < 6) {
    await runRetentionCleanup(env).catch(() => {
    });
  }
  return {
    runId,
    sourcesPolled: dueSources.length,
    insertedTotal,
    duplicatesTotal,
    errorsTotal,
    durationMs: Date.now() - runStart,
    results
  };
}

// api/_lib/libsqlAdapter.ts
import { createClient } from "@libsql/client";
var cachedClient = null;
var cachedKey = "";
function getClient() {
  const url = process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL || process.env.DATABASE_URL || "";
  const authToken = process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN || void 0;
  if (!url) {
    throw new Error(
      "Database URL is not configured. Connect Turso (or set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN) in Vercel Environment Variables."
    );
  }
  const key = `${url}|${authToken ?? ""}`;
  if (!cachedClient || cachedKey !== key) {
    cachedClient = createClient({ url, authToken });
    cachedKey = key;
  }
  return cachedClient;
}
function normalizeArg(value) {
  if (value === void 0 || value === null) return null;
  if (typeof value === "string" || typeof value === "number" || typeof value === "bigint") return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Uint8Array || value instanceof ArrayBuffer) return value;
  return String(value);
}
function rowToObject(rs, idx) {
  const row = rs.rows[idx];
  const obj = {};
  for (let c = 0; c < rs.columns.length; c++) {
    obj[rs.columns[c]] = row[c];
  }
  return obj;
}
var LibsqlStatement = class _LibsqlStatement {
  sql;
  args;
  constructor(sql, args = []) {
    this.sql = sql;
    this.args = args;
  }
  bind(...values) {
    return new _LibsqlStatement(this.sql, values.map(normalizeArg));
  }
  async all() {
    const rs = await getClient().execute({ sql: this.sql, args: this.args });
    const results = rs.rows.map((_, i) => rowToObject(rs, i));
    return { results, success: true, meta: { changes: rs.rowsAffected } };
  }
  async first(colName) {
    const rs = await getClient().execute({ sql: this.sql, args: this.args });
    if (rs.rows.length === 0) return null;
    const obj = rowToObject(rs, 0);
    if (colName) return obj[colName] ?? null;
    return obj;
  }
  async run() {
    const rs = await getClient().execute({ sql: this.sql, args: this.args });
    return {
      success: true,
      meta: {
        changes: rs.rowsAffected,
        last_row_id: Number(rs.lastInsertRowid ?? 0)
      }
    };
  }
};
function createLibsqlD1Adapter() {
  const adapter = {
    prepare(query) {
      return new LibsqlStatement(query);
    },
    async batch(statements) {
      if (statements.length === 0) return [];
      const results = await getClient().batch(
        statements.map((s) => ({ sql: s.sql, args: s.args })),
        "write"
      );
      return results.map((rs) => ({
        results: rs.rows.map((_, i) => rowToObject(rs, i)),
        success: true,
        meta: {
          changes: rs.rowsAffected,
          last_row_id: Number(rs.lastInsertRowid ?? 0)
        }
      }));
    }
  };
  return adapter;
}

// api/_lib/neonAdapter.ts
import pg from "pg";
var { Pool } = pg;
var cachedPool = null;
var cachedUrl = "";
function sanitizeConnectionUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete("channel_binding");
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}
function getPool() {
  const rawUrl = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL || "";
  if (!rawUrl) {
    throw new Error(
      "Neon Postgres connection string is missing. Set DATABASE_URL or POSTGRES_URL in Vercel Environment Variables."
    );
  }
  if (!cachedPool || cachedUrl !== rawUrl) {
    const isLocal = /localhost|127\.0\.0\.1/i.test(rawUrl);
    cachedPool = new Pool({
      connectionString: sanitizeConnectionUrl(rawUrl),
      max: 5,
      idleTimeoutMillis: 1e4,
      connectionTimeoutMillis: 1e4,
      ssl: isLocal ? void 0 : { rejectUnauthorized: true }
    });
    cachedUrl = rawUrl;
  }
  return cachedPool;
}
var NUMERIC_COLUMNS = /* @__PURE__ */ new Set([
  "total",
  "today",
  "count",
  "active",
  "healthy",
  "degraded",
  "failed",
  "article_count",
  "source_count",
  "articles_collected",
  "duplicates_skipped",
  "collection_runs",
  "feed_errors",
  "article_clicks",
  "clicks",
  "bookmarks",
  "cluster_size"
]);
function coerceRowNumbers(row) {
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (typeof v === "string" && NUMERIC_COLUMNS.has(k) && /^-?\d+(\.\d+)?$/.test(v)) {
      out[k] = Number(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}
function translateSqliteToPostgres(rawSql) {
  let sql = rawSql;
  if (/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i.test(sql)) {
    sql = sql.replace(/^\s*INSERT\s+OR\s+IGNORE\s+INTO\s+/i, "INSERT INTO ");
    if (!/\bON\s+CONFLICT\b/i.test(sql)) {
      sql = sql.replace(/;?\s*$/, "") + " ON CONFLICT DO NOTHING";
    }
  }
  sql = sql.replace(/\bMAX\s*\(\s*([^(),]+?)\s*,\s*([^(),]+?)\s*\)/gi, "GREATEST($1, $2)");
  let paramIdx = 0;
  let inSingleQuote = false;
  let result = "";
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        result += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      result += ch;
    } else if (ch === "?" && !inSingleQuote) {
      paramIdx++;
      result += `$${paramIdx}`;
    } else {
      result += ch;
    }
  }
  return result;
}
var NeonStatement = class _NeonStatement {
  rawSql;
  args;
  constructor(rawSql, args = []) {
    this.rawSql = rawSql;
    this.args = args;
  }
  bind(...values) {
    const normalized = values.map((v) => {
      if (v === void 0) return null;
      if (typeof v === "boolean") return v ? 1 : 0;
      return v;
    });
    return new _NeonStatement(this.rawSql, normalized);
  }
  getPgQuery() {
    return { text: translateSqliteToPostgres(this.rawSql), params: this.args };
  }
  async all() {
    const { text, params } = this.getPgQuery();
    const res = await getPool().query(text, params);
    return {
      results: res.rows.map((r) => coerceRowNumbers(r)),
      success: true,
      meta: { changes: res.rowCount ?? res.rows.length }
    };
  }
  async first(colName) {
    const { text, params } = this.getPgQuery();
    const res = await getPool().query(text, params);
    if (res.rows.length === 0) return null;
    const obj = coerceRowNumbers(res.rows[0]);
    if (colName) return obj[colName] ?? null;
    return obj;
  }
  async run() {
    const { text, params } = this.getPgQuery();
    const res = await getPool().query(text, params);
    return {
      success: true,
      meta: {
        changes: res.rowCount ?? 0,
        last_row_id: Number(res.rows[0]?.id ?? 0)
      }
    };
  }
};
function createNeonD1Adapter() {
  const adapter = {
    prepare(query) {
      return new NeonStatement(query);
    },
    async batch(statements) {
      if (statements.length === 0) return [];
      const client = await getPool().connect();
      try {
        await client.query("BEGIN");
        const out = [];
        for (const stmt of statements) {
          const text = translateSqliteToPostgres(stmt.rawSql);
          const res = await client.query(text, stmt.args);
          out.push({
            results: res.rows.map((r) => coerceRowNumbers(r)),
            success: true,
            meta: {
              changes: res.rowCount ?? 0,
              last_row_id: Number(
                res.rows[0]?.id ?? 0
              )
            }
          });
        }
        await client.query("COMMIT");
        return out;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {
        });
        throw err;
      } finally {
        client.release();
      }
    }
  };
  return adapter;
}

// api/_lib/envAdapter.ts
var noopAssets = {
  fetch: async () => new Response("Static assets are served directly by Vercel CDN.", { status: 404 })
};
var cachedDb = null;
var cachedDialect = "postgres";
function resolveDatabase() {
  const hasNeon = Boolean(
    process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL
  );
  const hasTurso = Boolean(process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL);
  if (hasNeon && !hasTurso) {
    if (!cachedDb || cachedDialect !== "postgres") {
      cachedDb = createNeonD1Adapter();
      cachedDialect = "postgres";
    }
    return { db: cachedDb, dialect: "postgres" };
  }
  if (hasTurso) {
    if (!cachedDb || cachedDialect !== "sqlite") {
      cachedDb = createLibsqlD1Adapter();
      cachedDialect = "sqlite";
    }
    return { db: cachedDb, dialect: "sqlite" };
  }
  if (!cachedDb || cachedDialect !== "postgres") {
    cachedDb = createNeonD1Adapter();
    cachedDialect = "postgres";
  }
  return { db: cachedDb, dialect: "postgres" };
}
function getVercelEnv() {
  const { db, dialect } = resolveDatabase();
  return {
    DB: db,
    DB_DIALECT: dialect,
    ASSETS: noopAssets,
    SITE_NAME: process.env.SITE_NAME || "TechPulse AI",
    SITE_TAGLINE: process.env.SITE_TAGLINE || "Real-time AI, Technology & Hardware Intelligence",
    SITE_URL: process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://127.0.0.1:3000"),
    DEFAULT_TIMEZONE: process.env.DEFAULT_TIMEZONE || "Asia/Kolkata",
    MAX_SOURCES_PER_RUN: process.env.MAX_SOURCES_PER_RUN || "10",
    MAX_ARTICLES_PER_SOURCE: process.env.MAX_ARTICLES_PER_SOURCE || "20",
    FEED_FETCH_TIMEOUT_MS: process.env.FEED_FETCH_TIMEOUT_MS || "8000",
    FEED_MAX_BYTES: process.env.FEED_MAX_BYTES || "1500000",
    ARTICLE_RETENTION_DAYS: process.env.ARTICLE_RETENTION_DAYS || "45",
    LOG_RETENTION_DAYS: process.env.LOG_RETENTION_DAYS || "14",
    ENVIRONMENT: process.env.VERCEL_ENV || process.env.NODE_ENV || "production",
    ENABLE_ADS: process.env.ENABLE_ADS || "false",
    ENABLE_AI_SUMMARIES: process.env.ENABLE_AI_SUMMARIES || "false",
    ADMIN_USERNAME: process.env.ADMIN_USERNAME,
    ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH,
    SESSION_SECRET: process.env.SESSION_SECRET,
    CONTACT_EMAIL: process.env.CONTACT_EMAIL
  };
}

// api/_src/collect.ts
var POST = handleSchedule(async (metadata) => {
  const env = getVercelEnv();
  const summary = await runFeedCollection(env, {
    trigger: "cron",
    maxSources: Number.parseInt(env.MAX_SOURCES_PER_RUN || "10", 10) || 10
  });
  console.log(
    `[TechPulse Schedule] name=${metadata.name} exec=${metadata.executionId} polled=${summary.sourcesPolled} inserted=${summary.insertedTotal} dup=${summary.duplicatesTotal} errors=${summary.errorsTotal} ms=${summary.durationMs}`
  );
});
export {
  POST
};
