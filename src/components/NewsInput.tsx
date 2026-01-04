import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Loader2, Globe, Sparkles } from "lucide-react";

interface NewsInputProps {
  onAnalyze: (text: string, language?: string) => void;
  isLoading: boolean;
}

const languages = [
  { code: "auto", name: "Auto Detect", flag: "🌐" },
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "hi", name: "Hindi", flag: "🇮🇳" },
  { code: "te", name: "Telugu", flag: "🇮🇳" },
  { code: "ta", name: "Tamil", flag: "🇮🇳" },
  { code: "bn", name: "Bengali", flag: "🇮🇳" },
  { code: "mr", name: "Marathi", flag: "🇮🇳" },
  { code: "gu", name: "Gujarati", flag: "🇮🇳" },
  { code: "kn", name: "Kannada", flag: "🇮🇳" },
  { code: "ml", name: "Malayalam", flag: "🇮🇳" },
  { code: "pa", name: "Punjabi", flag: "🇮🇳" },
  { code: "ur", name: "Urdu", flag: "🇵🇰" },
];

export const NewsInput = ({ onAnalyze, isLoading }: NewsInputProps) => {
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("auto");

  const handleSubmit = () => {
    if (text.trim()) {
      onAnalyze(text.trim(), language === "auto" ? undefined : language);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && e.ctrlKey && text.trim()) {
      handleSubmit();
    }
  };

  return (
    <div className="w-full space-y-4 animate-slide-up" style={{ animationDelay: "0.1s" }}>
      {/* Input card */}
      <div className="glass-card p-6 relative overflow-hidden">
        {/* Decorative corner */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/10 to-transparent rounded-bl-full pointer-events-none" />
        
        <div className="relative">
          {/* Language selector row */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Input Language</span>
            </div>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-48 bg-secondary/50 border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {languages.map((lang) => (
                  <SelectItem key={lang.code} value={lang.code}>
                    <span className="flex items-center gap-2">
                      <span>{lang.flag}</span>
                      <span>{lang.name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Textarea */}
          <div className="relative">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Paste news article, headline, or claim here for authenticity verification..."
              className="min-h-[180px] resize-none bg-background/50 border-border/30 focus:border-primary/50 focus:ring-primary/20 text-foreground placeholder:text-muted-foreground font-sans text-base leading-relaxed p-4 rounded-xl transition-all duration-300"
              disabled={isLoading}
            />
            <div className="absolute bottom-3 right-3 text-xs text-muted-foreground bg-background/80 px-2 py-1 rounded">
              {text.length} chars
            </div>
          </div>
        </div>
      </div>

      {/* Action row */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Sparkles className="w-4 h-4 text-primary" />
          <span>
            Press <kbd className="px-2 py-0.5 rounded bg-secondary border border-border/50 text-xs font-mono mx-1">Ctrl + Enter</kbd> to analyze
          </span>
        </div>
        <Button
          onClick={handleSubmit}
          disabled={!text.trim() || isLoading}
          size="lg"
          className="px-8 bg-gradient-to-r from-primary to-accent hover:opacity-90 text-primary-foreground font-semibold rounded-xl transition-all duration-300 hover:shadow-glow disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Search className="w-5 h-5 mr-2" />
              Verify Now
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
