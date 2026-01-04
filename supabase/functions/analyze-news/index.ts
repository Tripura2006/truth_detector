import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Language detection patterns for common languages
const languagePatterns: Record<string, RegExp> = {
  hi: /[\u0900-\u097F]/g,  // Hindi (Devanagari)
  te: /[\u0C00-\u0C7F]/g,  // Telugu
  ta: /[\u0B80-\u0BFF]/g,  // Tamil
  bn: /[\u0980-\u09FF]/g,  // Bengali
  mr: /[\u0900-\u097F]/g,  // Marathi (also Devanagari)
  gu: /[\u0A80-\u0AFF]/g,  // Gujarati
  kn: /[\u0C80-\u0CFF]/g,  // Kannada
  ml: /[\u0D00-\u0D7F]/g,  // Malayalam
  pa: /[\u0A00-\u0A7F]/g,  // Punjabi (Gurmukhi)
  ur: /[\u0600-\u06FF]/g,  // Urdu (Arabic script)
};

const languageNames: Record<string, string> = {
  hi: "Hindi",
  te: "Telugu",
  ta: "Tamil",
  bn: "Bengali",
  mr: "Marathi",
  gu: "Gujarati",
  kn: "Kannada",
  ml: "Malayalam",
  pa: "Punjabi",
  ur: "Urdu",
  en: "English",
};

const newsDataLangMap: Record<string, string> = {
  te: "te",
  hi: "hi",
  en: "en",
  ta: "ta",
  bn: "bn",
  mr: "hi",
  gu: "hi",
  kn: "hi",
  ml: "hi",
  pa: "hi",
  ur: "hi",
};

// GNews language mapping
const gnewsLangMap: Record<string, string> = {
  hi: "hi",
  en: "en",
  te: "en", // GNews doesn't support Telugu, fallback to English
  ta: "ta",
  bn: "bn",
  mr: "mr",
  gu: "gu",
  kn: "kn",
  ml: "ml",
  pa: "pa",
  ur: "ur",
};

function detectLanguage(text: string): { code: string; name: string } {
  const scriptCounts: Record<string, number> = {};
  
  for (const [code, pattern] of Object.entries(languagePatterns)) {
    const matches = text.match(pattern);
    scriptCounts[code] = matches ? matches.length : 0;
  }
  
  let maxCode = "en";
  let maxCount = 0;
  
  for (const [code, count] of Object.entries(scriptCounts)) {
    if (count > maxCount && count >= 3) {
      maxCount = count;
      maxCode = code;
    }
  }
  
  console.log("Script counts:", scriptCounts);
  console.log(`Selected language: ${maxCode} with ${maxCount} characters`);
  
  return { code: maxCode, name: languageNames[maxCode] || maxCode };
}

interface NewsArticle {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  description: string;
}

interface NewsSearchResult {
  found: boolean;
  articles: NewsArticle[];
  totalResults: number;
  apiName: string;
}

// ============ API 1: NewsData.io (Indian Focus) ============
async function searchNewsData(query: string, languageCode: string): Promise<NewsSearchResult> {
  const NEWSDATA_API_KEY = Deno.env.get("NEWSDATA_API_KEY");
  
  if (!NEWSDATA_API_KEY) {
    console.log("⚠️ NewsData.io API key not configured");
    return { found: false, articles: [], totalResults: 0, apiName: "NewsData.io" };
  }

  try {
    const lang = newsDataLangMap[languageCode] || "en";
    const searchQuery = query.substring(0, 100).replace(/[^\w\s\u0900-\u0D7F]/g, " ").trim();
    
    const url = `https://newsdata.io/api/1/latest?apikey=${NEWSDATA_API_KEY}&q=${encodeURIComponent(searchQuery)}&language=${lang}&country=in`;
    
    console.log(`📰 [NewsData.io] Searching: lang=${lang}, query="${searchQuery.substring(0, 40)}..."`);
    
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error("[NewsData.io] Error:", response.status, await response.text());
      return { found: false, articles: [], totalResults: 0, apiName: "NewsData.io" };
    }

    const data = await response.json();
    
    if (data.status !== "success") {
      console.error("[NewsData.io] API error:", data.results?.message || "Unknown error");
      return { found: false, articles: [], totalResults: 0, apiName: "NewsData.io" };
    }

    const articles = (data.results || []).slice(0, 5).map((article: any) => ({
      title: article.title || "Untitled",
      source: article.source_name || article.source_id || "Unknown Source",
      url: article.link || "",
      publishedAt: article.pubDate || "",
      description: article.description || article.content || "",
    }));

    console.log(`📰 [NewsData.io] Found ${data.totalResults || 0} results`);

    return {
      found: articles.length > 0,
      articles,
      totalResults: data.totalResults || 0,
      apiName: "NewsData.io",
    };
  } catch (error) {
    console.error("[NewsData.io] Search error:", error);
    return { found: false, articles: [], totalResults: 0, apiName: "NewsData.io" };
  }
}

