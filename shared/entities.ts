export interface EntityDefinition {
  name: string;
  slug: string;
  aliases: string[];
  type: 'company' | 'model' | 'platform' | 'product' | 'organization';
}

export const ENTITY_DICTIONARY: EntityDefinition[] = [
  { name: 'OpenAI', slug: 'openai', aliases: ['openai', 'open ai'], type: 'company' },
  { name: 'ChatGPT', slug: 'chatgpt', aliases: ['chatgpt', 'chat gpt', 'gpt-4', 'gpt-4o', 'gpt-5', 'o3-mini'], type: 'product' },
  { name: 'Anthropic', slug: 'anthropic', aliases: ['anthropic'], type: 'company' },
  { name: 'Claude', slug: 'claude', aliases: ['claude 3', 'claude 4', 'claude code', 'claude sonnet', 'claude opus', 'claude'], type: 'model' },
  { name: 'Google', slug: 'google', aliases: ['google ', 'alphabet', 'deepmind', 'google deepmind'], type: 'company' },
  { name: 'Google Gemini', slug: 'gemini', aliases: ['gemini 2', 'gemini 3', 'gemini pro', 'gemini flash', 'google gemini', 'gemini'], type: 'model' },
  { name: 'DeepSeek', slug: 'deepseek', aliases: ['deepseek', 'deepseek-r1', 'deepseek-v3'], type: 'model' },
  { name: 'Meta', slug: 'meta', aliases: ['meta ai', 'meta platforms', 'meta '], type: 'company' },
  { name: 'Llama', slug: 'llama', aliases: ['llama 3', 'llama 4', 'llama.cpp'], type: 'model' },
  { name: 'Microsoft', slug: 'microsoft', aliases: ['microsoft', 'msft', 'azure ai', 'copilot'], type: 'company' },
  { name: 'Apple', slug: 'apple', aliases: ['apple', 'cupertino', 'apple intelligence', 'iphone', 'macbook', 'ipad'], type: 'company' },
  { name: 'Samsung', slug: 'samsung', aliases: ['samsung', 'galaxy s', 'galaxy z', 'exynos'], type: 'company' },
  { name: 'NVIDIA', slug: 'nvidia', aliases: ['nvidia', 'geforce', 'cuda', 'blackwell', 'rtx '], type: 'company' },
  { name: 'AMD', slug: 'amd', aliases: [' amd ', 'ryzen', 'radeon', 'epyc', 'instinct mi'], type: 'company' },
  { name: 'Intel', slug: 'intel', aliases: ['intel ', 'xeon', 'core ultra', 'intel foundry'], type: 'company' },
  { name: 'Qualcomm', slug: 'qualcomm', aliases: ['qualcomm', 'snapdragon'], type: 'company' },
  { name: 'TSMC', slug: 'tsmc', aliases: ['tsmc'], type: 'company' },
  { name: 'Hugging Face', slug: 'hugging-face', aliases: ['hugging face', 'huggingface'], type: 'platform' },
  { name: 'GitHub', slug: 'github', aliases: ['github'], type: 'platform' },
  { name: 'Cloudflare', slug: 'cloudflare', aliases: ['cloudflare'], type: 'company' },
  { name: 'AWS', slug: 'aws', aliases: ['amazon web services', ' aws ', 'bedrock'], type: 'platform' },
  { name: 'Linux', slug: 'linux', aliases: ['linux', 'ubuntu', 'fedora', 'debian', 'kernel'], type: 'platform' },
  { name: 'Android', slug: 'android', aliases: ['android'], type: 'platform' },
  { name: 'iOS', slug: 'ios', aliases: [' ios ', 'ios 18', 'ios 19', 'ios 26'], type: 'platform' },
  { name: 'Windows', slug: 'windows', aliases: ['windows 11', 'windows 12', 'windows '], type: 'platform' },
  { name: 'Mistral AI', slug: 'mistral', aliases: ['mistral ai', 'mistral '], type: 'company' },
  { name: 'xAI', slug: 'xai', aliases: ['xai', 'grok '], type: 'company' },
  { name: 'Perplexity', slug: 'perplexity', aliases: ['perplexity ai', 'perplexity'], type: 'company' },
  { name: 'OnePlus', slug: 'oneplus', aliases: ['oneplus'], type: 'company' },
  { name: 'Xiaomi', slug: 'xiaomi', aliases: ['xiaomi', 'redmi', 'poco '], type: 'company' },
  { name: 'CISA', slug: 'cisa', aliases: ['cisa'], type: 'organization' },
  { name: 'ISRO', slug: 'isro', aliases: ['isro'], type: 'organization' },
  { name: 'SpaceX', slug: 'spacex', aliases: ['spacex', 'starlink', 'starship'], type: 'company' },
];
