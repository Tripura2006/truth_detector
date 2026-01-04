import { useState } from "react";
import { Header } from "@/components/Header";
import { NewsInput } from "@/components/NewsInput";
import { ResultDisplay, AnalysisResult } from "@/components/ResultDisplay";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, Shield } from "lucide-react";

const Index = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleAnalyze = async (text: string, language?: string) => {
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke("analyze-news", {
        body: { text, language },
      });

      if (fnError) {
        throw new Error(fnError.message || "Failed to analyze news");
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setResult(data as AnalysisResult);
      
      toast({
        title: data.prediction === "fake" ? "⚠️ Potential Fake News Detected" : "✓ Content Appears Authentic",
        description: `Confidence: ${Math.round(data.confidence * 100)}%`,
        variant: data.prediction === "fake" ? "destructive" : "default",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "An error occurred during analysis";
      setError(message);
      toast({
        title: "Analysis Failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-8 relative">
      {/* Background pattern */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/3 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-3xl flex flex-col items-center gap-8 flex-1 relative z-10">
        <Header />
        
        <main className="w-full space-y-6">
          <NewsInput onAnalyze={handleAnalyze} isLoading={isLoading} />
          
          {error && (
            <div className="w-full glass-card p-4 border-destructive/30 animate-slide-up">
              <div className="flex items-center gap-3 text-destructive">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            </div>
          )}
          
          <ResultDisplay result={result} />
        </main>

        {/* Footer */}
        <footer className="mt-auto pt-8 pb-4 text-center">
          <div className="flex items-center justify-center gap-2 text-muted-foreground/60 text-sm">
            <Shield className="w-4 h-4" />
            <span>RealNews.AI • AI-Powered Verification</span>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default Index;