// ============ API 2: GNews.io (Global Headlines) ============
async function searchGNews(query: string, languageCode: string): Promise<NewsSearchResult> {
  const GNEWS_API_KEY = Deno.env.get("GNEWS_API_KEY");
  
  if (!GNEWS_API_KEY) {
    console.log("⚠️ GNews.io API key not configured");
    return { found: false, articles: [], totalResults: 0, apiName: "GNews.io" };
  }

  try {
    const lang = gnewsLangMap[languageCode] || "en";
    const searchQuery = query.substring(0, 100).replace(/[^\w\s\u0900-\u0D7F]/g, " ").trim();
    
    const url = `https://gnews.io/api/v4/search?q=${encodeURIComponent(searchQuery)}&lang=${lang}&max=5&token=${GNEWS_API_KEY}`;
    
    console.log(`🌐 [GNews.io] Searching: lang=${lang}, query="${searchQuery.substring(0, 40)}..."`);
    
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error("[GNews.io] Error:", response.status, await response.text());
      return { found: false, articles: [], totalResults: 0, apiName: "GNews.io" };
    }

    const data = await response.json();
    
    const articles = (data.articles || []).slice(0, 5).map((article: any) => ({
      title: article.title || "Untitled",
      source: article.source?.name || "Unknown Source",
      url: article.url || "",
      publishedAt: article.publishedAt || "",
      description: article.description || article.content || "",
    }));

    console.log(`🌐 [GNews.io] Found ${data.totalArticles || articles.length} results`);

    return {
      found: articles.length > 0,
      articles,
      totalResults: data.totalArticles || articles.length,
      apiName: "GNews.io",
    };
  } catch (error) {
    console.error("[GNews.io] Search error:", error);
    return { found: false, articles: [], totalResults: 0, apiName: "GNews.io" };
  }
}

// ============ API 3: Mediastack (International) ============
async function searchMediastack(query: string): Promise<NewsSearchResult> {
  const MEDIASTACK_API_KEY = Deno.env.get("MEDIASTACK_API_KEY");
  
  if (!MEDIASTACK_API_KEY) {
    console.log("⚠️ Mediastack API key not configured");
    return { found: false, articles: [], totalResults: 0, apiName: "Mediastack" };
  }

  try {
    const searchQuery = query.substring(0, 100).replace(/[^\w\s]/g, " ").trim();
    
    // Note: Mediastack free tier requires HTTP (not HTTPS)
    const url = `http://api.mediastack.com/v1/news?access_key=${MEDIASTACK_API_KEY}&keywords=${encodeURIComponent(searchQuery)}&limit=5`;
    
    console.log(`📡 [Mediastack] Searching: query="${searchQuery.substring(0, 40)}..."`);
    
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error("[Mediastack] Error:", response.status, await response.text());
      return { found: false, articles: [], totalResults: 0, apiName: "Mediastack" };
    }

    const data = await response.json();
    
    if (data.error) {
      console.error("[Mediastack] API error:", data.error.message || "Unknown error");
      return { found: false, articles: [], totalResults: 0, apiName: "Mediastack" };
    }

    const articles = (data.data || []).slice(0, 5).map((article: any) => ({
      title: article.title || "Untitled",
      source: article.source || "Unknown Source",
      url: article.url || "",
      publishedAt: article.published_at || "",
      description: article.description || "",
    }));

    console.log(`📡 [Mediastack] Found ${data.pagination?.total || articles.length} results`);

    return {
      found: articles.length > 0,
      articles,
      totalResults: data.pagination?.total || articles.length,
      apiName: "Mediastack",
    };
  } catch (error) {
    console.error("[Mediastack] Search error:", error);
    return { found: false, articles: [], totalResults: 0, apiName: "Mediastack" };
  }
}

