import { Brain, Shield, Zap } from "lucide-react";

export const Footer = () => {
  return (
    <footer className="w-full border-t border-border/30 mt-auto pt-8 pb-6">
      <div className="flex flex-wrap items-center justify-center gap-8 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-primary" />
          <span>Powered by AI</span>
        </div>
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-success" />
          <span>Multilingual Support</span>
        </div>
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-warning" />
          <span>Real-time Analysis</span>
        </div>
      </div>
      
      <p className="text-center text-xs text-muted-foreground/60 mt-4">
        This tool provides AI-based analysis and should be used as one of many verification methods.
        Always cross-reference important news with trusted sources.
      </p>
    </footer>
  );
};
