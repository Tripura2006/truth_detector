import { CheckCircle, XCircle, Globe, Percent, AlertTriangle, ShieldCheck, ShieldAlert, Newspaper, ExternalLink, Clock, BadgeCheck } from "lucide-react";

export interface AnalysisResult {
  language: string;
  prediction: "fake" | "real";
  confidence: number;
  confidence_note: string;
  reasoning?: string;
  reasoning_english?: string;
  verification_note?: string;
  verification_note_english?: string;
  verified_at?: string;
  news_verification?: {
    found: boolean;
    articles: Array<{ title: string; source: string; url: string; publishedAt: string; description?: string }>;
    total_sources: number;
    sources_checked?: number;
    sources_found?: number;
    source_agreement?: "high" | "moderate" | "low" | "none";
  };
  sources?: string[];
  dual_pass?: {
    pass1: { prediction: string; confidence: number };
    pass4?: { agrees: boolean; recommendation: string; evidence_strength: string };
    pass2?: { agrees: boolean; recommendation: string };
  };
}

interface ResultDisplayProps {
  result: AnalysisResult | null;
}

export const ResultDisplay = ({ result }: ResultDisplayProps) => {
  if (!result) return null;

  const isFake = result.prediction === "fake";
  const confidencePercent = Math.round(result.confidence * 100);

  // Color classes based on prediction
  const getColorClasses = () => {
    if (isFake) {
      return {
        border: "border-destructive/30",
        bg: "bg-destructive/20",
        text: "text-destructive",
        glow: "glow-destructive",
        gradient: "from-destructive/70 to-destructive",
        badgeBg: "bg-destructive/10",
        badgeBorder: "border-destructive/30",
      };
    }
    return {
      border: "border-success/30",
      bg: "bg-success/20",
      text: "text-success",
      glow: "glow-success",
      gradient: "from-success/70 to-success",
      badgeBg: "bg-success/10",
      badgeBorder: "border-success/30",
    };
  };

  const colors = getColorClasses();

  const getIcon = () => {
    if (isFake) return <XCircle className="w-8 h-8" />;
    return <CheckCircle className="w-8 h-8" />;
  };

  const getRiskAssessment = () => {
    if (isFake) {
      if (confidencePercent >= 80) return "High Risk";
      if (confidencePercent >= 60) return "Medium Risk";
      return "Low Risk";
    }
    if (confidencePercent >= 80) return "Highly Credible";
    if (confidencePercent >= 60) return "Likely Credible";
    return "Needs Review";
  };

  const passesAgree = result.dual_pass?.pass4?.agrees !== false && result.dual_pass?.pass2?.agrees !== false;
  const hasRealTimeData = result.news_verification?.found;

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return dateString;
    }
  };

  return (
    <div 
      className={`w-full glass-card p-6 animate-slide-up ${colors.border}`}
      style={{ animationDelay: "0.2s" }}
    >
      {/* Real-Time Verified Badge */}
      {hasRealTimeData && (
        <div className="mb-4 flex items-center gap-2 text-xs text-primary">
          <BadgeCheck className="w-4 h-4" />
          <span>Verified with {result.news_verification?.sources_found || 0} news APIs</span>
          {result.verified_at && (
            <>
              <Clock className="w-3 h-3 ml-2" />
              <span>{formatDate(result.verified_at)}</span>
            </>
          )}
        </div>
      )}

      {/* Main Result */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center ${colors.bg} ${colors.text} ${colors.glow}`}>
            {getIcon()}
          </div>
          <div>
            <h2 className={`text-3xl font-bold tracking-tight uppercase ${colors.text}`}>
              {result.prediction}
            </h2>
            <p className="text-muted-foreground text-sm mt-1">
              Prediction Result
            </p>
          </div>
        </div>

        {/* Confidence Badge */}
        <div className={`px-4 py-2 rounded-full flex items-center gap-2 font-mono text-lg font-medium ${colors.badgeBg} ${colors.text} border ${colors.badgeBorder}`}>
          <Percent className="w-4 h-4" />
          {confidencePercent}% confidence
        </div>
      </div>


      {/* Dual-Pass Verification Badge */}
      {result.dual_pass && (
        <div className={`mb-4 p-3 rounded-lg flex items-center gap-3 ${passesAgree ? 'bg-success/10 border border-success/30' : 'bg-warning/10 border border-warning/30'}`}>
          {passesAgree ? (
            <ShieldCheck className="w-5 h-5 text-success" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-warning" />
          )}
          <div className="flex-1">
            <p className={`text-sm font-medium ${passesAgree ? 'text-success' : 'text-warning'}`}>
              {passesAgree ? '4-Pass Verified' : 'Verification Conflict'}
            </p>
            <p className="text-xs text-muted-foreground">
              {passesAgree 
                ? 'AI analysis and multi-source verification agree' 
                : `Initial: ${result.dual_pass.pass1.prediction.toUpperCase()} • Challenger: ${(result.dual_pass.pass4?.recommendation || result.dual_pass.pass2?.recommendation || 'N/A').toUpperCase()}`
              }
            </p>
          </div>
        </div>
      )}

      {/* Confidence Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm text-muted-foreground mb-2">
          <span>Confidence Level</span>
          <span>{confidencePercent}%</span>
        </div>
        <div className="h-3 bg-muted rounded-full overflow-hidden">
          <div 
            className={`h-full rounded-full transition-all duration-1000 ease-out bg-gradient-to-r ${colors.gradient}`}
            style={{ width: `${confidencePercent}%` }}
          />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-muted/30 rounded-lg p-4 border border-border/30">
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
            <Globe className="w-4 h-4" />
            Detected Language
          </div>
          <p className="text-lg font-medium text-foreground">{result.language}</p>
        </div>
        <div className="bg-muted/30 rounded-lg p-4 border border-border/30">
          <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
            <AlertTriangle className="w-4 h-4" />
            Risk Assessment
          </div>
          <p className={`text-lg font-medium ${colors.text}`}>
            {getRiskAssessment()}
          </p>
        </div>
      </div>

      {/* News Sources - Enhanced with more details */}
      {result.news_verification?.found && result.news_verification.articles.length > 0 && (
        <div className="mb-6 p-4 rounded-lg bg-muted/30 border border-border/30">
          <div className="flex items-center gap-2 mb-4">
            <Newspaper className="w-5 h-5 text-primary" />
            <h3 className="text-sm font-medium text-foreground">
              Related News Coverage ({result.news_verification.articles.length} articles)
            </h3>
          </div>
          <div className="space-y-4">
            {result.news_verification.articles.slice(0, 5).map((article, index) => (
              <div key={index} className="p-3 rounded-lg bg-background/50 border border-border/20 hover:border-primary/30 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <p className="text-foreground font-medium text-sm leading-snug line-clamp-2">
                      {article.title}
                    </p>
                    {article.description && (
                      <p className="text-muted-foreground text-xs leading-relaxed line-clamp-2">
                        {article.description}
                      </p>
                    )}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="font-medium text-primary/80">{article.source}</span>
                      {article.publishedAt && (
                        <>
                          <span className="text-border">•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDate(article.publishedAt)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  {article.url && (
                    <a 
                      href={article.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex-shrink-0 p-2 rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                      title="Read full article"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confidence Note */}
      {result.confidence_note && (
        <div className="mb-6 p-4 rounded-lg bg-warning/10 border border-warning/30">
          <p className="text-warning text-sm">
            {result.confidence_note}
          </p>
        </div>
      )}


      {/* Reasoning - Bilingual */}
      {(result.reasoning || result.reasoning_english) && (
        <div className="border-t border-border/30 pt-4 space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground mb-2">Analysis Reasoning</h3>
          {result.reasoning && (
            <p className="text-foreground/90 text-sm leading-relaxed">
              {result.reasoning}
            </p>
          )}
          {result.reasoning_english && result.reasoning !== result.reasoning_english && (
            <div className="pt-2 border-t border-border/20">
              <p className="text-xs text-muted-foreground mb-1">English Translation:</p>
              <p className="text-foreground/70 text-sm leading-relaxed italic">
                {result.reasoning_english}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