// ============ API 4: NewsCatcher (Comprehensive) ============
async function searchNewsCatcher(query: string, languageCode: string): Promise<NewsSearchResult> {
  const NEWSCATCHER_API_KEY = Deno.env.get("NEWSCATCHER_API_KEY");
  
  if (!NEWSCATCHER_API_KEY) {
    console.log("⚠️ NewsCatcher API key not configured");
    return { found: false, articles: [], totalResults: 0, apiName: "NewsCatcher" };
  }

  try {
    const searchQuery = query.substring(0, 100).replace(/[^\w\s\u0900-\u0D7F]/g, " ").trim();
    const lang = languageCode === "en" ? "en" : languageCode;
    
    const url = `https://api.newscatcherapi.com/v2/search?q=${encodeURIComponent(searchQuery)}&lang=${lang}&page_size=5`;
    
    console.log(`🔍 [NewsCatcher] Searching: lang=${lang}, query="${searchQuery.substring(0, 40)}..."`);
    
    const response = await fetch(url, {
      headers: {
        "x-api-key": NEWSCATCHER_API_KEY,
      },
    });
    
    if (!response.ok) {
      console.error("[NewsCatcher] Error:", response.status, await response.text());
      return { found: false, articles: [], totalResults: 0, apiName: "NewsCatcher" };
    }

    const data = await response.json();
    
    if (data.status !== "ok") {
      console.error("[NewsCatcher] API error:", data.message || "Unknown error");
      return { found: false, articles: [], totalResults: 0, apiName: "NewsCatcher" };
    }

    const articles = (data.articles || []).slice(0, 5).map((article: any) => ({
      title: article.title || "Untitled",
      source: article.clean_url || article.rights || "Unknown Source",
      url: article.link || "",
      publishedAt: article.published_date || "",
      description: article.summary || article.excerpt || "",
    }));

    console.log(`🔍 [NewsCatcher] Found ${data.total_hits || articles.length} results`);

    return {
      found: articles.length > 0,
      articles,
      totalResults: data.total_hits || articles.length,
      apiName: "NewsCatcher",
    };
  } catch (error) {
    console.error("[NewsCatcher] Search error:", error);
    return { found: false, articles: [], totalResults: 0, apiName: "NewsCatcher" };
  }
}

// ============ Extract Keywords from Text ============
function extractKeywords(text: string): string[] {
  // Common stop words to filter out
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare',
    'ought', 'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by',
    'from', 'as', 'into', 'through', 'during', 'before', 'after', 'above',
    'below', 'between', 'under', 'again', 'further', 'then', 'once', 'here',
    'there', 'when', 'where', 'why', 'how', 'all', 'each', 'few', 'more',
    'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own',
    'same', 'so', 'than', 'too', 'very', 'just', 'and', 'but', 'if', 'or',
    'because', 'until', 'while', 'this', 'that', 'these', 'those', 'what',
    'which', 'who', 'whom', 'his', 'her', 'its', 'their', 'our', 'your',
    'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'us', 'them'
  ]);

  // Extract words, filter stop words, keep meaningful ones (3+ chars)
  const words = text.toLowerCase()
    .replace(/[^\w\s\u0900-\u0D7F]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length >= 3 && !stopWords.has(word));

  // Return unique keywords
  return [...new Set(words)];
}

// ============ Check if Article is Relevant ============
function isArticleRelevant(article: NewsArticle, keywords: string[]): boolean {
  if (keywords.length === 0) return true;
  
  const titleLower = article.title.toLowerCase();
  
  // Check if at least 1 keyword appears in the title
  const matchCount = keywords.filter(keyword => titleLower.includes(keyword)).length;
  
  // Require at least 1 keyword match, or 20% of keywords for longer queries
  const minRequired = Math.max(1, Math.floor(keywords.length * 0.2));
  return matchCount >= minRequired;
}

// ============ Combine Multi-Source Results ============
interface CombinedNewsResults {
  found: boolean;
  articles: NewsArticle[];
  totalArticles: number;
  sourcesChecked: number;
  sourcesFound: number;
  sourceAgreement: "high" | "moderate" | "low" | "none";
  apiResults: { name: string; found: boolean; count: number }[];
}

function combineNewsResults(results: NewsSearchResult[], originalQuery: string): CombinedNewsResults {
  const keywords = extractKeywords(originalQuery);
  console.log(`🔑 Keywords for relevance filtering: ${keywords.slice(0, 10).join(", ")}`);
  
  // Filter relevant articles from each result
  const relevantResults = results.map(r => ({
    ...r,
    articles: r.articles.filter(article => isArticleRelevant(article, keywords)),
    totalResults: r.articles.filter(article => isArticleRelevant(article, keywords)).length,
    found: r.articles.filter(article => isArticleRelevant(article, keywords)).length > 0
  }));
  
  const sourcesFound = relevantResults.filter(r => r.found).length;
  const totalArticles = relevantResults.reduce((sum, r) => sum + r.totalResults, 0);
  
  // Combine and deduplicate articles (by title similarity)
  const allArticles: NewsArticle[] = [];
  const seenTitles = new Set<string>();
  
  for (const result of relevantResults) {
    for (const article of result.articles) {
      const normalizedTitle = article.title.toLowerCase().substring(0, 50);
      if (!seenTitles.has(normalizedTitle)) {
        seenTitles.add(normalizedTitle);
        allArticles.push(article);
      }
    }
  }
  
  console.log(`📊 Filtered to ${allArticles.length} relevant articles from ${totalArticles} total`);
  
  // Determine source agreement level
  let sourceAgreement: "high" | "moderate" | "low" | "none";
  if (sourcesFound >= 3) {
    sourceAgreement = "high";
  } else if (sourcesFound === 2) {
    sourceAgreement = "moderate";
  } else if (sourcesFound === 1) {
    sourceAgreement = "low";
  } else {
    sourceAgreement = "none";
  }
  
  return {
    found: allArticles.length > 0,
    articles: allArticles.slice(0, 8), // Keep top 8 unique relevant articles
    totalArticles: allArticles.length,
    sourcesChecked: results.length,
    sourcesFound,
    sourceAgreement,
    apiResults: relevantResults.map(r => ({
      name: r.apiName,
      found: r.found,
      count: r.totalResults,
    })),
  };
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { text, language: requestedLanguage } = await req.json();

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "Please provide text to analyze" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(
        JSON.stringify({ error: "AI service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use requested language or auto-detect
    let detectedLanguage: { code: string; name: string };
    if (requestedLanguage && languageNames[requestedLanguage]) {
      detectedLanguage = { code: requestedLanguage, name: languageNames[requestedLanguage] };
      console.log(`Using requested language: ${detectedLanguage.name} (${detectedLanguage.code})`);
    } else {
      detectedLanguage = detectLanguage(text);
      console.log(`Auto-detected language: ${detectedLanguage.name} (${detectedLanguage.code})`);
    }
    
    console.log(`Text length: ${text.length} characters`);

    // ============ RUN ALL APIs + PASS 1 AI IN TRUE PARALLEL ============
    console.log("🚀 Starting Multi-Source 4-Pass Verification System...");
    console.log("⚡ Running all 4 news APIs + Pass 1 AI analysis in parallel for maximum speed...");

    // ============ PASS 1: Initial Analysis (will run in parallel) ============
    const pass1SystemPrompt = `You are an expert fact-checker and misinformation analyst. Analyze text to determine if it is FAKE or REAL.

CLASSIFICATION RULES:
1. You MUST classify as either "fake" or "real" - no other options.
2. Analyze ANY input regardless of length - even short headlines.
3. NEVER refuse to classify. Always make a determination.
4. IMPORTANT: Provide reasoning in BOTH the original language AND English.

🚩 FAKE NEWS INDICATORS:
- Extraordinary claims without sources ("Scientists discover...", "Doctors hate this...")
- Too-good-to-be-true offers (free money, free fuel, lottery wins)
- Celebrity death/scandal/wedding news without major outlet coverage
- Claims about government policies without official sources
- ALL CAPS, excessive punctuation, sensationalist language
- Vague attribution: "experts say", "studies show" without names
- Urgent calls to action: "Share before deleted!"
- Claims contradicting established scientific consensus
- Claims about future events stated as fact

✅ REAL NEWS INDICATORS:
- Specific dates, names, and verifiable details
- Attribution to named sources or official statements
- Neutral, factual tone
- Coverage by reputable news outlets
- Verifiable statistics with sources

Respond with ONLY valid JSON:
{
  "prediction": "fake" or "real",
  "confidence": 0.0 to 1.0,
  "reasoning": "Explanation in the SAME LANGUAGE as the input text",
  "reasoning_english": "English translation/version of the reasoning"
}`;

    const pass1UserPrompt = `Analyze this ${detectedLanguage.name} text for misinformation:

"""
${text.substring(0, 2500)}
"""

Classify as "fake" or "real". Provide reasoning in ${detectedLanguage.name} AND English. Respond with JSON only.`;

    // Helper function for Pass 1 AI call
    const runPass1Analysis = async (): Promise<{ content: string | null; error?: { status: number; message: string } }> => {
      console.log("🔍 PASS 1: Initial analysis with Gemini Pro...");
      
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-pro",
          messages: [
            { role: "system", content: pass1SystemPrompt },
            { role: "user", content: pass1UserPrompt },
          ],
          temperature: 0.2,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          return { content: null, error: { status: 429, message: "Rate limit exceeded. Please try again in a moment." } };
        }
        if (response.status === 402) {
          return { content: null, error: { status: 402, message: "AI service quota exceeded. Please try again later." } };
        }
        const errorText = await response.text();
        console.error("Pass 1 AI gateway error:", response.status, errorText);
        return { content: null, error: { status: 500, message: "Failed to analyze text" } };
      }

      const aiResponse = await response.json();
      return { content: aiResponse.choices?.[0]?.message?.content || null };
    };

    // ============ RUN EVERYTHING IN PARALLEL ============
    const [newsDataResult, gnewsResult, mediastackResult, newsCatcherResult, pass1Response] = await Promise.all([
      searchNewsData(text, detectedLanguage.code),
      searchGNews(text, detectedLanguage.code),
      searchMediastack(text),
      searchNewsCatcher(text, detectedLanguage.code),
      runPass1Analysis(),
    ]);

    // Handle Pass 1 errors
    if (pass1Response.error) {
      return new Response(
        JSON.stringify({ error: pass1Response.error.message }),
        { status: pass1Response.error.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!pass1Response.content) {
      console.error("No content in Pass 1 AI response");
      return new Response(
        JSON.stringify({ error: "Invalid AI response" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Pass 1 response:", pass1Response.content.substring(0, 200));

    // Parse Pass 1 result
    let pass1Result: { prediction: string; confidence: number; reasoning: string; reasoning_english?: string };
    try {
      const jsonMatch = pass1Response.content.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, pass1Response.content];
      pass1Result = JSON.parse(jsonMatch[1].trim());
    } catch {
      const isFake = pass1Response.content.toLowerCase().includes('"fake"');
      pass1Result = { prediction: isFake ? "fake" : "real", confidence: 0.6, reasoning: "Initial analysis", reasoning_english: "Initial analysis" };
    }

    const pass1Prediction = pass1Result.prediction?.toLowerCase() === "fake" ? "fake" : "real";
    const pass1Confidence = Math.min(1, Math.max(0, Number(pass1Result.confidence) || 0.6));

    console.log(`Pass 1 Result: ${pass1Prediction} (${pass1Confidence})`);

    // ============ Combine news results ============
    const newsResults = [newsDataResult, gnewsResult, mediastackResult, newsCatcherResult];
    const combinedNews = combineNewsResults(newsResults, text);

    console.log(`📊 Multi-Source Results: ${combinedNews.sourcesFound}/${combinedNews.sourcesChecked} APIs found results`);
    console.log(`📊 Source Agreement: ${combinedNews.sourceAgreement.toUpperCase()}`);
    combinedNews.apiResults.forEach(api => {
      console.log(`   - ${api.name}: ${api.found ? `✓ ${api.count} articles` : "✗ No results"}`);
    });

    // ============ PASS 4: Challenger Verification (with multi-source evidence) ============
    const realTimeEvidence = [];
    
    if (combinedNews.found) {
      const sourceList = combinedNews.apiResults
        .filter(r => r.found)
        .map(r => `${r.name} (${r.count} articles)`)
        .join(", ");
      
      realTimeEvidence.push(`NEWS SOURCES (${combinedNews.totalArticles} total articles from ${combinedNews.sourcesFound} APIs: ${sourceList}):\n${combinedNews.articles.slice(0, 5).map(a => `- "${a.title}" (${a.source})`).join("\n")}`);
    }

    const evidenceSummary = realTimeEvidence.length > 0 
      ? `\n\nREAL-TIME EVIDENCE:\n${realTimeEvidence.join("\n\n")}\n\nSOURCE AGREEMENT: ${combinedNews.sourceAgreement.toUpperCase()} (${combinedNews.sourcesFound}/${combinedNews.sourcesChecked} APIs found matching articles)`
      : "\n\nNo real-time news found for this claim across any news API.";

    const pass4SystemPrompt = `You are a skeptical fact-checker whose job is to CHALLENGE an initial classification using REAL-TIME EVIDENCE from multiple news APIs.
You will be given text that was classified as "${pass1Prediction.toUpperCase()}" with ${(pass1Confidence * 100).toFixed(0)}% confidence.

YOUR TASK: Use the real-time evidence to verify or challenge the initial classification.

IMPORTANT RULES FOR USING MULTI-SOURCE EVIDENCE:
1. HIGH AGREEMENT (3+ APIs found articles) → Strong evidence the story is being reported
2. MODERATE AGREEMENT (2 APIs found) → Moderate evidence
3. LOW AGREEMENT (1 API found) → Weak evidence, rely more on AI analysis
4. NO SOURCES → Story may be unverified or too new/localized

If initial classification was FAKE, look for reasons it might actually be REAL:
- Is it a known true event that sounds sensational?
- Are there multiple legitimate news sources confirming this?

If initial classification was REAL, look for reasons it might actually be FAKE:
- Are there contradicting reports?
- Is the claim too extraordinary for the sources found?

Be thorough but fair. If you find strong multi-source evidence, adjust your recommendation accordingly.

Respond with ONLY valid JSON:
{
  "agrees_with_initial": true or false,
  "counter_evidence": "Evidence against the initial classification, or 'None found' if you agree",
  "recommended_prediction": "fake" or "real",
  "recommended_confidence": 0.0 to 1.0,
  "evidence_strength": "strong", "moderate", "weak", or "none",
  "verification_note": "Brief summary of your challenge analysis"
}`;

    const pass4UserPrompt = `INITIAL CLASSIFICATION: ${pass1Prediction.toUpperCase()} (${(pass1Confidence * 100).toFixed(0)}% confidence)
INITIAL REASONING: ${pass1Result.reasoning || "Not provided"}

TEXT TO RE-EXAMINE:
"""
${text.substring(0, 2000)}
"""
${evidenceSummary}

Challenge this classification using the multi-source news evidence above. Respond with JSON only.`;

    console.log("🔍 PASS 4: Challenger verification with multi-source evidence...");

    const pass4Response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: pass4SystemPrompt },
          { role: "user", content: pass4UserPrompt },
        ],
        temperature: 0.3,
      }),
    });

    let pass4Result = { 
      agrees_with_initial: true, 
      recommended_prediction: pass1Prediction, 
      recommended_confidence: pass1Confidence, 
      counter_evidence: "None found", 
      evidence_strength: "none",
      verification_note: "Single-pass analysis" 
    };

    if (pass4Response.ok) {
      const pass4AiResponse = await pass4Response.json();
      const pass4Content = pass4AiResponse.choices?.[0]?.message?.content;
      
      if (pass4Content) {
        console.log("Pass 4 response:", pass4Content.substring(0, 200));
        try {
          const jsonMatch = pass4Content.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, pass4Content];
          pass4Result = JSON.parse(jsonMatch[1].trim());
        } catch {
          console.log("Pass 4 parse failed, using Pass 1 result");
        }
      }
    } else {
      console.log("Pass 4 failed, proceeding with Pass 1 result only");
    }

    // ============ Combine All Results with Smart Weighting ============
    console.log("🔄 Combining multi-source results with smart weighting...");

    let finalPrediction: string;
    let finalConfidence: number;
    let verificationNote: string;

    const pass4Agrees = pass4Result.agrees_with_initial === true;
    const pass4RecommendedPrediction = pass4Result.recommended_prediction?.toLowerCase() === "fake" ? "fake" : "real";
    const evidenceStrength = pass4Result.evidence_strength || "none";

    // Smart weighting based on multi-source evidence
    if (combinedNews.sourceAgreement === "high" && combinedNews.totalArticles >= 10) {
      // High agreement across 3+ APIs - strong signal
      if (pass1Prediction === "real" || pass4RecommendedPrediction === "real") {
        finalPrediction = "real";
        finalConfidence = Math.min(0.92, pass1Confidence + 0.15);
        verificationNote = `✅ Verified across ${combinedNews.sourcesFound} news APIs (${combinedNews.totalArticles}+ articles)`;
      } else {
        // High coverage but AI says fake - needs attention
        finalPrediction = pass1Prediction;
        finalConfidence = Math.max(0.55, pass1Confidence - 0.1);
        verificationNote = `⚠️ Found in ${combinedNews.sourcesFound} APIs, but AI analysis suggests caution`;
      }
    } else if (combinedNews.sourceAgreement === "moderate" || 
               (combinedNews.sourceAgreement === "high" && combinedNews.totalArticles < 10)) {
      // Moderate agreement - balanced signal
      if (pass1Prediction === "real" || pass4RecommendedPrediction === "real") {
        finalPrediction = "real";
        finalConfidence = Math.min(0.85, pass1Confidence + 0.1);
        verificationNote = `📰 Found in ${combinedNews.sourcesFound} news APIs`;
      } else {
        finalPrediction = pass1Prediction;
        finalConfidence = Math.max(0.5, pass1Confidence - 0.05);
        verificationNote = `⚠️ Limited coverage, AI analysis suggests ${pass1Prediction}`;
      }
    } else if (combinedNews.sourceAgreement === "low") {
      // Only 1 API found results - weak signal
      if (pass4Agrees || pass4RecommendedPrediction === pass1Prediction) {
        finalPrediction = pass1Prediction;
        finalConfidence = pass1Confidence;
        verificationNote = `📰 Found in 1 API (${combinedNews.apiResults.find(r => r.found)?.name}), AI agrees`;
      } else {
        // Conflict between AI and single source
        finalPrediction = pass1Prediction;
        finalConfidence = Math.max(0.45, pass1Confidence - 0.15);
        verificationNote = `⚠️ Limited coverage, verification uncertain`;
      }
    } else if (pass4Agrees || pass4RecommendedPrediction === pass1Prediction) {
      // No news found, but AI passes agree
      finalPrediction = pass1Prediction;
      finalConfidence = Math.min(0.85, pass1Confidence + 0.05);
      verificationNote = "✓ AI dual-pass verification: Both analyses agree";
    } else {
      // No news, AI passes disagree - lower confidence
      const pass4Confidence = Number(pass4Result.recommended_confidence) || 0.5;
      
      // Weight Pass 1 (Pro model) higher
      const weightedPass1 = pass1Confidence * 0.6;
      const weightedPass4 = pass4Confidence * 0.4;
      
      if (weightedPass1 >= weightedPass4) {
        finalPrediction = pass1Prediction;
        finalConfidence = Math.max(0.45, pass1Confidence - 0.15);
      } else {
        finalPrediction = pass4RecommendedPrediction;
        finalConfidence = Math.max(0.45, pass4Confidence - 0.15);
      }
      
      verificationNote = `⚠️ Analyses differed. ${pass4Result.counter_evidence || "Minor concerns"}. Recommend manual verification.`;
    }

    // Collect all sources
    const sources: string[] = combinedNews.articles.filter(a => a.url).map(a => a.url);

    // Generate confidence note
    const confidence_note = finalConfidence < 0.60 
      ? "Low confidence — consider verifying with trusted sources." 
      : finalConfidence < 0.75 
        ? "Moderate confidence — some uncertainty remains."
        : "";

    const result = {
      language: detectedLanguage.name,
      prediction: finalPrediction,
      confidence: Math.round(finalConfidence * 100) / 100,
      confidence_note,
      reasoning: pass1Result.reasoning || "Analysis completed.",
      reasoning_english: pass1Result.reasoning_english || pass1Result.reasoning || "Analysis completed.",
      verification_note: verificationNote,
      verified_at: new Date().toISOString(),
      news_verification: {
        found: combinedNews.found,
        articles: combinedNews.articles,
        total_sources: combinedNews.totalArticles,
        sources_checked: combinedNews.sourcesChecked,
        sources_found: combinedNews.sourcesFound,
        source_agreement: combinedNews.sourceAgreement,
      },
      sources,
      dual_pass: {
        pass1: { prediction: pass1Prediction, confidence: pass1Confidence },
        pass4: { agrees: pass4Agrees, recommendation: pass4RecommendedPrediction, evidence_strength: evidenceStrength }
      }
    };

    console.log("Analysis result:", JSON.stringify(result, null, 2));

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in analyze-news function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "An unexpected error occurred" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
